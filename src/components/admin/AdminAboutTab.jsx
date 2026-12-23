import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { UnsavedBanner } from './UnsavedBanner';

export function AdminAboutTab({ aboutContent, onSaveAbout }) {
  const [form, setForm] = useState(aboutContent || {});
  const [initialJson, setInitialJson] = useState(JSON.stringify(aboutContent || {}));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (aboutContent) {
      setForm({ ...aboutContent });
      setInitialJson(JSON.stringify(aboutContent));
    }
  }, [aboutContent]);

  const isDirty = JSON.stringify(form) !== initialJson;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveAbout({
        intro: form.intro || '',
        history: form.history || '',
        mission: form.mission || '',
        vision: form.vision || '',
        core_values: form.core_values || '',
        leadership: form.leadership || '',
        achievements: form.achievements || '',
        image_url: form.image_url || '',
      });
      setInitialJson(JSON.stringify(form));
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-500/35';

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-line-subtle bg-white p-6 shadow-sm"
    >
      <div>
        <h2 className="font-display text-lg font-bold text-navy-900">About Us Management</h2>
        <p className="mt-1 text-xs text-ink-secondary">
          Manage Eagle Group introduction, mission, vision, values, history, leadership, and milestones.
        </p>
      </div>

      <UnsavedBanner dirty={isDirty} message="You have unsaved About Us changes." />

      <div>
        <label className="block text-sm font-semibold text-navy-900">Company Introduction</label>
        <textarea
          rows={3}
          value={form.intro || ''}
          onChange={(e) => setForm({ ...form, intro: e.target.value })}
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold text-navy-900">Mission</label>
          <textarea
            rows={3}
            value={form.mission || ''}
            onChange={(e) => setForm({ ...form, mission: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-navy-900">Vision</label>
          <textarea
            rows={3}
            value={form.vision || ''}
            onChange={(e) => setForm({ ...form, vision: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-navy-900">Core Values (comma-separated)</label>
        <input
          type="text"
          value={form.core_values || ''}
          onChange={(e) => setForm({ ...form, core_values: e.target.value })}
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-navy-900">Group History</label>
        <textarea
          rows={4}
          value={form.history || ''}
          onChange={(e) => setForm({ ...form, history: e.target.value })}
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold text-navy-900">Leadership Information</label>
          <textarea
            rows={4}
            value={form.leadership || ''}
            onChange={(e) => setForm({ ...form, leadership: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-navy-900">Achievements &amp; Milestones</label>
          <textarea
            rows={4}
            value={form.achievements || ''}
            onChange={(e) => setForm({ ...form, achievements: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-navy-900">About Section Image URL</label>
        <input
          type="text"
          placeholder="Upload via Media tab and paste URL here"
          value={form.image_url || ''}
          onChange={(e) => setForm({ ...form, image_url: e.target.value })}
          className={inputClass}
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-md bg-navy-900 px-6 py-3 text-sm font-semibold text-white hover:bg-gold-500 hover:text-navy-950 disabled:opacity-60"
      >
        <Save className="h-4 w-4" aria-hidden="true" />
        {saving ? 'Saving...' : 'Save About Us Content'}
      </button>
    </form>
  );
}
