import { type FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { hallsApi } from '../../api/halls';
import type { Hall, HallInput } from '../../types';
import { ErrorBox, Field, Modal, PageHead, QueryState } from '../../components/ui';

export default function Halls() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Hall | 'new' | null>(null);
  const q = useQuery({ queryKey: ['halls'], queryFn: hallsApi.list });
  const remove = useMutation({
    mutationFn: (id: number) => hallsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['halls'] }),
  });

  return (
    <>
      <PageHead
        title="Зали"
        actions={
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            <Plus size={16} />
            Новий зал
          </button>
        }
      />
      <ErrorBox error={remove.error} />
      <QueryState q={q} empty="Залів ще немає.">
        {(list) => (
          <div className="table-scroll"><table className="t">
            <thead>
              <tr>
                <th>Назва</th>
                <th className="n">Місткість</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((h) => (
                <tr key={h.id}>
                  <td>
                    <strong>{h.name}</strong>
                  </td>
                  <td className="n">
                    <span className="num num-s">{h.capacity}</span>
                  </td>
                  <td className="n" style={{ whiteSpace: 'nowrap' }}>
                    <button className="btn btn-sm" onClick={() => setEditing(h)}>
                      Редагувати
                    </button>{' '}
                    <button
                      className="btn btn-sm"
                      disabled={remove.isPending}
                      onClick={() => window.confirm(`Видалити зал «${h.name}»?`) && remove.mutate(h.id)}
                    >
                      Видалити
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </QueryState>
      {editing && <HallForm hall={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function HallForm({ hall, onClose }: { hall?: Hall; onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(hall?.name ?? '');
  const [capacity, setCapacity] = useState(hall ? String(hall.capacity) : '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useMutation({
    mutationFn: (body: HallInput) => (hall ? hallsApi.update(hall.id, body) : hallsApi.create(body)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['halls'] });
      onClose();
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "Обов'язкове поле";
    const cap = Number(capacity);
    if (!Number.isInteger(cap) || cap < 1) errs.capacity = 'Ціле число ≥ 1';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    save.mutate({ name: name.trim(), capacity: cap });
  }

  return (
    <Modal title={hall ? 'Редагувати зал' : 'Новий зал'} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <Field label="Назва" required error={errors.name}>
          <input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <Field label="Місткість" required error={errors.capacity}>
          <input type="number" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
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
