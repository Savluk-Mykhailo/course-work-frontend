import { type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { trainersApi } from '../../api/trainers';
import type { Trainer, TrainerInput } from '../../types';
import { ErrorBox, Field, Modal, PageHead, QueryState } from '../../components/ui';
import { WEEKDAYS_SHORT } from '../../lib/format';

export default function Trainers() {
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const q = useQuery({ queryKey: ['trainers'], queryFn: trainersApi.list });

  return (
    <>
      <PageHead
        title="Тренери"
        actions={
          <button className="btn btn-primary" onClick={() => setCreating(true)}>
            <Plus size={16} />
            Новий тренер
          </button>
        }
      />
      <QueryState q={q} empty="Тренерів ще немає.">
        {(list) => (
          <div className="table-scroll"><table className="t">
            <thead>
              <tr>
                <th>ПІБ</th>
                <th>Спеціалізація</th>
                <th>Телефон</th>
                <th>Робочі дні</th>
                <th className="n">Клієнтів</th>
              </tr>
            </thead>
            <tbody>
              {list.map((t) => {
                const days = new Set(t.schedule.map((s) => s.weekday));
                return (
                  <tr key={t.id} className="clickable" onClick={() => navigate(`/admin/trainers/${t.id}`)}>
                    <td>
                      <strong>{t.full_name}</strong>
                    </td>
                    <td>{t.specialization}</td>
                    <td className="tnum">{t.phone}</td>
                    <td>
                      <div className="row" style={{ gap: 4 }}>
                        {WEEKDAYS_SHORT.map((d, i) => (
                          <span key={d} className={days.has(i) ? 'tag tag-solid' : 'tag tag-muted'}>
                            {d}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="n">
                      <span className="num num-s">{t.client_count}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
        )}
      </QueryState>
      {creating && <TrainerForm onClose={() => setCreating(false)} onSaved={(t) => navigate(`/admin/trainers/${t.id}`)} />}
    </>
  );
}

export function TrainerForm({
  trainer,
  onClose,
  onSaved,
}: {
  trainer?: Trainer;
  onClose: () => void;
  onSaved?: (t: Trainer) => void;
}) {
  const qc = useQueryClient();
  const [f, setF] = useState<TrainerInput>({
    full_name: trainer?.full_name ?? '',
    specialization: trainer?.specialization ?? '',
    phone: trainer?.phone ?? '',
    bio: trainer?.bio ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useMutation({
    mutationFn: (body: TrainerInput) => (trainer ? trainersApi.update(trainer.id, body) : trainersApi.create(body)),
    onSuccess: (t) => {
      qc.invalidateQueries({ queryKey: ['trainers'] });
      qc.invalidateQueries({ queryKey: ['trainer', t.id] });
      onSaved?.(t);
      onClose();
    },
  });
  const set = (k: keyof TrainerInput) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!f.full_name.trim()) errs.full_name = "Обов'язкове поле";
    if (!f.specialization.trim()) errs.specialization = "Обов'язкове поле";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    save.mutate(f);
  }

  return (
    <Modal title={trainer ? 'Редагувати тренера' : 'Новий тренер'} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <Field label="ПІБ" required error={errors.full_name} full>
          <input value={f.full_name} onChange={set('full_name')} autoFocus />
        </Field>
        <Field label="Спеціалізація" required error={errors.specialization}>
          <input value={f.specialization} onChange={set('specialization')} />
        </Field>
        <Field label="Телефон">
          <input type="tel" value={f.phone} onChange={set('phone')} />
        </Field>
        <Field label="Про тренера" full>
          <textarea value={f.bio} onChange={set('bio')} />
        </Field>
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
