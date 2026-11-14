import type { ReactNode } from 'react';
import type { Membership } from '../types';
import { fmtDate, fmtMoney, plural } from '../lib/format';
import { MembershipTag } from './ui';

/** Oversized "days left" numeral with the membership facts set beside it on a hairline grid. */
export function MembershipHero({
  m,
  warnDays = 7,
  actions,
}: {
  m: Membership;
  warnDays?: number;
  actions?: ReactNode;
}) {
  const warn = m.status === 'active' && m.days_left <= warnDays;
  return (
    <div className="hero">
      <div className="big">
        <span className={`num num-xxl${warn ? ' accent' : ''}`}>{m.days_left}</span>
        <span className="label">
          {plural(m.days_left, ['день залишився', 'дні залишилось', 'днів залишилось'])}
        </span>
      </div>
      <div className="facts">
        <div className="fact">
          <span className="label">Тарифний план</span>
          <span className="v">{m.plan_name}</span>
        </div>
        <div className="fact">
          <span className="label">Статус</span>
          <span className="v">
            <MembershipTag status={m.status} />
          </span>
        </div>
        <div className="fact">
          <span className="label">Початок</span>
          <span className="v tnum">{fmtDate(m.start_date)}</span>
        </div>
        <div className="fact">
          <span className="label">Закінчення</span>
          <span className="v tnum">{fmtDate(m.end_date)}</span>
        </div>
        <div className="fact">
          <span className="label">Залишок відвідувань</span>
          {m.visits_left === null ? (
            <span className="v">Без ліміту</span>
          ) : (
            <span className={`v num num-m${m.visits_left <= 2 ? ' accent' : ''}`}>{m.visits_left}</span>
          )}
        </div>
        <div className="fact">
          <span className="label">Сплачено</span>
          <span className="v tnum">{fmtMoney(m.price_paid)}</span>
        </div>
        {actions && <div className="fact" style={{ gridColumn: '1 / -1', flexDirection: 'row', gap: 8 }}>{actions}</div>}
      </div>
    </div>
  );
}
