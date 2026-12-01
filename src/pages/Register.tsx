import { type FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ErrorBox, Field } from '../components/ui';
import { AuthLayout } from './AuthLayout';

const EMPTY = { full_name: '', email: '', phone: '', birth_date: '', password: '', password2: '' };

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/me'} replace />;

  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    for (const k of ['full_name', 'email', 'phone', 'birth_date', 'password'] as const) {
      if (!f[k].trim()) errs[k] = "Обов'язкове поле";
    }
    if (f.password && f.password.length < 6) errs.password = 'Щонайменше 6 символів';
    if (!f.password2) errs.password2 = "Обов'язкове поле";
    else if (f.password2 !== f.password) errs.password2 = 'Паролі не збігаються';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setError(null);
    try {
      await register({
        full_name: f.full_name.trim(),
        email: f.email.trim(),
        phone: f.phone.trim(),
        birth_date: f.birth_date,
        password: f.password,
      });
      navigate('/me', { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <h1>Реєстрація клієнта</h1>
      <form className="form" onSubmit={submit} noValidate>
        <Field label="ПІБ" required error={errors.full_name} full>
          <input value={f.full_name} onChange={set('full_name')} autoComplete="name" />
        </Field>
        <Field label="Email" required error={errors.email}>
          <input type="email" value={f.email} onChange={set('email')} autoComplete="email" />
        </Field>
        <Field label="Телефон" required error={errors.phone}>
          <input type="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" />
        </Field>
        <Field label="Дата народження" required error={errors.birth_date}>
          <input type="date" value={f.birth_date} onChange={set('birth_date')} />
        </Field>
        <div />
        <Field label="Пароль" required error={errors.password}>
          <input type="password" value={f.password} onChange={set('password')} autoComplete="new-password" />
        </Field>
        <Field label="Повторіть пароль" required error={errors.password2}>
          <input type="password" value={f.password2} onChange={set('password2')} autoComplete="new-password" />
        </Field>
        <div className="full">
          <ErrorBox error={error} title="Не вдалося зареєструватися" />
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={busy}>
            Зареєструватися
          </button>
          <div className="spacer" />
          <Link className="btn btn-ghost" to="/login">
            Увійти
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
