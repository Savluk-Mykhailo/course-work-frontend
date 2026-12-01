import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { meApi } from '../../api/me';
import { plansApi } from '../../api/plans';
import { MembershipHero } from '../../components/MembershipHero';
import { MembershipTag, PageHead, QueryState, SectionHead } from '../../components/ui';
import { fmtDate, fmtMoney, fmtTime, PLAN_KIND } from '../../lib/format';

export default function MyMembership() {
  const profile = useQuery({ queryKey: ['me', 'profile'], queryFn: meApi.profile });
  const memberships = useQuery({ queryKey: ['me', 'memberships'], queryFn: meApi.memberships });
  const bookings = useQuery({ queryKey: ['me', 'bookings'], queryFn: meApi.bookings });
  const plans = useQuery({ queryKey: ['plans', 'active'], queryFn: () => plansApi.list(true) });

  const current =
    profile.data?.active_membership ?? memberships.data?.find((m) => m.status === 'frozen') ?? null;
  const upcoming = (bookings.data ?? [])
    .filter((b) => b.status === 'booked' && new Date(b.session.starts_at) > new Date())
    .sort((a, b) => a.session.starts_at.localeCompare(b.session.starts_at))
    .slice(0, 5);

  return (
    <>
      <PageHead title="Мій абонемент" crumb={profile.data?.full_name} />
      <QueryState q={profile}>
        {() =>
          current ? (
            <MembershipHero m={current} />
          ) : (
            <div className="state">
              Активного абонемента немає. Оформити абонемент можна на рецепції клубу.
            </div>
          )
        }
      </QueryState>

      <div className="grid-12 section">
        <div className="span-6">
          <SectionHead title="Найближчі заняття" aside={<Link className="small" to="/me/schedule">Розклад</Link>} />
          <QueryState q={bookings}>
            {() =>
              upcoming.length === 0 ? (
                <div className="state">Ви ще не записані на заняття.</div>
              ) : (
                <div className="table-scroll"><table className="t">
                  <tbody>
                    {upcoming.map((b) => (
                      <tr key={b.id}>
                        <td className="tnum" style={{ whiteSpace: 'nowrap' }}>
                          <strong>{fmtDate(b.session.starts_at)}</strong> {fmtTime(b.session.starts_at)}
                        </td>
                        <td>
                          {b.session.title}
                          <div className="small muted">
                            {b.session.trainer_name} · {b.session.hall_name}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table></div>
              )
            }
          </QueryState>
        </div>
        <div className="span-6">
          <SectionHead title="Історія абонементів" />
          <QueryState q={memberships} empty="Абонементів ще немає.">
            {(list) => (
              <div className="table-scroll"><table className="t">
                <thead>
                  <tr>
                    <th>План</th>
                    <th>Період</th>
                    <th>Статус</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((m) => (
                    <tr key={m.id}>
                      <td>{m.plan_name}</td>
                      <td className="tnum">
                        {fmtDate(m.start_date)} — {fmtDate(m.end_date)}
                      </td>
                      <td>
                        <MembershipTag status={m.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )}
          </QueryState>
        </div>
      </div>

      <div className="section">
        <SectionHead title="Тарифні плани клубу" />
        <QueryState q={plans} empty="Тарифних планів немає.">
          {(list) => (
            <div className="table-scroll"><table className="t">
              <thead>
                <tr>
                  <th>Назва</th>
                  <th>Тип</th>
                  <th className="n">Днів</th>
                  <th className="n">Відвідувань</th>
                  <th className="n">Ціна</th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.name}</strong>
                      {p.description && <div className="small muted">{p.description}</div>}
                    </td>
                    <td>{PLAN_KIND[p.kind]}</td>
                    <td className="n">{p.duration_days}</td>
                    <td className="n">{p.visits_limit ?? 'Без ліміту'}</td>
                    <td className="n">{fmtMoney(p.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </QueryState>
      </div>
    </>
  );
}
