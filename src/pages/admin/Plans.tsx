import { type FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { plansApi } from '../../api/plans';
import type { PlanKind, TariffPlan, TariffPlanInput } from '../../types';
import { ErrorBox, Field, Modal, PageHead, QueryState } from '../../components/ui';
import { fmtMoney, PLAN_KIND } from '../../lib/format';

export default function Plans() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<TariffPlan | 'new' | null>(null);
  const [showInactive, setShowInactive] = useState(false);
  const q = useQuery({ queryKey: ['plans', 'all'], queryFn: () => plansApi.list(false) });
  const deactivate = useMutation({
    mutationFn: (id: number) => plansApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['plans'] }),
  });

  return (
    <>
      <PageHead
        title="Тарифні плани"
        actions={
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            <Plus size={16} />
            Новий план
          </button>
        }
      />
      <div className="toolbar">
        <label className="check">
          <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
          Показати неактивні
        </label>
      </div>
      <ErrorBox error={deactivate.error} />
      <QueryState q={q} empty="Тарифних планів ще немає.">
        {(all) => {
          const list = showInactive ? all : all.filter((p) => p.is_active);
          if (!list.length) return <div className="state">Активних планів немає.</div>;
          return (
            <div className="table-scroll"><table className="t">
              <thead>
                <tr>
                  <th>Назва</th>
                  <th>Тип</th>
                  <th className="n">Тривалість, дн.</th>
                  <th className="n">Відвідувань</th>
                  <th className="n">Ціна</th>
                  <th>Статус</th>
                  <th />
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
                    <td className="n">
                      <span className="num num-s" style={{ whiteSpace: 'nowrap' }}>{fmtMoney(p.price)}</span>
                    </td>
                    <td>
                      {p.is_active ? <span className="tag tag-solid">Активний</span> : <span className="tag tag-muted">Неактивний</span>}
                    </td>
                    <td className="n" style={{ whiteSpace: 'nowrap' }}>
                      <button className="btn btn-sm" onClick={() => setEditing(p)}>
                        Редагувати
                      </button>{' '}
                      {p.is_active && (
                        <button
                          className="btn btn-sm"
                          disabled={deactivate.isPending}
                          onClick={() => window.confirm(`Деактивувати план «${p.name}»?`) && deactivate.mutate(p.id)}
                        >
                          Деактивувати
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          );
        }}
      </QueryState>
      {editing && <PlanForm plan={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

const DEFAULT_DAYS: Record<PlanKind, number> = { single: 1, monthly: 30, quarterly: 90, yearly: 365, pack: 60 };

function PlanForm({ plan, onClose }: { plan?: TariffPlan; onClose: () => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState({
    name: plan?.name ?? '',
    kind: plan?.kind ?? ('monthly' as PlanKind),
    duration_days: plan ? String(plan.duration_days) : String(DEFAULT_DAYS.monthly),
    visits_limit: plan?.visits_limit != null ? String(plan.visits_limit) : '',
    price: plan ? String(plan.price) : '',
    is_active: plan?.is_active ?? true,
    description: plan?.description ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useMutation({
    mutationFn: (body: TariffPlanInput) => (plan ? plansApi.update(plan.id, body) : plansApi.create(body)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['plans'] });
      onClose();
    },
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  function onKind(e: { target: { value: string } }) {
    const kind = e.target.value as PlanKind;
    setF({
      ...f,
      kind,
      duration_days: plan ? f.duration_days : String(DEFAULT_DAYS[kind]),
      visits_limit: kind === 'single' ? '1' : f.visits_limit,
    });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!f.name.trim()) errs.name = "Обов'язкове поле";
    const days = Number(f.duration_days);
    if (!Number.isInteger(days) || days < 1) errs.duration_days = 'Ціле число ≥ 1';
    const price = Number(f.price);
    if (f.price === '' || isNaN(price) || price < 0) errs.price = 'Вкажіть ціну';
    let limit: number | null = null;
    if (f.visits_limit !== '') {
      limit = Number(f.visits_limit);
      if (!Number.isInteger(limit) || limit < 1) errs.visits_limit = 'Ціле число ≥ 1 або порожньо';
    }
    if ((f.kind === 'single' || f.kind === 'pack') && limit === null) errs.visits_limit = 'Для цього типу вкажіть ліміт';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    save.mutate({
      name: f.name.trim(),
      kind: f.kind,
      duration_days: days,
      visits_limit: limit,
      price,
      is_active: f.is_active,
      description: f.description.trim(),
    });
  }

  return (
    <Modal title={plan ? 'Редагувати план' : 'Новий тарифний план'} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <Field label="Назва" required error={errors.name} full>
          <input value={f.name} onChange={set('name')} autoFocus />
        </Field>
        <Field label="Тип" required>
          <select value={f.kind} onChange={onKind}>
            {(Object.keys(PLAN_KIND) as PlanKind[]).map((k) => (
              <option key={k} value={k}>
                {PLAN_KIND[k]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Ціна, грн" required error={errors.price}>
          <input type="number" min={0} step="0.01" value={f.price} onChange={set('price')} />
        </Field>
        <Field label="Тривалість, днів" required error={errors.duration_days}>
          <input type="number" min={1} value={f.duration_days} onChange={set('duration_days')} />
        </Field>
        <Field label="Ліміт відвідувань" error={errors.visits_limit}>
          <input type="number" min={1} value={f.visits_limit} onChange={set('visits_limit')} placeholder="Без ліміту" />
        </Field>
        <Field label="Опис" full>
          <textarea value={f.description} onChange={set('description')} />
        </Field>
        <label className="check full">
          <input type="checkbox" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} />
          Активний (доступний для продажу)
        </label>
        <div className="full">
          <ErrorBox error={save.error} />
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
