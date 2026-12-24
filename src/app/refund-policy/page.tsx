import type { Metadata } from 'next';
import Link from 'next/link';
import { PolicyPage, type PolicySection } from '@/frontend/components/legal/PolicyPage';
import { StoreSettingsService } from '@/backend/services/store-settings.service';
import { LEGAL } from '@/shared/data/legal';

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy | Bestie Cares',
  description: 'How to cancel an order, return a product and get a refund at Bestie Cares.',
  alternates: { canonical: '/refund-policy' },
};

export default async function RefundPolicyPage() {
  const { supportEmail, supportPhone } = await StoreSettingsService.getCheckoutConfig();
  const brand = LEGAL.brandName;

  const sections: PolicySection[] = [
    {
      id: 'cancellation',
      heading: 'Cancelling an order',
      body: (
        <>
          <p>
            You can cancel an order at any time <strong>before it is dispatched</strong>. Write to{' '}
            <a href={`mailto:${supportEmail}`}>{supportEmail}</a> or call {supportPhone} with your Order ID (for
            example <code>BC-123456</code>) and the mobile number used at checkout.
          </p>
          <ul>
            <li>Cash on Delivery orders are cancelled at no cost.</li>
            <li>
              Prepaid orders are refunded in full to the original payment method, as described in{' '}
              <a href="#refunds">Refunds</a>.
            </li>
            <li>A coupon used on a cancelled order is made available to use again.</li>
          </ul>
          <p>
            Once an order is dispatched it can no longer be cancelled. You may refuse the parcel at delivery; for a
            prepaid order we refund it once the parcel is returned to us.
          </p>
          <p>
            If you start an online payment but do not complete it, the order is not placed and no money is taken. If
            money is debited for an order that was not placed, it is refunded automatically, or write to us and we
            will refund it.
          </p>
          <p>
            We may cancel an order ourselves if a product is out of stock, a price was shown in error, or we cannot
            deliver to your PIN code. If this happens we tell you and refund any amount paid in full.
          </p>
        </>
      ),
    },
    {
      id: 'returns',
      heading: 'Returns and replacements',
      body: (
        <>
          <p>
            We will replace or refund a product, free of charge, if it arrives <strong>damaged, leaking,
            defective, expired, or is not what you ordered</strong>, or if an item is missing. Please tell us within{' '}
            <strong>{LEGAL.damageReportHours} hours of delivery</strong> and send photos of the product and the
            packaging (an unboxing video helps us resolve it fastest).
          </p>
          <p>
            Because these are personal-care products, we cannot take back products that have been opened or used
            for a change of mind. Products that are <strong>unopened, sealed and in their original packaging</strong>{' '}
            can be returned within <strong>{LEGAL.returnWindowDays} days of delivery</strong>.
          </p>
          <p>
            If a product causes irritation or a reaction, stop using it and contact us. We review each case
            individually. We always recommend a patch test before using a new product.
          </p>
          <p>Free gifts and samples sent with an order cannot be returned or exchanged for money.</p>
        </>
      ),
    },
    {
      id: 'how-to-return',
      heading: 'How to request a return',
      body: (
        <ol>
          <li>
            Write to <a href={`mailto:${supportEmail}`}>{supportEmail}</a> with your Order ID, the product, the
            reason, and photos where relevant.
          </li>
          <li>We reply within 2 business days to approve the request and arrange a pickup, or ask for details.</li>
          <li>
            Once the product reaches us and passes inspection, we send a replacement or issue the refund. Products
            must be returned with all items, accessories and free gifts that came with them.
          </li>
        </ol>
      ),
    },
    {
      id: 'refunds',
      heading: 'Refunds',
      body: (
        <>
          <ul>
            <li>
              <strong>Prepaid orders (UPI, card, net banking, wallet):</strong> refunded to the original payment
              method through our payment partner, Razorpay, within {LEGAL.refundProcessingDays} business days of the
              cancellation or of approving the return. Your bank may take a further 5 to 7 business days to show it.
            </li>
            <li>
              <strong>Cash on Delivery orders:</strong> refunded by UPI or bank transfer to the details you share
              with us, within {LEGAL.refundProcessingDays} business days of approving the return.
            </li>
          </ul>
          <p>
            Shipping fees are refunded when the return is due to our error (damaged, defective, wrong or missing
            items) or when we cancel the order. We let you know by email, message or phone when a refund is issued.
          </p>
        </>
      ),
    },
    {
      id: 'shipping',
      heading: 'Shipping and delivery',
      body: (
        <>
          <p>
            We deliver across India. Orders are usually dispatched within {LEGAL.dispatchWithin} and delivered
            within {LEGAL.deliveryTime}, depending on your location. Delivery times are estimates and can be longer
            for remote areas, during sales and on public holidays.
          </p>
          <p>
            You can follow your order on the <Link href="/track-order">Track your order</Link> page with your Order
            ID and mobile number.
          </p>
        </>
      ),
    },
  ];

  return (
    <PolicyPage
      eyebrow="Customer care"
      title="Refund & Cancellation Policy"
      intro={
        <p>
          We want you to love what you receive from {brand}. This policy explains how to cancel an order, when a
          product can be returned, and how and when refunds are made. It applies to every order placed on this
          website. See also our <Link href="/terms">Terms &amp; Conditions</Link>.
        </p>
      }
      sections={sections}
      supportEmail={supportEmail}
      supportPhone={supportPhone}
    />
  );
}
