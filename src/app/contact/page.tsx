import type { Metadata } from 'next';
import Link from 'next/link';
import { Header } from '@/frontend/components/critical/Header';
import { Footer } from '@/frontend/components/critical/Footer';
import { POLICY_LINKS } from '@/frontend/components/legal/PolicyPage';
import { StoreSettingsService } from '@/backend/services/store-settings.service';
import { LEGAL } from '@/shared/data/legal';

export const metadata: Metadata = {
  title: 'Contact Us | Bestie Cares',
  description: 'Get in touch with Bestie Cares for help with an order, a product or a return.',
  alternates: { canonical: '/contact' },
};

/** The number the store is seeded with; never shown to shoppers as a real helpline. */
const PLACEHOLDER_PHONE_DIGITS = '919876543210';

export default async function ContactPage() {
  const { supportEmail, supportPhone } = await StoreSettingsService.getCheckoutConfig();
  const phoneDigits = supportPhone.replace(/\D/g, '');
  const hasPhone = phoneDigits.length >= 10 && phoneDigits !== PLACEHOLDER_PHONE_DIGITS;
  // wa.me needs the country code; a bare 10-digit number is an Indian mobile.
  const whatsappNumber = phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits;

  return (
    <>
      <Header />
      <main className="policy-page">
        <div className="container policy-container">
          <header className="policy-head">
            <span className="section-subhead">We are here to help</span>
            <h1 className="section-title">Contact us</h1>
            <div className="policy-intro">
              <p>
                Questions about an order, a product or a return? Write to us and the {LEGAL.brandName} team will get
                back to you. Please include your order ID if you have one.
              </p>
            </div>
          </header>

          <div className="contact-grid">
            <div className="contact-card">
              <h2>Email</h2>
              <p>For orders, returns and product questions.</p>
              <a className="contact-value" href={`mailto:${supportEmail}`}>
                {supportEmail}
              </a>
            </div>

            {hasPhone && (
              <div className="contact-card">
                <h2>Phone</h2>
                <p>Call our support helpline.</p>
                <a className="contact-value" href={`tel:${supportPhone.replace(/[^\d+]/g, '')}`}>
                  {supportPhone}
                </a>
              </div>
            )}

            {hasPhone && (
              <div className="contact-card">
                <h2>WhatsApp</h2>
                <p>Message us on the same number.</p>
                <a
                  className="contact-value"
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Chat on WhatsApp
                </a>
              </div>
            )}

            <div className="contact-card">
              <h2>Track an order</h2>
              <p>See where your parcel is with your order ID and phone number.</p>
              <Link className="contact-value" href="/track-order">
                Track your order
              </Link>
            </div>
          </div>

          {LEGAL.registeredAddress && (
            <p>
              <strong>{LEGAL.legalEntityName || LEGAL.brandName}</strong>
              <br />
              {LEGAL.registeredAddress}
            </p>
          )}

          <nav className="policy-related" aria-label="Policies">
            {POLICY_LINKS.map((l) => (
              <Link key={l.href} href={l.href}>
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </main>
      <Footer />
    </>
  );
}
