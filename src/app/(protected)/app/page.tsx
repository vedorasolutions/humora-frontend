'use client';
import { useLeave } from '@/features/people/leave';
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
import { Metric } from '@/features/people/analytics';
import { CalendarList } from '@/features/people/schedule';
import { EmployeeOverview } from '@/features/people/portal';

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
      <strong className="neon-heading my-1 block text-2xl tracking-tight">
        {value.toLocaleString()}
      </strong>
      <div className="text-xs text-muted">{children}</div>
    </article>
  );
}

function LeaveOverview({ approvals }: { approvals: boolean }) {
  const { data } = useLeave('admin', false);
  const requests = data?.applications.filter((a) => a.review).slice(0, 5) ?? [];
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
              <span className="grid size-6 place-items-center rounded-full bg-secondary/15 text-secondary">
                {name.charAt(0)}
              </span>
              {name}
              <span className="ml-auto text-muted">{type}</span>
              <span className="rounded bg-sky-400/10 px-1.5 py-1 text-sky-700 dark:text-sky-300">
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
                  className="h-full rounded-sm chart-fill"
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
        <span className="ml-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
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
  const hr = can('leave.manage');
  const leave = useLeave('admin', false, overview && hr).data;
  const pending = leave?.applications.filter((a) => a.review).length;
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
  const total = headcount.data?.length ?? 0;
  const active =
    headcount.data?.filter((e) =>
      ['Active', 'Notice Period'].includes(e.status),
    ).length ?? 0;
  return (
    <main className="space-y-4">
      <h1 className="sr-only">Dashboard</h1>
      {overview && (
        <>
          {headcount.isPending && (
            <p role="status">Loading employee counts...</p>
          )}
          {headcount.error && <p role="alert">Employee counts unavailable.</p>}
          <div
            className={
              'grid grid-cols-2 gap-3 sm:gap-4 ' +
              (approvals
                ? 'min-[960px]:grid-cols-4'
                : 'min-[960px]:grid-cols-3')
            }
          >
            <Summary
              label="Total employees"
              value={headcount.data ? total : '-'}
              icon={Users}
            >
              Live directory
            </Summary>
            <Summary
              label="Active employees"
              value={headcount.data ? active : '-'}
              icon={UserCheck}
            >
              {' '}
              {headcount.data && (
                <>
                  {Math.round((active / (total || 1)) * 100)}% active rate
                  <div className="mt-1 h-1.5 rounded bg-surface-raised">
                    <div
                      className="h-full rounded chart-fill"
                      style={{ width: (active / (total || 1)) * 100 + '%' }}
                    />
                  </div>
                </>
              )}
            </Summary>
            {approvals && hr && (
              <Summary
                label="Pending approvals"
                value={pending ?? '-'}
                icon={ListChecks}
              >
                Assigned to you
              </Summary>
            )}
            {hr && (
              <Summary
                label="On leave"
                value={onLeave ?? '-'}
                icon={CalendarDays}
              >
                Approved today
              </Summary>
            )}
          </div>
          <div className="grid gap-4 min-[960px]:grid-cols-2">
            <Metric name="departments" title="Employees by department" />
            <Metric name="branches" title="Employees by branch" />
            <Metric name="statuses" title="Employment status" />
            {hr && (
              <Metric name="utilization" title="Leave used this cycle (days)" />
            )}
            {can('documents.read') && (
              <Metric name="expiry" title="Document expiry" />
            )}
            {leave && <CalendarList data={leave} upcoming />}
          </div>
          <div className="grid gap-4 min-[960px]:grid-cols-3">
            {hr && <LeaveOverview approvals={approvals} />}
            {can('members.read') && data && <Activity id={data.session.id} />}
          </div>
        </>
      )}
      {!overview && <EmployeeOverview />}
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
