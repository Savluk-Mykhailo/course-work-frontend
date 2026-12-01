import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '../../api/reports';
import { BarChart, WeekdayHeatmap } from '../../components/charts';
import { Field, MembershipTag, PageHead, QueryState, SectionHead } from '../../components/ui';
import { addDays, fmtDate, fmtDateTime, fmtInt, fmtMoney, MONTHS, todayISO, toISODate } from '../../lib/format';

type Tab = 'activity' | 'revenue' | 'load';

export default function Reports() {
  const [tab, setTab] = useState<Tab>('activity');
  return (
    <>
      <PageHead title="Звіти" />
      <div className="tabs">
        <button className={tab === 'activity' ? 'on' : ''} onClick={() => setTab('activity')}>
          Активність клієнтів
        </button>
        <button className={tab === 'revenue' ? 'on' : ''} onClick={() => setTab('revenue')}>
          Доходи
        </button>
        <button className={tab === 'load' ? 'on' : ''} onClick={() => setTab('load')}>
          Завантаженість тренерів і залів
        </button>
      </div>
      {tab === 'activity' && <ActivityReport />}
      {tab === 'revenue' && <RevenueReport />}
      {tab === 'load' && <LoadReport />}
    </>
  );
}

function monthStartISO(): string {
  const d = new Date();
  return toISODate(new Date(d.getFullYear(), d.getMonth(), 1));
}

function DateRange({ from, to, setFrom, setTo }: { from: string; to: string; setFrom: (s: string) => void; setTo: (s: string) => void }) {
  return (
    <>
      <Field label="Від">
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
      </Field>
      <Field label="До">
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </Field>
    </>
  );
}

