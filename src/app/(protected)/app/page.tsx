'use client';
import { MyBalances, useLeave } from '@/features/people/leave';
import { useContext, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Users,
  UserCheck,
  CalendarDays,
  ListChecks,
  Clock3,
  type LucideIcon,
} from 'lucide-react';
import { getSession } from '@/lib/auth-api';
import { apiRequest } from '@/lib/api-client';
import {
  navigation,
  WorkspaceContext,
  useAccess,
} from '@/features/workspace/navigation';
import {
  departments,
  total as demoTotal,
  attendance,
  previous,
  growth,
} from '@/features/workspace/demo';

function Summary({
  icon: Icon,
  label,
  value,
  children,
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  children: React.ReactNode;
}) {
  return (
    <article className="panel relative">
      <div className="flex items-center justify-between gap-1 text-[13px] font-medium">
        {label}
        <span className="metric-icon shrink-0">
          <Icon size={16} />
        </span>
      </div>
      <strong className="my-1 block text-2xl tracking-tight">
        {value.toLocaleString()}
      </strong>
      <div className="text-xs text-muted">{children}</div>
    </article>
  );
}

function curve(values: number[], scale: (v: number) => number, step: number) {
  return values.reduce(
    (path, v, i) =>
      i === 0
        ? 'M0 ' + scale(v)
        : path +
          ' C' +
          (i - 0.5) * step +
          ' ' +
          scale(values[i - 1]) +
          ',' +
          (i - 0.5) * step +
          ' ' +
          scale(v) +
          ',' +
          i * step +
          ' ' +
          scale(v),
    '',
  );
}

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function Trends() {
  const [selected, setSelected] = useState(4);
  const y = (v: number) => (100 - v) * 4;
  const x = selected * 60;
  return (
    <section className="panel">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2>Workforce attendance trends</h2>
        <span className="rounded bg-surface-raised px-2 py-1 text-[11px] text-muted">
          Weekly overview
        </span>
      </div>
      <div className="mt-5 flex gap-2 text-[10px] text-muted">
        <div className="flex h-40 flex-col justify-between">
          {[100, 90, 80, 70, 60].map((n) => (
            <span key={n}>{n}%</span>
          ))}
        </div>
        <div className="relative mr-2 min-w-0 flex-1 py-2">
          <svg
            viewBox="0 0 360 160"
            preserveAspectRatio="none"
            className="h-36 w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#00dfea" stopOpacity=".35" />
                <stop offset="1" stopColor="#00dfea" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 40, 80, 120, 160].map((n) => (
              <path
                key={n}
                d={'M0 ' + n + ' H360'}
                stroke="#30415a"
                strokeDasharray="3 3"
              />
            ))}
            <path
              d={curve(attendance, y, 60) + ' L360 160 H0 Z'}
              fill="url(#area)"
            />
            {[attendance, previous].map((series, i) => (
              <path
                key={i}
                d={curve(series, y, 60)}
                stroke={i ? '#43b9f6' : '#13e1ed'}
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
                fill="none"
              />
            ))}
            <path
              d={'M' + x + ' 0 V160'}
              stroke="#94b4ca"
              strokeDasharray="3 3"
            />
            {[attendance, previous].map((series, i) => (
              <circle
                key={i}
                cx={x}
                cy={y(series[selected])}
                r="3.5"
                stroke="white"
                fill={i ? '#43b9f6' : '#13e1ed'}
              />
            ))}
          </svg>
          <div className="absolute inset-x-0 top-2 flex h-36">
            {days.map((day, i) => (
              <button
                type="button"
                key={day}
                aria-label={
                  day +
                  ' attendance ' +
                  attendance[i] +
                  '%, previous ' +
                  previous[i] +
                  '%'
                }
                onFocus={() => setSelected(i)}
                onPointerEnter={() => setSelected(i)}
                onClick={() => setSelected(i)}
                className="absolute h-full w-[15%] -translate-x-1/2"
                style={{ left: (i / 6) * 100 + '%' }}
              >
                <span className="absolute inset-x-0 top-full mt-2">{day}</span>
              </button>
            ))}
          </div>
          <span
            className="pointer-events-none absolute -translate-x-1/2 rounded bg-surface-raised px-2 py-1 text-foreground shadow-md"
            style={{
              left: Math.max(10, Math.min(90, (selected / 6) * 100)) + '%',
              top: y(attendance[selected]) * 0.9 - 24,
            }}
          >
            {attendance[selected]}%
          </span>
        </div>
      </div>
      <div className="mt-8 flex gap-4 text-[11px] text-muted">
        <span>
          <i className="chart-key bg-accent" /> This week (
          {attendance[selected]}%)
        </span>
        <span>
          <i className="chart-key bg-sky-400" /> Last week ({previous[selected]}
          %)
        </span>
      </div>
    </section>
  );
}
function Shifts() {
  return (
    <section className="panel">
      <h2>Shift schedule overview</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-80 text-left text-xs">
          <thead className="text-[11px] text-muted">
            <tr>
              {['Department', 'Shift', 'Team', 'Staffed'].map((h) => (
                <th key={h} className="py-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {departments.map((d) => (
              <tr key={d.label}>
                <td className="py-3 font-medium">
                  {d.label}
                  <span className="block text-[10px] text-muted">
                    {d.value - d.away} / {d.value} staff
                  </span>
                </td>
                <td>
                  <span className="rounded bg-accent/10 px-1.5 py-1 text-[10px] text-accent">
                    {d.shift}
                  </span>
                </td>
                <td>
                  <div className="flex -space-x-1">
                    {d.leads.map((person, i) => (
                      <span
                        key={person}
                        className={
                          'grid size-6 place-items-center rounded-full border border-sidebar text-[9px] ' +
                          ['bg-sky-800', 'bg-teal-800', 'bg-amber-900'][i]
                        }
                      >
                        {person}
                      </span>
                    ))}
                  </div>
                </td>
                <td>
                  <div className="mr-2 h-1.5 rounded bg-slate-700">
                    <div
                      className="h-full rounded bg-linear-to-r from-sky-500 to-cyan-300"
                      style={{
                        width: ((d.value - d.away) / d.value) * 100 + '%',
                      }}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function LeaveOverview({ approvals }: { approvals: boolean }) {
  const { data } = useLeave('admin', false);
  const requests =
    data?.applications
      .filter((a) => a.status === 'Pending' || a.cancelling)
      .slice(0, 5) ?? [];
  const counts = new Map<string, number>();
  for (const a of data?.applications ?? [])
    if (
      a.status === 'Approved' &&
      a.start <= data!.today &&
      a.end >= data!.today
    )
      counts.set(a.type, (counts.get(a.type) ?? 0) + 1);
  const leaveTypes = Array.from(counts).sort((a, b) => b[1] - a[1]);
  const [showRequests, setShowRequests] = useState(false);
  const show = approvals && showRequests;
  return (
    <section className="panel">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2>{show ? 'Pending leave requests' : 'Approved leave today'}</h2>
        {approvals && (
          <button
            className="rounded bg-surface-raised px-2 py-1 text-[11px] text-accent"
            onClick={() => setShowRequests(!show)}
          >
            {show ? 'Overview' : 'Requests'}
          </button>
        )}
      </div>
      {show ? (
        <ul className="mt-3 divide-y divide-border text-xs">
          {!requests.length && <li>No pending requests</li>}
          {requests.map(({ id, employee: name, type, days: duration }) => (
            <li key={id} className="flex flex-wrap items-center gap-2 py-2">
              <span className="grid size-6 place-items-center rounded-full bg-cyan-900">
                {name.charAt(0)}
              </span>
              {name}
              <span className="ml-auto text-muted">{type}</span>
              <span className="rounded bg-sky-400/10 px-1.5 py-1 text-sky-300">
                {duration}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 space-y-3">
          {!leaveTypes.length && (
            <p className="text-sm text-muted">
              {data ? 'No approved leave today' : 'Leave data unavailable'}
            </p>
          )}
          {leaveTypes.map(([label, n]) => (
            <div
              key={label}
              className="flex items-center gap-2 text-xs text-muted"
            >
              <span className="w-15">{label}</span>
              <div className="h-2.5 flex-1 rounded-sm bg-surface-raised">
                <div
                  className="h-full rounded-sm bg-linear-to-r from-cyan-300 to-sky-400"
                  style={{ width: (100 * n) / leaveTypes[0][1] + '%' }}
                />
              </div>
              {n}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function Distribution() {
  return (
    <section className="panel">
      <h2>Employee distribution</h2>
      <div className="mt-4 space-y-3">
        {departments.map((d) => (
          <div
            key={d.label}
            className="flex items-center gap-2 text-xs text-muted"
          >
            <span className="w-19">{d.label}</span>
            <div className="flex h-3 flex-1">
              <span
                className="rounded-l-sm bg-cyan-400"
                style={{
                  width:
                    ((d.value - d.away) / departments[0].value) * 100 + '%',
                }}
              />
              <span
                className="rounded-r-sm bg-sky-500"
                style={{ width: (d.away / departments[0].value) * 100 + '%' }}
              />
            </div>
            {d.value}
          </div>
        ))}
      </div>
      <p className="mt-4 text-[11px] text-muted">
        <i className="chart-key bg-cyan-400" /> Active　
        <i className="chart-key bg-sky-500" /> On leave
      </p>
    </section>
  );
}
function Activity({ id }: { id: string }) {
  const activity = useQuery({
    queryKey: ['tenant-admin', 'members', id],
    queryFn: () =>
      apiRequest<{ id: string; user: { name: string }; createdAt: string }[]>(
        '/tenant-admin/members',
      ),
  });
  return (
    <section className="panel">
      <h2>
        Recent activity{' '}
        <span className="ml-1 text-[10px] font-medium text-emerald-300">
          Live
        </span>
      </h2>
      <div className="mt-2 divide-y divide-border text-xs">
        {activity.isPending ? (
          <p role="status">Loading activity…</p>
        ) : activity.isError ? (
          <p role="alert">Unable to load activity.</p>
        ) : !activity.data.length ? (
          <p>No recent account activity.</p>
        ) : (
          activity.data.slice(0, 4).map((m) => (
            <div key={m.id} className="flex items-center gap-2 py-2">
              <Clock3 size={16} className="shrink-0 text-accent" />
              <span>
                Account created for <b>{m.user.name}</b>
              </span>
              <time className="ml-auto shrink-0 text-xs text-muted">
                {new Date(m.createdAt).toLocaleDateString()}
              </time>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export default function Dashboard() {
  const { data } = useQuery({
    queryKey: ['auth', 'session'],
    queryFn: getSession,
  });
  const workspace = useContext(WorkspaceContext);
  const items = navigation(workspace.permissions);
  const can = useAccess();
  const overview = items.some((i) => i.href === '/app/reports');
  const approvals = can('leave.approve');
  const hr = approvals || can('leave.manage');
  const leave = useLeave('admin', false, overview && hr).data;
  const pending = leave?.applications.filter(
    (a) => a.cancelling || a.status === 'Pending',
  ).length;
  const onLeave = leave
    ? new Set(
        leave.applications
          .filter(
            (a) =>
              a.status === 'Approved' &&
              a.start <= leave.today &&
              a.end >= leave.today,
          )
          .map((a) => a.employee),
      ).size
    : undefined;
  const headcount = useQuery({
    queryKey: ['organization', data?.session.id, '/employees'],
    queryFn: () => apiRequest<{ status: string }[]>('/employees'),
    enabled: !!data && overview && can('employees.read'),
  });
  const total = headcount.data?.length ?? demoTotal;
  const active =
    headcount.data?.filter((e) =>
      ['Active', 'Notice Period'].includes(e.status),
    ).length ?? demoTotal;
  return (
    <main className="space-y-4">
      <h1 className="sr-only">Dashboard</h1>
      {overview && (
        <>
          <div className="flex items-center gap-2 text-xs text-muted">
            <span className="rounded bg-accent/10 px-2 py-0.5 font-medium text-accent">
              Demo data
            </span>{' '}
            {headcount.data
              ? 'Charts and schedules · Employee counts are live'
              : 'Workforce metrics and schedules'}
          </div>
          <div
            className={
              'grid grid-cols-2 gap-3 sm:gap-4 ' +
              (approvals
                ? 'min-[960px]:grid-cols-4'
                : 'min-[960px]:grid-cols-3')
            }
          >
            <Summary label="Total employees" value={total} icon={Users}>
              <span className="text-emerald-400">
                {headcount.data
                  ? 'Live directory'
                  : '+' +
                    Math.round((total / growth[0] - 1) * 100) +
                    '% this month'}
              </span>
              <svg
                className="absolute right-4 bottom-4 hidden h-8 w-14 sm:block"
                viewBox="0 0 60 40"
                aria-hidden="true"
              >
                <path
                  d={curve(growth, (v) => 242 - v, 10)}
                  stroke="#22ddea"
                  strokeWidth="2"
                  fill="none"
                />
              </svg>
            </Summary>
            <Summary label="Active employees" value={active} icon={UserCheck}>
              {Math.round((active / (total || 1)) * 100)}% active rate
              <div className="mt-1 h-1.5 rounded bg-slate-700">
                <div
                  className="h-full rounded bg-linear-to-r from-sky-500 to-cyan-300"
                  style={{ width: (active / (total || 1)) * 100 + '%' }}
                />
              </div>
            </Summary>
            {approvals && (
              <Summary
                label="Pending approvals"
                value={pending ?? '-'}
                icon={ListChecks}
              >
                Leave requests
              </Summary>
            )}
            <Summary
              label="On leave"
              value={onLeave ?? '-'}
              icon={CalendarDays}
            >
              Approved today
            </Summary>
          </div>
          <div className="grid gap-4 min-[960px]:grid-cols-2">
            <Trends />
            <Shifts />
          </div>
          <div className="grid gap-4 min-[960px]:grid-cols-3">
            {hr && <LeaveOverview approvals={approvals} />}
            <Distribution />
            {data && <Activity id={data.session.id} />}
          </div>
        </>
      )}
      {!overview && <MyBalances />}
      {can('members.read') && data ? (
        !overview && <Activity id={data.session.id} />
      ) : (
        <section className="panel">
          <h2>My account</h2>
          <p className="mt-3">{data?.user.name}</p>
          <p className="text-sm text-muted">{data?.user.email}</p>
          <p className="mt-3 text-sm">{workspace.companyName}</p>
        </section>
      )}
    </main>
  );
}
