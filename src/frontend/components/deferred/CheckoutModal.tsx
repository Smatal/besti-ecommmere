'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useCart } from '@/frontend/context/CartContext';
import { useCatalog } from '@/frontend/context/CatalogContext';
import {
  processCheckoutAction,
  verifyOnlinePaymentAction,
  cancelUnpaidOnlineOrderAction,
} from '@/backend/actions/checkout.actions';
import {
  X,
  ShoppingBag,
  Printer,
  CheckCircle2,
  ShieldCheck,
  Banknote,
  AlertCircle,
  Truck,
  CreditCard,
} from 'lucide-react';
import { BrandHeartIcon } from '../common/BrandHeartIcon';

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, handler: (response: unknown) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let razorpayScriptPromise: Promise<boolean> | null = null;

/** Load Razorpay Checkout once, only when a shopper chooses to pay online. */
function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = RAZORPAY_SCRIPT_URL;
      script.async = true;
      script.onload = () => resolve(Boolean(window.Razorpay));
      script.onerror = () => {
        razorpayScriptPromise = null;
        resolve(false);
      };
      document.body.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}

export function CheckoutModal() {
  const { checkoutConfig } = useCatalog();
  const {
    isCheckoutOpen,
    closeCheckout,
    subtotal,
    discountAmount,
    shippingFee,
    finalTotal,
    appliedCoupon,
    cart,
    clearCart,
  } = useCart();

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);
  const [confirmedMethod, setConfirmedMethod] = useState<string>('');
  const [serverTotal, setServerTotal] = useState<number>(finalTotal);
  const [isPaidOnline, setIsPaidOnline] = useState(false);
  const [submittingLabel, setSubmittingLabel] = useState('');
  const [submittingMethod, setSubmittingMethod] = useState<'COD' | 'UPI' | null>(null);

  const handleCloseAll = () => {
    setConfirmedOrderId(null);
    setErrorMessage(null);
    setIsPaidOnline(false);
    closeCheckout();
  };

  useEffect(() => {
    if (!isCheckoutOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        if (confirmedOrderId) {
          handleCloseAll();
        } else {
          closeCheckout();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = origOverflow;
    };
  }, [isCheckoutOpen, confirmedOrderId, isSubmitting, closeCheckout]);

  if (!isCheckoutOpen) return null;

  const validateForm = (): string | null => {
    if (cart.length === 0) return 'Your cart is empty.';
    if (fullName.trim().length < 2) return 'Please enter your full name (minimum 2 characters).';
    const phoneDigits = mobile.replace(/\D/g, '');
    if (phoneDigits.length < 10) return 'Please enter a valid 10-digit mobile number.';
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return 'Please enter a valid email address or leave it blank.';
    }
    if (address.trim().length < 5) return 'Please enter a complete street / house delivery address.';
    if (city.trim().length < 2) return 'Please enter your delivery city.';
    if (!/^\d{6}$/.test(pincode.trim())) return 'Please enter a valid 6-digit Indian PIN code.';
    return null;
  };

  const showConfirmation = (orderId: string, methodName: string, total: number, paidOnline: boolean) => {
    setConfirmedOrderId(orderId);
    setConfirmedMethod(methodName);
    setServerTotal(total);
    setIsPaidOnline(paidOnline);
    clearCart();
  };

  /**
   * Open Razorpay Checkout for an order the server has just created. Resolves
   * once the payment is verified, the shopper closes the window, or it fails.
   */
  const payWithRazorpay = (order: {
    orderId: string;
    totalAmount: number;
    razorpay: { orderId: string; amount: number; currency: string; keyId: string };
  }) =>
    new Promise<void>((resolve) => {
      if (!window.Razorpay) {
        setErrorMessage('The payment window could not load. Please try again.');
        resolve();
        return;
      }
      let finished = false;

      const rzp = new window.Razorpay({
        key: order.razorpay.keyId,
        amount: order.razorpay.amount,
        currency: order.razorpay.currency,
        order_id: order.razorpay.orderId,
        name: 'Bestie Cares',
        description: `Order #${order.orderId}`,
        prefill: {
          name: fullName.trim(),
          email: email.trim() || undefined,
          contact: mobile.replace(/\D/g, '').slice(-10),
        },
        notes: { orderId: order.orderId },
        theme: { color: '#1b1b1b' },
        modal: {
          confirm_close: true,
          ondismiss: async () => {
            if (finished) return;
            finished = true;
            setSubmittingLabel('Cancelling unpaid order...');
            const res = await cancelUnpaidOnlineOrderAction(order.orderId, order.razorpay.orderId).catch(
              () => null
            );
            if (res?.success && res.data?.status === 'PAID') {
              showConfirmation(order.orderId, 'Paid Online (Razorpay)', order.totalAmount, true);
            } else {
              setErrorMessage(
                'Payment was not completed, so no order was placed. Your cart is saved: you can try again.'
              );
            }
            resolve();
          },
        },
        handler: async (response: RazorpaySuccessResponse) => {
          finished = true;
          setSubmittingLabel('Confirming your payment...');
          const res = await verifyOnlinePaymentAction({
            orderId: order.orderId,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          }).catch(() => null);
          if (res?.success) {
            showConfirmation(order.orderId, 'Paid Online (Razorpay)', order.totalAmount, true);
          } else if (!res || res.code === 'PAYMENT_PENDING') {
            // The money may still be on its way; the webhook confirms the order then.
            showConfirmation(order.orderId, 'Online (confirmation pending)', order.totalAmount, false);
          } else {
            setErrorMessage(`${res.error} (Order #${order.orderId}, Payment ${response.razorpay_payment_id})`);
          }
          resolve();
        },
      });
      // A failed attempt keeps Razorpay's window open so the shopper can retry there.
      rzp.open();
    });

  const handleConfirmOrder = async (methodName: string, methodCode: 'COD' | 'UPI') => {
    const validationErr = validateForm();
    if (validationErr) {
      setErrorMessage(validationErr);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setSubmittingMethod(methodCode);
    setSubmittingLabel(methodCode === 'COD' ? 'Confirming Your Order...' : 'Opening secure payment...');

    if (methodCode !== 'COD' && !(await loadRazorpayScript())) {
      setErrorMessage('Could not load the payment gateway. Check your connection, or choose Cash on Delivery.');
      setIsSubmitting(false);
      setSubmittingLabel('');
      setSubmittingMethod(null);
      return;
    }

    const idOnlyPayload = {
      items: cart
        .filter((item) => !item.isBundle)
        .map((item) => ({
          productId: item.id,
          packType: (item.packType || 'single') as 'single' | 'duo',
          quantity: item.quantity,
        })),
      bundles: cart
        .filter((item) => item.isBundle)
        .map((item) => ({ bundleId: item.id, quantity: item.quantity })),
      couponCode: appliedCoupon?.code,
      paymentMethod: methodCode,
      shippingAddress: {
        name: fullName.trim(),
        phone: mobile.trim(),
        email: email.trim() || undefined,
        addressLine1: address.trim(),
        city: city.trim(),
        postalCode: pincode.trim(),
      },
    };

    try {
      const result = await processCheckoutAction(idOnlyPayload);

      if (result.success && result.data) {
        const data = result.data;
        if (data.razorpay) {
          setSubmittingLabel('Waiting for payment...');
          await payWithRazorpay({ orderId: data.orderId, totalAmount: data.totalAmount, razorpay: data.razorpay });
        } else {
          showConfirmation(data.orderId, methodName, data.totalAmount, false);
        }
      } else {
        setErrorMessage(result.error || 'Could not place your order. Please verify details and try again.');
      }
    } catch {
      setErrorMessage('Network error while placing order. Please check your connection and retry.');
    } finally {
      setIsSubmitting(false);
      setSubmittingLabel('');
      setSubmittingMethod(null);
    }
  };

  if (confirmedOrderId) {
    return (
      <div
        className="checkout-modal-overlay"
        id="orderSuccessModal"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            handleCloseAll();
          }
        }}
      >
        <div
          className="pdp-modal-content"
          style={{ maxWidth: '480px', padding: '36px', textAlign: 'center', position: 'relative' }}
        >
          <button className="pdp-close-btn" onClick={handleCloseAll} aria-label="Close">
            <X size={18} strokeWidth={2.4} />
          </button>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: '#dcfce7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#166534',
              }}
            >
              <CheckCircle2 size={36} strokeWidth={2.2} />
            </div>
          </div>
          <h3
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '1.6rem',
              fontWeight: 800,
              color: 'var(--text-primary)',
              marginBottom: '8px',
            }}
          >
            Thank You For Your Order!
          </h3>
          <p
            style={{
              fontSize: '0.88rem',
              color: 'var(--text-muted)',
              lineHeight: 1.5,
              marginBottom: '20px',
            }}
          >
            Your order <strong>#{confirmedOrderId}</strong>{' '}
            {isPaidOnline ? 'is paid and confirmed' : confirmedMethod.startsWith('Online') ? 'is placed' : 'is confirmed'}. Keep your Order ID and
            mobile number (<strong>{mobile}</strong>) handy to track shipment status.
          </p>

          <div
            style={{
              background: 'var(--bg-surface)',
              padding: '16px',
              borderRadius: '8px',
              marginBottom: '20px',
              textAlign: 'left',
              fontSize: '0.85rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Order ID:</span>
              <strong>#{confirmedOrderId}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Payment Method:</span>
              <strong>{confirmedMethod}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Shipping To:</span>
              <strong style={{ textAlign: 'right' }}>
                {city}, {pincode}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>
                {isPaidOnline
                  ? 'Amount Paid:'
                  : confirmedMethod.startsWith('Online')
                    ? 'Order Total:'
                    : 'Total Payable on Delivery:'}
              </span>
              <strong style={{ color: '#166534', fontSize: '1rem' }}>
                ₹{serverTotal.toLocaleString('en-IN')}
              </strong>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <Link
              href={`/track-order?orderId=${encodeURIComponent(confirmedOrderId)}`}
              className="btn btn-primary"
              style={{
                padding: '12px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
              onClick={handleCloseAll}
            >
              <Truck size={17} strokeWidth={2.2} />
              <span>Track Order Status</span>
            </Link>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                className="btn btn-dark"
                style={{
                  flex: 1,
                  padding: '12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
                onClick={handleCloseAll}
              >
                <ShoppingBag size={17} strokeWidth={2.2} />
                <span>Continue Shopping</span>
              </button>
              <button
                className="btn btn-outline"
                style={{
                  padding: '12px 16px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
                onClick={() => window.print()}
              >
                <Printer size={17} strokeWidth={2.2} />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="checkout-modal-overlay"
      id="checkoutSheet"
      onClick={(e) => {
        if (!isSubmitting && e.target === e.currentTarget) {
          closeCheckout();
        }
      }}
    >
      <div className="pdp-modal-content" style={{ maxWidth: '520px', padding: '32px', position: 'relative' }}>
        <button
          className="pdp-close-btn"
          onClick={closeCheckout}
          disabled={isSubmitting}
          aria-label="Close"
          title="Close (Esc)"
        >
          <X size={18} strokeWidth={2.4} />
        </button>

        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
            <BrandHeartIcon size={34} />
          </div>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', fontWeight: 800 }}>
            Bestie Cares Secure Checkout
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Love, Care, Compassion, Trust •{' '}
            {checkoutConfig.razorpayEnabled ? 'UPI, Cards & Cash on Delivery' : 'Cash on Delivery Available'}
          </p>
        </div>

        <div
          style={{
            background: 'var(--bg-surface)',
            padding: '14px',
            borderRadius: '8px',
            marginBottom: '20px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.9rem',
              marginBottom: '4px',
            }}
          >
            <span>Items Total:</span>
            <strong>₹{subtotal.toLocaleString('en-IN')}</strong>
          </div>
          {discountAmount > 0 && appliedCoupon && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.85rem',
                color: '#166534',
                marginBottom: '4px',
              }}
            >
              <span>Coupon Discount ({appliedCoupon.code}):</span>
              <strong>-₹{discountAmount.toLocaleString('en-IN')}</strong>
            </div>
          )}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.85rem',
              marginBottom: '4px',
            }}
          >
            <span>Shipping Fee:</span>
            <strong style={{ color: shippingFee === 0 ? '#166534' : undefined }}>
              {shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}
            </strong>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '1.05rem',
              fontWeight: 800,
              borderTop: '1px solid var(--border-light)',
              paddingTop: '8px',
              marginTop: '6px',
            }}
          >
            <span>Total Payable:</span>
            <span style={{ color: 'var(--ink-soft)' }}>
              ₹{finalTotal.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Shipping Delivery Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
          <input
            type="text"
            placeholder="Full Name *"
            style={{
              padding: '10px 14px',
              border: '1.5px solid var(--border-medium)',
              borderRadius: '6px',
            }}
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            disabled={isSubmitting}
          />
          <input
            type="tel"
            placeholder="10-Digit Mobile Number * (used to verify order tracking)"
            style={{
              padding: '10px 14px',
              border: '1.5px solid var(--border-medium)',
              borderRadius: '6px',
            }}
            required
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            disabled={isSubmitting}
          />
          <input
            type="email"
            placeholder="Email Address (optional, for your order confirmation)"
            style={{
              padding: '10px 14px',
              border: '1.5px solid var(--border-medium)',
              borderRadius: '6px',
            }}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isSubmitting}
          />
          <input
            type="text"
            placeholder="Shipping Address, Street & Flat No. *"
            style={{
              padding: '10px 14px',
              border: '1.5px solid var(--border-medium)',
              borderRadius: '6px',
            }}
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            disabled={isSubmitting}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <input
              type="text"
              placeholder="City *"
              style={{
                padding: '10px 14px',
                border: '1.5px solid var(--border-medium)',
                borderRadius: '6px',
              }}
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              disabled={isSubmitting}
            />
            <input
              type="text"
              placeholder="6-Digit PIN Code *"
              maxLength={6}
              style={{
                padding: '10px 14px',
                border: '1.5px solid var(--border-medium)',
                borderRadius: '6px',
              }}
              required
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              disabled={isSubmitting}
            />
          </div>
        </div>

        {errorMessage && (
          <div
            style={{
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '6px',
              padding: '10px 12px',
              color: '#dc2626',
              fontSize: '0.84rem',
              marginBottom: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Payment Method Selection */}
        <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '10px' }}>
          Payment Method:
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '18px' }}>
          {checkoutConfig.razorpayEnabled && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={isSubmitting}
              style={{
                width: '100%',
                padding: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
              onClick={() => handleConfirmOrder('Paid Online (Razorpay)', 'UPI')}
            >
              <CreditCard size={17} strokeWidth={2.2} />
              <span>
                {submittingMethod === 'UPI'
                  ? submittingLabel || 'Please wait...'
                  : `Pay ₹${finalTotal.toLocaleString('en-IN')} Online — UPI / Card / Netbanking`}
              </span>
            </button>
          )}
          {checkoutConfig.codEnabled && (
            <button
              type="button"
              className={checkoutConfig.razorpayEnabled ? 'btn btn-outline' : 'btn btn-dark'}
              disabled={isSubmitting}
              style={{
                width: '100%',
                padding: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
              onClick={() => handleConfirmOrder('Cash On Delivery (COD)', 'COD')}
            >
              <Banknote size={17} strokeWidth={2.2} />
              <span>
                {submittingMethod === 'COD'
                  ? submittingLabel || 'Confirming Your Order...'
                  : `Confirm Order — ₹${finalTotal.toLocaleString('en-IN')} Cash on Delivery`}
              </span>
            </button>
          )}
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '6px',
              border: '1px dashed var(--border-medium)',
              background: 'var(--bg-surface)',
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
              textAlign: 'center',
            }}
          >
            {checkoutConfig.razorpayEnabled
              ? 'Online payments are processed securely by Razorpay. We never see your card or UPI details.'
              : 'Pay safely via Cash or courier UPI scanner at your doorstep. Prepaid online UPI/Card gateway is launching soon.'}
          </div>
        </div>

        <div
          style={{
            fontSize: '0.75rem',
            color: 'var(--text-muted)',
            textAlign: 'center',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
          }}
        >
          <ShieldCheck size={14} strokeWidth={2} style={{ color: 'var(--ink-soft)' }} />
          <span>Encrypted checkout • Verified doorstep delivery across India</span>
        </div>
      </div>
    </div>
  );
}
