import { useEffect, useState } from 'react';
import { Eye, Save } from 'lucide-react';
import { UnsavedBanner } from './UnsavedBanner';

export function AdminHomePageTab({ homeContent, onSaveHomeContent }) {
  const [form, setForm] = useState(homeContent);
  const [initialJson, setInitialJson] = useState(JSON.stringify(homeContent));
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(homeContent);
    setInitialJson(JSON.stringify(homeContent));
  }, [homeContent]);

  const isDirty = JSON.stringify(form) !== initialJson;

  const updateCard = (slug, field, value) => {
    setForm((prev) => ({
      ...prev,
      company_cards: (prev.company_cards || []).map((card) =>
        card.slug === slug ? { ...card, [field]: value } : card
      ),
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await onSaveHomeContent({
        hero_eyebrow: form.hero_eyebrow?.trim() || '',
        hero_headline: form.hero_headline?.trim() || '',
        hero_tagline: form.hero_tagline?.trim() || '',
        hero_introduction: form.hero_introduction?.trim() || '',
        hero_primary_cta: form.hero_primary_cta?.trim() || '',
        hero_secondary_cta: form.hero_secondary_cta?.trim() || '',
        enterprises_headline: form.enterprises_headline?.trim() || '',
        enterprises_tagline: form.enterprises_tagline?.trim() || '',
        enterprises_video_url: form.enterprises_video_url?.trim() || '',
        enterprises_video_webm_url: form.enterprises_video_webm_url?.trim() || '',
        enterprises_poster_url: form.enterprises_poster_url?.trim() || '',
        company_cards: form.company_cards,
      });
      setInitialJson(JSON.stringify(form));
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-500/35';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-secondary">
          Edit Home hero text, company cards, and preview changes before publishing.
        </p>
        <button
          type="button"
          onClick={() => setShowPreview((p) => !p)}
          className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:border-gold-500"
        >
          <Eye className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
          {showPreview ? 'Hide live preview' : 'Show live preview'}
        </button>
      </div>

      {showPreview && (
        <section className="overflow-hidden rounded-2xl border border-gold-500/40 bg-navy-900 p-8 text-white shadow-lg">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-gold-400">
            Live Preview — {form.hero_eyebrow}
          </p>
          <h3 className="mt-3 font-display text-3xl font-bold leading-tight">
            {form.hero_headline}
          </h3>
          <p className="mt-2 font-display text-base font-medium text-gold-400">
            {form.hero_tagline}
          </p>
          <p className="mt-3 max-w-2xl text-sm text-slate-300">{form.hero_introduction}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <span className="rounded-md bg-gold-500 px-4 py-2 text-xs font-semibold text-navy-950">
              {form.hero_primary_cta}
            </span>
            <span className="rounded-md border border-white/30 px-4 py-2 text-xs font-semibold text-white">
              {form.hero_secondary_cta}
            </span>
          </div>
        </section>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <UnsavedBanner dirty={isDirty} message="You have unsaved Home Page changes." />

        <section className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm">
          <h2 className="font-display text-lg font-bold text-navy-900">Home Hero Banner</h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-navy-900">Eyebrow label</label>
              <input
                type="text"
                required
                value={form.hero_eyebrow || ''}
                onChange={(e) => setForm({ ...form, hero_eyebrow: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-navy-900">Tagline</label>
              <input
                type="text"
                required
                value={form.hero_tagline || ''}
                onChange={(e) => setForm({ ...form, hero_tagline: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-sm font-semibold text-navy-900">Main headline</label>
            <input
              type="text"
              required
              value={form.hero_headline || ''}
              onChange={(e) => setForm({ ...form, hero_headline: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="mt-4">
            <label className="block text-sm font-semibold text-navy-900">Introduction</label>
            <textarea
              rows={3}
              required
              value={form.hero_introduction || ''}
              onChange={(e) => setForm({ ...form, hero_introduction: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-navy-900">Primary button</label>
              <input
                type="text"
                required
                value={form.hero_primary_cta || ''}
                onChange={(e) => setForm({ ...form, hero_primary_cta: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-navy-900">Secondary button</label>
              <input
                type="text"
                required
                value={form.hero_secondary_cta || ''}
                onChange={(e) => setForm({ ...form, hero_secondary_cta: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm">
          <h2 className="font-display text-lg font-bold text-navy-900">Three Company Cards</h2>
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {(form.company_cards || []).map((card) => (
              <div
                key={card.slug}
                className="space-y-3 rounded-xl border border-line-subtle bg-surface-muted p-4"
              >
                <p className="font-mono text-[0.7rem] text-ink-secondary">/{card.slug}</p>
                <div>
                  <label className="block text-xs font-semibold text-navy-900">Name</label>
                  <input
                    type="text"
                    required
                    value={card.name || ''}
                    onChange={(e) => updateCard(card.slug, 'name', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy-900">
                    One-line description
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={card.oneLineDescription || ''}
                    onChange={(e) =>
                      updateCard(card.slug, 'oneLineDescription', e.target.value)
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm">
          <h2 className="font-display text-lg font-bold text-navy-900">
            Eagle Enterprises Hero Banner Text
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-navy-900">Heading</label>
              <input
                type="text"
                required
                value={form.enterprises_headline || ''}
                onChange={(e) => setForm({ ...form, enterprises_headline: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-navy-900">Subheading line</label>
              <input
                type="text"
                required
                value={form.enterprises_tagline || ''}
                onChange={(e) => setForm({ ...form, enterprises_tagline: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-md bg-navy-900 px-6 py-3 text-sm font-semibold text-white hover:bg-gold-500 hover:text-navy-950 disabled:opacity-60"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? 'Saving...' : 'Publish Home Page Changes'}
        </button>
      </form>
    </div>
  );
}
