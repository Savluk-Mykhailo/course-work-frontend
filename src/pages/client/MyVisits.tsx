import { useQuery } from '@tanstack/react-query';
import { meApi } from '../../api/me';
import { PageHead, QueryState } from '../../components/ui';
import { fmtDateTime, plural } from '../../lib/format';

export default function MyVisits() {
  const q = useQuery({ queryKey: ['me', 'visits'], queryFn: meApi.visits });
  const profile = useQuery({ queryKey: ['me', 'profile'], queryFn: meApi.profile });

  return (
    <>
      <PageHead title="Відвідування" />
      <QueryState q={q} empty="Відвідувань ще немає.">
        {(list) => (
          <div className="grid-12">
            <div className="span-4">
              <div className="stack" style={{ borderTop: '1px solid #111', paddingTop: 12 }}>
                <span className="label">Усього</span>
                <span className="num num-xl">{list.length}</span>
                <span className="muted">{plural(list.length, ['відвідування', 'відвідування', 'відвідувань'])}</span>
                {profile.data && (
                  <>
                    <span className="label" style={{ marginTop: 16 }}>
                      За останні 30 днів
                    </span>
                    <span className="num num-l">{profile.data.visits_last_30d}</span>
                  </>
                )}
              </div>
            </div>
            <div className="span-8">
              <div className="table-scroll"><table className="t">
                <thead>
                  <tr>
                    <th>Дата і час</th>
                    <th className="n">Абонемент №</th>
                  </tr>
                </thead>
                <tbody>
                  {[...list]
                    .sort((a, b) => b.checked_in_at.localeCompare(a.checked_in_at))
                    .map((v) => (
                      <tr key={v.id}>
                        <td className="tnum">{fmtDateTime(v.checked_in_at)}</td>
                        <td className="n">{v.membership_id}</td>
                      </tr>
                    ))}
                </tbody>
              </table></div>
            </div>
          </div>
        )}
      </QueryState>
    </>
  );
}
