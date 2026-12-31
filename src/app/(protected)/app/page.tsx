'use client';

import { Loader } from '@/components/ui/loader';

import Link from 'next/link';
import {
  Users,
  CalendarCheck,
  Umbrella,
  Layers,
  LayoutDashboard,
  UserRound,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react';
import { useOrganizationData } from '@/features/organization/shared';
import { StatusBadge } from '@/components/ui/workspace';
import { useAccess } from '@/features/workspace/navigation';
import { useLeave } from '@/features/people/leave';
import { EmployeeOverview } from '@/features/people/portal';
import { InboxTasks } from '@/features/workspace/functional-areas';
import { DonutChart } from '@/features/people/analytics';
import {
  PeriodPicker,
  dateKey,
  fiscalYear,
  fiscalYearLabel,
  type WorkspacePeriod,
  periodRange,
  useWorkspacePeriod,
  useWorkspacePeriodControls,
} from '@/features/workspace/month';

type AttendanceDay = { date: string; present: number; absent: number };
type DashboardData = {
  today: string;
  totalEmployees: number;
  presentToday: number | null;
  onLeave: number | null;
  attendance: AttendanceDay[] | null;
  departments: { label: string; value: number }[];
  activities: {
    id: string;
    employeeId: string;
    employee: string;
    activity: string;
    date: string;
    status: string;
  }[];
};

function Summary({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  tone: 'people' | 'present' | 'leave' | 'approvals';
}) {
  return (
    <article
      className={'workspace-metric dashboard-metric dashboard-metric-' + tone}
    >
      <span className="dashboard-metric-icon grid size-12 shrink-0 place-items-center rounded-xl">
        <Icon size={21} strokeWidth={1.8} />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted">{label}</p>
        <strong className="mt-1 block text-3xl font-semibold tracking-tight tabular-nums">
          {value.toLocaleString()}
        </strong>
      </div>
    </article>
  );
}

function DashboardPeriods({
  period,
  onChange,
  today,
}: {
  period: WorkspacePeriod;
  onChange: (value: WorkspacePeriod) => void;
  today?: string;
}) {
  const now = today ? new Date(today + 'T00:00:00') : new Date();
  const year = fiscalYear(now);
  const end = dateKey(now);
  const daysAgo = (days: number) =>
    dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days));
  const presets = [
    { label: 'Today', start: end, end },
    { label: '7 days', start: daysAgo(6), end },
    { label: '30 days', start: daysAgo(29), end },
    {
      label: 'MTD',
      start: dateKey(new Date(now.getFullYear(), now.getMonth(), 1)),
      end,
    },
    {
      label: 'QTD',
      start: dateKey(
        new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1),
      ),
      end,
    },
    ...[year, year - 1, year - 2].map((value) => ({
      label: fiscalYearLabel(value),
      start: value + '-04-01',
      end: value + 1 + '-03-31',
    })),
  ];
  const selected = periodRange(period);
  return (
    <div className="dashboard-periods flex flex-wrap items-center justify-start gap-2.5">
      <PeriodPicker period={period} onChange={onChange} showRange />
      <div
        className="dashboard-presets flex flex-wrap items-center gap-1 rounded-xl p-1"
        aria-label="Quick date ranges"
      >
        {presets.map((preset) => {
          const range = {
            kind: 'range' as const,
            start: preset.start,
            end: preset.end,
          };
          const active =
            selected.start === preset.start &&
            selected.end === periodRange(range).end;
          return (
            <button
              key={preset.label}
              type="button"
              className="rounded-lg px-3 py-2 text-xs font-semibold"
              aria-pressed={active}
              onClick={() => onChange(range)}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function AttendanceChart({ days }: { days?: AttendanceDay[] | null }) {
  const rows = days ?? [];
  const maximum = Math.max(
    1,
    ...rows.flatMap((day) => [day.present, day.absent]),
  );
  const magnitude = 10 ** Math.floor(Math.log10(maximum));
  const step = Math.max(
    1,
    (Math.ceil((maximum / 5 / magnitude) * 2) * magnitude) / 2,
  );
  const ceiling = step * 5;
  const noData = rows.every((day) => day.present + day.absent === 0);
  function formatted(value: string, style: 'short' | 'long' = 'short') {
    return new Date(value + 'T00:00:00').toLocaleDateString(
      'en-GB',
      style === 'short'
        ? { weekday: 'short', day: 'numeric' }
        : { day: 'numeric', month: 'short', year: 'numeric' },
    );
  }
  return (
    <section className="panel min-w-0 !p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="!text-lg">Attendance overview</h2>
          {!!rows.length && (
            <p className="mt-1 text-xs text-muted">
              {formatted(rows[0].date, 'long')} –{' '}
              {formatted(rows.at(-1)!.date, 'long')}
            </p>
          )}
        </div>
        <div className="flex items-center gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-accent" /> Present
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-rose-400/70" /> Absent
          </span>
        </div>
      </div>
      {days === undefined || days === null ? (
        <div className="grid h-64 place-items-center text-sm text-muted">
          {days === null ? (
            'Attendance access required.'
          ) : (
            <Loader label="Loading attendance" />
          )}
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <div className="flex min-w-[340px] gap-3">
            <div className="flex h-52 flex-col justify-between text-right text-xs tabular-nums text-muted">
              {[5, 4, 3, 2, 1, 0].map((n) => (
                <span key={n}>{Math.round(n * step)}</span>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <div className="relative h-52">
                <div
                  className="absolute inset-0 flex flex-col justify-between"
                  aria-hidden="true"
                >
                  {[5, 4, 3, 2, 1, 0].map((n) => (
                    <span key={n} className="border-t border-border/70" />
                  ))}
                </div>
                <div className="relative flex h-full items-end gap-2 px-2">
                  {rows.map((day) => (
                    <div
                      className="flex h-full min-w-0 flex-1 items-end justify-center gap-1"
                      key={day.date}
                      aria-label={
                        formatted(day.date, 'long') +
                        ': ' +
                        day.present +
                        ' present, ' +
                        day.absent +
                        ' absent'
                      }
                    >
                      {[
                        {
                          value: day.present,
                          color: 'bg-accent',
                          name: 'Present',
                        },
                        {
                          value: day.absent,
                          color: 'bg-rose-400/70',
                          name: 'Absent',
                        },
                      ].map((bar) => (
                        <div
                          key={bar.name}
                          title={bar.name + ': ' + bar.value}
                          className={
                            'relative min-w-2 w-full max-w-8 rounded-t-md ' +
                            bar.color
                          }
                          style={{
                            height: (bar.value / ceiling) * 100 + '%',
                            minHeight: bar.value ? 3 : 0,
                          }}
                        >
                          {bar.value > 0 && (
                            <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-medium tabular-nums">
                              {bar.value}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-2 px-2 pt-2 text-xs text-muted">
                {rows.map((day) => (
                  <span key={day.date} className="min-w-0 flex-1 text-center">
                    {formatted(day.date)}
                  </span>
                ))}
              </div>
            </div>
          </div>
          {noData && (
            <p className="mt-3 text-center text-xs text-muted">
              No calculated attendance records in this range.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function RecentActivity({ rows }: { rows?: DashboardData['activities'] }) {
  return (
    <section className="panel min-w-0 !p-5">
      <h2 className="!text-lg mb-4">Recent activity</h2>
      <div className="workspace-table overflow-x-auto">
        <table className="w-full min-w-[620px] text-sm text-left">
          <thead className="bg-surface-raised text-xs text-muted">
            <tr>
              {['Employee Name', 'Activity', 'Date', 'Status'].map((label) => (
                <th key={label} className="px-4 py-3 font-semibold">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {!rows?.length && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted">
                  {rows ? (
                    'No activity in the selected period.'
                  ) : (
                    <Loader label="Loading activity" />
                  )}
                </td>
              </tr>
            )}
            {rows?.map((row) => (
              <tr key={row.id}>
                <td className="px-4 py-3">
                  <Link
                    className="flex items-center gap-2 font-medium hover:text-accent"
                    href={'/app/masters?id=' + row.employeeId}
                  >
                    <UserRound size={17} className="shrink-0 text-muted" />{' '}
                    {row.employee}
                  </Link>
                </td>
                <td className="px-4 py-3">{row.activity}</td>
                <td className="px-4 py-3 whitespace-nowrap text-muted">
                  {new Date(row.date).toLocaleString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={row.status.toUpperCase()} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function Dashboard() {
  const period = useWorkspacePeriod();
  const { changePeriod } = useWorkspacePeriodControls();
  const { start, end } = periodRange(period);
  const can = useAccess();
  const overview = can('employees.read');
  const query = useOrganizationData<DashboardData>(
    '/workspace/dashboard?start=' + start + '&end=' + end,
    overview,
  );
  const inbox = useOrganizationData<unknown[]>('/workspace/inbox', overview);
  const leaveInbox = useLeave('inbox', false, overview && can('leave.approve'));
  const data = query.data;
  const pending =
    inbox.data && (!can('leave.approve') || leaveInbox.data)
      ? inbox.data.length +
        (leaveInbox.data?.applications.filter((item) => item.review).length ??
          0)
      : '—';
  return (
    <main className="space-y-5">
      <section className="dashboard-overview panel space-y-3.5 !p-4 sm:!p-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="dashboard-heading-icon grid size-11 shrink-0 place-items-center rounded-xl">
              <LayoutDashboard size={23} strokeWidth={1.7} />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                Dashboard
              </h1>
              <p className="dashboard-heading-subtitle mt-0.5 text-xs">
                Workforce overview
              </p>
            </div>
          </div>
          {overview && (
            <button
              type="button"
              aria-label="Refresh dashboard"
              title="Refresh dashboard"
              className="dashboard-refresh grid size-9 place-items-center rounded-lg"
              disabled={
                query.isFetching || inbox.isFetching || leaveInbox.isFetching
              }
              onClick={() => {
                void query.refetch();
                void inbox.refetch();
                if (can('leave.approve')) void leaveInbox.refetch();
              }}
            >
              <RefreshCw
                size={16}
                className={
                  query.isFetching ? 'motion-safe:animate-spin' : undefined
                }
              />
            </button>
          )}
        </header>
        <DashboardPeriods
          period={period}
          onChange={changePeriod}
          today={data?.today}
        />
      </section>
      {overview ? (
        <>
          {query.error && (
            <p role="alert" className="panel text-sm text-destructive">
              Unable to load workforce data.{' '}
              <button className="underline" onClick={() => query.refetch()}>
                Retry
              </button>
            </p>
          )}
          <section aria-label="Workforce metrics" className="space-y-3">
            <div className="flex items-center gap-3">
              <h2 className="shrink-0 !text-lg">Workforce snapshot</h2>
              <div className="h-px flex-1 bg-border" aria-hidden />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Summary
                icon={Users}
                label="Total Employees"
                value={data?.totalEmployees ?? '—'}
                tone="people"
              />
              <Summary
                icon={CalendarCheck}
                label="Present Today"
                value={data?.presentToday ?? '—'}
                tone="present"
              />
              <Summary
                icon={Umbrella}
                label="On Leave"
                value={data?.onLeave ?? '—'}
                tone="leave"
              />
              <Summary
                icon={Layers}
                label="Pending Approvals"
                value={pending}
                tone="approvals"
              />
            </div>
          </section>
          <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
            <AttendanceChart days={data?.attendance} />
            <section className="panel min-w-0 !p-5">
              <h2 className="!text-lg">Department distribution</h2>
              {data ? (
                <DonutChart values={data.departments} centerLabel="Employees" />
              ) : (
                <Loader label="Loading departments" />
              )}
            </section>
          </div>
          <RecentActivity rows={data?.activities} />
        </>
      ) : (
        <>
          <EmployeeOverview />
          <InboxTasks summary />
        </>
      )}
    </main>
  );
}
