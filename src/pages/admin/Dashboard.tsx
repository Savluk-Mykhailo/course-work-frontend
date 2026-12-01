import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '../../api/reports';
import { sessionsApi } from '../../api/sessions';
import { settingsApi } from '../../api/settings';
import { DaysLeftTag, PageHead, QueryState, SectionHead } from '../../components/ui';
import { addDays, fmtDate, fmtDateLong, fmtInt, fmtTime, parseDate, SESSION_KIND, todayISO } from '../../lib/format';

export default function Dashboard() {
  const navigate = useNavigate();
  const today = todayISO();
  const dash = useQuery({ queryKey: ['dashboard'], queryFn: reportsApi.dashboard });
  const settings = useQuery({ queryKey: ['settings'], queryFn: settingsApi.get });
  const sessions = useQuery({
    queryKey: ['sessions', { date_from: today, date_to: today }],
    queryFn: () => sessionsApi.list({ date_from: today, date_to: today }),
  });
  const activity = useQuery({
    queryKey: ['report-activity', 'dashboard', today],
    queryFn: () => reportsApi.clientActivity({ date_from: today, date_to: today }),
  });

  const horizon = settings.data?.notify_days_before ?? 7;
  const limit = addDays(parseDate(today), horizon);

  return (
    <>
      <PageHead title="Огляд" crumb={fmtDateLong(new Date())} />

      <QueryState q={dash}>
        {(d) => (
          <div className="kpis">
            <Kpi label="Активні клієнти" value={fmtInt(d.active_clients)} />
            <Kpi label="Відвідування сьогодні" value={fmtInt(d.visits_today)} />
            <Kpi label="Заняття сьогодні" value={fmtInt(d.sessions_today)} />
            <Kpi label="Абонементи закінчуються за 7 днів" value={fmtInt(d.expiring_7d)} accent={d.expiring_7d > 0} />
            <Kpi label="Дохід за місяць, грн" value={fmtInt(d.revenue_month)} />
          </div>
        )}
      </QueryState>

      <div className="grid-12 section">
        <div className="span-7">
          <SectionHead title="Заняття сьогодні" aside={<Link to="/admin/schedule" className="small">Розклад</Link>} />
          <QueryState q={sessions} empty="Сьогодні занять немає.">
            {(list) => (
              <div className="table-scroll"><table className="t">
                <thead>
                  <tr>
                    <th>Час</th>
                    <th>Заняття</th>
                    <th>Тренер</th>
                    <th>Зал</th>
                    <th className="n">Записано</th>
                  </tr>
                </thead>
                <tbody>
                  {[...list]
                    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
                    .map((s) => (
                      <tr key={s.id} className="clickable" onClick={() => navigate(`/admin/schedule?session=${s.id}`)}>
                        <td className="tnum">
                          <strong>{fmtTime(s.starts_at)}</strong>–{fmtTime(s.ends_at)}
                        </td>
                        <td>
                          {s.title}
                          <div className="small muted">{SESSION_KIND[s.kind]}</div>
                        </td>
                        <td>{s.trainer_name}</td>
                        <td>{s.hall_name}</td>
                        <td className="n">
                          {s.booked_count}/{s.capacity}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table></div>
            )}
          </QueryState>
        </div>

        <div className="span-5">
          <SectionHead title={`Абонементи, що закінчуються (${horizon} дн.)`} />
          <QueryState q={activity}>
            {(rows) => {
              const expiring = rows
                .filter((r) => r.membership_status === 'active' && r.end_date && parseDate(r.end_date) <= limit)
                .sort((a, b) => (a.end_date ?? '').localeCompare(b.end_date ?? ''));
              if (!expiring.length) return <div className="state">Немає абонементів, що закінчуються.</div>;
              return (
                <div className="table-scroll"><table className="t">
                  <thead>
                    <tr>
                      <th>Клієнт</th>
                      <th>План</th>
                      <th className="n">Кінець</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expiring.map((r) => {
                      const days = Math.max(
                        0,
                        Math.round((parseDate(r.end_date!).getTime() - parseDate(today).getTime()) / 86400000),
                      );
                      return (
                        <tr key={r.client_id}>
                          <td>
                            <Link to={`/admin/clients/${r.client_id}`}>{r.full_name}</Link>
                            <div className="small muted">{r.phone}</div>
                          </td>
                          <td>{r.plan_name}</td>
                          <td className="n">
                            <div>{fmtDate(r.end_date)}</div>
                            <DaysLeftTag days={days} threshold={horizon} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table></div>
              );
            }}
          </QueryState>
        </div>
      </div>
    </>
  );
}

function Kpi({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`kpi${accent ? ' is-accent' : ''}`}>
      <span className="label">{label}</span>
      <span className="num">{value}</span>
    </div>
  );
}
