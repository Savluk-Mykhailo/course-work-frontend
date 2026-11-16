import { type FormEvent, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { clientsApi } from '../../api/clients';
import type { Client, ClientInput } from '../../types';
import { ErrorBox, Field, Modal } from '../../components/ui';

export function ClientForm({ client, onClose, onSaved }: { client?: Client; onClose: () => void; onSaved?: (c: Client) => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState<ClientInput>({
    full_name: client?.full_name ?? '',
    birth_date: client?.birth_date ?? '',
    phone: client?.phone ?? '',
    email: client?.email ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useMutation({
    mutationFn: (body: ClientInput) => (client ? clientsApi.update(client.id, body) : clientsApi.create(body)),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: ['clients'] });
      qc.invalidateQueries({ queryKey: ['client', c.id] });
      onSaved?.(c);
      onClose();
    },
  });

  const set = (k: keyof ClientInput) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!f.full_name.trim()) errs.full_name = "Обов'язкове поле";
    if (!f.phone.trim()) errs.phone = "Обов'язкове поле";
    if (!f.birth_date) errs.birth_date = "Обов'язкове поле";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    save.mutate({ ...f, full_name: f.full_name.trim(), phone: f.phone.trim(), email: f.email.trim() });
  }

  return (
    <Modal title={client ? 'Редагувати клієнта' : 'Новий клієнт'} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <Field label="ПІБ" required error={errors.full_name} full>
          <input value={f.full_name} onChange={set('full_name')} autoFocus />
        </Field>
        <Field label="Дата народження" required error={errors.birth_date}>
          <input type="date" value={f.birth_date} onChange={set('birth_date')} />
        </Field>
        <Field label="Телефон" required error={errors.phone}>
          <input type="tel" value={f.phone} onChange={set('phone')} />
        </Field>
        <Field label="Email" full>
          <input type="email" value={f.email} onChange={set('email')} />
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
