import { useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Trash2, X } from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';

const PLACEMENTS = ['home', 'about', 'company', 'services', 'enquiry'];

export function AdminBannersTab({ banners, onSaveBanner, onDeleteBanner }) {
  const [form, setForm] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const openNew = () =>
    setForm({
      id: null,
      placement: 'home',
      company_slug: '',
      heading: '',
      description: '',
      button_text: '',
      button_href: '',
      image_url: '',
      is_published: true,
      sort_order: banners.length + 1,
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form?.heading.trim()) return;
    setBusy(true);
    try {
      await onSaveBanner({ ...form, sort_order: Number(form.sort_order) || 0 });
      setForm(null);
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await onDeleteBanner(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-navy-900 focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-line-subtle bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-navy-900">Banner Management</h2>
          <p className="text-xs text-ink-secondary">
            Manage Homepage, About Us, Company, Services, and Enquiry banners.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gold-500 hover:text-navy-950"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Banner
        </button>
      </div>

      {banners.length === 0 ? (
        <div className="rounded-2xl border border-line-subtle bg-white p-10 text-center text-sm text-ink-secondary">
          No banners created yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {banners.map((b) => (
            <article
              key={b.id}
              className="overflow-hidden rounded-2xl border border-line-subtle bg-white shadow-sm"
            >
              <div className="relative aspect-[16/7] bg-navy-900">
                {b.image_url && (
                  <img
                    src={b.image_url}
                    alt={b.heading}
                    className="h-full w-full object-cover opacity-80"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-navy-950/90 to-navy-900/30 p-5 text-white">
                  <span className="rounded bg-gold-500 px-2 py-0.5 text-[0.65rem] font-bold uppercase text-navy-950">
                    {b.placement}
                  </span>
                  <h3 className="mt-2 font-display text-lg font-bold">{b.heading}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-200">{b.description}</p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 p-4">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    b.is_published !== false
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {b.is_published !== false ? (
                    <>
                      <Eye className="h-3 w-3" /> Published
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3 w-3" /> Hidden
                    </>
                  )}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...b })}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1 text-xs font-semibold text-navy-900"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(b)}
                    className="inline-flex items-center gap-1 rounded-md border border-red-200 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {form && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSubmit}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line-subtle bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-navy-900">
                {form.id ? 'Edit Banner' : 'Add Banner'}
              </h3>
              <button
                type="button"
                onClick={() => setForm(null)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-surface-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-navy-900">Placement</label>
                <select
                  value={form.placement}
                  onChange={(e) => setForm({ ...form, placement: e.target.value })}
                  className={inputClass}
                >
                  {PLACEMENTS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-navy-900">Heading *</label>
                <input
                  type="text"
                  required
                  value={form.heading}
                  onChange={(e) => setForm({ ...form, heading: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-navy-900">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-navy-900">Image URL</label>
                <input
                  type="text"
                  placeholder="Paste URL from Media Library"
                  value={form.image_url}
                  onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-navy-900">Button Text</label>
                  <input
                    type="text"
                    value={form.button_text}
                    onChange={(e) => setForm({ ...form, button_text: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-navy-900">Button Link</label>
                  <input
                    type="text"
                    value={form.button_href}
                    onChange={(e) => setForm({ ...form, button_href: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm font-medium text-navy-900">
                <input
                  type="checkbox"
                  checked={form.is_published !== false}
                  onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                  className="h-4 w-4 accent-navy-900"
                />
                Published
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setForm(null)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-navy-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-md bg-navy-900 px-5 py-2 text-sm font-semibold text-white hover:bg-gold-500 hover:text-navy-950 disabled:opacity-60"
              >
                Save Banner
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete banner?"
        description={deleteTarget ? `Delete “${deleteTarget.heading}”?` : ''}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
