'use client';

import { Loader } from '@/components/ui/loader';
import { PageHeader } from '@/components/ui/workspace';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowUpRight,
  Building2,
  CircleCheck,
  Mail,
  PauseCircle,
  Plus,
  RefreshCw,
  Users,
  UserCheck,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';
import { StatusBadge } from '@/components/ui/workspace';
import { buttonVariants } from '@/components/ui/button';
import {
  periodLabel,
  periodRange,
  currentMonth,
  PeriodPicker,
} from '../workspace/month';
import {
  companiesQuery,
  dashboardQuery,
  healthQuery,
  errorMessage,
} from './companies-api';

const date = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const statuses = [
  { name: 'Active', value: 'ACTIVE', color: '#65d9ff' },
  { name: 'Suspended', value: 'SUSPENDED', color: '#ff4bb5' },
  { name: 'Provisioning', value: 'PROVISIONING', color: '#fbbf24' },
  { name: 'Closed', value: 'CLOSED', color: '#64748b' },
];

const activityLabels: Record<string, string> = {
  'system.tenants.created': 'Company registered',
  'system.tenants.admin_invited': 'Administrator invited',
  'system.tenants.invitation_resent': 'Invitation resent',
  'system.tenants.status_updated': 'Company status updated',
};

export function PlatformAdminPage() {
  const companies = useQuery(companiesQuery);
  const dashboard = useQuery(dashboardQuery);
  const health = useQuery(healthQuery);
  const [months, setMonths] = useState(6);
  const now = new Date();
  const [period, setPeriod] = useState(currentMonth);
  const { from, next } = periodRange(period);
  const rows = companies.data ?? [];
  const employeeCounts = new Map(
    dashboard.data?.employeeCounts.map((row) => [row.companyId, row.count]),
  );
  const pending = rows.filter((c) => c.pendingInvitationId);
  const expired = pending.filter(
    (c) =>
      c.pendingInvitationExpiresAt &&
      new Date(c.pendingInvitationExpiresAt) <= now,
  );
  const distribution = statuses.map((status) => ({
    ...status,
    count: rows.filter((c) => c.status === status.value).length,
  }));
  let position = 0;
  const segments = distribution.map(({ color, count }) => {
    const start = position;
    position += rows.length ? (count / rows.length) * 100 : 0;
    return `${color} ${start}% ${position}%`;
  });
  const inPeriod = rows.filter((row) => {
    const created = new Date(row.createdAt);
    return created >= from && created < next;
  });
  const rangeDays = Math.round(
    (Date.UTC(next.getFullYear(), next.getMonth(), next.getDate()) -
      Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
      86400000,
  );
  const daysPerBar = Math.max(1, Math.ceil(rangeDays / 12));
  const growth = Array.from(
    {
      length:
        period.kind === 'month' ? months : Math.ceil(rangeDays / daysPerBar),
    },
    (_, index) => {
      let start: Date;
      let end: Date;
      let label: string;
      if (period.kind === 'month') {
        start = new Date(
          from.getFullYear(),
          from.getMonth() - months + index + 1,
          1,
        );
        end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
        label = start.toLocaleDateString(undefined, {
          month: 'short',
          year: '2-digit',
        });
      } else {
        start = new Date(from);
        start.setDate(start.getDate() + index * daysPerBar);
        end = new Date(start);
        end.setDate(end.getDate() + daysPerBar);
        if (end > next) end = new Date(next);
        label = start.toLocaleDateString(undefined, {
          day: 'numeric',
          month: 'short',
          ...(from.getFullYear() !== new Date(next.getTime() - 1).getFullYear()
            ? { year: '2-digit' as const }
            : {}),
        });
      }
      return {
        label,
        count: rows.filter((row) => {
          const created = new Date(row.createdAt);
          return created >= start && created < end;
        }).length,
        description:
          date(start.toISOString()) +
          ' – ' +
          date(new Date(end.getTime() - 1).toISOString()),
      };
    },
  );
  const max = Math.max(1, ...growth.map((bucket) => bucket.count));
  const recent = [...inPeriod]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);
  const metrics = [
    { label: 'Total companies', value: rows.length, icon: Building2 },
    {
      label: 'Active companies',
      value: distribution[0].count,
      icon: CircleCheck,
    },
    {
      label: 'Total employees',
      value: dashboard.data?.employeeCounts.reduce(
        (sum, row) => sum + row.count,
        0,
      ),
      icon: Users,
    },
    {
      label: 'Active users',
      value: dashboard.data?.activeUsers,
      icon: UserCheck,
    },
    { label: 'Pending invitations', value: pending.length, icon: Mail },
    {
      label: 'Inactive companies',
      value: rows.length - distribution[0].count,
      icon: PauseCircle,
    },
  ];

  return (
    <main className="space-y-5">
      <PageHeader
        title="Platform overview"
        icon="home"
        subtitle="Monitor organizations, onboarding and platform operations."
      >
        <div className="flex gap-2">
          <button
            className={buttonVariants({ variant: 'outline' })}
            onClick={() => {
              void companies.refetch();
              void dashboard.refetch();
              void health.refetch();
            }}
          >
            <RefreshCw size={15} /> Refresh
          </button>
          <Link href="/platform/companies/new" className={buttonVariants()}>
            <Plus size={16} /> Create company
          </Link>
        </div>
      </PageHeader>
      {companies.isPending && <Loader label="Loading companies" />}
      {companies.isError && (
        <p role="alert" className="text-sm text-rose-500">
          {errorMessage(companies.error)}
        </p>
      )}
      {dashboard.isError && (
        <p role="alert" className="text-sm text-rose-500">
          Employee and activity metrics are unavailable.{' '}
          {errorMessage(dashboard.error)}
        </p>
      )}
      {companies.isSuccess && (
        <>
          <section className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
            {metrics.map(({ label, value, icon: Icon }) => (
              <article key={label} className="workspace-metric">
                <div className="flex items-center justify-between gap-2 text-sm text-muted">
                  {label}
                  <span className="workflow-icon !size-9">
                    <Icon size={16} />
                  </span>
                </div>
                <strong className="mt-2 block text-3xl font-semibold tabular-nums">
                  {value ?? '—'}
                </strong>
                {label === 'Active users' && (
                  <p className="mt-1 text-xs text-muted">
                    Valid company sessions
                  </p>
                )}
              </article>
            ))}
          </section>
          <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
            <section className="panel">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">Company growth</h2>
                  <p className="text-sm text-muted">
                    {period.kind === 'month'
                      ? 'New registrations by month'
                      : 'New registrations in selected range'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <PeriodPicker period={period} onChange={setPeriod} showRange />
                  {period.kind === 'month' && (
                    <select
                      aria-label="Growth period"
                      className="field"
                      value={months}
                      onChange={(event) => setMonths(Number(event.target.value))}
                    >
                      <option value={6}>Last 6 months</option>
                      <option value={12}>Last 12 months</option>
                    </select>
                  )}
                </div>
              </div>
              <div className="mt-5 flex items-center gap-2 text-sm text-accent">
                <TrendingUp size={16} />
                <strong>{inPeriod.length}</strong> new companies in{' '}
                {periodLabel(period)}
              </div>
              <div className="mt-4 flex h-44 items-end gap-2 border-b border-border sm:gap-4">
                {growth.map((month) => (
                  <div
                    key={month.label}
                    title={month.description + ': ' + month.count}
                    className="flex h-full min-w-0 flex-1 flex-col justify-end text-center"
                  >
                    <div className="text-xs text-muted">{month.count}</div>
                    <div
                      className="mx-auto w-full max-w-12 rounded-t-md bg-accent/65"
                      style={{
                        height: Math.max(2, (month.count / max) * 80) + '%',
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex gap-2 sm:gap-4">
                {growth.map((month) => (
                  <span
                    key={month.label}
                    className="min-w-0 flex-1 text-center text-[10px] text-muted sm:text-xs"
                  >
                    {month.label}
                  </span>
                ))}
              </div>
            </section>
            <section className="panel">
              <h2 className="font-semibold">Company status</h2>
              <p className="text-sm text-muted">Organization lifecycle</p>
              <div className="flex flex-wrap items-center justify-center gap-8 py-6">
                <div
                  className="grid size-44 shrink-0 place-items-center rounded-full"
                  style={{
                    background: rows.length
                      ? `conic-gradient(${segments.join(',')})`
                      : '#64748b40',
                  }}
                >
                  <div className="grid size-32 place-content-center rounded-full bg-surface text-center">
                    <strong className="text-3xl">{rows.length}</strong>
                    <span className="text-xs text-muted">Companies</span>
                  </div>
                </div>
                <div className="min-w-32 flex-1 space-y-3">
                  {distribution.map((status) => (
                    <div
                      key={status.value}
                      className="flex items-center gap-2 text-sm"
                    >
                      <span
                        className="chart-key"
                        style={{ backgroundColor: status.color }}
                      />
                      <span className="flex-1 text-muted">{status.name}</span>
                      <strong>{status.count}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
          <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
            <section className="panel">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-semibold">
                  Companies · {periodLabel(period)}
                </h2>
                <Link
                  className="flex items-center gap-1 text-sm text-accent"
                  href="/platform/companies"
                >
                  View all <ArrowUpRight size={14} />
                </Link>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border text-xs text-muted">
                    <tr>
                      {[
                        'Company',
                        'Administrator',
                        'Employees',
                        'Registered',
                        'Status',
                      ].map((label) => (
                        <th
                          className="whitespace-nowrap px-2 py-3 font-medium"
                          key={label}
                        >
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {recent.map((company) => (
                      <tr key={company.id}>
                        <td className="px-2 py-4">
                          <div className="flex items-center gap-2">
                            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent">
                              <Building2 size={16} />
                            </span>
                            <span className="font-medium">{company.name}</span>
                          </div>
                        </td>
                        <td className="px-2 py-4 text-muted">
                          {company.adminName ??
                            company.adminEmail ??
                            'Unassigned'}
                        </td>
                        <td className="px-2 py-4">
                          {dashboard.data
                            ? (employeeCounts.get(company.id) ?? 0)
                            : '—'}
                        </td>
                        <td className="whitespace-nowrap px-2 py-4 text-muted">
                          {date(company.createdAt)}
                        </td>
                        <td className="px-2 py-4">
                          <StatusBadge status={company.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!recent.length && (
                  <p className="py-8 text-center text-sm text-muted">
                    No companies registered in this period.
                  </p>
                )}
              </div>
            </section>
            <section className="panel">
              <h2 className="font-semibold">Recent activity</h2>
              <p className="text-sm text-muted">
                Platform administration events
              </p>
              <ul className="mt-3 divide-y divide-border">
                {dashboard.data?.activity.map((event) => (
                  <li key={event.id} className="flex gap-3 py-3">
                    <span className="workflow-icon !size-9">
                      <Activity size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">
                        {activityLabels[event.action] ?? event.action}
                        {event.status ? ` · ${event.status.toLowerCase()}` : ''}
                      </p>
                      <p className="text-xs text-muted">
                        {rows.find((row) => row.id === event.companyId)?.name ??
                          'Company'}{' '}
                        · {date(event.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              {dashboard.isPending && <Loader label="Loading activity" />}
              {dashboard.data?.activity.length === 0 && (
                <p className="py-6 text-sm text-muted">
                  No activity recorded yet.
                </p>
              )}
            </section>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <section className="panel">
              <h2 className="font-semibold">Needs attention</h2>
              <div className="mt-4 space-y-3 text-sm">
                <Link
                  href="/platform/companies"
                  className="flex items-center gap-2 text-muted hover:text-accent"
                >
                  <Mail size={16} /> Pending administrator invitations{' '}
                  <strong className="ml-auto text-foreground">
                    {pending.length}
                  </strong>
                </Link>
                <Link
                  href="/platform/companies"
                  className="flex items-center gap-2 text-muted hover:text-accent"
                >
                  <AlertCircle size={16} /> Expired invitations{' '}
                  <strong className="ml-auto text-foreground">
                    {expired.length}
                  </strong>
                </Link>
                <Link
                  href="/platform/companies"
                  className="flex items-center gap-2 text-muted hover:text-accent"
                >
                  <PauseCircle size={16} /> Suspended companies{' '}
                  <strong className="ml-auto text-foreground">
                    {distribution[1].count}
                  </strong>
                </Link>
              </div>
            </section>
            <section className="panel">
              <h2 className="font-semibold">Employee distribution</h2>
              {dashboard.data && rows.length > 0 ? (
                [...rows]
                  .sort(
                    (a, b) =>
                      (employeeCounts.get(b.id) ?? 0) -
                      (employeeCounts.get(a.id) ?? 0),
                  )
                  .slice(0, 5)
                  .map((company) => {
                    const total = dashboard.data.employeeCounts.reduce(
                      (sum, row) => sum + row.count,
                      0,
                    );
                    const count = employeeCounts.get(company.id) ?? 0;
                    return (
                      <div className="mt-3" key={company.id}>
                        <div className="flex justify-between text-sm">
                          <span>{company.name}</span>
                          <strong>{count}</strong>
                        </div>
                        <div className="mt-1 h-2 rounded-full bg-surface-raised">
                          <div
                            className="h-full rounded-full bg-accent"
                            style={{
                              width: total ? `${(count / total) * 100}%` : '0%',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })
              ) : (
                <p className="mt-4 text-sm text-muted">
                  Employee distribution unavailable.
                </p>
              )}
            </section>
            <section className="panel">
              <h2 className="font-semibold">System health</h2>
              <div className="mt-4 space-y-3 text-sm">
                {[
                  {
                    name: 'Backend API',
                    status: health.data
                      ? 'up'
                      : health.isError
                        ? 'unknown'
                        : undefined,
                  },
                  {
                    name: 'PostgreSQL',
                    status: health.data?.dependencies.postgres,
                  },
                  { name: 'Redis', status: health.data?.dependencies.redis },
                ].map(({ name, status }) => (
                  <div className="flex items-center justify-between" key={name}>
                    <span>{name}</span>
                    <span
                      className={
                        status === 'up'
                          ? 'text-emerald-500'
                          : status === 'down'
                            ? 'text-rose-500'
                            : 'text-muted'
                      }
                    >
                      {status === 'up'
                        ? '● Operational'
                        : status === 'down'
                          ? '● Unavailable'
                          : 'Unknown'}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </main>
  );
}
