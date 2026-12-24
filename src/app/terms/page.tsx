import type { Metadata } from 'next';
import Link from 'next/link';
import { PolicyPage, type PolicySection } from '@/frontend/components/legal/PolicyPage';
import { StoreSettingsService } from '@/backend/services/store-settings.service';
import { LEGAL } from '@/shared/data/legal';

export const metadata: Metadata = {
  title: 'Terms & Conditions | Bestie Cares',
  description: 'The terms that apply when you use the Bestie Cares website and buy from us.',
  alternates: { canonical: '/terms' },
};

export default async function TermsPage() {
  const { supportEmail, supportPhone, freeShippingThreshold, standardShippingFee } =
    await StoreSettingsService.getCheckoutConfig();
  const brand = LEGAL.brandName;
  const seller = LEGAL.legalEntityName || brand;

  const sections: PolicySection[] = [
    {
      id: 'about',
      heading: 'About these terms',
      body: (
        <>
          <p>
            This website is owned and operated by {seller}
            {LEGAL.registeredAddress ? `, ${LEGAL.registeredAddress}` : ''} (&ldquo;{brand}&rdquo;, &ldquo;we&rdquo;,
            &ldquo;us&rdquo;). These terms apply to your use of the website and to every order you place on it. By
            using the website or placing an order you agree to them, to our{' '}
            <Link href="/privacy">Privacy Policy</Link> and to our{' '}
            <Link href="/refund-policy">Refund &amp; Cancellation Policy</Link>.
          </p>
          <p>
            You must be at least 18 years old, or use the website with the involvement of a parent or guardian, and
            give accurate details when you order.
          </p>
        </>
      ),
    },
    {
      id: 'products',
      heading: 'Products and product information',
      body: (
        <>
          <p>
            We try to describe and picture every product accurately, including its ingredients, size and usage
            directions. Colours and textures may look slightly different on your screen, and packaging may change
            from time to time.
          </p>
          <p>
            Our products are cosmetics, not medicines. Information on this website, including the routine finder
            and concern guides, is general guidance and not medical advice. Always read the label, do a patch test
            before using a new product, and see a dermatologist for any skin or scalp condition. Stop using a
            product if irritation occurs.
          </p>
        </>
      ),
    },
    {
      id: 'pricing',
      heading: 'Prices, offers and coupons',
      body: (
        <>
          <p>
            All prices are in Indian Rupees (₹) and include applicable taxes. Prices and offers can change at any
            time, but the price that applies to your order is the one shown at checkout when you place it.
          </p>
          <p>
            Coupons and offers are subject to their stated conditions (such as minimum order value, eligible
            products, expiry and number of uses), cannot be exchanged for cash and cannot be combined unless stated.
            We may withdraw an offer or coupon that is being misused.
          </p>
          <p>
            If a product is listed at an obviously wrong price because of an error, we may cancel the order and
            refund any amount paid, even after confirming it.
          </p>
        </>
      ),
    },
    {
      id: 'orders',
      heading: 'Orders',
      body: (
        <>
          <p>
            Placing an order is an offer to buy. We accept it when we confirm the order: immediately for Cash on
            Delivery orders, and once payment succeeds for online orders. We may decline or cancel an order, for
            example if a product is out of stock, we cannot deliver to your address, or we suspect fraud. If we do,
            we refund any amount paid in full.
          </p>
          <p>We may limit the quantity of a product that can be bought in one order.</p>
        </>
      ),
    },
    {
      id: 'payment',
      heading: 'Payment',
      body: (
        <>
          <p>
            You can pay online by UPI, debit or credit card, net banking or wallet, when available, or by Cash on
            Delivery where offered. Online payments are processed securely by Razorpay; we never see or store your
            card or UPI details.
          </p>
          <p>
            For Cash on Delivery, please keep the exact order amount ready. Repeatedly refusing Cash on Delivery
            orders may lead to Cash on Delivery being unavailable for your future orders.
          </p>
        </>
      ),
    },
    {
      id: 'delivery',
      heading: 'Shipping and delivery',
      body: (
        <>
          <p>
            We deliver to addresses in India. Delivery is free on orders of ₹{freeShippingThreshold} or more; a
            shipping fee of ₹{standardShippingFee} applies below that, and is shown before you pay. Orders are usually
            dispatched within {LEGAL.dispatchWithin} and delivered within {LEGAL.deliveryTime}. Delivery dates are
            estimates and not guaranteed.
          </p>
          <p>
            Please check the parcel at delivery. Ownership and responsibility for the products pass to you on
            delivery.
          </p>
        </>
      ),
    },
    {
      id: 'returns',
      heading: 'Cancellations, returns and refunds',
      body: (
        <p>
          Cancellations, returns, replacements and refunds are covered by our{' '}
          <Link href="/refund-policy">Refund &amp; Cancellation Policy</Link>, which forms part of these terms.
        </p>
      ),
    },
    {
      id: 'reviews',
      heading: 'Reviews',
      body: (
        <p>
          Reviews must be honest, about your own experience, and must not contain offensive, unlawful or promotional
          content or other people&rsquo;s personal information. We moderate reviews before they appear and may
          decline or remove any that break these rules. By submitting a review you allow us to display it on the
          website.
        </p>
      ),
    },
    {
      id: 'ip',
      heading: 'Intellectual property',
      body: (
        <p>
          The {brand} name, logo, product names, photos, videos, text and design of this website belong to us or our
          licensors. You may not copy, reproduce or use them for commercial purposes without our written permission.
        </p>
      ),
    },
    {
      id: 'use',
      heading: 'Using the website',
      body: (
        <p>
          Do not misuse the website: do not attempt to access other people&rsquo;s orders or our systems without
          permission, interfere with how it works, place fraudulent orders, or use automated tools to collect its
          content. We may suspend access or cancel orders connected with misuse.
        </p>
      ),
    },
    {
      id: 'liability',
      heading: 'Limitation of liability',
      body: (
        <p>
          To the extent the law allows, our total liability for any order is limited to the amount you paid for
          it, and we are not liable for indirect or consequential loss. We are not responsible for delays or
          failures caused by events outside our reasonable control, such as natural disasters, strikes or courier
          disruptions. Nothing in these terms limits your rights under the Consumer Protection Act, 2019.
        </p>
      ),
    },
    {
      id: 'law',
      heading: 'Governing law and disputes',
      body: (
        <p>
          These terms are governed by the laws of India.{' '}
          {LEGAL.jurisdictionCity
            ? `Courts in ${LEGAL.jurisdictionCity} have jurisdiction over any dispute, subject to your rights as a consumer.`
            : 'Any dispute is subject to the jurisdiction of the competent courts in India, subject to your rights as a consumer.'}{' '}
          Please contact us or our Grievance Officer first; we acknowledge complaints within 48 hours and aim to
          resolve them within one month.
        </p>
      ),
    },
    {
      id: 'changes',
      heading: 'Changes to these terms',
      body: (
        <p>
          We may update these terms from time to time. The version shown when you place an order applies to that
          order. The &ldquo;Last updated&rdquo; date above shows when they last changed.
        </p>
      ),
    },
  ];

  return (
    <PolicyPage
      eyebrow="The fine print"
      title="Terms & Conditions"
      intro={
        <p>
          Please read these terms before you shop with {brand}. They explain how orders, payment, delivery and use of
          this website work.
        </p>
      }
      sections={sections}
      supportEmail={supportEmail}
      supportPhone={supportPhone}
    />
  );
}
