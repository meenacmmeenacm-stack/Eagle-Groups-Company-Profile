import { useMemo, useState } from 'react';
import {
  Download,
  Inbox,
  Mail,
  MessageCircle,
  Phone,
  Repeat2,
  Search,
  Star,
  UserRoundCheck,
  Users,
} from 'lucide-react';
import {
  buildCustomerDirectory,
  downloadCsv,
  formatAdminDate,
} from '../../lib/adminInsights';
import { buildMailtoHref, buildTelHref, buildWhatsAppHref } from '../../lib/contactUtils';

const STATUS_BADGE = {
  New: 'border-gold-500/40 bg-gold-500/15 text-gold-700',
  'In Progress': 'border-blue-200 bg-blue-50 text-blue-700',
  Contacted: 'border-blue-200 bg-blue-50 text-blue-700',
  Responded: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  Closed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  Pending: 'border-gold-500/40 bg-gold-500/15 text-gold-700',
  Approved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  Rejected: 'border-red-200 bg-red-50 text-red-700',
};

export function AdminCustomersTab({ enquiries, feedback, onViewEnquiries }) {
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('latest');

  const customers = useMemo(
    () => buildCustomerDirectory(enquiries, feedback),
    [enquiries, feedback]
  );

  const companies = useMemo(
    () => [...new Set(customers.flatMap((customer) => customer.companies))].sort(),
    [customers]
  );
  const statuses = useMemo(
    () =>
      [...new Set(customers.map((customer) => customer.latestStatus).filter(Boolean))].sort(),
    [customers]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const result = customers.filter((customer) => {
      if (companyFilter !== 'All' && !customer.companies.includes(companyFilter)) {
        return false;
      }
      if (statusFilter !== 'All' && customer.latestStatus !== statusFilter) return false;
      if (!query) return true;
      return [customer.name, customer.email, customer.phone, customer.latestMessage]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });

    return [...result].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'interactions') {
        return b.totalInteractions - a.totalInteractions;
      }
      return (
        new Date(b.latestAt || 0).getTime() -
        new Date(a.latestAt || 0).getTime()
      );
    });
  }, [customers, search, companyFilter, statusFilter, sortBy]);

  const stats = [
    {
      label: 'Total customers',
      value: customers.length,
      icon: Users,
      note: 'Unique website contacts',
    },
    {
      label: 'New leads',
      value: customers.filter((customer) => customer.latestStatus === 'New').length,
      icon: UserRoundCheck,
      note: 'Waiting for first response',
    },
    {
      label: 'Repeat customers',
      value: customers.filter((customer) => customer.totalInteractions > 1).length,
      icon: Repeat2,
      note: 'More than one interaction',
    },
    {
      label: 'Customer feedback',
      value: feedback.length,
      icon: Star,
      note: 'Reviews received',
    },
  ];

  const exportCustomers = () => {
    downloadCsv(
      'eagle-groups-customers.csv',
      filtered.map((customer) => ({
        Name: customer.name,
        Email: customer.email,
        Phone: customer.phone,
        Companies: customer.companies,
        Enquiries: customer.enquiryCount,
        Feedback: customer.feedbackCount,
        'Latest status': customer.latestStatus,
        'First contact': formatAdminDate(customer.firstAt),
        'Latest contact': formatAdminDate(customer.latestAt),
        'Latest message': customer.latestMessage,
      }))
    );
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-line-subtle bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-navy-900">
              Customer Directory
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-secondary">
              Customers are automatically organised from website enquiries and feedback,
              so your team can search contacts, see repeat interest, and follow up quickly.
            </p>
          </div>
          <button
            type="button"
            onClick={exportCustomers}
            disabled={filtered.length === 0}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-gold-500 hover:text-navy-950 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV ({filtered.length})
          </button>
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
      </section>

      <section className="rounded-2xl border border-line-subtle bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[1fr_220px_190px_190px]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customer, email, phone, or message..."
              className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-navy-900"
            />
          </div>
          <select
            value={companyFilter}
            onChange={(event) => setCompanyFilter(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900"
            aria-label="Filter customers by company"
          >
            <option value="All">All companies</option>
            {companies.map((company) => (
              <option key={company} value={company}>
                {company}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900"
            aria-label="Filter customers by status"
          >
            <option value="All">All statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900"
            aria-label="Sort customers"
          >
            <option value="latest">Latest contact</option>
            <option value="interactions">Most interactions</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Users className="mx-auto h-10 w-10 text-gold-600" aria-hidden="true" />
          <h3 className="mt-3 font-display text-base font-bold text-navy-900">
            No customers found
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-secondary">
            New website enquiries and feedback will automatically appear here as customer
            records.
          </p>
        </div>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-line-subtle bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="border-b border-line-subtle bg-surface-muted text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                <tr>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Interested in</th>
                  <th className="px-5 py-3.5">Activity</th>
                  <th className="px-5 py-3.5">Latest contact</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Follow up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {filtered.map((customer) => (
                  <tr key={customer.id} className="align-top hover:bg-surface-muted/45">
                    <td className="px-5 py-4">
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-900 font-display text-sm font-bold text-gold-400">
                          {customer.name.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-navy-900">{customer.name}</p>
                          {customer.email && (
                            <p className="truncate text-xs text-ink-secondary">
                              {customer.email}
                            </p>
                          )}
                          {customer.phone && (
                            <p className="text-xs text-ink-secondary">{customer.phone}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="max-w-[220px] px-5 py-4 text-xs leading-relaxed text-ink-secondary">
                      {customer.companies.length
                        ? customer.companies.join(', ')
                        : 'General enquiry'}
                    </td>
                    <td className="px-5 py-4 text-xs leading-relaxed text-ink-secondary">
                      <p>
                        <strong className="text-navy-900">{customer.enquiryCount}</strong>{' '}
                        enquiries
                      </p>
                      <p>
                        <strong className="text-navy-900">{customer.feedbackCount}</strong>{' '}
                        feedback
                      </p>
                      {customer.averageRating && (
                        <p>Average rating {customer.averageRating.toFixed(1)}/5</p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <p className="whitespace-nowrap text-xs font-semibold text-navy-900">
                        {formatAdminDate(customer.latestAt)}
                      </p>
                      {customer.latestMessage && (
                        <p className="mt-1 line-clamp-2 max-w-[240px] text-xs leading-relaxed text-ink-secondary">
                          {customer.latestMessage}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[0.68rem] font-bold ${
                          STATUS_BADGE[customer.latestStatus] ||
                          'border-slate-200 bg-slate-50 text-slate-700'
                        }`}
                      >
                        {customer.latestStatus || 'Active'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        {customer.email && (
                          <a
                            href={buildMailtoHref(customer.email)}
                            aria-label={`Email ${customer.name}`}
                            title="Email customer"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-navy-900 hover:border-gold-500 hover:text-gold-700"
                          >
                            <Mail className="h-4 w-4" aria-hidden="true" />
                          </a>
                        )}
                        {customer.phone && (
                          <>
                            <a
                              href={buildTelHref(customer.phone)}
                              aria-label={`Call ${customer.name}`}
                              title="Call customer"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-navy-900 hover:border-gold-500 hover:text-gold-700"
                            >
                              <Phone className="h-4 w-4" aria-hidden="true" />
                            </a>
                            <a
                              href={buildWhatsAppHref(
                                customer.phone,
                                `Hello ${customer.name}, thank you for contacting Eagle Groups.`
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`WhatsApp ${customer.name}`}
                              title="WhatsApp customer"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-navy-900 hover:border-gold-500 hover:text-gold-700"
                            >
                              <MessageCircle className="h-4 w-4" aria-hidden="true" />
                            </a>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={onViewEnquiries}
                          aria-label={`View enquiries from ${customer.name}`}
                          title="View enquiries"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-gold-400 hover:bg-gold-500 hover:text-navy-950"
                        >
                          <Inbox className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
