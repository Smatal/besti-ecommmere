import { BUNDLE_KITS } from "@/shared/data/products";
import { SanityCatalogService } from "@/backend/services/sanity.service";
import { CheckoutRequestInput } from "@/shared/schemas/checkout.schema";
import { CustomerRepository } from "@/backend/repositories/customer.repository";
import { OrderRepository, CreateOrderItemData } from "@/backend/repositories/order.repository";
import { PaymentRepository } from "@/backend/repositories/payment.repository";
import { CouponRepository } from "@/backend/repositories/coupon.repository";
import { CouponService } from "@/backend/services/coupon.service";
import { PaymentService } from "@/backend/services/payment.service";
import { StoreSettingsService } from "@/backend/services/store-settings.service";
import { prisma } from "@/backend/db/client";
import { PaymentMethod, PaymentStatus } from "@prisma/client";
import { env } from "@/backend/env";

function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}

export class OrderService {
  /**
   * Process a checkout request strictly using IDs.
   * Calculates all prices, totals, shipping, and discounts server-side.
   */
  static async processCheckout(input: CheckoutRequestInput) {
    const checkoutConfig = await StoreSettingsService.getCheckoutConfig();
    const paymentMethodEnum = input.paymentMethod as PaymentMethod;

    if (paymentMethodEnum === PaymentMethod.COD && !checkoutConfig.codEnabled) {
      throw new Error("Cash on Delivery (COD) is currently disabled.");
    }

    if (
      paymentMethodEnum !== PaymentMethod.COD &&
      (!checkoutConfig.razorpayEnabled || !PaymentService.isConfigured())
    ) {
      throw new Error(
        "Online payment gateway is currently disabled. Please complete your order via Cash on Delivery (COD)."
      );
    }

    const verifiedItems: CreateOrderItemData[] = [];
    const stockDeductions = new Map<string, number>();
    let subtotal = 0;

    // 1. Resolve standard product items by ID (queries Sanity with static fallback)
    for (const item of input.items) {
      const product = await SanityCatalogService.getProductById(item.productId);
      if (!product) {
        throw new Error(`Product not found for ID: ${item.productId}`);
      }

      const isDuo = item.packType === "duo";
      const unitPrice = isDuo ? product.duoPrice : product.singlePrice;
      const totalPrice = unitPrice * item.quantity;
      subtotal += totalPrice;

      const unitsToReserve = item.quantity * (isDuo ? 2 : 1);
      stockDeductions.set(
        product.id,
        (stockDeductions.get(product.id) || 0) + unitsToReserve
      );

      verifiedItems.push({
        productId: product.id,
        productName: product.name,
        packType: isDuo ? "Pack of 2 (Duo Deal)" : "Single Unit",
        unitPrice,
        quantity: item.quantity,
        totalPrice,
      });
    }

    // 2. Resolve bundle kit if provided by ID
    if (input.bundleId) {
      const bundles = await SanityCatalogService.getBundles();
      const bundle =
        bundles.find((b) => b.id === input.bundleId) ||
        BUNDLE_KITS.find((b) => b.id === input.bundleId);
      if (bundle) {
        subtotal += bundle.price;
        bundle.items.forEach((productId) => {
          stockDeductions.set(productId, (stockDeductions.get(productId) || 0) + 1);
        });
        verifiedItems.push({
          productId: bundle.id,
          productName: bundle.title,
          packType: `Curated Kit + ${bundle.freebie}`,
          unitPrice: bundle.price,
          quantity: 1,
          totalPrice: bundle.price,
        });
      }
    }

    if (verifiedItems.length === 0) {
      throw new Error("Cannot checkout with an empty cart.");
    }

    // 3. Server-side Coupon Calculation
    let discountAmount = 0;
    let appliedCouponId: string | undefined;
    let appliedCouponCode: string | undefined;

    if (input.couponCode) {
      const couponResult = await CouponService.validateAndCalculateDiscount(
        input.couponCode,
        subtotal
      );
      if (couponResult.valid) {
        discountAmount = couponResult.discountAmount;
        appliedCouponId = couponResult.couponId;
        appliedCouponCode = couponResult.code;
      }
    }

    // 4. Server-side Shipping Fee Calculation synced with Store Settings
    const shippingFee =
      subtotal >= checkoutConfig.freeShippingThreshold
        ? 0
        : checkoutConfig.standardShippingFee;
    const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

    // 5. Generate Order ID: BC-XXXXXX
    const orderId = `BC-${Math.floor(100000 + Math.random() * 900000)}`;

    // 6. Verify inventory availability before persisting order
    const requestedIds = Array.from(stockDeductions.keys());
    const inventories = await prisma.inventory.findMany({
      where: { productId: { in: requestedIds } },
    });
    for (const inv of inventories) {
      const qtyNeeded = stockDeductions.get(inv.productId) || 0;
      if (inv.availableStock < qtyNeeded) {
        throw new Error(
          inv.availableStock <= 0
            ? `One or more items in your cart are currently out of stock.`
            : `Only ${inv.availableStock} unit(s) available for ${inv.productId}.`
        );
      }
    }

    // 7. Persist Customer, Address & Order
    const customer = await CustomerRepository.findOrCreateCustomer(
      input.shippingAddress.name,
      input.shippingAddress.phone,
      input.shippingAddress.email
    );

    const address = await CustomerRepository.saveAddress(
      customer.id,
      input.shippingAddress
    );

    await OrderRepository.createOrder({
      id: orderId,
      customerId: customer.id,
      addressId: address.id,
      subtotal,
      discountAmount,
      shippingFee,
      totalAmount,
      couponCode: appliedCouponCode,
      paymentMethod: paymentMethodEnum,
      paymentStatus: PaymentStatus.PENDING,
      items: verifiedItems,
    });

    // 8. Record Coupon Redemption & Deduct Inventory
    if (appliedCouponId && discountAmount > 0) {
      await Promise.all([
        CouponRepository.incrementCouponUsage(appliedCouponId),
        CouponRepository.recordRedemption({
          couponId: appliedCouponId,
          customerId: customer.id,
          orderId,
          discountApplied: discountAmount,
        }),
      ]).catch((err) => {
        console.warn("[OrderService] Coupon redemption log error:", err);
      });
    }

    for (const inv of inventories) {
      const qtyNeeded = stockDeductions.get(inv.productId) || 0;
      if (qtyNeeded > 0) {
        await prisma.inventory.update({
          where: { id: inv.id },
          data: { availableStock: Math.max(0, inv.availableStock - qtyNeeded) },
        });
      }
    }

    // 9. Razorpay Order Generation (only when online gateway enabled & configured)
    let razorpayOrder = null;
    if (paymentMethodEnum !== PaymentMethod.COD) {
      razorpayOrder = await PaymentService.createRazorpayOrder({
        amount: totalAmount,
        receipt: orderId,
        notes: {
          orderId,
          customerId: customer.id,
          phone: input.shippingAddress.phone,
        },
      });

      await PaymentRepository.createPayment({
        orderId,
        amount: totalAmount,
        method: paymentMethodEnum,
        razorpayOrderId: razorpayOrder.id,
      });
    }

    return {
      orderId,
      customerId: customer.id,
      subtotal,
      discountAmount,
      shippingFee,
      totalAmount,
      status: "CONFIRMED",
      paymentMethod: input.paymentMethod,
      razorpay: razorpayOrder
        ? {
            orderId: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            keyId: env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
          }
        : null,
    };
  }

