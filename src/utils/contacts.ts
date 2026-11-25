/** Normalize formatting without guessing international country codes. */
export function normalizePhone(value?: string | null): string {
  const raw = (value ?? '').trim();
  const digits = raw.replace(/\D/g, '');
  if (!raw.startsWith('+') && digits.length === 11 && digits.startsWith('8')) return '7' + digits.slice(1);
  return digits;
}
export function normalizeTelegram(value?: string | null): string {
  return (value ?? '').trim().replace(/^@+/, '');
}
export function isTelegramUsername(value: string): boolean {
  return /^[A-Za-z][A-Za-z0-9_]{0,31}$/.test(value);
}
