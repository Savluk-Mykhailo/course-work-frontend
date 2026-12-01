import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { clientsApi } from '../../api/clients';
import { DaysLeftTag, MembershipTag, PageHead, QueryState } from '../../components/ui';
import { ClientForm } from './ClientForm';

const SIZE = 20;

export default function Clients() {
  const navigate = useNavigate();
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(input.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [input]);

  const q = useQuery({
    queryKey: ['clients', { search, page }],
    queryFn: () => clientsApi.list({ search, page, size: SIZE }),
    placeholderData: keepPreviousData,
  });
  const pages = q.data ? Math.max(1, Math.ceil(q.data.total / SIZE)) : 1;

  return (
    <>
      <PageHead
        title="Клієнти"
        actions={
          <button className="btn btn-primary" onClick={() => setCreating(true)}>
            <Plus size={16} />
            Новий клієнт
          </button>
        }
      />
      <div className="toolbar">
        <label className="field" style={{ minWidth: 320 }}>
          <span>Пошук</span>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 11 }} />
            <input
              className="input"
              style={{ paddingLeft: 30 }}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="ПІБ, телефон або email"
            />
          </div>
        </label>
        {q.data && (
          <span className="muted small" style={{ paddingBottom: 10 }}>
            Знайдено: <span className="tnum">{q.data.total}</span>
          </span>
        )}
      </div>

      <QueryState q={q} empty={search ? 'Нічого не знайдено.' : 'Клієнтів ще немає.'} isEmpty={(d) => d.items.length === 0}>
        {(d) => (
          <>
            <div className="table-wrap">
              <div className="table-scroll"><table className="t">
                <thead>
                  <tr>
                    <th>ПІБ</th>
                    <th className="n">Вік</th>
                    <th>Телефон</th>
                    <th>Абонемент</th>
                    <th>Статус</th>
                    <th className="n">Залишилось</th>
                    <th className="n">Відвідувань за 30 дн.</th>
                  </tr>
                </thead>
                <tbody>
                  {d.items.map((c) => (
                    <tr key={c.id} className="clickable" onClick={() => navigate(`/admin/clients/${c.id}`)}>
                      <td>
                        <strong>{c.full_name}</strong>
                        <div className="small muted">{c.email}</div>
                      </td>
                      <td className="n">{c.age}</td>
                      <td className="tnum">{c.phone}</td>
                      <td>{c.active_membership?.plan_name ?? '—'}</td>
                      <td>
                        <MembershipTag status={c.active_membership?.status} />
                      </td>
                      <td className="n">
                        {c.active_membership ? <DaysLeftTag days={c.active_membership.days_left} /> : '—'}
                      </td>
                      <td className="n">{c.visits_last_30d}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            </div>
            {pages > 1 && (
              <div className="pager">
                <button className="btn btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  Назад
                </button>
                <span className="tnum">
                  {page} / {pages}
                </span>
                <button className="btn btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                  Далі
                </button>
              </div>
            )}
          </>
        )}
      </QueryState>

      {creating && (
        <ClientForm onClose={() => setCreating(false)} onSaved={(c) => navigate(`/admin/clients/${c.id}`)} />
      )}
    </>
  );
}
