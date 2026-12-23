import { useMemo } from 'react';
import {
  Activity,
  Building2,
  Download,
  Eye,
  FileText,
  Inbox,
  MessageSquareHeart,
  Plus,
  Sparkles,
  Upload,
} from 'lucide-react';

const STATUS_BADGE = {
  New: 'border-gold-500/40 bg-gold-500/15 text-gold-700',
  'In Progress': 'border-blue-200 bg-blue-50 text-blue-700',
  Contacted: 'border-blue-200 bg-blue-50 text-blue-700',
  Responded: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  Closed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};

/**
 * Enterprise Dashboard Overview.
 * Displays 100% REAL database counts (zero fake placeholder statistics).
 */
export function AdminDashboardTab({
  pageViews,
  enquiries,
  feedback,
  brochures,
  services,
  companies,
  activityLogs,
  onNavigate,
}) {
  const totalVisitors = pageViews.length;
  const totalEnquiries = enquiries.length;
  const newEnquiries = enquiries.filter((e) => e.status === 'New').length;
  const totalFeedback = feedback.length;
  const totalDownloads = brochures.reduce((sum, b) => sum + (Number(b.download_count) || 0), 0);
  const publishedPages =
    companies.filter((c) => c.is_published !== false).length +
    (services.filter((s) => s.is_published !== false).length > 0 ? 1 : 0) +
    1; // Home + published companies + services
  const totalCompanies = companies.length;

  // 30-day real traffic chart from public.page_views
  const trafficChart = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = [];
    for (let i = 29; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      days.push({
        key: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        count: 0,
      });
    }
    const map = new Map(days.map((d, i) => [d.key, i]));
    for (const v of pageViews) {
      if (!v.created_at) continue;
      const idx = map.get(new Date(v.created_at).toISOString().slice(0, 10));
      if (idx !== undefined) days[idx].count += 1;
    }
    const max = Math.max(1, ...days.map((d) => d.count));
    return { days, max, sum: days.reduce((a, b) => a + b.count, 0) };
  }, [pageViews]);

  // 6-month real enquiry chart from public.enquiries
  const monthlyChart = useMemo(() => {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        key,
        label: d.toLocaleDateString('en-IN', { month: 'short' }),
        count: 0,
      });
    }
    const map = new Map(months.map((m, i) => [m.key, i]));
    for (const e of enquiries) {
      if (!e.created_at) continue;
      const dt = new Date(e.created_at);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const idx = map.get(key);
      if (idx !== undefined) months[idx].count += 1;
    }
    const max = Math.max(1, ...months.map((m) => m.count));
    return { months, max };
  }, [enquiries]);

  const kpis = [
    { label: 'Total Website Visitors', value: totalVisitors, icon: Eye, tone: 'navy' },
    { label: 'Total Enquiries', value: totalEnquiries, icon: Inbox, tone: 'navy' },
    { label: 'New Enquiries', value: newEnquiries, icon: Sparkles, tone: 'gold' },
    { label: 'Customer Feedback', value: totalFeedback, icon: MessageSquareHeart, tone: 'navy' },
    { label: 'Total Downloads', value: totalDownloads, icon: Download, tone: 'navy' },
    { label: 'Published Pages', value: publishedPages, icon: FileText, tone: 'navy' },
    { label: 'Company Profiles', value: totalCompanies, icon: Building2, tone: 'navy' },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {kpis.map((card) => {
          const Icon = card.icon;
          const isGold = card.tone === 'gold';
          return (
            <div
              key={card.label}
              className={`rounded-2xl border p-5 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 ${
                isGold
                  ? 'border-gold-500/45 bg-gold-500/10'
                  : 'border-line-subtle bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-ink-secondary">
                  {card.label}
                </p>
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    isGold ? 'bg-gold-500 text-navy-950' : 'bg-navy-900 text-gold-400'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-navy-900">
                {card.value}
              </p>
            </div>
          );
        })}

        {/* Quick Actions Card */}
        <div className="col-span-2 flex flex-col justify-between rounded-2xl border border-navy-900/10 bg-navy-900 p-5 text-white shadow-sm md:col-span-2 xl:col-span-1">
          <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-gold-400">
            Quick Actions
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gold-500 px-3 py-2 text-xs font-semibold text-navy-950 hover:bg-gold-400"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Service
            </button>
            <button
              type="button"
              onClick={() => onNavigate('brochures')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Brochure
            </button>
            <button
              type="button"
              onClick={() => onNavigate('media')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Media
            </button>
            <button
              type="button"
              onClick={() => onNavigate('enquiries')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
              Enquiries
            </button>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-navy-900">
                Website Traffic (Last 30 Days)
              </h2>
              <p className="text-xs text-ink-secondary">Live recorded page views</p>
            </div>
            <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold text-navy-900">
              {trafficChart.sum} views
            </span>
          </div>
          <svg
            viewBox="0 0 600 175"
            className="mt-5 h-44 w-full"
            role="img"
            aria-label={`Website traffic chart showing ${trafficChart.sum} page views in 30 days`}
          >
            {[0.25, 0.5, 0.75, 1].map((f) => (
              <line
                key={f}
                x1="0"
                x2="600"
                y1={145 - f * 120}
                y2={145 - f * 120}
                stroke="#E2E8F0"
                strokeDasharray="3 4"
              />
            ))}
            {trafficChart.days.map((d, idx) => {
              const x = idx * 20 + 3;
              const h = d.count > 0 ? Math.max(8, (d.count / trafficChart.max) * 116) : 3;
              return (
                <g key={d.key}>
                  <title>{`${d.label}: ${d.count} views`}</title>
                  <rect
                    x={x}
                    y={145 - h}
                    width="14"
                    height={h}
                    rx="3"
                    fill={d.count > 0 ? '#0B1A30' : '#E2E8F0'}
                  />
                </g>
              );
            })}
            <text x="2" y="166" fontSize="10" fill="#64748B">
              {trafficChart.days[0]?.label}
            </text>
            <text x="556" y="166" fontSize="10" fill="#64748B">
              Today
            </text>
          </svg>
        </section>

        <section className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="font-display text-base font-bold text-navy-900">
            Monthly Enquiries (6 Months)
          </h2>
          <p className="text-xs text-ink-secondary">Actual submissions stored in Supabase</p>

          <svg
            viewBox="0 0 360 175"
            className="mt-5 h-44 w-full"
            role="img"
            aria-label="Monthly enquiry bar chart"
          >
            {monthlyChart.months.map((m, idx) => {
              const x = idx * 58 + 14;
              const h = m.count > 0 ? Math.max(10, (m.count / monthlyChart.max) * 110) : 4;
              return (
                <g key={m.key}>
                  <title>{`${m.label}: ${m.count} enquiries`}</title>
                  <rect
                    x={x}
                    y={135 - h}
                    width="34"
                    height={h}
                    rx="5"
                    fill={m.count > 0 ? '#C8A24A' : '#E2E8F0'}
                  />
                  <text
                    x={x + 17}
                    y={130 - h}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="600"
                    fill="#0B1A30"
                  >
                    {m.count > 0 ? m.count : ''}
                  </text>
                  <text x={x + 17} y="156" textAnchor="middle" fontSize="11" fill="#64748B">
                    {m.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </section>
      </div>

      {/* Recent Enquiries, Recent Feedback, Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-navy-900">Recent Enquiries</h2>
            <button
              type="button"
              onClick={() => onNavigate('enquiries')}
              className="text-xs font-semibold text-gold-700 hover:underline"
            >
              View all
            </button>
          </div>
          {enquiries.length === 0 ? (
            <p className="mt-4 text-xs text-ink-secondary">No enquiries yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line-subtle">
              {enquiries.slice(0, 5).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-navy-900">{item.name}</p>
                    <p className="truncate text-[0.7rem] text-ink-secondary">{item.company}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[0.65rem] font-semibold ${
                      STATUS_BADGE[item.status] || STATUS_BADGE.New
                    }`}
                  >
                    {item.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-navy-900">Recent Feedback</h2>
            <button
              type="button"
              onClick={() => onNavigate('feedback')}
              className="text-xs font-semibold text-gold-700 hover:underline"
            >
              Manage
            </button>
          </div>
          {feedback.length === 0 ? (
            <p className="mt-4 text-xs text-ink-secondary">No customer feedback yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line-subtle">
              {feedback.slice(0, 5).map((fb) => (
                <li key={fb.id} className="py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-navy-900">
                      {fb.customer_name}
                    </p>
                    <span className="text-[0.7rem] font-bold text-gold-600">
                      {fb.rating}/5 ★
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[0.7rem] text-ink-secondary">{fb.message}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-line-subtle bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-navy-900">Recent Activity</h2>
            <button
              type="button"
              onClick={() => onNavigate('activity-logs')}
              className="text-xs font-semibold text-gold-700 hover:underline"
            >
              Logs
            </button>
          </div>
          {activityLogs.length === 0 ? (
            <p className="mt-4 text-xs text-ink-secondary">No admin activity recorded yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line-subtle">
              {activityLogs.slice(0, 5).map((log) => (
                <li key={log.id} className="flex items-start gap-2.5 py-2.5">
                  <Activity className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-navy-900">{log.action}</p>
                    <p className="truncate text-[0.7rem] text-ink-secondary">
                      {log.admin_email} ·{' '}
                      {log.created_at
                        ? new Date(log.created_at).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                          })
                        : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
