const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidEmail(email) {
  return typeof email === "string" && EMAIL_REGEX.test(email.trim());
}

function isPositiveInt(val) {
  const num = Number(val);
  return Number.isInteger(num) && num > 0;
}

function parsePage(val, fallback = 1) {
  const num = Number.parseInt(val, 10);
  if (!Number.isInteger(num) || num < 1) return fallback;
  return Math.min(num, 500);
}

function isValidDateString(dateStr) {
  if (typeof dateStr !== "string" || !DATE_REGEX.test(dateStr)) return false;
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(dateStr);
}

function sanitizeString(val, maxLen = 200) {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

module.exports = {
  isValidEmail,
  isPositiveInt,
  parsePage,
  isValidDateString,
  sanitizeString
};
