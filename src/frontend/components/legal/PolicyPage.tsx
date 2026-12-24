import React from 'react';
import Link from 'next/link';
import { Header } from '@/frontend/components/critical/Header';
import { Footer } from '@/frontend/components/critical/Footer';
import { LEGAL } from '@/shared/data/legal';

export interface PolicySection {
  id: string;
  heading: string;
  body: React.ReactNode;
}

interface PolicyPageProps {
  eyebrow: string;
  title: string;
  intro: React.ReactNode;
  sections: PolicySection[];
  supportEmail: string;
  supportPhone: string;
}

export const POLICY_LINKS = [
  { href: '/terms', label: 'Terms & Conditions' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/refund-policy', label: 'Refund & Cancellation' },
];

/** The business identity block shown at the end of every policy page. */
export function BusinessDetails({ supportEmail, supportPhone }: { supportEmail: string; supportPhone: string }) {
  const officerName = LEGAL.grievanceOfficerName;
  const officerEmail = LEGAL.grievanceOfficerEmail || supportEmail;
  return (
    <div className="policy-contact">
      <h2>Contact us</h2>
      <dl>
        <dt>Business</dt>
        <dd>{LEGAL.legalEntityName || LEGAL.brandName}</dd>
        {LEGAL.registeredAddress && (
          <>
            <dt>Address</dt>
            <dd>{LEGAL.registeredAddress}</dd>
          </>
        )}
        {LEGAL.gstin && (
          <>
            <dt>GSTIN</dt>
            <dd>{LEGAL.gstin}</dd>
          </>
        )}
        <dt>Email</dt>
        <dd>
          <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
        </dd>
        <dt>Phone</dt>
        <dd>
          <a href={`tel:${supportPhone.replace(/[^\d+]/g, '')}`}>{supportPhone}</a>
        </dd>
        <dt>Grievance Officer</dt>
        <dd>
          {officerName ? `${officerName}, ` : ''}
          <a href={`mailto:${officerEmail}`}>{officerEmail}</a>
        </dd>
      </dl>
    </div>
  );
}

export function PolicyPage({ eyebrow, title, intro, sections, supportEmail, supportPhone }: PolicyPageProps) {
  return (
    <>
      <Header />
      <main className="policy-page">
        <div className="container policy-container">
          <header className="policy-head">
            <span className="section-subhead">{eyebrow}</span>
            <h1 className="section-title">{title}</h1>
            <p className="policy-updated">Last updated: {LEGAL.lastUpdated}</p>
            <div className="policy-intro">{intro}</div>
          </header>

          <nav className="policy-toc" aria-label="On this page">
            <ol>
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>{s.heading}</a>
                </li>
              ))}
            </ol>
          </nav>

          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="policy-section">
              <h2>
                {i + 1}. {s.heading}
              </h2>
              {s.body}
            </section>
          ))}

          <BusinessDetails supportEmail={supportEmail} supportPhone={supportPhone} />

          <nav className="policy-related" aria-label="Other policies">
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
