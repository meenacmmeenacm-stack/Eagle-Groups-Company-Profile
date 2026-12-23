import { useState } from 'react';
import { Check, Eye, EyeOff, Trash2, X } from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';

const BADGE = {
  Pending: 'bg-gold-500/15 text-gold-700 border-gold-500/40',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
};

export function AdminFeedbackTab({ feedback, onUpdateFeedback, onDeleteFeedback }) {
  const [filter, setFilter] = useState('All');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const filtered = feedback.filter((item) => filter === 'All' || item.status === filter);

  const act = async (id, patch) => {
    setBusyId(id);
    try {
      await onUpdateFeedback(id, patch);
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await onDeleteFeedback(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line-subtle bg-white p-5 shadow-sm">
        <div>
          <h2 className="font-display text-lg font-bold text-navy-900">Feedback Management</h2>
          <p className="text-xs text-ink-secondary">
            Approve, reject, control public visibility, and remove spam feedback.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['All', 'Pending', 'Approved', 'Rejected'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                filter === st
                  ? 'bg-navy-900 text-gold-400'
                  : 'border border-slate-200 bg-white text-ink-secondary'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-line-subtle bg-white p-10 text-center text-sm text-ink-secondary">
          No feedback entries found.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((fb) => (
            <article
              key={fb.id}
              className="flex flex-col justify-between rounded-2xl border border-line-subtle bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-navy-900">
                      {fb.customer_name}
                    </h3>
                    <p className="text-xs text-ink-secondary">
                      {fb.email} · {fb.category}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[0.65rem] font-semibold ${
                      BADGE[fb.status] || BADGE.Pending
                    }`}
                  >
                    {fb.status}
                  </span>
                </div>
                <p className="mt-2 text-xs font-bold text-gold-600">
                  Rating: {fb.rating}/5 {'★'.repeat(Math.max(1, Math.min(5, fb.rating || 5)))}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{fb.message}</p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-line-subtle pt-4">
                <button
                  type="button"
                  disabled={busyId === fb.id}
                  onClick={() => act(fb.id, { status: 'Approved', is_visible: true })}
                  className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Check className="h-3.5 w-3.5" /> Approve
                </button>
                <button
                  type="button"
                  disabled={busyId === fb.id}
                  onClick={() => act(fb.id, { status: 'Rejected', is_visible: false })}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-navy-900"
                >
                  <X className="h-3.5 w-3.5" /> Reject
                </button>
                <button
                  type="button"
                  disabled={busyId === fb.id}
                  onClick={() => act(fb.id, { is_visible: !fb.is_visible })}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-navy-900"
                >
                  {fb.is_visible ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> Hide
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" /> Show
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(fb)}
                  className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-200 text-red-600 hover:bg-red-50"
                  aria-label="Delete feedback"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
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
