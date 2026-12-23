function normalizeKey(value) {
  return String(value || '').trim().toLowerCase();
}

function normalizePhone(value) {
  return String(value || '').replace(/\D/g, '');
}

function isAfter(value, current) {
  if (!value) return false;
  if (!current) return true;
  return new Date(value).getTime() > new Date(current).getTime();
}

function isBefore(value, current) {
  if (!value) return false;
  if (!current) return true;
  return new Date(value).getTime() < new Date(current).getTime();
}

/**
 * Builds one customer record per email/phone from website enquiries and
 * feedback. This keeps the Customers module useful immediately, without
 * requiring a separate customer table or duplicating contact data.
 */
export function buildCustomerDirectory(enquiries = [], feedback = []) {
  const customers = new Map();

  const getCustomer = ({ name, email, phone }) => {
    const key =
      normalizeKey(email) ||
      normalizePhone(phone) ||
      `name:${normalizeKey(name)}`;
    if (!customers.has(key)) {
      customers.set(key, {
        id: key,
        name: name || 'Website customer',
        email: email || '',
        phone: phone || '',
        companies: new Set(),
        enquiryCount: 0,
        feedbackCount: 0,
        ratings: [],
        latestStatus: '',
        latestMessage: '',
        latestAt: null,
        firstAt: null,
      });
    }
    const customer = customers.get(key);
    if (!customer.name && name) customer.name = name;
    if (!customer.email && email) customer.email = email;
    if (!customer.phone && phone) customer.phone = phone;
    return customer;
  };

  for (const enquiry of enquiries) {
    const customer = getCustomer({
      name: enquiry.name,
      email: enquiry.email,
      phone: enquiry.phone,
    });
    customer.enquiryCount += 1;
    if (enquiry.company) customer.companies.add(enquiry.company);
    if (isBefore(enquiry.created_at, customer.firstAt)) {
      customer.firstAt = enquiry.created_at;
    }
    if (isAfter(enquiry.created_at, customer.latestAt)) {
      customer.latestAt = enquiry.created_at;
      customer.latestStatus = enquiry.status || 'New';
      customer.latestMessage = enquiry.subject || enquiry.message || '';
      customer.name = enquiry.name || customer.name;
      customer.phone = enquiry.phone || customer.phone;
    }
  }

  for (const item of feedback) {
    const customer = getCustomer({
      name: item.customer_name,
      email: item.email,
      phone: '',
    });
    customer.feedbackCount += 1;
    if (Number(item.rating)) customer.ratings.push(Number(item.rating));
    if (item.category) customer.companies.add(item.category);
    if (isBefore(item.created_at, customer.firstAt)) {
      customer.firstAt = item.created_at;
    }
    if (isAfter(item.created_at, customer.latestAt)) {
      customer.latestAt = item.created_at;
      customer.latestStatus = item.status || 'Feedback';
      customer.latestMessage = item.message || '';
      customer.name = item.customer_name || customer.name;
    }
  }

  return [...customers.values()]
    .map((customer) => ({
      ...customer,
      companies: [...customer.companies],
      totalInteractions: customer.enquiryCount + customer.feedbackCount,
      averageRating: customer.ratings.length
        ? customer.ratings.reduce((sum, rating) => sum + rating, 0) /
          customer.ratings.length
        : null,
    }))
    .sort(
      (a, b) =>
        new Date(b.latestAt || 0).getTime() -
        new Date(a.latestAt || 0).getTime()
    );
}

function escapeCsvValue(value) {
  const text = Array.isArray(value) ? value.join('; ') : String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function downloadCsv(filename, rows) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.map(escapeCsvValue).join(','),
    ...rows.map((row) => headers.map((header) => escapeCsvValue(row[header])).join(',')),
  ].join('\n');
  const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function formatAdminDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
