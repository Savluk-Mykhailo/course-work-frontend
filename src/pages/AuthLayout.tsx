import type { ReactNode } from 'react';
import { fmtDateLong } from '../lib/format';

export function AuthLayout({ children }: { children: ReactNode }) {
  const now = new Date();
  return (
    <div className="auth">
      <aside className="auth-side">
        <div className="club">
          Фітнес-
          <br />
          клуб
        </div>
        <div>
          <div className="num num-xxl">{String(now.getDate()).padStart(2, '0')}</div>
          <div className="label" style={{ marginTop: 12 }}>
            {fmtDateLong(now)}
          </div>
        </div>
      </aside>
      <main className="auth-form">{children}</main>
    </div>
  );
}
