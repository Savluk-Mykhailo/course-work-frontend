import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { meApi } from '../../api/me';
import type { Booking } from '../../types';
import { BookingTag, ErrorBox, PageHead, QueryState, SectionHead } from '../../components/ui';
import { fmtDate, fmtTime, SESSION_KIND } from '../../lib/format';

export default function MyBookings() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['me', 'bookings'], queryFn: meApi.bookings });
  const cancel = useMutation({
    mutationFn: (id: number) => meApi.cancel(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['me', 'bookings'] });
      qc.invalidateQueries({ queryKey: ['sessions'] });
    },
  });
  const now = new Date();

  return (
    <>
      <PageHead title="Мої записи" />
      <ErrorBox error={cancel.error} />
      <QueryState q={q} empty="Записів на заняття ще немає.">
        {(list) => {
          const upcoming = list
            .filter((b) => new Date(b.session.starts_at) > now)
            .sort((a, b) => a.session.starts_at.localeCompare(b.session.starts_at));
          const past = list
            .filter((b) => new Date(b.session.starts_at) <= now)
            .sort((a, b) => b.session.starts_at.localeCompare(a.session.starts_at));
          return (
            <>
              <SectionHead title="Майбутні" aside={<span className="num num-s">{upcoming.length}</span>} />
              {upcoming.length ? (
                <BookingTable list={upcoming} onCancel={(b) => cancel.mutate(b.id)} busy={cancel.isPending} />
              ) : (
                <div className="state">Майбутніх записів немає.</div>
              )}
              <div className="section">
                <SectionHead title="Минулі" aside={<span className="num num-s">{past.length}</span>} />
                {past.length ? <BookingTable list={past} /> : <div className="state">Минулих записів немає.</div>}
              </div>
            </>
          );
        }}
      </QueryState>
    </>
  );
}

function BookingTable({ list, onCancel, busy }: { list: Booking[]; onCancel?: (b: Booking) => void; busy?: boolean }) {
  return (
    <div className="table-scroll"><table className="t">
      <thead>
        <tr>
          <th>Дата</th>
          <th>Заняття</th>
          <th>Тренер</th>
          <th>Зал</th>
          <th>Статус</th>
          {onCancel && <th />}
        </tr>
      </thead>
      <tbody>
        {list.map((b) => (
          <tr key={b.id}>
            <td className="tnum" style={{ whiteSpace: 'nowrap' }}>
              <strong>{fmtDate(b.session.starts_at)}</strong> {fmtTime(b.session.starts_at)}–{fmtTime(b.session.ends_at)}
            </td>
            <td>
              {b.session.title}
              <div className="small muted">{SESSION_KIND[b.session.kind]}</div>
            </td>
            <td>{b.session.trainer_name}</td>
            <td>{b.session.hall_name}</td>
            <td>
              <BookingTag status={b.status} />
            </td>
            {onCancel && (
              <td className="n">
                {b.status === 'booked' && (
                  <button className="btn btn-sm" disabled={busy} onClick={() => onCancel(b)}>
                    Скасувати
                  </button>
                )}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table></div>
  );
}
