import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { meApi } from '../../api/me';
import { ErrorBox, PageHead, QueryState } from '../../components/ui';
import { fmtDateTime, NOTIFICATION_KIND } from '../../lib/format';

export default function MyNotifications() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['me', 'notifications'], queryFn: meApi.notifications });
  const read = useMutation({
    mutationFn: (id: number) => meApi.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me', 'notifications'] }),
  });
  const unread = q.data?.filter((n) => !n.is_read) ?? [];

  return (
    <>
      <PageHead
        title="Сповіщення"
        actions={
          unread.length > 1 && (
            <button
              className="btn"
              disabled={read.isPending}
              onClick={async () => {
                for (const n of unread) await read.mutateAsync(n.id).catch(() => undefined);
              }}
            >
              Позначити всі прочитаними
            </button>
          )
        }
      />
      <ErrorBox error={read.error} />
      <QueryState q={q} empty="Сповіщень немає.">
        {(list) => (
          <div style={{ borderTop: '1px solid #111' }}>
            {[...list]
              .sort((a, b) => b.created_at.localeCompare(a.created_at))
              .map((n) => (
                <div key={n.id} className={`note${n.is_read ? '' : ' unread'}`}>
                  <div className="small muted tnum">{fmtDateTime(n.created_at)}</div>
                  <div>
                    <div style={{ marginBottom: 4 }}>
                      <span className={n.kind === 'membership_expiring' ? 'tag tag-accent' : n.kind === 'membership_expired' ? 'tag tag-solid' : 'tag'}>
                        {NOTIFICATION_KIND[n.kind]}
                      </span>
                    </div>
                    <div className="msg">{n.message}</div>
                  </div>
                  <div>
                    {!n.is_read && (
                      <button className="btn btn-sm" disabled={read.isPending} onClick={() => read.mutate(n.id)}>
                        Позначити прочитаним
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        )}
      </QueryState>
    </>
  );
}
