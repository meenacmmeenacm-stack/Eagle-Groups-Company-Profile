import { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  Eye,
  FileDown,
  Inbox,
  Printer,
  Star,
  Users,
} from 'lucide-react';
import {
  buildCustomerDirectory,
  downloadCsv,
  formatAdminDate,
} from '../../lib/adminInsights';
import { exportEnquiriesToCsv } from '../../lib/contactUtils';

const RANGE_OPTIONS = [
  { id: 'all', label: 'All time', days: null },
  { id: '7', label: 'Last 7 days', days: 7 },
  { id: '30', label: 'Last 30 days', days: 30 },
  { id: '90', label: 'Last 90 days', days: 90 },
];

function withinRange(item, days) {
  if (!days) return true;
  if (!item.created_at) return false;
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return new Date(item.created_at).getTime() >= cutoff;
}

function countBy(items, getKey) {
  const counts = new Map();
  for (const item of items) {
    const key = getKey(item) || 'Not specified';
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

function Breakdown({ title, rows, emptyText }) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  return (
    <section className="rounded-2xl border border-line-subtle bg-white p-5 shadow-sm sm:p-6">
      <h3 className="font-display text-base font-bold text-navy-900">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-ink-secondary">{emptyText}</p>
      ) : (
        <div className="mt-5 space-y-4">
          {rows.map((row) => (
            <div key={row.label}>
              <div className="mb-1.5 flex items-center justify-between gap-4 text-xs">
                <span className="truncate font-semibold text-navy-900">{row.label}</span>
                <span className="shrink-0 font-bold text-gold-700">{row.count}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-navy-900 to-gold-500"
                  style={{ width: `${Math.max(4, (row.count / max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function AdminReportsTab({
  pageViews,
  enquiries,
  feedback,
  services,
  companies,
  mediaItems,
  brochures,
}) {
  const [rangeId, setRangeId] = useState('30');
  const range = RANGE_OPTIONS.find((option) => option.id === rangeId) || RANGE_OPTIONS[0];

  const filteredPageViews = useMemo(
    () => pageViews.filter((item) => withinRange(item, range.days)),
    [pageViews, range.days]
  );
  const filteredEnquiries = useMemo(
    () => enquiries.filter((item) => withinRange(item, range.days)),
    [enquiries, range.days]
  );
  const filteredFeedback = useMemo(
    () => feedback.filter((item) => withinRange(item, range.days)),
    [feedback, range.days]
  );
  const customers = useMemo(
    () => buildCustomerDirectory(filteredEnquiries, filteredFeedback),
    [filteredEnquiries, filteredFeedback]
  );

  const averageRating = filteredFeedback.length
    ? filteredFeedback.reduce((sum, item) => sum + Number(item.rating || 0), 0) /
      filteredFeedback.length
    : 0;
  const conversionRate = filteredPageViews.length
    ? (filteredEnquiries.length / filteredPageViews.length) * 100
    : 0;

  const monthlyEnquiries = useMemo(() => {
    const months = [];
    const now = new Date();
    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const count = enquiries.filter((item) => {
        if (!item.created_at) return false;
        const created = new Date(item.created_at);
        return (
          created.getFullYear() === date.getFullYear() &&
          created.getMonth() === date.getMonth()
        );
      }).length;
      months.push({
        label: date.toLocaleDateString('en-IN', { month: 'short' }),
        count,
      });
    }
    return months;
  }, [enquiries]);
  const maxMonthly = Math.max(1, ...monthlyEnquiries.map((month) => month.count));

  const stats = [
    {
      label: 'Page views',
      value: filteredPageViews.length,
      icon: Eye,
      note: range.label,
    },
    {
      label: 'Enquiries',
      value: filteredEnquiries.length,
      icon: Inbox,
      note: `${conversionRate.toFixed(1)}% enquiry conversion`,
    },
    {
      label: 'Customers',
      value: customers.length,
      icon: Users,
      note: 'Unique contacts in period',
    },
    {
      label: 'Average rating',
      value: averageRating ? `${averageRating.toFixed(1)}/5` : '—',
      icon: Star,
      note: `${filteredFeedback.length} feedback entries`,
    },
  ];

  const exportSummary = () => {
    downloadCsv('eagle-groups-report-summary.csv', [
      {
        Period: range.label,
        'Page views': filteredPageViews.length,
        Enquiries: filteredEnquiries.length,
        Customers: customers.length,
        Feedback: filteredFeedback.length,
        'Average rating': averageRating ? averageRating.toFixed(2) : '',
        'Enquiry conversion %': conversionRate.toFixed(2),
        'Published services': services.filter((item) => item.is_published !== false).length,
        Companies: companies.length,
        'Gallery items': mediaItems.length,
        Brochures: brochures.length,
        'Brochure downloads': brochures.reduce(
          (sum, item) => sum + Number(item.download_count || 0),
          0
        ),
        Generated: formatAdminDate(new Date().toISOString()),
      },
    ]);
  };

  const exportCustomers = () => {
    downloadCsv(
      'eagle-groups-customers-report.csv',
      customers.map((customer) => ({
        Name: customer.name,
        Email: customer.email,
        Phone: customer.phone,
        Companies: customer.companies,
        Enquiries: customer.enquiryCount,
        Feedback: customer.feedbackCount,
        'Latest status': customer.latestStatus,
        'Latest contact': formatAdminDate(customer.latestAt),
      }))
    );
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-line-subtle bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
              <BarChart3 className="h-5 w-5 text-gold-600" aria-hidden="true" />
              Business Reports
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-secondary">
              Review website performance, customer enquiries, feedback, and content activity.
              Export the data for management meetings or print this report.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={rangeId}
              onChange={(event) => setRangeId(event.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-navy-900"
              aria-label="Report period"
            >
              {RANGE_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 hover:border-gold-500"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <article
                key={stat.label}
                className="rounded-xl border border-line-subtle bg-surface-muted p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-secondary">
                    {stat.label}
                  </p>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-gold-400">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 font-display text-3xl font-bold text-navy-900">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-ink-secondary">{stat.note}</p>
              </article>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-line-subtle pt-5">
          <button
            type="button"
            onClick={exportSummary}
            className="inline-flex items-center gap-2 rounded-md bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gold-500 hover:text-navy-950"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Summary CSV
          </button>
          <button
            type="button"
            onClick={() => exportEnquiriesToCsv(filteredEnquiries)}
            disabled={filteredEnquiries.length === 0}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 hover:border-gold-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileDown className="h-4 w-4" aria-hidden="true" />
            Enquiries CSV
          </button>
          <button
            type="button"
            onClick={exportCustomers}
            disabled={customers.length === 0}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 hover:border-gold-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            Customers CSV
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-line-subtle bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-navy-900">
              Enquiry Trend
            </h3>
            <p className="mt-1 text-xs text-ink-secondary">Last six calendar months</p>
          </div>
          <p className="text-xs font-semibold text-gold-700">
            {enquiries.length} total enquiries recorded
          </p>
        </div>
        <div className="mt-7 grid h-44 grid-cols-6 items-end gap-3 sm:gap-5">
          {monthlyEnquiries.map((month) => (
            <div key={month.label} className="flex h-full flex-col items-center justify-end gap-2">
              <span className="text-xs font-bold text-navy-900">{month.count}</span>
              <div
                className="w-full max-w-14 rounded-t-lg bg-gradient-to-t from-navy-900 to-gold-500"
                style={{ height: `${Math.max(4, (month.count / maxMonthly) * 72)}%` }}
                title={`${month.label}: ${month.count} enquiries`}
              />
              <span className="text-xs font-semibold text-ink-secondary">{month.label}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Breakdown
          title="Enquiries by Company"
          rows={countBy(filteredEnquiries, (item) => item.company)}
          emptyText="No enquiries in this period."
        />
        <Breakdown
          title="Enquiry Status"
          rows={countBy(filteredEnquiries, (item) => item.status || 'New')}
          emptyText="No enquiry statuses to report."
        />
        <Breakdown
          title="Most Viewed Pages"
          rows={countBy(filteredPageViews, (item) => item.page_path).slice(0, 6)}
          emptyText="No page views recorded in this period."
        />
      </div>

      <section className="rounded-2xl border border-line-subtle bg-navy-900 p-5 text-white shadow-sm sm:p-6">
        <h3 className="font-display text-base font-bold">Website Content Summary</h3>
        <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-5">
          {[
            ['Companies', companies.length],
            [
              'Published services',
              services.filter((item) => item.is_published !== false).length,
            ],
            ['Gallery items', mediaItems.length],
            ['Brochures', brochures.length],
            [
              'Brochure downloads',
              brochures.reduce(
                (sum, item) => sum + Number(item.download_count || 0),
                0
              ),
            ],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="font-display text-2xl font-bold text-gold-400">{value}</p>
              <p className="mt-1 text-xs font-medium text-slate-300">{label}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
