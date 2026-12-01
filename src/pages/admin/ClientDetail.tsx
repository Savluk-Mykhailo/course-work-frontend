import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LogIn, Pause, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { clientsApi } from '../../api/clients';
import { membershipsApi } from '../../api/memberships';
import { visitsApi } from '../../api/visits';
import { settingsApi } from '../../api/settings';
import { BookingTag, ErrorBox, MembershipTag, PageHead, QueryState, SectionHead } from '../../components/ui';
import { MembershipHero } from '../../components/MembershipHero';
import { fmtDate, fmtDateTime, fmtMoney, fmtTime, SESSION_KIND } from '../../lib/format';
import { ClientForm } from './ClientForm';
import { SellMembership } from './SellMembership';

type Tab = 'visits' | 'memberships' | 'bookings';
const VISITS_PREVIEW = 20;

export default function ClientDetail() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>('visits');
  const [editing, setEditing] = useState(false);
  const [selling, setSelling] = useState(false);
  const [notice, setNotice] = useState('');
  const [showAllVisits, setShowAllVisits] = useState(false);

  const client = useQuery({ queryKey: ['client', id], queryFn: () => clientsApi.get(id) });
  const memberships = useQuery({ queryKey: ['client', id, 'memberships'], queryFn: () => clientsApi.memberships(id) });
  const visits = useQuery({ queryKey: ['client', id, 'visits'], queryFn: () => clientsApi.visits(id), enabled: tab === 'visits' });
  const bookings = useQuery({
    queryKey: ['client', id, 'bookings'],
    queryFn: () => clientsApi.bookings(id),
    enabled: tab === 'bookings',
  });
  const settings = useQuery({ queryKey: ['settings'], queryFn: settingsApi.get });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['client', id] });
    qc.invalidateQueries({ queryKey: ['clients'] });
    qc.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const checkIn = useMutation({
    mutationFn: () => visitsApi.checkIn(id),
    onSuccess: (v) => {
      setNotice(`Відвідування зареєстровано: ${fmtDateTime(v.checked_in_at)}`);
      refresh();
      qc.invalidateQueries({ queryKey: ['visits'] });
    },
  });
  const freeze = useMutation({
    mutationFn: (args: { mid: number; on: boolean }) =>
      args.on ? membershipsApi.freeze(args.mid) : membershipsApi.unfreeze(args.mid),
    onSuccess: (_m, args) => {
      setNotice(args.on ? 'Абонемент заморожено.' : 'Абонемент розморожено.');
      refresh();
    },
  });
  const remove = useMutation({
    mutationFn: () => clientsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['clients'] });
      navigate('/admin/clients', { replace: true });
    },
  });

  const mutationError = checkIn.error || freeze.error || remove.error;

  return (
    <QueryState q={client}>
      {(c) => {
        const current = c.active_membership ?? memberships.data?.find((m) => m.status === 'frozen') ?? null;
        return (
          <>
            <PageHead
              crumb={<Link to="/admin/clients">Клієнти</Link>}
              title={c.full_name}
              actions={
                <>
                  <button className="btn btn-primary" onClick={() => checkIn.mutate()} disabled={checkIn.isPending}>
                    <LogIn size={16} />
                    Зареєструвати відвідування
                  </button>
                  <button className="btn btn-dark" onClick={() => setSelling(true)}>
                    <Plus size={16} />
                    Оформити абонемент
                  </button>
                  <button className="btn" onClick={() => setEditing(true)}>
                    <Pencil size={14} />
                    Редагувати
                  </button>
                  <button
                    className="btn btn-danger"
                    onClick={() => window.confirm(`Видалити клієнта «${c.full_name}»?`) && remove.mutate()}
                  >
                    <Trash2 size={14} />
                    Видалити
                  </button>
                </>
              }
            />

            {notice && !mutationError && <div className="ok-box">{notice}</div>}
            <ErrorBox error={mutationError} />

            <div className="grid-12">
              <div className="span-8">
                <SectionHead title="Абонемент" />
                {current ? (
                  <MembershipHero
                    m={current}
                    warnDays={settings.data?.notify_days_before ?? 7}
                    actions={
                      current.status === 'frozen' ? (
                        <button
                          className="btn btn-sm"
                          onClick={() => freeze.mutate({ mid: current.id, on: false })}
                          disabled={freeze.isPending}
                        >
                          <Play size={14} />
                          Розморозити
                        </button>
                      ) : current.status === 'active' ? (
                        <button
                          className="btn btn-sm"
                          onClick={() => freeze.mutate({ mid: current.id, on: true })}
                          disabled={freeze.isPending}
                        >
                          <Pause size={14} />
                          Заморозити
                        </button>
                      ) : null
                    }
                  />
                ) : (
                  <div className="state">Активного абонемента немає.</div>
                )}
              </div>
              <div className="span-4">
                <SectionHead title="Профіль" />
                <dl className="dl">
                  <dt>Вік</dt>
                  <dd className="tnum">{c.age}</dd>
                  <dt>Дата народження</dt>
                  <dd className="tnum">{fmtDate(c.birth_date)}</dd>
                  <dt>Телефон</dt>
                  <dd className="tnum">{c.phone}</dd>
                  <dt>Email</dt>
                  <dd style={{ overflowWrap: 'anywhere' }}>{c.email || '—'}</dd>
                  <dt>Клієнт з</dt>
                  <dd className="tnum">{fmtDate(c.created_at)}</dd>
                  <dt>За 30 днів</dt>
                  <dd>
                    <span className="num num-s">{c.visits_last_30d}</span> відвідувань
                  </dd>
                </dl>
              </div>
            </div>

            <div className="section">
              <div className="tabs">
                <button className={tab === 'visits' ? 'on' : ''} onClick={() => setTab('visits')}>
                  Відвідування
                </button>
                <button className={tab === 'memberships' ? 'on' : ''} onClick={() => setTab('memberships')}>
                  Абонементи
                </button>
                <button className={tab === 'bookings' ? 'on' : ''} onClick={() => setTab('bookings')}>
                  Записи на заняття
                </button>
              </div>

              {tab === 'visits' && (
                <QueryState q={visits} empty="Відвідувань ще немає.">
                  {(list) => {
                    const sorted = [...list].sort((a, b) => b.checked_in_at.localeCompare(a.checked_in_at));
                    const shown = showAllVisits ? sorted : sorted.slice(0, VISITS_PREVIEW);
                    return (
                      <>
                        <div className="table-scroll"><table className="t">
                          <thead>
                            <tr>
                              <th>Дата і час</th>
                              <th className="n">Абонемент №</th>
                            </tr>
                          </thead>
                          <tbody>
                            {shown.map((v) => (
                              <tr key={v.id}>
                                <td className="tnum">{fmtDateTime(v.checked_in_at)}</td>
                                <td className="n">{v.membership_id}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table></div>
                        {sorted.length > VISITS_PREVIEW && (
                          <p style={{ marginTop: 16 }}>
                            <button className="btn btn-sm" onClick={() => setShowAllVisits((s) => !s)}>
                              {showAllVisits ? 'Згорнути' : `Показати всі (${sorted.length})`}
                            </button>
                          </p>
                        )}
                      </>
                    );
                  }}
                </QueryState>
              )}

              {tab === 'memberships' && (
                <QueryState q={memberships} empty="Абонементів ще немає.">
                  {(list) => (
                    <div className="table-scroll"><table className="t">
                      <thead>
                        <tr>
                          <th className="n">№</th>
                          <th>План</th>
                          <th>Період</th>
                          <th>Статус</th>
                          <th className="n">Відвідувань залишилось</th>
                          <th className="n">Сплачено</th>
                        </tr>
                      </thead>
                      <tbody>
                        {list.map((m) => (
                          <tr key={m.id}>
                            <td className="n">{m.id}</td>
                            <td>{m.plan_name}</td>
                            <td className="tnum">
                              {fmtDate(m.start_date)} — {fmtDate(m.end_date)}
                            </td>
                            <td>
                              <MembershipTag status={m.status} />
                            </td>
                            <td className="n">{m.visits_left ?? '—'}</td>
                            <td className="n">{fmtMoney(m.price_paid)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table></div>
                  )}
                </QueryState>
              )}

              {tab === 'bookings' && (
                <QueryState q={bookings} empty="Записів на заняття немає.">
                  {(list) => (
                    <div className="table-scroll"><table className="t">
                      <thead>
                        <tr>
                          <th>Заняття</th>
                          <th>Дата</th>
                          <th>Тренер</th>
                          <th>Зал</th>
                          <th>Статус</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...list]
                          .sort((a, b) => b.session.starts_at.localeCompare(a.session.starts_at))
                          .map((b) => (
                            <tr key={b.id}>
                              <td>
                                {b.session.title}
                                <div className="small muted">{SESSION_KIND[b.session.kind]}</div>
                              </td>
                              <td className="tnum">
                                {fmtDate(b.session.starts_at)} {fmtTime(b.session.starts_at)}
                              </td>
                              <td>{b.session.trainer_name}</td>
                              <td>{b.session.hall_name}</td>
                              <td>
                                <BookingTag status={b.status} />
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table></div>
                  )}
                </QueryState>
              )}
            </div>

            {editing && <ClientForm client={c} onClose={() => setEditing(false)} />}
            {selling && <SellMembership client={c} onClose={() => setSelling(false)} />}
          </>
        );
      }}
    </QueryState>
  );
}
