import { AlertCircle, CalendarClock } from 'lucide-react';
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
              className="block h-full rounded chart-fill"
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
const colors = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-6)',
  'var(--chart-7)',
];

type ChartValue = { label: string; value: number; color?: string };

export function DonutChart({
  values,
  centerLabel,
}: {
  values: ChartValue[];
  centerLabel: string;
}) {
  const total = values.reduce((sum, item) => sum + item.value, 0);
  let position = 0;
  const segments = values.map((item, index) => {
    const start = position;
    position += total ? (item.value / total) * 100 : 0;
    return (
      (item.color ?? colors[index % colors.length]) +
      ' ' +
      start +
      '% ' +
      position +
      '%'
    );
  });
  return (
    <div className="mt-5 flex flex-wrap items-center justify-center gap-5">
      <div
        role="img"
        aria-label={
          values.map((item) => item.label + ': ' + item.value).join(', ') ||
          'No records'
        }
        className="grid size-40 shrink-0 place-items-center rounded-full"
        style={{
          background: total
            ? 'conic-gradient(' + segments.join(',') + ')'
            : 'var(--surface-raised)',
        }}
      >
        <div className="grid size-29 place-content-center rounded-full bg-surface text-center shadow-inner">
          <strong className="text-3xl font-semibold tabular-nums">
            {total.toLocaleString()}
          </strong>
          <span className="text-xs text-muted">{centerLabel}</span>
        </div>
      </div>
      <ul className="max-h-48 min-w-28 flex-1 space-y-3 overflow-y-auto">
        {values.map((item, index) => (
          <li key={item.label} className="flex items-center gap-2 text-xs">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{
                background: item.color ?? colors[index % colors.length],
              }}
            />
            <span className="min-w-0 flex-1 text-muted">{item.label}</span>
            <strong className="tabular-nums">
              {item.value.toLocaleString()}
            </strong>
            <span className="w-9 text-right text-muted">
              {total ? Math.round((item.value / total) * 100) : 0}%
            </span>
          </li>
        ))}
        {!values.length && (
          <li className="text-sm text-muted">No records yet.</li>
        )}
      </ul>
    </div>
  );
}