// ---------------------------------------------------------------------------
function ActivityReport() {
  const [from, setFrom] = useState(monthStartISO());
  const [to, setTo] = useState(todayISO());
  const [sort, setSort] = useState<'visits' | 'name' | 'last'>('visits');
  const q = useQuery({
    queryKey: ['report-activity', from, to],
    queryFn: () => reportsApi.clientActivity({ date_from: from, date_to: to }),
    enabled: !!from && !!to,
  });

  return (
    <>
      <div className="toolbar">
        <DateRange from={from} to={to} setFrom={setFrom} setTo={setTo} />
        <Field label="Сортування">
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="visits">За кількістю відвідувань</option>
            <option value="name">За ПІБ</option>
            <option value="last">За останнім візитом</option>
          </select>
        </Field>
      </div>
      <QueryState q={q} empty="Клієнтів немає.">
        {(rows) => {
          const sorted = [...rows].sort((a, b) =>
            sort === 'visits'
              ? b.visits_count - a.visits_count
              : sort === 'name'
                ? a.full_name.localeCompare(b.full_name, 'uk')
                : (b.last_visit_at ?? '').localeCompare(a.last_visit_at ?? ''),
          );
          const total = rows.reduce((s, r) => s + r.visits_count, 0);
          const active = rows.filter((r) => r.visits_count > 0).length;
          return (
            <>
              <div className="kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 32 }}>
                <div className="kpi">
                  <span className="label">Клієнтів у звіті</span>
                  <span className="num">{fmtInt(rows.length)}</span>
                </div>
                <div className="kpi">
                  <span className="label">Відвідували за період</span>
                  <span className="num">{fmtInt(active)}</span>
                </div>
                <div className="kpi">
                  <span className="label">Відвідувань за період</span>
                  <span className="num">{fmtInt(total)}</span>
                </div>
              </div>
              <div className="table-wrap">
                <div className="table-scroll"><table className="t">
                  <thead>
                    <tr>
                      <th>ПІБ</th>
                      <th>Телефон</th>
                      <th>Абонемент</th>
                      <th>Статус</th>
                      <th className="n">Діє до</th>
                      <th className="n">Відвідувань</th>
                      <th className="n">Останній візит</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sorted.map((r) => (
                      <tr key={r.client_id}>
                        <td>
                          <Link to={`/admin/clients/${r.client_id}`}>{r.full_name}</Link>
                        </td>
                        <td className="tnum">{r.phone}</td>
                        <td>{r.plan_name ?? '—'}</td>
                        <td>
                          <MembershipTag status={r.membership_status} />
                        </td>
                        <td className="n">{fmtDate(r.end_date)}</td>
                        <td className="n">
                          <span className="num num-s">{r.visits_count}</span>
                        </td>
                        <td className="n">{fmtDateTime(r.last_visit_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table></div>
              </div>
            </>
          );
        }}
      </QueryState>
    </>
  );
}

// ---------------------------------------------------------------------------
const MONTHS_SHORT = ['Січ', 'Лют', 'Бер', 'Кві', 'Тра', 'Чер', 'Лип', 'Сер', 'Вер', 'Жов', 'Лис', 'Гру'];

/** Bucket labels come from the API; month numbers / 'YYYY-MM' are rendered as short month names. */
function bucketLabel(label: string, period: 'month' | 'year'): string {
  if (period === 'year') {
    const m = /^(?:\d{4}-)?(\d{1,2})$/.exec(label);
    if (m && +m[1] >= 1 && +m[1] <= 12) return MONTHS_SHORT[+m[1] - 1];
  } else {
    const m = /^(?:\d{4}-\d{2}-)?(\d{1,2})$/.exec(label);
    if (m) return String(+m[1]);
  }
  return label;
}

function RevenueReport() {
  const now = new Date();
  const [period, setPeriod] = useState<'month' | 'year'>('month');
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [asTable, setAsTable] = useState(false);
  const q = useQuery({
    queryKey: ['report-revenue', period, year, month],
    queryFn: () => reportsApi.revenue({ period, year, month: period === 'month' ? month : undefined }),
  });

  const isCurrent = year === now.getFullYear() && (period === 'year' || month === now.getMonth() + 1);
  const years = Array.from({ length: 6 }, (_, i) => now.getFullYear() - 4 + i);

  return (
    <>
      <div className="toolbar">
        <Field label="Період">
          <select value={period} onChange={(e) => setPeriod(e.target.value as 'month' | 'year')}>
            <option value="month">Місяць</option>
            <option value="year">Рік</option>
          </select>
        </Field>
        <Field label="Рік">
          <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </Field>
        {period === 'month' && (
          <Field label="Місяць">
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
          </Field>
        )}
      </div>
      <QueryState q={q}>
        {(r) => {
          const data = r.by_bucket.map((b) => ({ label: bucketLabel(b.label, r.period), value: b.amount }));
          let highlight: number | undefined;
          if (isCurrent) {
            if (r.period === 'year') highlight = now.getMonth();
            else {
              const idx = data.findIndex((d) => d.label === String(now.getDate()));
              highlight = idx >= 0 ? idx : undefined;
            }
          }
          const periodName = r.period === 'year' ? `${r.year}` : `${MONTHS[(r.month ?? month) - 1]} ${r.year}`;
          return (
            <>
              <div className="grid-12">
                <div className="span-4">
                  <div className="kpi" style={{ borderTop: '1px solid #111', paddingTop: 12 }}>
                    <span className="label">Дохід · {periodName}, грн</span>
                    <span className="num">{fmtInt(r.total)}</span>
                  </div>
                </div>
                <div className="span-8">
                  <SectionHead title="За тарифними планами" />
                  {r.by_plan.length === 0 ? (
                    <div className="state">Продажів за період немає.</div>
                  ) : (
                    <div className="table-scroll"><table className="t">
                      <thead>
                        <tr>
                          <th>План</th>
                          <th className="n">Продано</th>
                          <th className="n">Сума</th>
                          <th className="n">Частка</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...r.by_plan]
                          .sort((a, b) => b.amount - a.amount)
                          .map((p) => (
                            <tr key={p.plan_name}>
                              <td>{p.plan_name}</td>
                              <td className="n">{p.count}</td>
                              <td className="n">{fmtMoney(p.amount)}</td>
                              <td className="n">{r.total ? Math.round((p.amount / r.total) * 100) : 0}%</td>
                            </tr>
                          ))}
                      </tbody>
                    </table></div>
                  )}
                </div>
              </div>
              <div className="section">
                <SectionHead
                  title={r.period === 'year' ? 'Дохід за місяцями, грн' : 'Дохід за днями, грн'}
                  aside={
                    <button className="btn btn-sm" onClick={() => setAsTable(!asTable)}>
                      {asTable ? 'Діаграма' : 'Таблиця'}
                    </button>
                  }
                />
                {data.length === 0 ? (
                  <div className="state">Немає даних за період.</div>
                ) : asTable ? (
                  <div className="table-scroll"><table className="t" style={{ maxWidth: 480 }}>
                    <thead>
                      <tr>
                        <th>{r.period === 'year' ? 'Місяць' : 'День'}</th>
                        <th className="n">Сума</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.map((d, i) => (
                        <tr key={i}>
                          <td>{d.label}</td>
                          <td className="n">{fmtMoney(d.value)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table></div>
                ) : (
                  <BarChart data={data} highlight={highlight} format={fmtMoney} />
                )}
              </div>
            </>
          );
        }}
      </QueryState>
    </>
  );
}

// ---------------------------------------------------------------------------
function LoadReport() {
  const [from, setFrom] = useState(toISODate(addDays(new Date(), -27)));
  const [to, setTo] = useState(todayISO());
  const q = useQuery({
    queryKey: ['report-load', from, to],
    queryFn: () => reportsApi.load({ date_from: from, date_to: to }),
    enabled: !!from && !!to,
  });
  return (
    <>
      <div className="toolbar">
        <DateRange from={from} to={to} setFrom={setFrom} setTo={setTo} />
      </div>
      <QueryState q={q}>
        {(r) => (
          <>
            <SectionHead title="Тренери — кількість занять за днями тижня" />
            {r.trainers.length === 0 ? (
              <div className="state">Немає даних.</div>
            ) : (
              <WeekdayHeatmap
                nameHeader="Тренер"
                totalHeader="Записів"
                unit="зан."
                rows={r.trainers.map((t) => ({
                  key: t.trainer_id,
                  name: t.name,
                  values: t.by_weekday,
                  total: fmtInt(t.booked_total),
                }))}
              />
            )}
            <div className="section">
              <SectionHead title="Зали — зайняті місця за днями тижня" />
              {r.halls.length === 0 ? (
                <div className="state">Немає даних.</div>
              ) : (
                <WeekdayHeatmap
                  nameHeader="Зал"
                  totalHeader="Заповненість"
                  unit="місць"
                  rows={r.halls.map((h) => ({
                    key: h.hall_id,
                    name: h.name,
                    values: h.by_weekday,
                    total: `${Math.round(h.occupancy_pct)}%`,
                  }))}
                />
              )}
            </div>
            <p className="muted small" style={{ marginTop: 16 }}>
              Насиченість клітинки пропорційна значенню; найзавантаженіший день кожного рядка обведено.
            </p>
          </>
        )}
      </QueryState>
    </>
  );
}
