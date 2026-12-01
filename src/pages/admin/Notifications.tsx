import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { notificationsApi } from '../../api/notifications';
import { settingsApi } from '../../api/settings';
import { ErrorBox, PageHead, QueryState } from '../../components/ui';
import { fmtDateTime, NOTIFICATION_KIND, plural } from '../../lib/format';

export default function Notifications() {
  const qc = useQueryClient();
  const [result, setResult] = useState<number | null>(null);
  const q = useQuery({ queryKey: ['notifications'], queryFn: () => notificationsApi.list() });
  const settings = useQuery({ queryKey: ['settings'], queryFn: settingsApi.get });
  const run = useMutation({
    mutationFn: notificationsApi.runExpiryCheck,
    onSuccess: (r) => {
      setResult(r.created);
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  return (
    <>
      <PageHead
        title="Сповіщення"
        actions={
          <button className="btn btn-primary" onClick={() => run.mutate()} disabled={run.isPending}>
            <RefreshCw size={16} />
            Перевірити терміни абонементів
          </button>
        }
      />
      {settings.data && (
        <p className="muted" style={{ marginBottom: 16 }}>
          Клієнти отримують сповіщення за {settings.data.notify_days_before}{' '}
          {plural(settings.data.notify_days_before, ['день', 'дні', 'днів'])} до закінчення абонемента.{' '}
          <Link to="/admin/settings">Налаштування</Link>
        </p>
      )}
      <ErrorBox error={run.error} />
      {result !== null && !run.error && (
        <div className="ok-box row">
          <span className="num num-m">{result}</span>
          <span>{plural(result, ['нове сповіщення створено', 'нові сповіщення створено', 'нових сповіщень створено'])}</span>
        </div>
      )}
      <QueryState q={q} empty="Сповіщень немає.">
        {(list) => (
          <div className="table-scroll"><table className="t">
            <thead>
              <tr>
                <th>Дата</th>
                <th>Тип</th>
                <th>Повідомлення</th>
                <th>Клієнт</th>
                <th>Прочитано</th>
              </tr>
            </thead>
            <tbody>
              {[...list]
                .sort((a, b) => b.created_at.localeCompare(a.created_at))
                .map((n) => (
                  <tr key={n.id}>
                    <td className="tnum" style={{ whiteSpace: 'nowrap' }}>
                      {fmtDateTime(n.created_at)}
                    </td>
                    <td>
                      <span className={n.kind === 'membership_expiring' ? 'tag tag-accent' : n.kind === 'membership_expired' ? 'tag tag-solid' : 'tag'}>
                        {NOTIFICATION_KIND[n.kind]}
                      </span>
                    </td>
                    <td>{n.message}</td>
                    <td>
                      <Link to={`/admin/clients/${n.client_id}`}>{n.client_name}</Link>
                    </td>
                    <td>{n.is_read ? 'Так' : 'Ні'}</td>
                  </tr>
                ))}
            </tbody>
          </table></div>
        )}
      </QueryState>
    </>
  );
}
