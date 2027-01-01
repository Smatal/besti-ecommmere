import { SanityCatalogService } from "@/backend/services/sanity.service";
import { CheckoutRequestInput } from "@/shared/schemas/checkout.schema";
import { CreateOrderItemData } from "@/backend/repositories/order.repository";
import { OrderRepository } from "@/backend/repositories/order.repository";
import { PaymentRepository } from "@/backend/repositories/payment.repository";
import { CouponService } from "@/backend/services/coupon.service";
import { PaymentService } from "@/backend/services/payment.service";
import { StoreSettingsService } from "@/backend/services/store-settings.service";
import { OfferService } from "@/backend/services/offer.service";
import { getEarnedGifts } from "@/shared/data/milestones";
import { prisma } from "@/backend/db/client";
import { OrderStatus, PaymentMethod, PaymentStatus, Prisma } from "@prisma/client";
import { env } from "@/backend/env";

/** An error whose message is safe to show to the shopper. */
export class CheckoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CheckoutError";
  }
}

const SINGLE_PACK_LABEL = "Single Unit";
/** Saved on order lines. Orders placed before 31 Dec 2026 carry "Pack of 2 (Duo Deal)". */
const DUO_PACK_LABEL = "Pack of 2";
const MAX_ORDER_ID_ATTEMPTS = 5;

function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}

/** Last 10 digits: an Indian mobile number without +91 / leading 0. */
function lastTenDigits(phone: string): string {
  return normalizePhoneDigits(phone).slice(-10);
}

function maskPhone(phone: string): string {
  const digits = normalizePhoneDigits(phone);
  return digits.length <= 4 ? digits : `${"•".repeat(digits.length - 4)}${digits.slice(-4)}`;
}

function maskAddressLine(line: string): string {
  const trimmed = line.trim();
  return trimmed.length <= 4 ? trimmed : `${trimmed.slice(0, 4)}${"•".repeat(Math.min(8, trimmed.length - 4))}`;
}

function generateOrderId(): string {
  return `BC-${Math.floor(100000 + Math.random() * 900000)}`;
}

function isOrderIdCollision(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
    return false;
  }
  const target = (error.meta as { target?: unknown } | undefined)?.target;
  const fields = Array.isArray(target) ? target.map(String) : [String(target ?? "")];
  // The order's primary key is the only unique field written by order.create.
  return fields.some((f) => f === "id" || f.includes("orders_pkey"));
}

export interface PricedCart {
  verifiedItems: CreateOrderItemData[];
  /** productId -> number of physical units to take from stock */
  stockDeductions: Map<string, number>;
  /** productId/bundleId -> display name, for messages */
  names: Map<string, string>;
  subtotal: number;
}

export class OrderService {
  /**
   * Price a cart strictly from IDs, using the live catalog. Shared by checkout
   * and coupon validation so both always agree on the subtotal.
   */
  static async priceCart(
    input: Pick<CheckoutRequestInput, "items" | "bundles" | "bundleId">
  ): Promise<PricedCart> {
    const verifiedItems: CreateOrderItemData[] = [];
    const stockDeductions = new Map<string, number>();
    const names = new Map<string, string>();
    let subtotal = 0;

    // No-code offers are part of the price, exactly as the store shows it.
    const offers = await OfferService.getLiveOffers();

    const addStock = (productId: string, units: number) =>
      stockDeductions.set(productId, (stockDeductions.get(productId) || 0) + units);

    for (const item of input.items) {
      const found = await SanityCatalogService.getProductById(item.productId);
      const product = found && OfferService.applyToProduct(found, offers);
      if (!product) {
        throw new CheckoutError(
          "One of the products in your cart is no longer available. Please remove it and try again."
        );
      }

      const isDuo = item.packType === "duo";
      const unitPrice = isDuo ? product.duoPrice : product.singlePrice;
      const totalPrice = unitPrice * item.quantity;
      subtotal += totalPrice;
      addStock(product.id, item.quantity * (isDuo ? 2 : 1));
      names.set(product.id, product.name);

      verifiedItems.push({
        productId: product.id,
        productName: product.name,
        packType: isDuo ? DUO_PACK_LABEL : SINGLE_PACK_LABEL,
        unitPrice,
        quantity: item.quantity,
        totalPrice,
      });
    }

    // Every bundle line with its own quantity. The legacy single `bundleId`
    // field is treated as one bundle of quantity 1.
    const bundleLines = [...(input.bundles ?? [])];
    if (input.bundleId && !bundleLines.some((b) => b.bundleId === input.bundleId)) {
      bundleLines.push({ bundleId: input.bundleId, quantity: 1 });
    }

    if (bundleLines.length > 0) {
      const bundles = await OfferService.applyToBundles(await SanityCatalogService.getBundles(), offers);
      for (const line of bundleLines) {
        const bundle = bundles.find((b) => b.id === line.bundleId);
        if (!bundle) {
          throw new CheckoutError(
            "One of the kits in your cart is no longer available. Please remove it and try again."
          );
        }
        const totalPrice = bundle.price * line.quantity;
        subtotal += totalPrice;
        bundle.items.forEach((productId) => addStock(productId, line.quantity));
        names.set(bundle.id, bundle.title);

        verifiedItems.push({
          productId: bundle.id,
          productName: bundle.title,
          packType: bundle.freebie ? `Curated Kit + ${bundle.freebie}` : "Curated Kit",
          unitPrice: bundle.price,
          quantity: line.quantity,
          totalPrice,
        });
      }
    }

    return { verifiedItems, stockDeductions, names, subtotal };
  }

