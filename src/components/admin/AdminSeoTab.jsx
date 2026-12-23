import { useEffect, useState } from 'react';
import { CheckCircle2, Save, AlertCircle } from 'lucide-react';
import { UnsavedBanner } from './UnsavedBanner';

export function AdminSeoTab({ seoRows, onSaveSeo }) {
  const [selectedSlug, setSelectedSlug] = useState(seoRows[0]?.page_slug || '/');
  const activeRow = seoRows.find((r) => r.page_slug === selectedSlug) || seoRows[0];
  const [form, setForm] = useState(activeRow || {});
  const [initialJson, setInitialJson] = useState(JSON.stringify(activeRow || {}));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const next = seoRows.find((r) => r.page_slug === selectedSlug) || seoRows[0];
    if (next) {
      setForm({ ...next });
      setInitialJson(JSON.stringify(next));
    }
  }, [selectedSlug, seoRows]);

  if (!activeRow) {
    return (
      <div className="rounded-2xl border border-line-subtle bg-white p-10 text-center text-sm text-ink-secondary">
        No SEO records found. Run Migration 003 to seed page SEO settings.
      </div>
    );
  }

  const isDirty = JSON.stringify(form) !== initialJson;
  const titleLen = (form.page_title || '').length;
  const descLen = (form.meta_description || '').length;
  const titleOk = titleLen >= 25 && titleLen <= 65;
  const descOk = descLen >= 70 && descLen <= 165;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSeo({
        page_slug: form.page_slug,
        page_title: form.page_title?.trim() || '',
        meta_description: form.meta_description?.trim() || '',
        keywords: form.keywords?.trim() || '',
        image_alt: form.image_alt?.trim() || '',
        og_image_url: form.og_image_url?.trim() || '',
        allow_index: form.allow_index !== false,
      });
      setInitialJson(JSON.stringify(form));
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-navy-900 focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {seoRows.map((row) => (
          <button
            key={row.page_slug}
            type="button"
            onClick={() => setSelectedSlug(row.page_slug)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              row.page_slug === selectedSlug
                ? 'bg-navy-900 text-gold-400'
                : 'border border-line-subtle bg-white text-ink-secondary'
            }`}
          >
            {row.page_slug}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-line-subtle bg-white p-6 shadow-sm lg:col-span-8"
        >
          <h2 className="font-display text-lg font-bold text-navy-900">
            SEO Settings — <span className="font-mono text-gold-700">{form.page_slug}</span>
          </h2>
          <UnsavedBanner dirty={isDirty} message="You have unsaved SEO changes." />

          <div>
            <div className="flex justify-between text-xs">
              <label className="font-semibold text-navy-900">Page Title</label>
              <span className={titleOk ? 'text-emerald-700' : 'text-gold-700'}>
                {titleLen} / 65 chars
              </span>
            </div>
            <input
              type="text"
              required
              value={form.page_title || ''}
              onChange={(e) => setForm({ ...form, page_title: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <label className="font-semibold text-navy-900">Meta Description</label>
              <span className={descOk ? 'text-emerald-700' : 'text-gold-700'}>
                {descLen} / 165 chars
              </span>
            </div>
            <textarea
              rows={3}
              value={form.meta_description || ''}
              onChange={(e) => setForm({ ...form, meta_description: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-navy-900">Focus Keywords</label>
            <input
              type="text"
              value={form.keywords || ''}
              onChange={(e) => setForm({ ...form, keywords: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-navy-900">Social Sharing Image URL</label>
              <input
                type="text"
                value={form.og_image_url || ''}
                onChange={(e) => setForm({ ...form, og_image_url: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy-900">Default Image Alt Text</label>
              <input
                type="text"
                value={form.image_alt || ''}
                onChange={(e) => setForm({ ...form, image_alt: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium text-navy-900">
            <input
              type="checkbox"
              checked={form.allow_index !== false}
              onChange={(e) => setForm({ ...form, allow_index: e.target.checked })}
              className="h-4 w-4 accent-navy-900"
            />
            Allow search engines to index this page
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-gold-500 hover:text-navy-950"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Saving…' : 'Save SEO Settings'}
          </button>
        </form>

        <aside className="space-y-4 rounded-2xl border border-line-subtle bg-white p-6 shadow-sm lg:col-span-4">
          <h3 className="font-display text-base font-bold text-navy-900">SEO Recommendations</h3>
          <ul className="space-y-3 text-xs">
            <li className="flex items-start gap-2">
              {titleOk ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
              )}
              <span>Ideal page title length is 25–65 characters.</span>
            </li>
            <li className="flex items-start gap-2">
              {descOk ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
              )}
              <span>Ideal meta description length is 70–165 characters.</span>
            </li>
            <li className="flex items-start gap-2">
              {form.keywords ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
              )}
              <span>Include relevant local focus keywords (e.g. Bengaluru).</span>
            </li>
          </ul>
          <div className="mt-4 rounded-xl border border-line-subtle bg-surface-muted p-4">
            <p className="text-[0.65rem] font-semibold uppercase text-ink-secondary">
              Search Result Preview
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[#1a0dab]">{form.page_title}</p>
            <p className="text-[0.7rem] text-emerald-700">eaglegroupsindia.com{form.page_slug}</p>
            <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">{form.meta_description}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
