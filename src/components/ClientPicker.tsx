import { type ReactNode, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { clientsApi } from '../api/clients';
import type { Client } from '../types';
import { ErrorBox, MembershipTag } from './ui';

/** Search clients by name/phone and render an action per result row. */
export function ClientPicker({ action, label = 'Пошук клієнта' }: { action: (c: Client) => ReactNode; label?: string }) {
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setSearch(input.trim()), 250);
    return () => clearTimeout(t);
  }, [input]);
  const q = useQuery({
    queryKey: ['clients', { search, page: 1, size: 8 }],
    queryFn: () => clientsApi.list({ search, page: 1, size: 8 }),
    enabled: search.length >= 2,
  });

  return (
    <div className="stack">
      <label className="field">
        <span>{label}</span>
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: 11 }} />
          <input
            className="input"
            style={{ paddingLeft: 30 }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="ПІБ або телефон, щонайменше 2 символи"
            autoFocus
          />
        </div>
      </label>
      {search.length >= 2 && (
        <>
          {q.isLoading && <div className="state">Пошук…</div>}
          <ErrorBox error={q.error} />
          {q.data && q.data.items.length === 0 && <div className="state">Нічого не знайдено.</div>}
          {q.data && q.data.items.length > 0 && (
            <div className="table-scroll"><table className="t">
              <tbody>
                {q.data.items.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.full_name}</strong>
                      <div className="small muted tnum">{c.phone}</div>
                    </td>
                    <td>
                      <MembershipTag status={c.active_membership?.status} />
                      {c.active_membership && (
                        <div className="small muted tnum" style={{ marginTop: 4 }}>
                          {c.active_membership.plan_name}
                          {c.active_membership.visits_left !== null && ` · ${c.active_membership.visits_left} відв.`}
                        </div>
                      )}
                    </td>
                    <td className="n">{action(c)}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </>
      )}
    </div>
  );
}