  static async getOrderDetails(orderId: string, phoneVerification?: string) {
    try {
      const order = await OrderRepository.getOrderById(orderId);
      if (!order) return null;

      if (phoneVerification !== undefined) {
        const inputDigits = normalizePhoneDigits(phoneVerification);
        const storedCustomerDigits = normalizePhoneDigits(order.customer.phone);
        const storedAddressDigits = normalizePhoneDigits(order.address.phoneNumber);

        const isMatch =
          inputDigits.length >= 4 &&
          (storedCustomerDigits.endsWith(inputDigits) ||
            storedAddressDigits.endsWith(inputDigits));

        if (!isMatch) {
          return null;
        }
      }

      return {
        id: order.id,
        customerId: order.customerId,
        customerName: order.customer.name,
        customerPhone: order.customer.phone,
        shippingAddress: {
          addressLine1: order.address.addressLine1,
          city: order.address.city,
          postalCode: order.address.postalCode,
        },
        subtotal: order.subtotal,
        discountAmount: order.discountAmount,
        shippingFee: order.shippingFee,
        totalAmount: order.totalAmount,
        couponCode: order.couponCode,
        status: order.status,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        items: order.items.map((i) => ({
          id: i.id,
          productId: i.productId,
          productName: i.productName,
          packType: i.packType,
          unitPrice: i.unitPrice,
          quantity: i.quantity,
          totalPrice: i.totalPrice,
        })),
        createdAt: order.createdAt.toISOString(),
      };
    } catch {
      return null;
    }
  }
}
