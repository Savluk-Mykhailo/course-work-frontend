import { type FormEvent, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { sessionsApi } from '../../api/sessions';
import { bookingsApi } from '../../api/bookings';
import { trainersApi } from '../../api/trainers';
import { hallsApi } from '../../api/halls';
import type { Session, SessionInput, SessionKind } from '../../types';
import { useWeek, WeekGrid, WeekNav } from '../../components/WeekGrid';
import { ClientPicker } from '../../components/ClientPicker';
import { BookingTag, ErrorBox, Field, Modal, PageHead, QueryState, SectionHead } from '../../components/ui';
import { fmtDateLong, fmtTime, joinDateTime, SESSION_KIND, splitDateTime, todayISO } from '../../lib/format';

export default function Schedule() {
  const week = useWeek();
  const [params, setParams] = useSearchParams();
  const [hallId, setHallId] = useState('');
  const [trainerId, setTrainerId] = useState('');
  const [kind, setKind] = useState<'' | SessionKind>('');
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<number | null>(params.get('session') ? Number(params.get('session')) : null);

  const trainers = useQuery({ queryKey: ['trainers'], queryFn: trainersApi.list });
  const halls = useQuery({ queryKey: ['halls'], queryFn: hallsApi.list });
  const filter = {
    date_from: week.dateFrom,
    date_to: week.dateTo,
    hall_id: hallId ? Number(hallId) : undefined,
    trainer_id: trainerId ? Number(trainerId) : undefined,
    kind: kind || undefined,
  };
  const sessions = useQuery({ queryKey: ['sessions', filter], queryFn: () => sessionsApi.list(filter) });
  const open = sessions.data?.find((s) => s.id === openId) ?? null;

  const close = () => {
    setOpenId(null);
    if (params.has('session')) setParams({}, { replace: true });
  };

  return (
    <>
      <PageHead
        title="Розклад"
        actions={
          <button className="btn btn-primary" onClick={() => setCreating(true)}>
            <Plus size={16} />
            Нове заняття
          </button>
        }
      />
      <div className="toolbar">
        <WeekNav week={week} />
        <div className="spacer" />
        <Field label="Зал">
          <select value={hallId} onChange={(e) => setHallId(e.target.value)}>
            <option value="">Усі зали</option>
            {halls.data?.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Тренер">
          <select value={trainerId} onChange={(e) => setTrainerId(e.target.value)}>
            <option value="">Усі тренери</option>
            {trainers.data?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Тип">
          <select value={kind} onChange={(e) => setKind(e.target.value as '' | SessionKind)}>
            <option value="">Усі</option>
            <option value="group">Групові</option>
            <option value="individual">Індивідуальні</option>
          </select>
        </Field>
      </div>

      {sessions.error ? <ErrorBox error={sessions.error} /> : null}
      <WeekGrid days={week.days} sessions={sessions.data ?? []} onSelect={(s) => setOpenId(s.id)} />
      {sessions.isLoading && <div className="state">Завантаження…</div>}
      {sessions.data && sessions.data.length === 0 && <div className="state">На цьому тижні занять немає.</div>}

      {creating && <SessionForm onClose={() => setCreating(false)} />}
      {open && <SessionPanel session={open} onClose={close} />}
    </>
  );
}

function SessionPanel({ session: s, onClose }: { session: Session; onClose: () => void }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [booking, setBooking] = useState(false);
  const bookings = useQuery({ queryKey: ['session', s.id, 'bookings'], queryFn: () => sessionsApi.bookings(s.id) });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['session', s.id, 'bookings'] });
    qc.invalidateQueries({ queryKey: ['sessions'] });
  };
  const attend = useMutation({ mutationFn: (id: number) => bookingsApi.attend(id), onSuccess: refresh });
  const book = useMutation({
    mutationFn: (clientId: number) => bookingsApi.create({ session_id: s.id, client_id: clientId }),
    onSuccess: () => {
      refresh();
      setBooking(false);
    },
  });
  const remove = useMutation({
    mutationFn: () => sessionsApi.remove(s.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sessions'] });
      onClose();
    },
  });

  if (editing) return <SessionForm session={s} onClose={() => setEditing(false)} />;

  const start = new Date(s.starts_at);
  return (
    <Modal title={s.title} onClose={onClose}>
      <div className="row-end" style={{ marginBottom: 16, gap: 16 }}>
        <span className="num num-xl">{String(start.getDate()).padStart(2, '0')}</span>
        <div>
          <div className="label">{fmtDateLong(start)}</div>
          <div className="num num-s">
            {fmtTime(s.starts_at)}–{fmtTime(s.ends_at)}
          </div>
        </div>
      </div>
      <dl className="dl">
        <dt>Тип</dt>
        <dd>{SESSION_KIND[s.kind]}</dd>
        <dt>Тренер</dt>
        <dd>
          <Link to={`/admin/trainers/${s.trainer_id}`}>{s.trainer_name}</Link>
        </dd>
        <dt>Зал</dt>
        <dd>{s.hall_name}</dd>
        <dt>Місць</dt>
        <dd className="tnum">
          {s.booked_count} / {s.capacity}
        </dd>
      </dl>
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn btn-sm" onClick={() => setEditing(true)}>
          <Pencil size={14} />
          Редагувати
        </button>
        <button
          className="btn btn-sm btn-danger"
          onClick={() => window.confirm(`Видалити заняття «${s.title}»?`) && remove.mutate()}
        >
          <Trash2 size={14} />
          Видалити
        </button>
      </div>
      <ErrorBox error={remove.error} />

      <div className="section">
        <SectionHead
          title="Записані клієнти"
          aside={
            !booking && (
              <button className="btn btn-sm btn-primary" onClick={() => setBooking(true)}>
                <Plus size={14} />
                Записати клієнта
              </button>
            )
          }
        />
        {booking && (
          <div style={{ marginBottom: 16 }}>
            <ClientPicker
              action={(c) => (
                <button className="btn btn-sm btn-primary" disabled={book.isPending} onClick={() => book.mutate(c.id)}>
                  Записати
                </button>
              )}
            />
            <ErrorBox error={book.error} title="Запис не створено" />
            <button className="btn btn-sm" style={{ marginTop: 8 }} onClick={() => setBooking(false)}>
              Скасувати
            </button>
          </div>
        )}
        <ErrorBox error={attend.error} />
        <QueryState q={bookings} empty="Записів немає.">
          {(list) => (
            <div className="table-scroll"><table className="t">
              <tbody>
                {list.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <Link to={`/admin/clients/${b.client_id}`}>{b.client_name}</Link>
                    </td>
                    <td>
                      <BookingTag status={b.status} />
                    </td>
                    <td className="n">
                      {b.status === 'booked' && (
                        <button className="btn btn-sm" disabled={attend.isPending} onClick={() => attend.mutate(b.id)}>
                          <Check size={14} />
                          Відмітити присутність
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </QueryState>
      </div>
    </Modal>
  );
}

interface FormState {
  kind: SessionKind;
  title: string;
  trainer_id: string;
  hall_id: string;
  date: string;
  start: string;
  end: string;
  capacity: string;
}

function SessionForm({ session, onClose }: { session?: Session; onClose: () => void }) {
  const qc = useQueryClient();
  const trainers = useQuery({ queryKey: ['trainers'], queryFn: trainersApi.list });
  const halls = useQuery({ queryKey: ['halls'], queryFn: hallsApi.list });
  const [f, setF] = useState<FormState>(() => {
    if (session) {
      const a = splitDateTime(session.starts_at);
      const b = splitDateTime(session.ends_at);
      return {
        kind: session.kind,
        title: session.title,
        trainer_id: String(session.trainer_id),
        hall_id: String(session.hall_id),
        date: a.date,
        start: a.time,
        end: b.time,
        capacity: String(session.capacity),
      };
    }
    return { kind: 'group', title: '', trainer_id: '', hall_id: '', date: todayISO(), start: '', end: '', capacity: '' };
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Individual sessions always have capacity 1; group sessions default to hall capacity.
  useEffect(() => {
    if (f.kind === 'individual' && f.capacity !== '1') setF((x) => ({ ...x, capacity: '1' }));
  }, [f.kind, f.capacity]);

  const save = useMutation({
    mutationFn: (body: SessionInput) => (session ? sessionsApi.update(session.id, body) : sessionsApi.create(body)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sessions'] });
      onClose();
    },
  });

  const set = (k: keyof FormState) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  function onHall(e: { target: { value: string } }) {
    const hall = halls.data?.find((h) => h.id === Number(e.target.value));
    setF({
      ...f,
      hall_id: e.target.value,
      capacity: f.kind === 'group' && !f.capacity && hall ? String(hall.capacity) : f.capacity,
    });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const req = "Обов'язкове поле";
    if (!f.title.trim()) errs.title = req;
    if (!f.trainer_id) errs.trainer_id = req;
    if (!f.hall_id) errs.hall_id = req;
    if (!f.date) errs.date = req;
    if (!f.start) errs.start = req;
    if (!f.end) errs.end = req;
    if (f.start && f.end && f.start >= f.end) errs.end = 'Має бути пізніше за початок';
    const cap = Number(f.capacity);
    if (!f.capacity || !Number.isInteger(cap) || cap < 1) errs.capacity = 'Ціле число ≥ 1';
    const hall = halls.data?.find((h) => h.id === Number(f.hall_id));
    if (hall && cap > hall.capacity) errs.capacity = `Не більше місткості залу (${hall.capacity})`;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    save.mutate({
      kind: f.kind,
      title: f.title.trim(),
      trainer_id: Number(f.trainer_id),
      hall_id: Number(f.hall_id),
      starts_at: joinDateTime(f.date, f.start),
      ends_at: joinDateTime(f.date, f.end),
      capacity: cap,
    });
  }

  return (
    <Modal title={session ? 'Редагувати заняття' : 'Нове заняття'} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <Field label="Назва" required error={errors.title} full>
          <input value={f.title} onChange={set('title')} autoFocus />
        </Field>
        <Field label="Тип" required>
          <select value={f.kind} onChange={set('kind')}>
            <option value="group">Групове</option>
            <option value="individual">Індивідуальне</option>
          </select>
        </Field>
        <Field label="Місць" required error={errors.capacity}>
          <input
            type="number"
            min={1}
            value={f.capacity}
            onChange={set('capacity')}
            disabled={f.kind === 'individual'}
          />
        </Field>
        <Field label="Тренер" required error={errors.trainer_id}>
          <select value={f.trainer_id} onChange={set('trainer_id')}>
            <option value="">—</option>
            {trainers.data?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name} · {t.specialization}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Зал" required error={errors.hall_id}>
          <select value={f.hall_id} onChange={onHall}>
            <option value="">—</option>
            {halls.data?.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} · {h.capacity} місць
              </option>
            ))}
          </select>
        </Field>
        <Field label="Дата" required error={errors.date} full>
          <input type="date" value={f.date} onChange={set('date')} />
        </Field>
        <Field label="Початок" required error={errors.start}>
          <input type="time" value={f.start} onChange={set('start')} />
        </Field>
        <Field label="Завершення" required error={errors.end}>
          <input type="time" value={f.end} onChange={set('end')} />
        </Field>
        <div className="full">
          <ErrorBox error={trainers.error || halls.error} />
          <ErrorBox error={save.error} title="Заняття не збережено" />
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={save.isPending}>
            Зберегти
          </button>
          <button className="btn" type="button" onClick={onClose}>
            Скасувати
          </button>
        </div>
      </form>
    </Modal>
  );
}
