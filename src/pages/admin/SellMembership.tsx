import { type FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { membershipsApi } from '../../api/memberships';
import { plansApi } from '../../api/plans';
import type { Client } from '../../types';
import { ErrorBox, Field, Modal, QueryState } from '../../components/ui';
import { fmtMoney, PLAN_KIND, todayISO } from '../../lib/format';

export function SellMembership({ client, onClose }: { client: Client; onClose: () => void }) {
  const qc = useQueryClient();
  const plans = useQuery({ queryKey: ['plans', 'active'], queryFn: () => plansApi.list(true) });
  const [planId, setPlanId] = useState('');
  const [start, setStart] = useState(todayISO());
  const [err, setErr] = useState('');
  const sell = useMutation({
    mutationFn: () =>
      membershipsApi.create({ client_id: client.id, plan_id: Number(planId), start_date: start || undefined }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['client', client.id] });
      qc.invalidateQueries({ queryKey: ['clients'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      onClose();
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!planId) {
      setErr('Оберіть тарифний план');
      return;
    }
    setErr('');
    sell.mutate();
  }

  const selected = plans.data?.find((p) => p.id === Number(planId));

  return (
    <Modal title="Оформити абонемент" onClose={onClose}>
      <p className="muted" style={{ marginBottom: 16 }}>
        {client.full_name}
      </p>
      <QueryState q={plans} empty="Немає активних тарифних планів.">
        {(list) => (
          <form className="form" onSubmit={submit} noValidate>
            <Field label="Тарифний план" required error={err} full>
              <select value={planId} onChange={(e) => setPlanId(e.target.value)}>
                <option value="">—</option>
                {list.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {fmtMoney(p.price)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Дата початку">
              <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
            </Field>
            {selected && (
              <dl className="dl full">
                <dt>Тип</dt>
                <dd>{PLAN_KIND[selected.kind]}</dd>
                <dt>Тривалість</dt>
                <dd className="tnum">{selected.duration_days} дн.</dd>
                <dt>Відвідувань</dt>
                <dd className="tnum">{selected.visits_limit ?? 'Без ліміту'}</dd>
                <dt>До сплати</dt>
                <dd>
                  <span className="num num-m">{fmtMoney(selected.price)}</span>
                </dd>
              </dl>
            )}
            <div className="full">
              <ErrorBox error={sell.error} />
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={sell.isPending}>
                Оформити
              </button>
              <button className="btn" type="button" onClick={onClose}>
                Скасувати
              </button>
            </div>
          </form>
        )}
      </QueryState>
    </Modal>
  );
}