export function ColumnChart({ values }: { values: ChartValue[] }) {
  const max = Math.max(1, ...values.map((item) => item.value));
  const step = Math.max(1, Math.ceil((max + 1) / 4));
  const ceiling = step * 4;
  return (
    <div className="mt-2 overflow-x-auto pt-5">
      <div
        className="flex gap-3"
        style={{ minWidth: Math.max(240, values.length * 68) }}
      >
        <div className="flex h-44 flex-col justify-between text-right text-[10px] text-muted tabular-nums">
          {[4, 3, 2, 1, 0].map((n) => (
            <span key={n}>{n * step}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-44">
            <div
              className="pointer-events-none absolute inset-0 flex flex-col justify-between"
              aria-hidden="true"
            >
              {[0, 1, 2, 3, 4].map((n) => (
                <span
                  className="border-t border-dashed border-border"
                  key={n}
                />
              ))}
            </div>
            <div className="relative flex h-full items-end gap-3 px-2">
              {values.map((item, index) => (
                <div
                  key={item.label}
                  className="group relative flex h-full min-w-0 flex-1 items-end justify-center"
                  title={item.label + ': ' + item.value}
                >
                  <div
                    className="relative w-full max-w-16 rounded-t-lg transition-opacity group-hover:opacity-75"
                    style={{
                      height: (item.value / ceiling) * 100 + '%',
                      minHeight: item.value ? 3 : 0,
                      background:
                        'linear-gradient(180deg,' +
                        (item.color ?? colors[index % colors.length]) +
                        ', ' +
                        (item.color ?? colors[index % colors.length]) +
                        '65)',
                    }}
                  >
                    <strong className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs tabular-nums">
                      {item.value.toLocaleString()}
                    </strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-2 flex gap-3 px-2">
            {values.map((item) => (
              <span
                key={item.label}
                className="min-w-0 flex-1 text-center text-[11px] text-muted"
              >
                {item.label}
              </span>
            ))}
          </div>
        </div>
      </div>
      {!values.length && (
        <p className="mt-2 text-center text-sm text-muted">No records yet.</p>
      )}
    </div>
  );
}

function LeaveUsage({ rows }: { rows: Row[] }) {
  const totalUsed = rows.reduce((sum, row) => sum + Number(row.Used ?? 0), 0);
  const totalReserved = rows.reduce(
    (sum, row) => sum + Number(row.Reserved ?? 0),
    0,
  );
  return (
    <div className="mt-4 space-y-4">
      <div className="flex gap-6">
        <div>
          <strong className="text-3xl tabular-nums text-accent">
            {totalUsed.toLocaleString()}
          </strong>
          <p className="text-xs text-muted">Days used</p>
        </div>
        <div>
          <strong className="text-3xl tabular-nums text-secondary">
            {totalReserved.toLocaleString()}
          </strong>
          <p className="text-xs text-muted">Days reserved</p>
        </div>
      </div>
      <div className="max-h-40 space-y-3 overflow-auto">
        {rows.map((row) => {
          const allocated =
            Number(row.Allocated ?? 0) + Number(row.Adjustments ?? 0);
          const used = Number(row.Used ?? 0);
          const reserved = Number(row.Reserved ?? 0);
          const max = Math.max(allocated, used + reserved, 1);
          return (
            <div key={row.Leave} className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span>{row.Leave}</span>
                <span className="text-muted">
                  {allocated.toLocaleString()} days allocated
                </span>
              </div>
              <div
                className="flex h-3 overflow-hidden rounded-full bg-surface-raised"
                aria-label={
                  used + ' used, ' + reserved + ' reserved out of ' + allocated
                }
              >
                <span
                  className="bg-accent"
                  style={{ width: (used / max) * 100 + '%' }}
                />
                <span
                  className="bg-secondary"
                  style={{ width: (reserved / max) * 100 + '%' }}
                />
              </div>
            </div>
          );
        })}
        {!rows.length && (
          <p className="text-sm text-muted">No leave balances yet.</p>
        )}
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="chart-key bg-accent" />
          Used
        </span>
        <span className="flex items-center gap-1.5">
          <span className="chart-key bg-secondary" />
          Reserved
        </span>
        <span className="flex items-center gap-1.5">
          <span className="chart-key border border-border bg-surface-raised" />
          Available allocation
        </span>
      </div>
    </div>
  );
}

export function Metric({ name, title }: { name: string; title: string }) {
  const q = useOrganizationData<Report>('/reports/' + name);
  const values =
    q.data?.rows.map((row) => ({
      label: String(row[q.data!.columns[0]]),
      value: Number(row.Count),
    })) ?? [];
  return (
    <section className="panel">
      <h2>{title}</h2>
      {name === 'departments' && (
        <p className="mt-1 text-xs text-muted">Headcount across departments</p>
      )}
      {name === 'branches' && (
        <p className="mt-1 text-xs text-muted">
          Workforce distribution by location
        </p>
      )}
      {name === 'statuses' && (
        <p className="mt-1 text-xs text-muted">
          Current employee status breakdown
        </p>
      )}
      {name === 'utilization' && (
        <p className="mt-1 text-xs text-muted">
          Current leave cycle allocation
        </p>
      )}
      {!q.data || q.error ? (
        <Loading error={q.error} retry={q.refetch} />
      ) : name === 'expiry' ? (
        <div className="mt-3">
          <div className="mb-2 flex items-center gap-2 text-sm text-muted">
            <strong className="text-2xl text-foreground">{q.data.count}</strong>{' '}
            expired or due within 30 days
          </div>
          <ul className="divide-y divide-border">
            {q.data.rows.slice(0, 5).map((r, i) => (
              <li className="flex items-center gap-3 py-3" key={i}>
                <span
                  className={
                    'grid size-9 shrink-0 place-items-center rounded-lg ' +
                    (r.Status === 'Expired'
                      ? 'bg-rose-500/10 text-rose-500'
                      : 'bg-amber-500/10 text-amber-500')
                  }
                >
                  {r.Status === 'Expired' ? (
                    <AlertCircle size={18} />
                  ) : (
                    <CalendarClock size={18} />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{r.Employee}</p>
                  <p className="text-xs text-muted">{r.Document}</p>
                </div>
                <div className="text-right text-xs">
                  <p
                    className={
                      r.Status === 'Expired'
                        ? 'text-rose-500'
                        : 'text-amber-500'
                    }
                  >
                    {r.Status}
                  </p>
                  <p className="mt-1 text-muted">{r.Expiry}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : name === 'departments' ? (
        <ColumnChart values={values} />
      ) : name === 'branches' || name === 'statuses' ? (
        <DonutChart
          values={values.map((item) => ({
            ...item,
            color:
              name === 'statuses'
                ? (
                    {
                      Active: '#34d399',
                      Upcoming: '#65d9ff',
                      'Notice Period': '#fbbf24',
                      Separated: '#fb7185',
                      Inactive: '#94a3b8',
                    } as Record<string, string>
                  )[item.label]
                : undefined,
          }))}
          centerLabel="Employees"
        />
      ) : name === 'utilization' ? (
        <LeaveUsage rows={q.data.rows} />
      ) : (
        <Bars rows={q.data.rows} label={q.data.columns[0]} metric="Count" />
      )}
    </section>
  );
}
