import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { trainersApi } from '../../api/trainers';
import type { WorkSlotInput } from '../../types';
import { ErrorBox, MembershipTag, PageHead, QueryState, SectionHead } from '../../components/ui';
import { hhmm, WEEKDAYS, WEEKDAYS_SHORT } from '../../lib/format';
import { TrainerForm } from './Trainers';

export default function TrainerDetail() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const trainer = useQuery({ queryKey: ['trainer', id], queryFn: () => trainersApi.get(id) });
  const clients = useQuery({ queryKey: ['trainer', id, 'clients'], queryFn: () => trainersApi.clients(id) });
  const remove = useMutation({
    mutationFn: () => trainersApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trainers'] });
      navigate('/admin/trainers', { replace: true });
    },
  });

  return (
    <QueryState q={trainer}>
      {(t) => (
        <>
          <PageHead
            crumb={<Link to="/admin/trainers">Тренери</Link>}
            title={t.full_name}
            actions={
              <>
                <button className="btn" onClick={() => setEditing(true)}>
                  <Pencil size={14} />
                  Редагувати
                </button>
                <button
                  className="btn btn-danger"
                  onClick={() => window.confirm(`Видалити тренера «${t.full_name}»?`) && remove.mutate()}
                >
                  <Trash2 size={14} />
                  Видалити
                </button>
              </>
            }
          />
          <ErrorBox error={remove.error} />

          <div className="grid-12">
            <div className="span-4">
              <SectionHead title="Профіль" />
              <dl className="dl">
                <dt>Спеціалізація</dt>
                <dd>{t.specialization}</dd>
                <dt>Телефон</dt>
                <dd className="tnum">{t.phone || '—'}</dd>
                <dt>Клієнтів</dt>
                <dd>
                  <span className="num num-m">{t.client_count}</span>
                </dd>
              </dl>
              {t.bio && <p style={{ marginTop: 16, maxWidth: '60ch' }}>{t.bio}</p>}
            </div>
            <div className="span-8">
              <ScheduleEditor
                trainerId={t.id}
                initial={t.schedule.map(({ weekday, start_time, end_time }) => ({
                  weekday,
                  start_time: hhmm(start_time),
                  end_time: hhmm(end_time),
                }))}
              />
            </div>
          </div>

          <div className="section">
            <SectionHead title="Клієнти тренера" />
            <QueryState q={clients} empty="Клієнтів, записаних до цього тренера, ще немає.">
              {(list) => (
                <div className="table-scroll"><table className="t">
                  <thead>
                    <tr>
                      <th>ПІБ</th>
                      <th>Телефон</th>
                      <th>Абонемент</th>
                      <th className="n">Відвідувань за 30 дн.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <Link to={`/admin/clients/${c.id}`}>{c.full_name}</Link>
                        </td>
                        <td className="tnum">{c.phone}</td>
                        <td>
                          <MembershipTag status={c.active_membership?.status} />
                        </td>
                        <td className="n">{c.visits_last_30d}</td>
                      </tr>
                    ))}
                  </tbody>
                </table></div>
              )}
            </QueryState>
          </div>

          {editing && <TrainerForm trainer={t} onClose={() => setEditing(false)} />}
        </>
      )}
    </QueryState>
  );
}

function ScheduleEditor({ trainerId, initial }: { trainerId: number; initial: WorkSlotInput[] }) {
  const qc = useQueryClient();
  const [slots, setSlots] = useState<WorkSlotInput[]>(initial);
  const [err, setErr] = useState('');
  const [saved, setSaved] = useState(false);
  const initialKey = JSON.stringify(initial);
  useEffect(() => setSlots(JSON.parse(initialKey)), [initialKey]);

  const save = useMutation({
    mutationFn: (s: WorkSlotInput[]) => trainersApi.setSchedule(trainerId, s),
    onSuccess: () => {
      setSaved(true);
      qc.invalidateQueries({ queryKey: ['trainer', trainerId] });
      qc.invalidateQueries({ queryKey: ['trainers'] });
    },
  });

  const update = (i: number, patch: Partial<WorkSlotInput>) => {
    setSaved(false);
    setSlots(slots.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  };

  function submit() {
    for (const s of slots) {
      if (!s.start_time || !s.end_time) return setErr('Вкажіть час початку і завершення для кожного інтервалу.');
      if (s.start_time >= s.end_time) return setErr('Час завершення має бути пізніше за час початку.');
    }
    setErr('');
    save.mutate(
      [...slots].sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time)),
    );
  }

  return (
    <>
      <SectionHead title="Графік роботи" />
      {/* Week strip: hairline columns, working hours per weekday */}
      <div className="week" style={{ marginBottom: 16 }}>
        {WEEKDAYS_SHORT.map((d, i) => {
          const day = slots.filter((s) => s.weekday === i).sort((a, b) => a.start_time.localeCompare(b.start_time));
          return (
            <div key={d} className="day" style={{ minHeight: 0 }}>
              <div className="day-head" style={{ borderBottomWidth: 1 }}>
                <span className="dow">{d}</span>
              </div>
              <div style={{ padding: 8 }} className="small tnum">
                {day.length ? day.map((s, k) => <div key={k}>{s.start_time}–{s.end_time}</div>) : <span className="muted">—</span>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="table-scroll"><table className="t">
        <thead>
          <tr>
            <th>День</th>
            <th>Початок</th>
            <th>Завершення</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {slots.map((s, i) => (
            <tr key={i}>
              <td>
                <select className="input" value={s.weekday} onChange={(e) => update(i, { weekday: Number(e.target.value) })}>
                  {WEEKDAYS.map((w, k) => (
                    <option key={w} value={k}>
                      {w}
                    </option>
                  ))}
                </select>
              </td>
              <td>
                <input className="input" type="time" value={s.start_time} onChange={(e) => update(i, { start_time: e.target.value })} />
              </td>
              <td>
                <input className="input" type="time" value={s.end_time} onChange={(e) => update(i, { end_time: e.target.value })} />
              </td>
              <td className="n">
                <button
                  className="btn btn-ghost btn-sm"
                  aria-label="Видалити інтервал"
                  onClick={() => {
                    setSaved(false);
                    setSlots(slots.filter((_, j) => j !== i));
                  }}
                >
                  <X size={16} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>
      {err && <div className="field-error" style={{ marginTop: 8 }}>{err}</div>}
      <ErrorBox error={save.error} />
      {saved && !save.error && <div className="ok-box">Графік збережено.</div>}
      <div className="row" style={{ marginTop: 12 }}>
        <button
          className="btn btn-sm"
          onClick={() => {
            setSaved(false);
            setSlots([...slots, { weekday: 0, start_time: '09:00', end_time: '18:00' }]);
          }}
        >
          <Plus size={14} />
          Додати інтервал
        </button>
        <button className="btn btn-sm btn-primary" onClick={submit} disabled={save.isPending}>
          Зберегти
        </button>
      </div>
    </>
  );
}
