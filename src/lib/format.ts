import type { Patient } from '@/data/types';

export const money = (n: number) => `${Math.round(n).toLocaleString('en-US')} ج`;

export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join(' ');

export function isoDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(iso: string, n: number) {
  const [y, m, d] = iso.split('-').map(Number);
  return isoDate(new Date(y, m - 1, d + n));
}

const AR = 'ar-EG-u-nu-latn';

export function dayLabel(iso: string, today: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const s = new Date(y, m - 1, d).toLocaleDateString(AR, { weekday: 'long', day: 'numeric', month: 'long' });
  if (iso === today) return `النهارده · ${s}`;
  if (iso === addDays(today, 1)) return `بكره · ${s}`;
  if (iso === addDays(today, -1)) return `امبارح · ${s}`;
  return s;
}

export function shortDate(isoDateTime: string) {
  return new Date(isoDateTime).toLocaleDateString(AR, { day: 'numeric', month: 'long' });
}

export function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 12) return 'صباح الخير';
  if (h < 17) return 'نهارك سعيد';
  return 'مساء الخير';
}

/** What the patient has been charged (done work minus discount), paid, and still owes. */
export function balance(p: Patient) {
  const plan = p.plan.reduce((a, x) => a + x.price, 0);
  const done = p.plan.filter((x) => x.done).reduce((a, x) => a + x.price, 0);
  const charged = Math.max(0, done - p.discount);
  const paid = p.payments.reduce((a, x) => a + x.amount, 0);
  return {
    planTotal: plan,
    quote: Math.max(0, plan - p.discount),
    charged,
    paid,
    owes: Math.max(0, charged - paid),
    remainingPlan: plan - done,
  };
}
