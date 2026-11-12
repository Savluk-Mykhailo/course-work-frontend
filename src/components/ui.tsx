import { type ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';
import { errorMessage } from '../api/http';
import type { BookingStatus, MembershipStatus } from '../types';
import { BOOKING_STATUS, MEMBERSHIP_STATUS } from '../lib/format';

export function PageHead({ title, crumb, actions }: { title: ReactNode; crumb?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        {crumb && <div className="crumb">{crumb}</div>}
        <h1 className="page-title">{title}</h1>
      </div>
      {actions && <div className="actions">{actions}</div>}
    </header>
  );
}

export function SectionHead({ title, aside }: { title: ReactNode; aside?: ReactNode }) {
  return (
    <div className="section-head">
      <h2 className="section-title">{title}</h2>
      <div className="spacer" />
      {aside}
    </div>
  );
}

export function ErrorBox({ error, title = 'Помилка' }: { error: unknown; title?: string }) {
  if (!error) return null;
  return (
    <div className="error-box" role="alert">
      <strong>{title}</strong>
      {errorMessage(error)}
    </div>
  );
}

export function Loading() {
  return <div className="state">Завантаження…</div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="state">{children}</div>;
}

/** Renders loading / error / empty states for a react-query result, otherwise children. */
export function QueryState<T>({
  q,
  empty,
  isEmpty,
  children,
}: {
  q: { isLoading: boolean; error: unknown; data: T | undefined };
  empty?: ReactNode;
  isEmpty?: (d: T) => boolean;
  children: (d: T) => ReactNode;
}) {
  if (q.isLoading) return <Loading />;
  if (q.error) return <ErrorBox error={q.error} />;
  if (q.data === undefined) return null;
  const emptyCheck = isEmpty ?? ((d: T) => Array.isArray(d) && d.length === 0);
  if (empty && emptyCheck(q.data)) return <Empty>{empty}</Empty>;
  return <>{children(q.data)}</>;
}

export function Modal({ title, onClose, children }: { title: ReactNode; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="btn btn-ghost" onClick={onClose} aria-label="Закрити">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({
  label,
  required,
  error,
  full,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  full?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={`field${error ? ' has-error' : ''}${full ? ' full' : ''}`}>
      <span>
        {label}
        {required && <span className="req"> *</span>}
      </span>
      {children}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

export function MembershipTag({ status }: { status: MembershipStatus | null | undefined }) {
  if (!status) return <span className="tag tag-muted">Немає</span>;
  const cls = status === 'active' ? 'tag tag-solid' : status === 'frozen' ? 'tag' : 'tag tag-muted';
  return <span className={cls}>{MEMBERSHIP_STATUS[status]}</span>;
}

export function BookingTag({ status }: { status: BookingStatus }) {
  const cls = status === 'attended' ? 'tag tag-solid' : status === 'cancelled' ? 'tag tag-muted' : 'tag';
  return <span className={cls}>{BOOKING_STATUS[status]}</span>;
}

/** Days-left tag: orange when the membership is close to expiry. */
export function DaysLeftTag({ days, threshold = 7 }: { days: number; threshold?: number }) {
  if (days <= threshold) return <span className="tag tag-accent">{days} дн.</span>;
  return <span className="tnum">{days} дн.</span>;
}
