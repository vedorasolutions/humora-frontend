'use client';
import { PageHeader } from '@/components/ui/workspace';
import { buttonVariants } from '@/components/ui/button';
import {
  SetupReadiness,
  InboxTasks,
} from '@/features/workspace/functional-areas';
import { useLeave } from '@/features/people/leave';
import { useContext, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Users,
  UserCheck,
  CalendarDays,
  ListChecks,
  Clock3,
  ArrowUpRight,
  UserPlus,
  type LucideIcon,
} from 'lucide-react';
import { getSession } from '@/lib/auth-api';
import { apiRequest } from '@/lib/api-client';
import { WorkspaceContext, useAccess } from '@/features/workspace/navigation';
import { DonutChart, Metric } from '@/features/people/analytics';
import { DashboardHolidays } from '@/features/people/schedule';
import Link from 'next/link';
import { EmployeeOverview } from '@/features/people/portal';
import {
  periodLabel,
  periodRange,
  useWorkspacePeriod,
} from '@/features/workspace/month';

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
    <article className="workspace-metric relative min-h-29">
      <div className="flex items-center justify-between gap-1 text-[13px] font-medium">
        {label}
        <span className="workflow-icon !size-9">
          <Icon size={16} />
        </span>
      </div>
      <strong className="my-3 block text-3xl font-semibold tracking-tight tabular-nums">
        {value.toLocaleString()}
      </strong>
      <div className="text-xs text-muted">{children}</div>
    </article>
  );
}

function LeaveOverview({ approvals }: { approvals: boolean }) {
  const { data } = useLeave('admin', false);
  const period = useWorkspacePeriod();
  const { start, end } = periodRange(period);
  const periodApplications =
    data?.applications.filter((a) => a.start < end && a.end >= start) ?? [];
  const requests = periodApplications.filter((a) => a.review).slice(0, 5);
  const counts = new Map<string, number>();
  for (const a of data?.applications ?? [])
    if (
      a.status === 'Approved' &&
      a.start <= data!.today &&
      a.end >= data!.today
    )
      counts.set(a.type, (counts.get(a.type) ?? 0) + 1);
  const leaveTypes = Array.from(counts).sort((a, b) => b[1] - a[1]);
  const requestStatuses = new Map<string, number>();
  for (const request of periodApplications) {
    requestStatuses.set(
      request.status,
      (requestStatuses.get(request.status) ?? 0) + 1,
    );
  }
  const statusColors: Record<string, string> = {
    Approved: '#34d399',
    Pending: '#fbbf24',
    Rejected: '#fb7185',
    Cancelled: '#94a3b8',
  };
  const [showRequests, setShowRequests] = useState(false);
  const show = approvals && showRequests;
  return (
    <section className="panel">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2>{show ? 'Pending leave requests' : 'Leave requests'}</h2>
        {approvals && (
          <button
            className="rounded bg-surface-raised px-2 py-1 text-[11px] text-accent"
            onClick={() => setShowRequests(!show)}
          >
            {show ? 'Overview' : 'Requests'}
          </button>
        )}
      </div>
      <p className="mt-1 text-xs text-muted">{periodLabel(period)}</p>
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
        <>
          {data ? (
            <>
              <DonutChart
                values={Array.from(requestStatuses, ([label, value]) => ({
                  label,
                  value,
                  color: statusColors[label],
                }))}
                centerLabel="Requests"
              />
              <div className="mt-4 border-t border-border pt-3 text-xs">
                <p className="font-medium text-muted">Approved leave today</p>
                {leaveTypes.length ? (
                  leaveTypes.map(([label, n]) => (
                    <div
                      key={label}
                      className="mt-2 flex items-center justify-between"
                    >
                      <span>{label}</span>
                      <strong className="text-accent">{n}</strong>
                    </div>
                  ))
                ) : (
                  <p className="mt-1 text-muted">No approved leave today</p>
                )}
              </div>
            </>
          ) : (
            <p className="mt-4 text-sm text-muted">Leave data unavailable</p>
          )}
        </>
      )}
    </section>
  );
}

function Activity({ id }: { id: string }) {
  const period = useWorkspacePeriod();
  const { from, next } = periodRange(period);
  const activity = useQuery({
    queryKey: ['tenant-admin', 'members', id],
    queryFn: () =>
      apiRequest<{ id: string; user: { name: string }; createdAt: string }[]>(
        '/tenant-admin/members',
      ),
  });
  const periodActivity =
    activity.data?.filter((item) => {
      const created = new Date(item.createdAt);
      return created >= from && created < next;
    }) ?? [];
  return (
    <section className="panel">
      <h2>Recent activity</h2>
      <p className="mt-1 text-xs text-muted">
        Account registrations · {periodLabel(period)}
      </p>
      <div className="mt-2 divide-y divide-border text-xs">
        {activity.isPending ? (
          <p role="status">Loading activity…</p>
        ) : activity.isError ? (
          <p role="alert">Unable to load activity.</p>
        ) : !periodActivity.length ? (
          <p>No account activity in this period.</p>
        ) : (
          periodActivity.slice(0, 4).map((m) => (
            <div key={m.id} className="flex items-center gap-3 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
                <UserPlus size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{m.user.name}</p>
                <p className="mt-0.5 text-xs text-muted">Account created</p>
              </div>
              <time className="flex shrink-0 items-center gap-1 text-xs text-muted">
                <Clock3 size={12} />
                {new Date(m.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                })}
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
  const period = useWorkspacePeriod();
  const can = useAccess();
  const overview = can('employees.read');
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
      <PageHeader
        title={overview ? 'Workforce overview' : 'Home'}
        icon="home"
        subtitle={workspace.companyName + ' · ' + periodLabel(period)}
      >
        {overview && (
          <Link
            href="/app/reports"
            className={buttonVariants({ variant: 'outline' })}
          >
            View reports <ArrowUpRight size={15} />
          </Link>
        )}
      </PageHeader>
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
          <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
            <Metric name="departments" title="Employees by department" />
            <Metric name="branches" title="Employees by branch" />
          </div>
          <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(100%,19rem),1fr))]">
            <Metric name="statuses" title="Employment status" />
            {hr && <Metric name="utilization" title="Leave utilization" />}
            {hr && <LeaveOverview approvals={approvals} />}
          </div>
          <div className="grid items-start gap-4 grid-cols-[repeat(auto-fit,minmax(min(100%,19rem),1fr))]">
            {can('documents.read') && (
              <Metric name="expiry" title="Document expiry" />
            )}
            {leave && <DashboardHolidays data={leave} period={period} />}
            {can('members.read') && data && <Activity id={data.session.id} />}
          </div>
        </>
      )}
      {[
        'salary.approve',
        'formulas.approve',
        'documents.verify',
        'attendance.approve',
        'payroll.approve',
        'payroll.finalize',
        'payroll.review_adjustment',
        'payroll.verify_statutory',
        'payroll.payslip_review',
        'payroll.payslip_publish',
        'payroll.review_reversal',
      ].some(can) && <InboxTasks summary />}
      {can('organization.manage') && can('branches.manage') && (
        <SetupReadiness compact />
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
