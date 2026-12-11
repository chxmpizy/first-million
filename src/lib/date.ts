/** วันที่ตามเวลาเครื่อง ในรูปแบบ YYYY-MM-DD (ไม่ใช้ toISOString เพราะจะเพี้ยนเป็น UTC) */
export function toDay(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function parseDay(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function isValidDay(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return toDay(parseDay(s)) === s;
}

export function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export const thaiShort = (d: Date) =>
  d.toLocaleDateString('th-TH-u-ca-gregory', { day: 'numeric', month: 'short' });

export const thaiLong = (d: Date) =>
  d.toLocaleDateString('th-TH-u-ca-gregory', { weekday: 'long', day: 'numeric', month: 'long' });

export const baht = (n: number) => '฿' + Math.round(n).toLocaleString('en-US');
