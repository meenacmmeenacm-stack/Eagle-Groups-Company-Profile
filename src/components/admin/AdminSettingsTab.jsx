import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import {
  buildGoogleMapsDirectionsUrl,
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppHref,
} from '../../lib/contactUtils';
import { UnsavedBanner } from './UnsavedBanner';

export function AdminSettingsTab({ settings, onSaveSettings }) {
  const toForm = (s) => ({
    site_name: s.site_name || 'Eagle Groups',
    logo_url: s.logo_url || '/eagle-crest.png',
    address: s.address || '',
    email: s.email || '',
    phone: s.phone || '',
    whatsapp_number: s.whatsappNumber || s.whatsapp_number || '',
    hours: s.hours || '',
    facebook_url: s.facebook_url || '',
    instagram_url: s.instagram_url || '',
    linkedin_url: s.linkedin_url || '',
    youtube_url: s.youtube_url || '',
    footer_summary:
      s.footer_summary ||
      'A diversified business group bringing dependable execution across supplies & trading, facility management, and technology.',
    copyright_text: s.copyright_text || '© [Year] Eagle Groups. All rights reserved.',
    header_note: s.header_note || '',
  });

  const [form, setForm] = useState(() => toForm(settings));
  const [initialJson, setInitialJson] = useState(() => JSON.stringify(toForm(settings)));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const next = toForm(settings);
    setForm(next);
    setInitialJson(JSON.stringify(next));
  }, [settings]);

  const isDirty = JSON.stringify(form) !== initialJson;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({
        ...form,
        whatsapp_number:
          form.whatsapp_number.replace(/\D/g, '') || form.phone.replace(/\D/g, ''),
      });
      setInitialJson(JSON.stringify(form));
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-500/35';

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-line-subtle bg-white p-6 shadow-sm lg:col-span-8"
      >
        <div>
          <h2 className="font-display text-lg font-bold text-navy-900">Website Settings</h2>
          <p className="mt-1 text-xs text-ink-secondary">
            Updates branding, contact details, social links, footer, and copyright across the website.
          </p>
        </div>

        <UnsavedBanner dirty={isDirty} message="You have unsaved website settings." />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-navy-900">Website Name</label>
            <input type="text" required value={form.site_name} onChange={(e) => setForm({ ...form, site_name: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-navy-900">Logo URL</label>
            <input type="text" value={form.logo_url} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} className={inputClass} />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-navy-900">Office Address</label>
          <textarea rows={3} required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputClass} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-navy-900">Contact Email</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-navy-900">Phone Number</label>
            <input type="tel" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-navy-900">WhatsApp Digits</label>
            <input type="text" value={form.whatsapp_number} onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })} placeholder="919538998799" className={inputClass} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-navy-900">Business Hours</label>
            <input type="text" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} className={inputClass} />
          </div>
        </div>

        <div className="border-t border-line-subtle pt-4">
          <h3 className="font-display text-sm font-bold text-navy-900">Social Media Links</h3>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input type="url" placeholder="Facebook URL" value={form.facebook_url} onChange={(e) => setForm({ ...form, facebook_url: e.target.value })} className={inputClass} />
            <input type="url" placeholder="Instagram URL" value={form.instagram_url} onChange={(e) => setForm({ ...form, instagram_url: e.target.value })} className={inputClass} />
            <input type="url" placeholder="LinkedIn URL" value={form.linkedin_url} onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })} className={inputClass} />
            <input type="url" placeholder="YouTube URL" value={form.youtube_url} onChange={(e) => setForm({ ...form, youtube_url: e.target.value })} className={inputClass} />
          </div>
        </div>

        <div className="border-t border-line-subtle pt-4 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-navy-900">Footer Summary</label>
            <textarea rows={2} value={form.footer_summary} onChange={(e) => setForm({ ...form, footer_summary: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-navy-900">Copyright Text</label>
            <input type="text" value={form.copyright_text} onChange={(e) => setForm({ ...form, copyright_text: e.target.value })} className={inputClass} />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-md bg-navy-900 px-6 py-3 text-sm font-semibold text-white hover:bg-gold-500 hover:text-navy-950 disabled:opacity-60"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? 'Saving…' : 'Save Website Settings'}
        </button>
      </form>

      <aside className="space-y-4 rounded-2xl border border-line-subtle bg-white p-6 shadow-sm lg:col-span-4">
        <h3 className="font-display text-base font-bold text-navy-900">Live Link Previews</h3>
        <div className="space-y-3 text-xs">
          <div>
            <p className="font-semibold text-ink-secondary">Phone</p>
            <a href={buildTelHref(form.phone)} className="break-all font-mono text-navy-900 underline">{buildTelHref(form.phone)}</a>
          </div>
          <div>
            <p className="font-semibold text-ink-secondary">Email</p>
            <a href={buildMailtoHref(form.email)} className="break-all font-mono text-navy-900 underline">{buildMailtoHref(form.email)}</a>
          </div>
          <div>
            <p className="font-semibold text-ink-secondary">WhatsApp</p>
            <a href={buildWhatsAppHref(form.whatsapp_number || form.phone)} target="_blank" rel="noopener noreferrer" className="break-all font-mono text-navy-900 underline">{buildWhatsAppHref(form.whatsapp_number || form.phone)}</a>
          </div>
          <div>
            <p className="font-semibold text-ink-secondary">Google Maps</p>
            <a href={buildGoogleMapsDirectionsUrl(form.address)} target="_blank" rel="noopener noreferrer" className="font-mono text-navy-900 underline">Open Directions</a>
          </div>
        </div>
      </aside>
    </div>
  );
}
