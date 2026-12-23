import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';

export function AdminActivityLogsTab({ logs }) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.admin_email?.toLowerCase().includes(q) ||
        l.action?.toLowerCase().includes(q) ||
        l.entity_type?.toLowerCase().includes(q) ||
        l.details?.toLowerCase().includes(q)
    );
  }, [logs, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-line-subtle bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-navy-900">Activity Logs</h2>
          <p className="text-xs text-ink-secondary">
            Audit trail of logins, content updates, uploads, deletes, and user changes.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search logs..."
            className="block w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-navy-900"
          />
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-line-subtle bg-white shadow-sm">
        {filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-ink-secondary">No activity logs found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line-subtle bg-surface-muted text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                <tr>
                  <th className="px-5 py-3">Date &amp; Time</th>
                  <th className="px-5 py-3">Administrator</th>
                  <th className="px-5 py-3">Action</th>
                  <th className="px-5 py-3">Entity</th>
                  <th className="px-5 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-surface-muted/40">
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-ink-secondary">
                      {log.created_at
                        ? new Date(log.created_at).toLocaleString('en-IN')
                        : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-navy-900">
                      {log.admin_email || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium text-gold-700">{log.action}</td>
                    <td className="px-5 py-3.5 text-xs text-ink-secondary">{log.entity_type}</td>
                    <td className="px-5 py-3.5 text-xs text-ink-secondary">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
