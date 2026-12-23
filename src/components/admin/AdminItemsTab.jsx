import { useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, Trash2, X } from 'lucide-react';
import { siteContent } from '../../data/siteContent';
import { ConfirmDialog } from './ConfirmDialog';
import { UnsavedBanner } from './UnsavedBanner';

const ICON_OPTIONS = [
  'boxes',
  'repeat',
  'clipboard-check',
  'briefcase',
  'sparkles',
  'shield',
  'wrench',
  'users',
  'video',
  'network',
  'headphones',
  'code',
];

/**
 * Unified manager for BOTH Services and Projects sidebar tabs.
 * Supports per-company tabs, add/edit with validation, up/down reordering,
 * publish/hide toggle (enforced via RLS on public pages), and delete confirmation.
 */
export function AdminItemsTab({
  kind, // 'service' | 'project'
  items,
  onSaveItem,
  onDeleteItem,
  onTogglePublish,
  onReorder,
}) {
  const isService = kind === 'service';
  const [activeSlug, setActiveSlug] = useState(siteContent.companies[0].slug);
  const [form, setForm] = useState(null);
  const [initialFormJson, setInitialFormJson] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const companyItems = items.filter((item) => item.company_slug === activeSlug);
  const activeCompany = siteContent.companies.find((c) => c.slug === activeSlug);
  const isDirty = form ? JSON.stringify(form) !== initialFormJson : false;

  const openModal = (item = null) => {
    const next = isService
      ? item
        ? { ...item }
        : {
            id: null,
            company_slug: activeSlug,
            icon: 'briefcase',
            title: '',
            description: '',
            image_url: '',
            sort_order: companyItems.length + 1,
            is_published: true,
          }
      : item
        ? { ...item }
        : {
            id: null,
            company_slug: activeSlug,
            category: '',
            title: '',
            location: 'Bengaluru, Karnataka',
            year: String(new Date().getFullYear()),
            scope: '',
            is_sample: true,
            sort_order: companyItems.length + 1,
            is_published: true,
          };
    setForm(next);
    setInitialFormJson(JSON.stringify(next));
  };

  const handleMove = async (index, direction) => {
    const swapIndex = index + direction;
    if (swapIndex < 0 || swapIndex >= companyItems.length) return;
    const current = companyItems[index];
    const target = companyItems[swapIndex];
    setBusy(true);
    try {
      await onReorder(current, target, index + 1, swapIndex + 1);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    try {
      const payload = isService
        ? {
            id: form.id,
            company_slug: form.company_slug,
            icon: form.icon,
            title: form.title.trim(),
            description: form.description.trim(),
            image_url: form.image_url?.trim() || '',
            sort_order: Number(form.sort_order) || 1,
            is_published: Boolean(form.is_published),
          }
        : {
            id: form.id,
            company_slug: form.company_slug,
            category: form.category.trim(),
            title: form.title.trim(),
            location: form.location.trim(),
            year: form.year.trim(),
            scope: form.scope.trim(),
            is_sample: Boolean(form.is_sample),
            sort_order: Number(form.sort_order) || 1,
            is_published: Boolean(form.is_published),
          };
      await onSaveItem(payload);
      setForm(null);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await onDeleteItem(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-500/35';

  return (
    <div className="space-y-6">
      {/* Company Selector */}
      <div className="flex flex-wrap gap-2">
        {siteContent.companies.map((company) => (
          <button
            key={company.slug}
            type="button"
            onClick={() => setActiveSlug(company.slug)}
            className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
              activeSlug === company.slug
                ? 'bg-navy-900 text-gold-400 shadow-sm'
                : 'border border-line-subtle bg-white text-ink-secondary hover:border-gold-500 hover:text-navy-900'
            }`}
          >
            {company.name}
          </button>
        ))}
      </div>

      {/* Main List Card */}
      <div className="rounded-2xl border border-line-subtle bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-navy-900">
              {isService ? 'Services' : 'Projects & References'} — {activeCompany?.name}
            </h2>
            <p className="text-xs text-ink-secondary">
              Reorder items, publish or hide drafts, and edit live content on {activeCompany?.route}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openModal(null)}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gold-500 hover:text-navy-950"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add {isService ? 'service' : 'project'}
          </button>
        </div>

        {companyItems.length === 0 ? (
          <div className="mt-6 rounded-xl bg-surface-muted p-10 text-center text-sm text-ink-secondary">
            No {isService ? 'services' : 'project references'} added for {activeCompany?.name} yet.
          </div>
        ) : (
          <ul className="mt-6 space-y-3">
            {companyItems.map((item, idx) => {
              const published = item.is_published !== false;
              return (
                <li
                  key={item.id}
                  className={`flex flex-col gap-4 rounded-xl border p-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    published
                      ? 'border-line-subtle bg-surface-muted/70'
                      : 'border-dashed border-slate-300 bg-slate-50 opacity-85'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-white px-2 py-0.5 font-mono text-[0.7rem] font-bold text-navy-900">
                        #{idx + 1}
                      </span>
                      <h3 className="font-display text-base font-bold text-navy-900">
                        {item.title}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[0.65rem] font-semibold ${
                          published
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {published ? 'Published' : 'Hidden'}
                      </span>
                      {!isService && item.is_sample && (
                        <span className="rounded-full bg-gold-500/15 px-2.5 py-0.5 text-[0.65rem] font-semibold text-gold-700">
                          Sample
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                      {isService ? item.description : `${item.category} · ${item.location} — ${item.scope}`}
                    </p>
                  </div>

                  {/* Row Actions */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy || idx === 0}
                      onClick={() => handleMove(idx, -1)}
                      aria-label={`Move ${item.title} up`}
                      title="Move up"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 bg-white text-navy-900 hover:border-gold-500 disabled:opacity-35"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={busy || idx === companyItems.length - 1}
                      onClick={() => handleMove(idx, 1)}
                      aria-label={`Move ${item.title} down`}
                      title="Move down"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 bg-white text-navy-900 hover:border-gold-500 disabled:opacity-35"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onTogglePublish(item)}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-navy-900 hover:border-gold-500"
                    >
                      {published ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          Hide
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Publish
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openModal(item)}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-navy-900 hover:border-gold-500"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-200 bg-white text-red-700 hover:bg-red-50"
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Add / Edit Modal */}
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
                {form.id ? `Edit ${kind}` : `Add ${kind}`}
              </h3>
              <button
                type="button"
                onClick={() => setForm(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-surface-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <UnsavedBanner dirty={isDirty} />

              <div>
                <label className="block text-sm font-semibold text-navy-900">Title *</label>
                <input
                  type="text"
                  required
                  maxLength={isService ? 120 : 180}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className={inputClass}
                />
              </div>

              {isService ? (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-navy-900">Icon</label>
                      <select
                        value={form.icon}
                        onChange={(e) => setForm({ ...form, icon: e.target.value })}
                        className={inputClass}
                      >
                        {ICON_OPTIONS.map((ic) => (
                          <option key={ic} value={ic}>
                            {ic}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-navy-900">Order</label>
                      <input
                        type="number"
                        value={form.sort_order}
                        onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-navy-900">Description *</label>
                    <textarea
                      rows={4}
                      required
                      maxLength={600}
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-navy-900">Service Image URL (optional)</label>
                    <input
                      type="text"
                      placeholder="Paste URL from Media Library"
                      value={form.image_url || ''}
                      onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-semibold text-navy-900">Category *</label>
                      <input
                        type="text"
                        required
                        maxLength={120}
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-navy-900">Year / Timeline</label>
                      <input
                        type="text"
                        value={form.year}
                        onChange={(e) => setForm({ ...form, year: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-semibold text-navy-900">Location</label>
                      <input
                        type="text"
                        value={form.location}
                        onChange={(e) => setForm({ ...form, location: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-navy-900">Order</label>
                      <input
                        type="number"
                        value={form.sort_order}
                        onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-navy-900">Scope summary *</label>
                    <textarea
                      rows={4}
                      required
                      maxLength={1000}
                      value={form.scope}
                      onChange={(e) => setForm({ ...form, scope: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <label className="flex items-center gap-2.5 text-sm font-medium text-navy-900">
                    <input
                      type="checkbox"
                      checked={Boolean(form.is_sample)}
                      onChange={(e) => setForm({ ...form, is_sample: e.target.checked })}
                      className="h-4 w-4 accent-navy-900"
                    />
                    Mark as “Sample Reference”
                  </label>
                </>
              )}

              <label className="flex items-center gap-2.5 text-sm font-medium text-navy-900">
                <input
                  type="checkbox"
                  checked={form.is_published !== false}
                  onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                  className="h-4 w-4 accent-navy-900"
                />
                Published (visible to public visitors)
              </label>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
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
                {busy ? 'Saving...' : `Save ${kind}`}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${kind}?`}
        description={
          deleteTarget
            ? `Permanently delete “${deleteTarget.title}”? This updates the live website immediately.`
            : ''
        }
        confirmLabel="Delete"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
