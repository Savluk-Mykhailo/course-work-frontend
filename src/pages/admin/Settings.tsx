import { type FormEvent, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { settingsApi } from '../../api/settings';
import { ErrorBox, Field, PageHead, QueryState } from '../../components/ui';

export default function SettingsPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['settings'], queryFn: settingsApi.get });
  const [club, setClub] = useState('');
  const [days, setDays] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (q.data) {
      setClub(q.data.club_name);
      setDays(String(q.data.notify_days_before));
    }
  }, [q.data]);

  const save = useMutation({
    mutationFn: settingsApi.update,
    onSuccess: (s) => {
      qc.setQueryData(['settings'], s);
      setSaved(true);
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!club.trim()) errs.club = "Обов'язкове поле";
    const n = Number(days);
    if (!Number.isInteger(n) || n < 0 || n > 365) errs.days = 'Ціле число від 0 до 365';
    setErrors(errs);
    setSaved(false);
    if (Object.keys(errs).length) return;
    save.mutate({ club_name: club.trim(), notify_days_before: n });
  }

  return (
    <>
      <PageHead title="Налаштування" />
      <QueryState q={q}>
        {() => (
          <form className="form" style={{ maxWidth: 640 }} onSubmit={submit} noValidate>
            <Field label="Назва клубу" required error={errors.club} full>
              <input value={club} onChange={(e) => setClub(e.target.value)} />
            </Field>
            <Field label="Попереджати за, днів" required error={errors.days}>
              <input type="number" min={0} max={365} value={days} onChange={(e) => setDays(e.target.value)} />
            </Field>
            <p className="muted small full">
              Скільки днів до закінчення абонемента клієнт отримує сповіщення при перевірці термінів.
            </p>
            <div className="full">
              <ErrorBox error={save.error} />
              {saved && !save.error && <div className="ok-box">Налаштування збережено.</div>}
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={save.isPending}>
                Зберегти
              </button>
            </div>
          </form>
        )}
      </QueryState>
    </>
  );
}
