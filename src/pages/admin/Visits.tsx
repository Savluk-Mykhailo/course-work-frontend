import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { visitsApi } from '../../api/visits';
import type { Client } from '../../types';
import { ClientPicker } from '../../components/ClientPicker';
import { ErrorBox, Field, PageHead, QueryState, SectionHead } from '../../components/ui';
import { fmtDate, fmtDateTime, todayISO } from '../../lib/format';

export default function Visits() {
  const qc = useQueryClient();
  const [from, setFrom] = useState(todayISO());
  const [to, setTo] = useState(todayISO());
  const [last, setLast] = useState<{ name: string; at: string } | null>(null);

  const visits = useQuery({
    queryKey: ['visits', { from, to }],
    queryFn: () => visitsApi.list({ date_from: from, date_to: to }),
    enabled: !!from && !!to,
  });

  const checkIn = useMutation({
    mutationFn: (c: Client) => visitsApi.checkIn(c.id),
    onSuccess: (v) => {
      setLast({ name: v.client_name, at: v.checked_in_at });
      qc.invalidateQueries({ queryKey: ['visits'] });
      qc.invalidateQueries({ queryKey: ['clients'] });
      qc.invalidateQueries({ queryKey: ['client', v.client_id] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  return (
    <>
      <PageHead title="Відвідування" />
      <div className="grid-12">
        <div className="span-5">
          <SectionHead title="Швидка реєстрація" />
          <ClientPicker
            action={(c) => (
              <button
                className="btn btn-sm btn-primary"
                disabled={checkIn.isPending}
                onClick={() => {
                  setLast(null);
                  checkIn.mutate(c);
                }}
              >
                Зареєструвати
              </button>
            )}
          />
          <ErrorBox error={checkIn.error} title="Відвідування не зареєстровано" />
          {last && !checkIn.error && (
            <div className="ok-box">
              <strong>{last.name}</strong> — {fmtDateTime(last.at)}
            </div>
          )}
        </div>

        <div className="span-7">
          <SectionHead
            title="Журнал відвідувань"
            aside={visits.data && <span className="num num-s">{visits.data.length}</span>}
          />
          <div className="toolbar">
            <Field label="Від">
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label="До">
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </Field>
          </div>
          <QueryState q={visits} empty={`Немає відвідувань за ${fmtDate(from)} — ${fmtDate(to)}.`}>
            {(list) => (
              <div className="table-scroll"><table className="t">
                <thead>
                  <tr>
                    <th>Дата і час</th>
                    <th>Клієнт</th>
                    <th className="n">Абонемент №</th>
                  </tr>
                </thead>
                <tbody>
                  {[...list]
                    .sort((a, b) => b.checked_in_at.localeCompare(a.checked_in_at))
                    .map((v) => (
                      <tr key={v.id}>
                        <td className="tnum">{fmtDateTime(v.checked_in_at)}</td>
                        <td>
                          <Link to={`/admin/clients/${v.client_id}`}>{v.client_name}</Link>
                        </td>
                        <td className="n">{v.membership_id}</td>
                      </tr>
                    ))}
                </tbody>
              </table></div>
            )}
          </QueryState>
        </div>
      </div>
    </>
  );
}