  /**
   * Process a checkout request strictly using IDs.
   * Calculates all prices, totals, shipping, and discounts server-side and
   * writes the order, stock and coupon usage in a single transaction.
   */
  static async processCheckout(input: CheckoutRequestInput) {
    try {
      return await this.processCheckoutUnsafe(input);
    } catch (error) {
      if (error instanceof CheckoutError) throw error;
      console.error("[OrderService.processCheckout] Unexpected error:", error);
      throw new CheckoutError("We could not place your order right now. Please try again.");
    }
  }

  private static async processCheckoutUnsafe(input: CheckoutRequestInput) {
    const checkoutConfig = await StoreSettingsService.getCheckoutConfig();
    const paymentMethodEnum = input.paymentMethod as PaymentMethod;
    const isOnlinePayment = paymentMethodEnum !== PaymentMethod.COD;

    if (!isOnlinePayment && !checkoutConfig.codEnabled) {
      throw new CheckoutError("Cash on Delivery (COD) is currently disabled.");
    }
    if (isOnlinePayment && (!checkoutConfig.razorpayEnabled || !PaymentService.isConfigured())) {
      throw new CheckoutError(
        "Online payment gateway is currently disabled. Please complete your order via Cash on Delivery (COD)."
      );
    }

    // 1. Price everything from the live catalog.
    const { verifiedItems, stockDeductions, names, subtotal } = await this.priceCart(input);
    if (verifiedItems.length === 0) {
      throw new CheckoutError("Cannot checkout with an empty cart.");
    }

    // 2. Coupon: an invalid coupon is an error, never silently dropped, so the
    //    shopper never pays a different total than the one they saw.
    let discountAmount = 0;
    let appliedCouponId: string | undefined;
    let appliedCouponCode: string | undefined;
    if (input.couponCode) {
      const couponResult = await CouponService.validateAndCalculateDiscount(input.couponCode, subtotal, verifiedItems);
      if (!couponResult.valid) {
        throw new CheckoutError(
          `${couponResult.message} Please remove the coupon to see your updated total.`
        );
      }
      discountAmount = couponResult.discountAmount;
      appliedCouponId = couponResult.couponId;
      appliedCouponCode = couponResult.code;
    }

    // 3. Shipping, synced with Store Settings.
    const shippingFee =
      subtotal >= checkoutConfig.freeShippingThreshold ? 0 : checkoutConfig.standardShippingFee;
    const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

    const gifts = getEarnedGifts(subtotal);
    const notes = gifts.length > 0 ? `Free gifts to include: ${gifts.join(", ")}` : undefined;

    const address = input.shippingAddress;
    const cleanPhone = address.phone.replace(/\s+/g, "");
    const email = address.email || undefined;

    // 4. Persist atomically. Retry with a new order ID if one collides.
    let orderId = "";
    let customerId = "";
    for (let attempt = 1; ; attempt++) {
      orderId = generateOrderId();
      try {
        customerId = await prisma.$transaction(
          async (tx) => {
            // 4a. Take stock atomically: the decrement only happens while enough
            //     units remain, so simultaneous orders can never oversell.
            for (const [productId, qty] of stockDeductions) {
              const taken = await tx.inventory.updateMany({
                where: { productId, availableStock: { gte: qty } },
                data: { availableStock: { decrement: qty } },
              });
              if (taken.count === 0) {
                const inv = await tx.inventory.findUnique({ where: { productId } });
                if (inv) {
                  const name = names.get(productId) || productId;
                  throw new CheckoutError(
                    inv.availableStock <= 0
                      ? `${name} is currently out of stock.`
                      : `Only ${inv.availableStock} unit(s) of ${name} are available.`
                  );
                }
                // No inventory row: the product's stock is not tracked.
              }
            }

            // 4b. Coupon usage, atomically capped at maxUses.
            if (appliedCouponId && discountAmount > 0) {
              const used = await tx.coupon.updateMany({
                where: {
                  id: appliedCouponId,
                  isActive: true,
                  OR: [{ maxUses: null }, { currentUses: { lt: prisma.coupon.fields.maxUses } }],
                },
                data: { currentUses: { increment: 1 } },
              });
              if (used.count === 0) {
                throw new CheckoutError(
                  `Coupon ${appliedCouponCode} is no longer available. Please remove it to see your updated total.`
                );
              }
            }

            // 4c. Customer & address.
            const existing = await tx.customer.findUnique({ where: { phone: cleanPhone } });
            const customer = existing
              ? email && !existing.email
                ? await tx.customer.update({ where: { id: existing.id }, data: { email } })
                : existing
              : await tx.customer.create({
                  data: { name: address.name, phone: cleanPhone, email, isGuest: true },
                });

            const savedAddress = await tx.address.create({
              data: {
                customerId: customer.id,
                recipientName: address.name,
                phoneNumber: cleanPhone,
                addressLine1: address.addressLine1,
                addressLine2: address.addressLine2,
                city: address.city,
                state: address.state,
                postalCode: address.postalCode,
              },
            });

            // 4d. The order. COD is confirmed at once; online orders wait for payment.
            await tx.order.create({
              data: {
                id: orderId,
                customerId: customer.id,
                addressId: savedAddress.id,
                subtotal,
                discountAmount,
                shippingFee,
                totalAmount,
                couponCode: appliedCouponCode,
                paymentMethod: paymentMethodEnum,
                paymentStatus: PaymentStatus.PENDING,
                status: isOnlinePayment ? OrderStatus.PENDING : OrderStatus.CONFIRMED,
                notes,
                items: { create: verifiedItems },
              },
            });

            if (appliedCouponId && discountAmount > 0) {
              await tx.couponRedemption.create({
                data: {
                  couponId: appliedCouponId,
                  customerId: customer.id,
                  orderId,
                  discountApplied: discountAmount,
                },
              });
            }

            return customer.id;
          },
          { timeout: 20000, maxWait: 10000 }
        );
        break;
      } catch (error) {
        if (isOrderIdCollision(error) && attempt < MAX_ORDER_ID_ATTEMPTS) continue;
        throw error;
      }
    }

    // 5. Razorpay order (only when the online gateway is enabled & configured).
    //    If it cannot be created, cancel the order so stock and coupon return.
    let razorpayOrder: { id: string; amount: number; currency: string } | null = null;
    if (isOnlinePayment) {
      try {
        razorpayOrder = await PaymentService.createRazorpayOrder({
          amount: totalAmount,
          receipt: orderId,
          notes: { orderId, customerId, phone: cleanPhone },
        });
        await PaymentRepository.createPayment({
          orderId,
          amount: totalAmount,
          method: paymentMethodEnum,
          razorpayOrderId: razorpayOrder.id,
        });
      } catch (error) {
        console.error("[OrderService] Razorpay order creation failed:", error);
        await this.cancelOrder(orderId).catch((e) =>
          console.error("[OrderService] Failed to roll back order", orderId, e)
        );
        throw new CheckoutError(
          "We could not start the online payment. Please try again or choose Cash on Delivery."
        );
      }
    }

    return {
      orderId,
      customerId,
      subtotal,
      discountAmount,
      shippingFee,
      totalAmount,
      gifts,
      status: isOnlinePayment ? "PENDING" : "CONFIRMED",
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

  /**
   * Units of each product held by an order's items. Bundles are expanded with
   * the current catalog (the same source used when the order was placed).
   */
  static async getOrderStockUnits(
    items: { productId: string; packType: string; quantity: number }[]
  ): Promise<Map<string, number>> {
    const units = new Map<string, number>();
    const add = (productId: string, qty: number) =>
      units.set(productId, (units.get(productId) || 0) + qty);

    const hasBundle = items.some((i) => i.packType.startsWith("Curated Kit"));
    const bundles = hasBundle ? await SanityCatalogService.getBundles() : [];

    for (const item of items) {
      const bundle = bundles.find((b) => b.id === item.productId);
      if (bundle) {
        bundle.items.forEach((productId) => add(productId, item.quantity));
      } else if (item.packType.startsWith(DUO_PACK_LABEL)) {
        add(item.productId, item.quantity * 2);
      } else {
        add(item.productId, item.quantity);
      }
    }
    return units;
  }

  /**
   * Move an order to CANCELLED and give back what it held: stock units and
   * its coupon use. Guarded on the order's current status so it runs once.
   */
  static async cancelOrder(
    orderId: string,
    options: { expectedStatus?: OrderStatus } = {}
  ) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, couponRedemption: true },
    });
    if (!order) throw new Error("Order not found");
    if (order.status === OrderStatus.CANCELLED) return order;

    const units = await this.getOrderStockUnits(order.items);

    return prisma.$transaction(
      async (tx) => {
        const moved = await tx.order.updateMany({
          where: { id: orderId, status: options.expectedStatus ?? order.status },
          data: { status: OrderStatus.CANCELLED },
        });
        if (moved.count === 0) {
          throw new Error("Order status changed meanwhile. Reload and try again.");
        }

        for (const [productId, qty] of units) {
          await tx.inventory.updateMany({
            where: { productId },
            data: { availableStock: { increment: qty } },
          });
        }

        if (order.couponRedemption) {
          await tx.couponRedemption.delete({ where: { id: order.couponRedemption.id } });
          await tx.coupon.updateMany({
            where: { id: order.couponRedemption.couponId, currentUses: { gt: 0 } },
            data: { currentUses: { decrement: 1 } },
          });
        }

        return tx.order.findUniqueOrThrow({ where: { id: orderId } });
      },
      { timeout: 20000, maxWait: 10000 }
    );
  }

  /**
   * The shopper left the Razorpay window without paying. Razorpay is asked
   * first: if a payment did go through, the order is confirmed instead.
   * Otherwise the waiting order is cancelled, which returns its stock and
   * coupon use. The shopper's cart is kept, so they can simply try again.
   *
   * The caller must present the Razorpay order ID, which only the browser that
   * started this checkout received.
   */
  static async cancelUnpaidOnlineOrder(
    orderId: string,
    razorpayOrderId: string
  ): Promise<"PAID" | "CANCELLED"> {
    const payment = await prisma.payment.findUnique({ where: { razorpayOrderId } });
    if (!payment || payment.orderId !== orderId) {
      throw new CheckoutError("We could not find this payment.");
    }
    if (payment.status === PaymentStatus.PAID) return "PAID";

    const settled = await PaymentService.settleFromRazorpay(razorpayOrderId);
    if (settled.paid) return "PAID";

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (order?.status === OrderStatus.PENDING) {
      await this.cancelOrder(orderId, { expectedStatus: OrderStatus.PENDING });
    }
    return "CANCELLED";
  }

  /**
   * Online orders whose shopper closed the tab mid-payment still hold stock
   * and a coupon use. Cancel those that are old enough and that Razorpay
   * shows no payment for. Small batches, so it can run after any checkout.
   */
  static async releaseAbandonedOnlineOrders(olderThanMinutes = 30, limit = 5) {
    if (!PaymentService.isConfigured()) return;
    const cutoff = new Date(Date.now() - olderThanMinutes * 60_000);
    const stale = await prisma.order.findMany({
      where: {
        status: OrderStatus.PENDING,
        paymentMethod: { not: PaymentMethod.COD },
        paymentStatus: { not: PaymentStatus.PAID },
        createdAt: { lt: cutoff },
      },
      include: { payment: true },
      orderBy: { createdAt: "asc" },
      take: limit,
    });

    for (const order of stale) {
      try {
        const rzpOrderId = order.payment?.razorpayOrderId;
        if (rzpOrderId) {
          const settled = await PaymentService.settleFromRazorpay(rzpOrderId);
          if (settled.paid) continue;
        }
        await this.cancelOrder(order.id, { expectedStatus: OrderStatus.PENDING });
      } catch (error) {
        console.error("[OrderService] Could not release abandoned order", order.id, error);
      }
    }
  }

  /**
   * Look up an order for the shopper. Requires the full mobile number used at
   * checkout, and masks personal details in the response.
   */
  static async getOrderDetails(orderId: string, phoneVerification: string) {
    try {
      const inputDigits = lastTenDigits(phoneVerification);
      if (inputDigits.length < 10) return null;

      const order = await OrderRepository.getOrderById(orderId);
      if (!order) return null;

      const isMatch =
        lastTenDigits(order.customer.phone) === inputDigits ||
        lastTenDigits(order.address.phoneNumber) === inputDigits;
      if (!isMatch) return null;

      return {
        id: order.id,
        customerName: order.customer.name,
        customerPhone: maskPhone(order.customer.phone),
        shippingAddress: {
          addressLine1: maskAddressLine(order.address.addressLine1),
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
        courierName: order.courierName,
        trackingNumber: order.trackingNumber,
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
