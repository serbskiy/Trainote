export function localDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`;
}
export function sessionCount(n: number): string {
  const last = n % 10, teen = n % 100 >= 11 && n % 100 <= 14;
  return `${n} ${!teen && last === 1 ? 'занятие' : !teen && last >= 2 && last <= 4 ? 'занятия' : 'занятий'}`;
}
