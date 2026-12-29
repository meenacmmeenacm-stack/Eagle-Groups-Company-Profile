import { useEffect, useState } from 'react';
import { ExternalLink, Eye, EyeOff, Save } from 'lucide-react';
import { validateWebsiteUrl } from '../../lib/contactUtils';
import { UnsavedBanner } from './UnsavedBanner';

export function AdminCompaniesTab({ companies, onSaveCompany }) {
  const [selectedSlug, setSelectedSlug] = useState(companies[0]?.slug || 'eagle-enterprises');
  const activeCompany = companies.find((c) => c.slug === selectedSlug) || companies[0];
  const [form, setForm] = useState(activeCompany || {});
  const [initialJson, setInitialJson] = useState(JSON.stringify(activeCompany || {}));
  const [urlError, setUrlError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const next = companies.find((c) => c.slug === selectedSlug) || companies[0];
    if (next) {
      setForm({ ...next });
      setInitialJson(JSON.stringify(next));
      setUrlError('');
    }
  }, [selectedSlug, companies]);

  const isDirty = JSON.stringify(form) !== initialJson;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name?.trim()) return;

    const urlCheck = validateWebsiteUrl(form.external_url || '');
    if (!urlCheck.valid) {
      setUrlError(urlCheck.error);
      return;
    }
    setUrlError('');

    const payload = {
      slug: form.slug,
      name: form.name.trim(),
      logo_url: form.logo_url?.trim() || '',
      card_image_url: form.card_image_url?.trim() || '',
      hero_tagline: form.hero_tagline?.trim() || '',
      one_line_description: form.one_line_description?.trim() || '',
      description: form.description?.trim() || '',
      services_summary: form.services_summary?.trim() || '',
      contact_email: form.contact_email?.trim() || '',
      contact_phone: form.contact_phone?.trim() || '',
      external_url: urlCheck.url,
      is_published: form.is_published !== false,
      sort_order: Number(form.sort_order) || 1,
    };

    setSaving(true);
    try {
      const saved = await onSaveCompany(payload);
      if (saved !== false) {
        const syncedForm = { ...form, ...payload };
        setForm(syncedForm);
        setInitialJson(JSON.stringify(syncedForm));
      }
    } finally {
      setSaving(false);
    }
  };

  if (!activeCompany) {
    return (
      <div className="rounded-2xl border border-line-subtle bg-white p-10 text-center text-sm text-ink-secondary">
        No companies found. Run Migration 003 to seed the three Eagle Group companies.
      </div>
    );
  }

  const inputClass =
    'mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-500/35';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {companies.map((c) => (
          <button
            key={c.slug}
            type="button"
            onClick={() => setSelectedSlug(c.slug)}
            className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
              c.slug === selectedSlug
                ? 'bg-navy-900 text-gold-400 shadow-sm'
                : 'border border-line-subtle bg-white text-ink-secondary hover:border-gold-500 hover:text-navy-900'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-line-subtle bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-subtle pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-navy-900">{form.name}</h2>
            <p className="text-xs text-ink-secondary">Slug: /{form.slug}</p>
          </div>
          <div className="flex items-center gap-3">
            {validateWebsiteUrl(form.external_url || '').url && (
              <a
                href={validateWebsiteUrl(form.external_url || '').url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:border-gold-500"
              >
                Official Site
                <ExternalLink className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
              </a>
            )}
            <button
              type="button"
              onClick={() => setForm({ ...form, is_published: form.is_published === false })}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                form.is_published !== false
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {form.is_published !== false ? (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Published
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  Hidden
                </>
              )}
            </button>
          </div>
        </div>

        <UnsavedBanner dirty={isDirty} message="You have unsaved company changes." />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-navy-900">Company name *</label>
            <input
              type="text"
              required
              value={form.name || ''}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-navy-900">Tagline</label>
            <input
              type="text"
              value={form.hero_tagline || ''}
              onChange={(e) => setForm({ ...form, hero_tagline: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-navy-900">Logo URL</label>
            <input
              type="text"
              value={form.logo_url || ''}
              onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-navy-900">Card Image URL</label>
            <input
              type="text"
              value={form.card_image_url || ''}
              onChange={(e) => setForm({ ...form, card_image_url: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-navy-900">One-line card description</label>
          <input
            type="text"
            value={form.one_line_description || ''}
            onChange={(e) => setForm({ ...form, one_line_description: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-navy-900">Full company description</label>
          <textarea
            rows={4}
            value={form.description || ''}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-navy-900">Services summary (comma-separated)</label>
          <input
            type="text"
            value={form.services_summary || ''}
            onChange={(e) => setForm({ ...form, services_summary: e.target.value })}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="block text-sm font-semibold text-navy-900">Contact email</label>
            <input
              type="email"
              value={form.contact_email || ''}
              onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-navy-900">Contact phone</label>
            <input
              type="tel"
              value={form.contact_phone || ''}
              onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="admin-company-website-url" className="block text-sm font-semibold text-navy-900">
              Official website URL
            </label>
            <input
              id="admin-company-website-url"
              type="text"
              inputMode="url"
              placeholder="https://example.com"
              value={form.external_url || ''}
              onChange={(e) => {
                setForm({ ...form, external_url: e.target.value });
                if (urlError) setUrlError('');
              }}
              aria-invalid={Boolean(urlError)}
              className={`${inputClass} ${urlError ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`}
            />
            {urlError ? (
              <p className="mt-1 text-xs font-medium text-red-600" role="alert">
                {urlError}
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-ink-secondary">
                Leave blank to link to this company&apos;s internal services page.
              </p>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-md bg-navy-900 px-6 py-3 text-sm font-semibold text-white hover:bg-gold-500 hover:text-navy-950 disabled:opacity-60"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save Company Profile'}
        </button>
      </form>
    </div>
  );
}
