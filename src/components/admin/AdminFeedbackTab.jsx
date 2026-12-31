import { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  EyeOff,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';
import { formatDisplayDate } from '../../lib/uploadLimits';

const BADGE = {
  Pending: 'bg-gold-500/15 text-gold-700 border-gold-500/40',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
};

function escapeCsvCell(value) {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function AdminFeedbackTab({ feedback = [], onUpdateFeedback, onDeleteFeedback }) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const counts = useMemo(() => {
    const total = feedback.length;
    const pending = feedback.filter((f) => f.status === 'Pending').length;
    const approved = feedback.filter((f) => f.status === 'Approved').length;
    const rejected = feedback.filter((f) => f.status === 'Rejected').length;
    const avg =
      total > 0
        ? (
            feedback.reduce((sum, f) => sum + (Number(f.rating) || 0), 0) / total
          ).toFixed(1)
        : '—';
    return { total, pending, approved, rejected, avg };
  }, [feedback]);

  const categories = useMemo(() => {
    const set = new Set(feedback.map((f) => f.category).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [feedback]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return feedback.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return [
        item.customer_name,
        item.email,
        item.company_name,
        item.department,
        item.subject,
        item.category,
        item.message,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [feedback, statusFilter, categoryFilter, query]);

  const act = async (id, patch) => {
    setBusyId(id);
    try {
      await onUpdateFeedback(id, patch);
      setSelected((prev) => (prev?.id === id ? { ...prev, ...patch } : prev));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await onDeleteFeedback(deleteTarget.id);
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  const exportCsv = () => {
    const headers = [
      'ID',
      'Full Name',
      'Email',
      'Company Name',
      'Department',
      'Category',
      'Rating',
      'Subject',
      'Message',
      'Status',
      'Visible Publicly',
      'Submitted At',
    ];
    const rows = filtered.map((fb) =>
      [
        fb.id,
        fb.customer_name,
        fb.email,
        fb.company_name || '',
        fb.department || '',
        fb.category || '',
        fb.rating,
        fb.subject || '',
        fb.message,
        fb.status,
        fb.is_visible ? 'Yes' : 'No',
        fb.created_at || '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `eagle-groups-feedback-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: 'Total Feedback', value: counts.total, tone: 'text-navy-900' },
          { label: 'Pending', value: counts.pending, tone: 'text-gold-700' },
          { label: 'Approved', value: counts.approved, tone: 'text-emerald-700' },
          { label: 'Rejected', value: counts.rejected, tone: 'text-red-700' },
          { label: 'Avg Rating', value: counts.avg, tone: 'text-navy-900' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-line-subtle bg-white p-4 shadow-sm"
          >
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-ink-secondary">
              {kpi.label}
            </p>
            <p className={`mt-1 font-numeric text-2xl font-bold ${kpi.tone}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Controls: Search, Filter & CSV Export */}
      <div className="space-y-4 rounded-2xl border border-line-subtle bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-navy-900">Feedback Management</h2>
            <p className="text-xs text-ink-secondary">
              Review, approve, reject, control public visibility, export CSV, or remove feedback.
            </p>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-navy-900 bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-gold-500 hover:border-gold-500 hover:text-navy-950 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV ({filtered.length})
          </button>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email, company, subject, or message…"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-navy-900 focus:border-gold-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['All', 'Pending', 'Approved', 'Rejected'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === st
                    ? 'bg-navy-900 text-gold-400'
                    : 'border border-slate-200 bg-white text-ink-secondary hover:border-gold-400'
                }`}
              >
                {st}
              </button>
            ))}

            {categories.length > 1 && (
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 focus:border-gold-500 focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Feedback Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-line-subtle bg-white p-10 text-center text-sm text-ink-secondary">
          No feedback entries match your current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((fb) => (
            <article
              key={fb.id}
              className="flex flex-col justify-between rounded-2xl border border-line-subtle bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-base font-bold text-navy-900">
                      {fb.customer_name}
                    </h3>
                    <p className="truncate text-xs text-ink-secondary">
                      {fb.email || 'No email provided'}
                      {fb.company_name ? ` · ${fb.company_name}` : ''}
                    </p>
                    <p className="mt-0.5 text-[0.7rem] font-medium text-slate-500">
                      {fb.category}
                      {fb.department ? ` · ${fb.department}` : ''}
                      {fb.created_at ? ` · ${formatDisplayDate(fb.created_at)}` : ''}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[0.65rem] font-semibold ${
                      BADGE[fb.status] || BADGE.Pending
                    }`}
                  >
                    {fb.status}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center gap-1.5 text-xs font-bold text-gold-700">
                  <span className="inline-flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-3.5 w-3.5 ${
                          n <= (Number(fb.rating) || 0)
                            ? 'fill-[#d0ac51] text-[#d0ac51]'
                            : 'text-slate-300'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </span>
                  <span>{fb.rating}/5</span>
                  {fb.is_visible && fb.status === 'Approved' && (
                    <span className="ml-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[0.6rem] font-semibold text-emerald-700">
                      Public
                    </span>
                  )}
                </div>

                {fb.subject && (
                  <p className="mt-2 text-sm font-semibold text-navy-900">{fb.subject}</p>
                )}
                <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                  {fb.message?.trim() || 'No written message provided.'}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line-subtle pt-4">
                <button
                  type="button"
                  onClick={() => setSelected(fb)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:border-gold-500"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Details
                </button>
                <button
                  type="button"
                  disabled={busyId === fb.id}
                  onClick={() => act(fb.id, { status: 'Approved', is_visible: true })}
                  className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" /> Approve
                </button>
                <button
                  type="button"
                  disabled={busyId === fb.id}
                  onClick={() => act(fb.id, { status: 'Rejected', is_visible: false })}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-60"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" /> Reject
                </button>
                <button
                  type="button"
                  disabled={busyId === fb.id}
                  onClick={() => act(fb.id, { is_visible: !fb.is_visible })}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-60"
                >
                  {fb.is_visible ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> Hide
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Show
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(fb)}
                  className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-200 text-red-600 hover:bg-red-50"
                  aria-label="Delete feedback"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Details Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Feedback details"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-navy-900 px-6 py-4 text-white">
              <div>
                <h3 className="font-display text-lg font-bold">{selected.customer_name}</h3>
                <p className="text-xs text-slate-300">{selected.email || 'No email provided'}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close details"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-white hover:border-gold-400 hover:text-gold-400"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-slate-50 p-3">
                  <span className="font-semibold uppercase tracking-wide text-slate-400">
                    Status
                  </span>
                  <p className="mt-0.5 font-bold text-navy-900">
                    {selected.status} {selected.is_visible ? '(Visible publicly)' : '(Hidden)'}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <span className="font-semibold uppercase tracking-wide text-slate-400">
                    Rating
                  </span>
                  <p className="mt-0.5 font-bold text-gold-700">{selected.rating} / 5 stars</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <span className="font-semibold uppercase tracking-wide text-slate-400">
                    Category
                  </span>
                  <p className="mt-0.5 font-semibold text-navy-900">
                    {selected.category || 'General'}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <span className="font-semibold uppercase tracking-wide text-slate-400">
                    Submitted
                  </span>
                  <p className="mt-0.5 font-semibold text-navy-900">
                    {formatDisplayDate(selected.created_at) || '—'}
                  </p>
                </div>
                {(selected.company_name || selected.department) && (
                  <div className="col-span-2 rounded-lg bg-slate-50 p-3">
                    <span className="font-semibold uppercase tracking-wide text-slate-400">
                      Company / Department
                    </span>
                    <p className="mt-0.5 font-semibold text-navy-900">
                      {[selected.company_name, selected.department].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                )}
              </div>

              {selected.subject && (
                <div>
                  <p className="text-[0.68rem] font-bold uppercase tracking-wide text-slate-400">
                    Subject
                  </p>
                  <p className="mt-1 font-display text-base font-bold text-navy-900">
                    {selected.subject}
                  </p>
                </div>
              )}

              <div>
                <p className="text-[0.68rem] font-bold uppercase tracking-wide text-slate-400">
                  Message
                </p>
                <p className="mt-1 max-h-60 overflow-y-auto whitespace-pre-line rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-navy-900">
                  {selected.message?.trim() || 'No written message provided.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  disabled={busyId === selected.id}
                  onClick={() => act(selected.id, { status: 'Approved', is_visible: true })}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" /> Approve &amp; Publish
                </button>
                <button
                  type="button"
                  disabled={busyId === selected.id}
                  onClick={() => act(selected.id, { status: 'Rejected', is_visible: false })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-60"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" /> Reject
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(selected)}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete feedback?"
        description={
          deleteTarget ? `Permanently delete feedback from ${deleteTarget.customer_name}?` : ''
        }
        confirmLabel="Delete"
        busy={Boolean(deleteTarget && busyId === deleteTarget.id)}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
