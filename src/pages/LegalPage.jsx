import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import { useSiteData } from '../context/SiteDataContext';

export function LegalPage({ type = 'privacy' }) {
  const { settings } = useSiteData();
  const isPrivacy = type === 'privacy';
  const title = isPrivacy ? 'Privacy Policy' : 'Terms and Conditions';

  return (
    <PageTransition>
      <PageMeta title={`${title} — Eagle Group`} description={`${title} for Eagle Group website visitors.`} />
      <section className="bg-navy-900 pb-14 pt-32 text-white">
        <div className="mx-auto max-w-4xl px-6">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-gold-400 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Home
          </Link>
          <h1 className="mt-5 font-display text-4xl font-bold">{title}</h1>
          <p className="mt-2 text-sm text-slate-300">Effective Date: 2026</p>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-4xl space-y-6 px-6 text-sm leading-relaxed text-ink-secondary">
          {isPrivacy ? (
            <>
              <p>
                Eagle Group respects your privacy. This website provides corporate profile
                information for Eagle Enterprises, Eagle Global Facility Solution Pvt. Ltd., and
                Eagle Vision Tech.
              </p>
              <p>
                When you contact us by phone, email, WhatsApp, or through linked company sites,
                any details you share are used solely to respond to your enquiry and provide
                requested business information. We do not sell your personal information to third
                parties.
              </p>
              <p>
                External links (such as eagle-fms.com, eaglevisiontech.in, WhatsApp, and Google
                Maps) operate under their respective privacy policies.
              </p>
            </>
          ) : (
            <>
              <p>
                By accessing the Eagle Group website, you agree to use its content for lawful
                informational and business enquiry purposes.
              </p>
              <p>
                Service descriptions and reference entries are provided for general overview and
                may be updated from time to time without prior notice. Specific commercial terms,
                pricing, and scopes are confirmed in writing through formal quotations and
                agreements.
              </p>
              <p>
                All logos, branding, and content belong to Eagle Group and its respective group
                companies.
              </p>
            </>
          )}
          <div className="rounded-xl border border-line-subtle bg-surface-muted p-5 text-navy-900">
            <p className="font-semibold">Contact Eagle Group</p>
            <p className="mt-1 text-ink-secondary">{settings.address}</p>
            <p className="mt-1">
              <a href={`mailto:${settings.email}`} className="font-semibold text-navy-900 underline">
                {settings.email}
              </a>{' '}
              ·{' '}
              <a href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`} className="font-semibold text-navy-900 underline">
                {settings.phone}
              </a>
            </p>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
