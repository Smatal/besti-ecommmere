import type { Metadata } from 'next';
import Link from 'next/link';
import { PolicyPage, type PolicySection } from '@/frontend/components/legal/PolicyPage';
import { StoreSettingsService } from '@/backend/services/store-settings.service';
import { LEGAL } from '@/shared/data/legal';

export const metadata: Metadata = {
  title: 'Privacy Policy | Bestie Cares',
  description: 'What personal information Bestie Cares collects, why, who it is shared with, and your rights.',
  alternates: { canonical: '/privacy' },
};

export default async function PrivacyPolicyPage() {
  const { supportEmail, supportPhone } = await StoreSettingsService.getCheckoutConfig();
  const brand = LEGAL.brandName;
  const officerEmail = LEGAL.grievanceOfficerEmail || supportEmail;

  const sections: PolicySection[] = [
    {
      id: 'what-we-collect',
      heading: 'Information we collect',
      body: (
        <>
          <p>We collect only what we need to take and deliver your order:</p>
          <ul>
            <li>
              <strong>Order details you give us at checkout:</strong> your name, mobile number, email address
              (optional), delivery address, city and PIN code.
            </li>
            <li>
              <strong>Order history:</strong> the products you ordered, amounts, coupons used, and the status of
              your order, payment, returns and refunds.
            </li>
            <li>
              <strong>Reviews:</strong> the name, rating and comments you submit when you review a product.
            </li>
            <li>
              <strong>Messages:</strong> what you send us by email or phone when you contact customer care.
            </li>
            <li>
              <strong>Technical data:</strong> our hosting provider keeps standard server logs (such as IP address,
              browser type and pages requested) to run and secure the website.
            </li>
          </ul>
          <p>
            <strong>Payment details.</strong> Online payments are processed by Razorpay, a payment gateway regulated
            by the Reserve Bank of India. Your card number, UPI PIN, net-banking password and similar details are
            entered on Razorpay&rsquo;s secure checkout and are never seen or stored by us. We keep only the
            Razorpay payment reference, the amount, the payment method type and whether the payment succeeded.
          </p>
        </>
      ),
    },
    {
      id: 'how-we-use',
      heading: 'How we use your information',
      body: (
        <ul>
          <li>To process, pack, ship and deliver your order and to collect payment.</li>
          <li>
            To tell you when your order is confirmed, shipped and delivered, by email (if you gave an email
            address), SMS and WhatsApp, with your Order ID and order details.
          </li>
          <li>To let you track your order with your Order ID and mobile number.</li>
          <li>To handle cancellations, returns, refunds and customer-care requests.</li>
          <li>To show your product reviews on the website, after moderation.</li>
          <li>To prevent fraud and misuse, and to keep the website secure.</li>
          <li>To keep accounting and tax records as required by law.</li>
        </ul>
      ),
    },
    {
      id: 'sharing',
      heading: 'Who we share it with',
      body: (
        <>
          <p>
            We do not sell or rent your personal information. We share it only with those who help us run the
            store, and only what each of them needs:
          </p>
          <ul>
            <li>
              <strong>Courier and logistics partners</strong>: your name, phone number and address, to deliver your
              order.
            </li>
            <li>
              <strong>Razorpay</strong>: your name, phone, email and order amount, to process online payments and
              refunds.
            </li>
            <li>
              <strong>Messaging providers</strong>: Resend (email), MSG91 (SMS) and Meta (WhatsApp) receive your
              name, your email address or mobile number, and your order details, only to deliver order messages to
              you.
            </li>
            <li>
              <strong>Technology providers</strong> that host the website, its database and its product content,
              under contracts that require them to protect it.
            </li>
            <li>
              <strong>Authorities</strong>, when the law requires it or to protect our rights, customers or the
              public.
            </li>
          </ul>
          <p>
            Some of these providers may store data on servers outside India. Where they do, we use providers that
            protect it to recognised security standards.
          </p>
        </>
      ),
    },
    {
      id: 'cookies',
      heading: 'Cookies and browser storage',
      body: (
        <>
          <p>
            We save your shopping cart in your own browser (local storage), so it is still there when you come back.
            It stays on your device and you can clear it at any time from your browser settings.
          </p>
          <p>
            We do not use advertising or tracking cookies. Razorpay may set its own cookies inside its payment window
            to secure the payment and prevent fraud.
          </p>
        </>
      ),
    },
    {
      id: 'retention',
      heading: 'How long we keep it',
      body: (
        <p>
          We keep order and payment records for as long as Indian tax and accounting laws require (generally up to
          8 years). Other information is kept only as long as needed for the purpose it was collected for, and is
          then deleted or anonymised.
        </p>
      ),
    },
    {
      id: 'your-rights',
      heading: 'Your rights',
      body: (
        <>
          <p>Under the Digital Personal Data Protection Act, 2023 and other applicable law, you can ask us to:</p>
          <ul>
            <li>tell you what personal information we hold about you;</li>
            <li>correct or update it;</li>
            <li>
              delete it, unless we must keep it by law (for example, invoices for completed orders);
            </li>
            <li>stop using it for a purpose you previously agreed to.</li>
          </ul>
          <p>
            Write to <a href={`mailto:${officerEmail}`}>{officerEmail}</a> from the email or mobile number linked to
            your orders. We respond within 30 days. If you are not satisfied with our response, you may complain to
            the Data Protection Board of India.
          </p>
        </>
      ),
    },
    {
      id: 'security',
      heading: 'Security',
      body: (
        <p>
          The website is served only over an encrypted (HTTPS) connection, access to order data is limited to
          authorised staff with individual logins, and order lookups require both the Order ID and the full mobile
          number, with personal details partly hidden in the result. No method of storage or transmission is
          completely secure, but we work to protect your information and will notify you and the authorities of a
          breach as the law requires.
        </p>
      ),
    },
    {
      id: 'children',
      heading: 'Children',
      body: (
        <p>
          Our website is meant for adults. If you are under 18, please shop with the involvement of a parent or
          guardian. We do not knowingly collect personal information from children.
        </p>
      ),
    },
    {
      id: 'changes',
      heading: 'Changes to this policy',
      body: (
        <p>
          We may update this policy from time to time. The &ldquo;Last updated&rdquo; date above shows when it last
          changed. Significant changes will be highlighted on the website.
        </p>
      ),
    },
  ];

  return (
    <PolicyPage
      eyebrow="Your data"
      title="Privacy Policy"
      intro={
        <p>
          {brand} respects your privacy. This policy explains what personal information we collect when you use this
          website and place an order, why we collect it, who we share it with and the choices you have. By using the
          website you agree to this policy and to our <Link href="/terms">Terms &amp; Conditions</Link>.
        </p>
      }
      sections={sections}
      supportEmail={supportEmail}
      supportPhone={supportPhone}
    />
  );
}
