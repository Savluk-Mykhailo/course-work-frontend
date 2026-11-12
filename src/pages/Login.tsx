import { type FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ErrorBox, Field } from '../components/ui';
import { AuthLayout } from './AuthLayout';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/me'} replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!email.trim()) errs.email = "Обов'язкове поле";
    if (!password) errs.password = "Обов'язкове поле";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setError(null);
    try {
      const u = await login({ email: email.trim(), password });
      navigate(u.role === 'admin' ? '/admin' : '/me', { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <h1>Вхід</h1>
      <form className="form" onSubmit={submit} noValidate>
        <Field label="Email" required error={errors.email} full>
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Пароль" required error={errors.password} full>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <div className="full">
          <ErrorBox error={error} title="Не вдалося увійти" />
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={busy}>
            Увійти
          </button>
          <div className="spacer" />
          <Link className="btn btn-ghost" to="/register">
            Реєстрація
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
