import { Loading, useOrganizationData } from '../organization/shared';
type Row = Record<string, string | number>;
export type Report = {
  rows: Row[];
  columns: string[];
  today: string;
  dates?: string;
  count: number;
  options: Record<string, string[]>;
};
export function Bars({
  rows,
  label,
  metric,
}: {
  rows: Row[];
  label: string;
  metric: string;
}) {
  const max = Math.max(1, ...rows.map((r) => Number(r[metric])));
  return (
    <div
      className="mt-3 max-h-60 space-y-3 overflow-auto text-xs"
      aria-label={metric}
    >
      {rows.map((r) => (
        <div
          key={r[label]}
          className="grid grid-cols-[minmax(5rem,1fr)_2fr_auto] items-center gap-3"
        >
          <span className="break-words">{r[label]}</span>
          <span className="h-2 rounded bg-surface-raised">
            <span
              className="block h-full rounded bg-linear-to-r from-sky-500 to-cyan-300"
              style={{ width: (100 * Number(r[metric])) / max + '%' }}
            />
          </span>
          <strong>{r[metric]}</strong>
        </div>
      ))}
      {!rows.length && <p>No records yet.</p>}
    </div>
  );
}
export function Metric({ name, title }: { name: string; title: string }) {
  const q = useOrganizationData<Report>('/reports/' + name);
  return (
    <section className="panel">
      <h2>{title}</h2>
      {!q.data || q.error ? (
        <Loading error={q.error} retry={q.refetch} />
      ) : name === 'expiry' ? (
        <div className="mt-3 space-y-2 text-xs">
          <p>{q.data.count} expired or due within 30 days</p>
          {q.data.rows.slice(0, 5).map((r, i) => (
            <p key={i}>
              {r.Employee} / {r.Document} / {r.Expiry}
            </p>
          ))}
        </div>
      ) : (
        <Bars
          rows={q.data.rows}
          label={q.data.columns[0]}
          metric={name === 'utilization' ? 'Used' : 'Count'}
        />
      )}
    </section>
  );
}
