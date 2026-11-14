import { useMemo, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Session } from '../types';
import { addDays, fmtTime, MONTHS, parseDate, sameDay, startOfWeek, toISODate, WEEKDAYS } from '../lib/format';

export function useWeek() {
  const [start, setStart] = useState(() => startOfWeek(new Date()));
  const end = addDays(start, 6);
  return {
    start,
    days: Array.from({ length: 7 }, (_, i) => addDays(start, i)),
    dateFrom: toISODate(start),
    dateTo: toISODate(end),
    prev: () => setStart((s) => addDays(s, -7)),
    next: () => setStart((s) => addDays(s, 7)),
    today: () => setStart(startOfWeek(new Date())),
  };
}

export function WeekNav({ week }: { week: ReturnType<typeof useWeek> }) {
  const first = week.days[0];
  const last = week.days[6];
  const label =
    first.getMonth() === last.getMonth()
      ? `${MONTHS[first.getMonth()]} ${first.getFullYear()}`
      : `${MONTHS[first.getMonth()]} — ${MONTHS[last.getMonth()]} ${last.getFullYear()}`;
  return (
    <div className="week-nav">
      <button className="btn btn-sm" onClick={week.prev} aria-label="Попередній тиждень">
        <ChevronLeft size={16} />
      </button>
      <button className="btn btn-sm" onClick={week.today}>
        Сьогодні
      </button>
      <button className="btn btn-sm" onClick={week.next} aria-label="Наступний тиждень">
        <ChevronRight size={16} />
      </button>
      <span className="section-title" style={{ marginLeft: 8 }}>
        {label}
      </span>
    </div>
  );
}

/**
 * Hairline weekly grid. Each day column is headed by a large condensed date numeral;
 * today's column carries the single accent.
 */
export function WeekGrid({
  days,
  sessions,
  onSelect,
  markMine,
  footer,
}: {
  days: Date[];
  sessions: Session[];
  onSelect?: (s: Session) => void;
  markMine?: Set<number>;
  footer?: (day: Date) => ReactNode;
}) {
  const today = new Date();
  const byDay = useMemo(() => {
    const map = new Map<string, Session[]>();
    for (const s of [...sessions].sort((a, b) => a.starts_at.localeCompare(b.starts_at))) {
      const key = toISODate(new Date(s.starts_at));
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return map;
  }, [sessions]);

  return (
    <div className="week">
      {days.map((d, i) => {
        const iso = toISODate(d);
        const list = byDay.get(iso) ?? [];
        const isToday = sameDay(d, today);
        const isPast = !isToday && d < today;
        return (
          <section key={iso} className={`day${isToday ? ' is-today' : ''}${isPast ? ' is-past' : ''}`}>
            <header className="day-head">
              <span className="num">{String(d.getDate()).padStart(2, '0')}</span>
              <span className="dow">{WEEKDAYS[i]}</span>
            </header>
            <div className="day-body">
              {list.map((s) => {
                const pct = s.capacity > 0 ? Math.min(100, (s.booked_count / s.capacity) * 100) : 0;
                const full = s.booked_count >= s.capacity;
                return (
                  <button
                    key={s.id}
                    className={`slot${markMine?.has(s.id) ? ' is-mine' : ''}`}
                    onClick={() => onSelect?.(s)}
                    type="button"
                  >
                    <div className="time">
                      {fmtTime(s.starts_at)}–{fmtTime(s.ends_at)}
                    </div>
                    <div className="title">{s.title}</div>
                    <div className="meta">
                      {s.trainer_name} · {s.hall_name}
                    </div>
                    <div className="meta tnum">
                      {s.kind === 'individual' ? 'Індивідуальне' : 'Групове'} · {s.booked_count}/{s.capacity}
                    </div>
                    <div className={`fill${full ? ' full' : ''}`}>
                      <i style={{ width: `${pct}%` }} />
                    </div>
                  </button>
                );
              })}
            </div>
            {footer?.(d)}
          </section>
        );
      })}
    </div>
  );
}

export function isFuture(iso: string): boolean {
  return parseDate(iso).getTime() > Date.now();
}
