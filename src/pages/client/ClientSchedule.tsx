import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sessionsApi } from '../../api/sessions';
import { meApi } from '../../api/me';
import type { Booking, Session } from '../../types';
import { useWeek, WeekGrid, WeekNav } from '../../components/WeekGrid';
import { ErrorBox, Field, Modal, PageHead } from '../../components/ui';
import { fmtDateLong, fmtTime, SESSION_KIND } from '../../lib/format';

export default function ClientSchedule() {
  const week = useWeek();
  const [kind, setKind] = useState<'' | 'group' | 'individual'>('');
  const [openId, setOpenId] = useState<number | null>(null);
  const filter = { date_from: week.dateFrom, date_to: week.dateTo, kind: kind || undefined };
  const sessions = useQuery({ queryKey: ['sessions', filter], queryFn: () => sessionsApi.list(filter) });
  const bookings = useQuery({ queryKey: ['me', 'bookings'], queryFn: meApi.bookings });

  const mine = useMemo(() => {
    const m = new Map<number, Booking>();
    for (const b of bookings.data ?? []) if (b.status !== 'cancelled') m.set(b.session_id, b);
    return m;
  }, [bookings.data]);
  const open = sessions.data?.find((s) => s.id === openId) ?? null;

  return (
    <>
      <PageHead title="Розклад занять" />
      <div className="toolbar">
        <WeekNav week={week} />
        <div className="spacer" />
        <Field label="Тип">
          <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="">Усі</option>
            <option value="group">Групові</option>
            <option value="individual">Індивідуальні</option>
          </select>
        </Field>
      </div>
      <ErrorBox error={sessions.error || bookings.error} />
      <WeekGrid
        days={week.days}
        sessions={sessions.data ?? []}
        onSelect={(s) => setOpenId(s.id)}
        markMine={new Set(mine.keys())}
      />
      {sessions.isLoading && <div className="state">Завантаження…</div>}
      {sessions.data && sessions.data.length === 0 && <div className="state">На цьому тижні занять немає.</div>}
      {sessions.data && sessions.data.length > 0 && (
        <p className="muted small" style={{ marginTop: 12 }}>
          Заняття, на які ви записані, позначені помаранчевою лінією зліва.
        </p>
      )}
      {open && <SessionDialog session={open} booking={mine.get(open.id)} onClose={() => setOpenId(null)} />}
    </>
  );
}

function SessionDialog({ session: s, booking, onClose }: { session: Session; booking?: Booking; onClose: () => void }) {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['me', 'bookings'] });
    qc.invalidateQueries({ queryKey: ['sessions'] });
  };
  const book = useMutation({ mutationFn: () => meApi.book(s.id), onSuccess: refresh });
  const cancel = useMutation({ mutationFn: (id: number) => meApi.cancel(id), onSuccess: refresh });
  const start = new Date(s.starts_at);
  const future = start > new Date();
  const free = s.capacity - s.booked_count;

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
        <dd>{s.trainer_name}</dd>
        <dt>Зал</dt>
        <dd>{s.hall_name}</dd>
        <dt>Вільних місць</dt>
        <dd>
          <span className={`num num-m${free <= 0 ? ' accent' : ''}`}>{Math.max(0, free)}</span>
          <span className="muted"> з {s.capacity}</span>
        </dd>
      </dl>
      <ErrorBox error={book.error || cancel.error} />
      <div className="row" style={{ marginTop: 16 }}>
        {booking?.status === 'booked' ? (
          <>
            <span className="tag tag-solid">Ви записані</span>
            {future && (
              <button className="btn" onClick={() => cancel.mutate(booking.id)} disabled={cancel.isPending}>
                Скасувати запис
              </button>
            )}
          </>
        ) : booking?.status === 'attended' ? (
          <span className="tag tag-solid">Відвідано</span>
        ) : future ? (
          <button className="btn btn-primary" onClick={() => book.mutate()} disabled={book.isPending || free <= 0}>
            Записатися
          </button>
        ) : (
          <span className="muted">Заняття вже відбулося.</span>
        )}
      </div>
      {free <= 0 && !booking && future && <p className="muted small" style={{ marginTop: 8 }}>Вільних місць немає.</p>}
    </Modal>
  );
}
