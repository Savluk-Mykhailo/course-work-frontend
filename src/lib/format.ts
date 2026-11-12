import type { BookingStatus, MembershipStatus, NotificationKind, PlanKind, SessionKind } from '../types';

// ---------- Dates (local time, contract uses naive ISO strings) ----------
const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function parseDate(s: string): Date {
  // 'YYYY-MM-DD' would be parsed as UTC by Date; force local midnight.
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(s);
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function startOfWeek(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const wd = (r.getDay() + 6) % 7; // 0 = Mon
  return addDays(r, -wd);
}

export function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Weekday index used by the contract: 0 = Monday. */
export function weekdayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

export const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
export const WEEKDAYS = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', "П'ятниця", 'Субота', 'Неділя'];
export const MONTHS = [
  'Січень',
  'Лютий',
  'Березень',
  'Квітень',
  'Травень',
  'Червень',
  'Липень',
  'Серпень',
  'Вересень',
  'Жовтень',
  'Листопад',
  'Грудень',
];
const MONTHS_GEN = [
  'січня',
  'лютого',
  'березня',
  'квітня',
  'травня',
  'червня',
  'липня',
  'серпня',
  'вересня',
  'жовтня',
  'листопада',
  'грудня',
];

export function fmtDate(s: string | null | undefined): string {
  if (!s) return '—';
  const d = parseDate(s);
  if (isNaN(d.getTime())) return s;
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

export function fmtDateLong(d: Date): string {
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}`;
}

export function fmtTime(s: string): string {
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fmtDateTime(s: string | null | undefined): string {
  if (!s) return '—';
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;
  return `${fmtDate(toISODate(d))} ${fmtTime(s)}`;
}

/** 'YYYY-MM-DD' + 'HH:MM' → 'YYYY-MM-DDTHH:MM:00' */
export function joinDateTime(date: string, time: string): string {
  return `${date}T${time.length === 5 ? time + ':00' : time}`;
}

export function splitDateTime(s: string): { date: string; time: string } {
  const d = new Date(s);
  return { date: toISODate(d), time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
}

export function hhmm(s: string): string {
  return s.slice(0, 5);
}

// ---------- Money ----------
const money = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 2 });
export function fmtMoney(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—';
  return `${money.format(n)} грн`;
}
export function fmtInt(n: number): string {
  return money.format(n);
}

// ---------- Labels ----------
export const MEMBERSHIP_STATUS: Record<MembershipStatus, string> = {
  active: 'Активний',
  expired: 'Закінчився',
  exhausted: 'Вичерпано',
  frozen: 'Заморожено',
};

export const PLAN_KIND: Record<PlanKind, string> = {
  single: 'Разове відвідування',
  monthly: 'Місячний',
  quarterly: 'Квартальний',
  yearly: 'Річний',
  pack: 'Пакет відвідувань',
};

export const SESSION_KIND: Record<SessionKind, string> = {
  group: 'Групове',
  individual: 'Індивідуальне',
};

export const BOOKING_STATUS: Record<BookingStatus, string> = {
  booked: 'Записаний',
  cancelled: 'Скасовано',
  attended: 'Відвідав',
};

export const NOTIFICATION_KIND: Record<NotificationKind, string> = {
  membership_expiring: 'Закінчується абонемент',
  membership_expired: 'Абонемент закінчився',
  info: 'Інформація',
};

/** Ukrainian plural: plural(5, ['день','дні','днів']) */
export function plural(n: number, forms: [string, string, string]): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}
