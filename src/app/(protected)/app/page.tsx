'use client';
import { useContext } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Users,
  UserCheck,
  CalendarDays,
  ListChecks,
  ArrowUpRight,
  Clock3,
  type LucideIcon,
} from 'lucide-react';
import { getSession } from '@/lib/auth-api';
import { apiRequest } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/workspace';
import {
  navigation,
  WorkspaceContext,
  useAccess,
} from '@/features/workspace/navigation';
import {
  departments,
  total,
  pending,
  onLeave,
  leaveWeek,
} from '@/features/workspace/demo';

function Summary({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <article className="panel flex items-center justify-between gap-2">
      <div>
        <p className="text-sm text-muted">{label}</p>
        <strong className="mt-1 block text-3xl font-semibold tracking-tight">
          {value}
        </strong>
      </div>
      <span className={'rounded-xl p-3 ' + tone}>
        <Icon size={21} />
      </span>
    </article>
  );
}

function Charts() {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="panel">
        <h2>Employee distribution</h2>
        <p className="text-xs text-muted">By department</p>
        <div className="mt-5 flex flex-wrap items-center justify-evenly gap-5">
          <div className="relative size-42">
            <svg aria-hidden viewBox="0 0 100 100" className="-rotate-90">
              {departments.map(({ value, color, label }, i) => (
                <circle
                  key={label}
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke={color}
                  strokeWidth="12"
                  pathLength={total}
                  strokeDasharray={[value - 1, total - value + 1].join(' ')}
                  strokeDashoffset={
                    -departments
                      .slice(0, i)
                      .reduce((sum, d) => sum + d.value, 0)
                  }
                />
              ))}
            </svg>
            <div className="absolute inset-0 grid content-center text-center">
              <strong className="text-2xl">{total}</strong>
              <span className="text-xs text-muted">Employees</span>
            </div>
          </div>
          <ul className="min-w-40 space-y-4">
            {departments.map((d) => (
              <li key={d.label} className="flex items-center gap-2 text-sm">
                <span
                  className="size-2.5 rounded-full"
                  style={{ background: d.color }}
                />
                {d.label}
                <b className="ml-auto">{d.value}</b>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="panel">
        <h2>Leave overview</h2>
        <div className="mt-1 flex items-center gap-2 text-xs text-muted">
          This week <span className="ml-auto size-2 rounded-full bg-primary" />
          Annual <span className="size-2 rounded-full bg-teal-500" />
          Sick
        </div>
        <div className="mt-6 flex gap-2 text-xs text-muted">
          <div className="flex h-36 flex-col justify-between">
            {[16, 12, 8, 4, 0].map((n) => (
              <span key={n}>{n}</span>
            ))}
          </div>
          <div className="relative flex flex-1 justify-around pt-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="absolute inset-x-0 border-t border-dashed border-border"
                style={{ top: 8 + i * 32 }}
              />
            ))}
            {leaveWeek.map(([day, annual, sick]) => (
              <div
                key={day}
                className="relative flex flex-col items-center justify-end gap-2"
                title={day + ' · Annual ' + annual + ' · Sick ' + sick}
              >
                <div className="w-5 overflow-hidden rounded-t-md sm:w-8">
                  <div className="bg-teal-500" style={{ height: sick * 8 }} />
                  <div className="bg-primary" style={{ height: annual * 8 }} />
                </div>
                <span>
                  {day}
                  <span className="sr-only">
                    {' '}
                    Annual {annual}, sick {sick}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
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
      <h2>Recent activity</h2>
      <div className="mt-3 divide-y divide-border text-sm">
        {activity.isPending ? (
          <p role="status">Loading activity…</p>
        ) : activity.isError ? (
          <p role="alert">Unable to load activity.</p>
        ) : !activity.data.length ? (
          <p>No recent account activity.</p>
        ) : (
          activity.data.slice(0, 4).map((m) => (
            <div key={m.id} className="flex items-center gap-3 py-3">
              <Clock3 size={16} className="shrink-0 text-primary" />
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
  const approvals = items.some((i) => i.href === '/app/approvals');
  const actions = items
    .filter((i) =>
      ['/admin', '/app/leave', '/app/documents', '/app/self-service'].includes(
        i.href,
      ),
    )
    .reverse();
  return (
    <main>
      <PageHeader
        title={'Welcome back, ' + data?.user.name.split(' ')[0]}
        subtitle="Dashboard"
      >
        <span className="flex items-center gap-2 text-sm text-muted">
          <CalendarDays size={16} />
          {new Date().toLocaleDateString(undefined, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </span>
      </PageHeader>
      {overview && (
        <section className="mb-4 space-y-4">
          <div className="flex items-center gap-2">
            <h2>Workforce overview</h2>
            <span className="rounded-full bg-lavender px-2 py-1 text-xs font-medium text-accent">
              Demo data
            </span>
          </div>
          <div
            className={
              'grid gap-4 sm:grid-cols-2 ' +
              (approvals ? 'xl:grid-cols-4' : 'xl:grid-cols-3')
            }
          >
            <Summary
              label="Total employees"
              value={total}
              icon={Users}
              tone="bg-lavender text-accent"
            />
            <Summary
              label="Active employees"
              value={total - onLeave}
              icon={UserCheck}
              tone="bg-teal-50 text-teal-700"
            />
            <Summary
              label="On leave"
              value={onLeave}
              icon={CalendarDays}
              tone="bg-orange-50 text-orange-700"
            />
            {approvals && (
              <Summary
                label="Pending approvals"
                value={pending}
                icon={ListChecks}
                tone="bg-blue-50 text-blue-700"
              />
            )}
          </div>
          <Charts />
        </section>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {can('members.read') && data ? (
          <Activity id={data.session.id} />
        ) : (
          <section className="panel">
            <h2>My account</h2>
            <div className="my-5 flex items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-lavender text-xl font-medium text-accent">
                {data?.user.name.slice(0, 1)}
              </span>
              <div>
                <strong>{data?.user.name}</strong>
                <p className="text-sm text-muted">{data?.user.email}</p>
              </div>
            </div>
            <p className="border-t border-border pt-4 text-sm text-muted">
              Company
            </p>
            <p className="font-medium">{workspace.companyName}</p>
          </section>
        )}
        <section className="panel">
          <h2>Quick actions</h2>
          <div className="mt-3 divide-y divide-border">
            {actions.map(({ title, icon: Icon, href, description }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-3 py-3 text-sm hover:text-accent"
              >
                <Icon size={17} className="text-primary" />
                {title}
                {description && (
                  <span className="text-xs text-muted">Coming soon</span>
                )}
                <ArrowUpRight size={15} className="ml-auto" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
