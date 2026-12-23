import { useMemo, useState } from 'react';
import { Download, Eye, MessageSquare, Save, Search, Trash2, X } from 'lucide-react';
import { siteContent } from '../../data/siteContent';
import { exportEnquiriesToCsv } from '../../lib/contactUtils';
import { ConfirmDialog } from './ConfirmDialog';
import { UnsavedBanner } from './UnsavedBanner';

const STATUS_OPTIONS = ['New', 'In Progress', 'Responded', 'Closed'];

const STATUS_BADGE = {
  New: 'bg-gold-500/15 text-gold-700 border-gold-500/40',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
  Contacted: 'bg-blue-50 text-blue-700 border-blue-200',
  Responded: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Closed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export function AdminEnquiriesTab({
  enquiries,
  onUpdateStatus,
  onUpdateNotes,
  onDeleteEnquiry,
}) {
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [detailItem, setDetailItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [noteTarget, setNoteTarget] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [busyId, setBusyId] = useState(null);

  const noteDirty = noteTarget ? noteDraft !== (noteTarget.internal_notes || '') : false;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (companyFilter !== 'All' && item.company !== companyFilter) return false;
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.id?.toLowerCase().includes(q) ||
        item.name?.toLowerCase().includes(q) ||
        item.email?.toLowerCase().includes(q) ||
        item.phone?.toLowerCase().includes(q) ||
        item.subject?.toLowerCase().includes(q) ||
        item.message?.toLowerCase().includes(q) ||
        item.internal_notes?.toLowerCase().includes(q) ||
        item.company?.toLowerCase().includes(q)
      );
    });
  }, [enquiries, search, companyFilter, statusFilter]);

  const handleStatusChange = async (id, nextStatus) => {
    setBusyId(id);
    try {
      await onUpdateStatus(id, nextStatus);
    } finally {
      setBusyId(null);
    }
  };

  const openNotes = (item) => {
    setNoteTarget(item);
    setNoteDraft(item.internal_notes || '');
  };

  const saveNotes = async (event) => {
    event.preventDefault();
    if (!noteTarget) return;
    setBusyId(noteTarget.id);
    try {
      await onUpdateNotes(noteTarget.id, noteDraft.trim());
      setNoteTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await onDeleteEnquiry(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-line-subtle bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, name, company, email, phone, or message..."
              className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-navy-900"
            />
          </div>
          <select
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900"
          >
            <option value="All">All companies</option>
            {siteContent.contact.fields.company.options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900"
          >
            <option value="All">All statuses</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => exportEnquiriesToCsv(filtered)}
          disabled={filtered.length === 0}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gold-500 hover:text-navy-950 disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          Export CSV ({filtered.length})
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-line-subtle bg-white p-10 text-center text-sm text-ink-secondary">
          No enquiries match your filters.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line-subtle bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line-subtle bg-surface-muted text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                <tr>
                  <th className="px-4 py-3.5">ID</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Company</th>
                  <th className="px-4 py-3.5">Subject / Message</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {filtered.map((item) => (
                  <tr key={item.id} className="align-top hover:bg-surface-muted/45">
                    <td className="whitespace-nowrap px-4 py-4 font-mono text-[0.7rem] text-ink-secondary">
                      #{String(item.id).slice(0, 6)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-ink-secondary">
                      {item.created_at
                        ? new Date(item.created_at).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '—'}
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-navy-900">{item.name}</p>
                      <p className="text-xs text-ink-secondary">{item.email}</p>
                      {item.phone && <p className="text-xs text-ink-secondary">{item.phone}</p>}
                    </td>
                    <td className="px-4 py-4 text-xs font-medium text-navy-900">{item.company}</td>
                    <td className="max-w-xs px-4 py-4 text-xs text-ink-secondary">
                      {item.subject && (
                        <p className="font-semibold text-navy-900">{item.subject}</p>
                      )}
                      <p className="line-clamp-2">{item.message}</p>
                      {item.internal_notes && (
                        <p className="mt-1 rounded bg-gold-500/10 px-2 py-1 text-[0.7rem] text-navy-900">
                          <span className="font-semibold text-gold-700">Note:</span>{' '}
                          {item.internal_notes}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <select
                        value={item.status}
                        disabled={busyId === item.id}
                        onChange={(e) => handleStatusChange(item.id, e.target.value)}
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                          STATUS_BADGE[item.status] || STATUS_BADGE.New
                        }`}
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st} className="bg-white text-navy-900">
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailItem(item)}
                          title="View full enquiry"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-navy-900 hover:border-gold-500"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openNotes(item)}
                          title="Internal notes"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-navy-900 hover:border-gold-500"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          title="Delete enquiry"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailItem && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-line-subtle bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs text-gold-700">#{detailItem.id}</p>
                <h3 className="mt-1 font-display text-xl font-bold text-navy-900">{detailItem.name}</h3>
              </div>
              <button type="button" onClick={() => setDetailItem(null)} className="rounded p-1.5 text-slate-500 hover:bg-surface-muted">
                <X className="h-5 w-5" />
              </button>
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              <div><dt className="text-xs font-semibold text-ink-secondary">Company</dt><dd className="font-medium text-navy-900">{detailItem.company}</dd></div>
              <div><dt className="text-xs font-semibold text-ink-secondary">Email</dt><dd><a href={`mailto:${detailItem.email}`} className="text-navy-900 underline">{detailItem.email}</a></dd></div>
              <div><dt className="text-xs font-semibold text-ink-secondary">Phone</dt><dd>{detailItem.phone || '—'}</dd></div>
              <div><dt className="text-xs font-semibold text-ink-secondary">Subject</dt><dd>{detailItem.subject || 'Website Enquiry'}</dd></div>
              <div><dt className="text-xs font-semibold text-ink-secondary">Message</dt><dd className="mt-1 whitespace-pre-wrap rounded-lg bg-surface-muted p-3 text-ink-secondary">{detailItem.message}</dd></div>
              {detailItem.internal_notes && (
                <div><dt className="text-xs font-semibold text-gold-700">Internal Notes</dt><dd className="mt-1 rounded-lg bg-gold-500/10 p-3 text-navy-900">{detailItem.internal_notes}</dd></div>
              )}
            </dl>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => { openNotes(detailItem); setDetailItem(null); }} className="rounded-md border border-slate-300 px-4 py-2 text-xs font-semibold text-navy-900">
                Edit notes
              </button>
              <button type="button" onClick={() => setDetailItem(null)} className="rounded-md bg-navy-900 px-4 py-2 text-xs font-semibold text-white">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notes Modal */}
      {noteTarget && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm">
          <form onSubmit={saveNotes} className="w-full max-w-lg rounded-2xl border border-line-subtle bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-navy-900">Internal Notes — {noteTarget.name}</h3>
              <button type="button" onClick={() => setNoteTarget(null)} className="rounded p-1.5 text-slate-500 hover:bg-surface-muted">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <UnsavedBanner dirty={noteDirty} message="Unsaved note changes." />
              <textarea
                rows={5}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                className="block w-full rounded-lg border border-slate-300 px-4 py-3 text-sm text-navy-900"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setNoteTarget(null)} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold">Cancel</button>
              <button type="submit" disabled={busyId === noteTarget.id} className="inline-flex items-center gap-1.5 rounded-md bg-navy-900 px-5 py-2 text-sm font-semibold text-white hover:bg-gold-500 hover:text-navy-950">
                <Save className="h-4 w-4" /> Save Note
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete enquiry?"
        description={deleteTarget ? `Permanently delete enquiry from ${deleteTarget.name}?` : ''}
        confirmLabel="Delete"
        busy={Boolean(deleteTarget && busyId === deleteTarget.id)}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
