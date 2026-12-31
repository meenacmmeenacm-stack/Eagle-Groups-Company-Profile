const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHARS_RE = /^[+0-9()\-\s]{7,20}$/;

export function isValidEmail(value = '') {
  const clean = String(value).trim();
  return EMAIL_RE.test(clean);
}

export function isValidPhone(value = '') {
  const clean = String(value).trim();
  if (!PHONE_CHARS_RE.test(clean)) return false;
  const digits = clean.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function validateMatrixInput({ title }) {
  const errors = {};
  if (!String(title || '').trim()) {
    errors.title = 'Matrix title is required (e.g. Sales, Service, Accounts).';
  }
  return errors;
}

export function validateLevelInput({ level_number, contact_name, phone, email }) {
  const errors = {};
  const levelNum = Number(level_number);
  if (!Number.isInteger(levelNum) || levelNum < 1) {
    errors.level_number = 'Level must be a positive whole number (e.g. 1, 2, 3).';
  }
  if (!String(contact_name || '').trim()) {
    errors.contact_name = 'Contact name is required.';
  }

  const cleanPhone = String(phone || '').trim();
  const cleanEmail = String(email || '').trim();

  if (!cleanPhone && !cleanEmail) {
    errors.contact = 'Please provide at least a phone number or an email address.';
  }
  if (cleanPhone && !isValidPhone(cleanPhone)) {
    errors.phone = 'Enter a valid phone number (7–15 digits, optional +, spaces, or dashes).';
  }
  if (cleanEmail && !isValidEmail(cleanEmail)) {
    errors.email = 'Enter a valid email address (e.g. name@company.com).';
  }

  return errors;
}

export function isMissingEscalationTableError(error) {
  const msg = String(error?.message || '');
  const code = String(error?.code || '');
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    /escalation_matrices|escalation_matrix_levels/i.test(msg) && /not find|does not exist/i.test(msg)
  );
}
