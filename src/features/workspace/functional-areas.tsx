'use client';

import { Loader } from '@/components/ui/loader';

import Link from 'next/link';
import { useContext, useState } from 'react';
import {
  ArrowRight,
  Users,
  UserPlus,
  UserCheck,
  Building2,
  FileText,
  Network,
  Wallet,
  CalendarDays,
  Clock3,
  ShieldCheck,
  Settings2,
  ListChecks,
  ChartColumn,
  CheckCircle2,
  CircleDashed,
  Inbox,
  FolderOpen,
  type LucideIcon,
} from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { StatusBadge, MetricCard } from '@/components/ui/workspace';
import { useLeave } from '@/features/people/leave';
import { Photo } from '@/features/people/employees';
import { full, type Row } from '@/features/people/shared';
import { PageHeader } from '@/components/ui/workspace';
import { WorkspaceContext, navigation, useAccess } from './navigation';
import { useOrganizationData } from '@/features/organization/shared';

type Action = {
  title: string;
  href: string;
  permission?: string;
  description?: string;
  icon?: LucideIcon;
  group?: string;
};

function actionIcon(href: string): LucideIcon {
  if (href.includes('create=1')) return UserPlus;
  if (href.includes('documents')) return FileText;
  if (href.includes('employees')) return Users;
  if (href.includes('team')) return Network;
  if (href.includes('salary') || href.includes('payroll')) return Wallet;
  if (
    href.includes('verification') ||
    href.includes('approval') ||
    href.includes('hierarchy')
  )
    return ShieldCheck;
  if (href.includes('summary') || href.includes('reports')) return ChartColumn;
  if (href.includes('attendance')) return Clock3;
  if (href.includes('leave') || href.includes('holidays')) return CalendarDays;
  if (href.includes('organization')) return Building2;
  if (href.includes('formulas')) return ListChecks;
  return Settings2;
}

export function WorkflowLinks({
  actions,
  title,
}: {
  actions: Action[];
  title?: string;
}) {
  const { permissions, hasReports } = useContext(WorkspaceContext);
  const can = useAccess();
  const routes = navigation(permissions, hasReports);
  const visible = actions.filter(
    (action) =>
      (!action.permission || can(action.permission)) &&
      routes.some((route) => route.href === action.href.split(/[?#]/)[0]),
  );
  if (!visible.length) return null;
  return (
    <section className="space-y-3">
      {title && <h2 className="!text-base">{title}</h2>}
      <div
        className={
          'grid gap-3 ' +
          (visible.length === 1
            ? 'grid-cols-1'
            : visible.length === 2
              ? 'sm:grid-cols-2'
              : visible.length === 4
                ? 'sm:grid-cols-2 2xl:grid-cols-4'
                : 'sm:grid-cols-2 xl:grid-cols-3')
        }
      >
        {visible.map((action) => {
          const Icon = action.icon ?? actionIcon(action.href);
          return (
            <Link
              key={action.href}
              href={action.href}
              className="workflow-card group"
            >
              <span className="workflow-icon">
                <Icon size={21} strokeWidth={1.75} />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-sm">{action.title}</h3>
                {action.description && (
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {action.description}
                  </p>
                )}
              </div>
              <ArrowRight
                size={17}
                className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function WorkforceOverview({ children }: { children: React.ReactNode }) {
  const query = useOrganizationData<Row[]>('/employees');
  const employees = query.data ?? [];
  const active = employees.filter(
    (row) => row.status === 'Active' || row.status === 'Notice Period',
  ).length;
  const upcoming = employees.filter((row) => row.status === 'Upcoming').length;
  const departments = new Set(
    employees.flatMap((row) => (row.department ? [row.department.id] : [])),
  ).size;
  const latest = [...employees]
    .sort((a, b) => b.joiningDate.localeCompare(a.joiningDate))
    .slice(0, 5);
  const metrics = [
    {
      label: 'Total employees',
      value: employees.length,
      icon: Users,
      detail: 'Employee records',
    },
    {
      label: 'Active workforce',
      value: active,
      icon: UserCheck,
      detail: 'Active and on notice',
    },
    {
      label: 'Upcoming joiners',
      value: upcoming,
      icon: UserPlus,
      detail: 'Awaiting activation',
    },
    {
      label: 'Departments',
      value: departments,
      icon: Building2,
      detail: 'Represented in directory',
    },
  ];
  return (
    <>
      <section
        aria-label="Workforce overview"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {metrics.map(({ label, value, icon: Icon, detail }) => (
          <MetricCard
            key={label}
            label={label}
            value={query.isPending || query.isError ? '—' : value}
            detail={detail}
            icon={<Icon size={19} strokeWidth={1.8} />}
          />
        ))}
      </section>
      {query.isError && (
        <p role="alert" className="text-sm text-destructive">
          Unable to load workforce information.{' '}
          <button className="underline" onClick={() => query.refetch()}>
            Retry
          </button>
        </p>
      )}
      {children}
      <section className="workspace-table">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="!text-base font-semibold">
              Employee directory and profiles
            </h2>
            <p className="mt-1 text-xs text-muted">Latest joining dates</p>
          </div>
          <Link
            href="/app/employees"
            className={buttonVariants({ variant: 'outline' })}
          >
            View directory <ArrowRight size={15} />
          </Link>
        </div>
        {query.isPending ? (
          <Loader label="Loading employees" />
        ) : query.isError ? null : latest.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
            <span className="workflow-icon !size-12">
              <Users size={24} />
            </span>
            <h3 className="font-semibold">No employee records yet</h3>
            <p className="text-sm text-muted">
              Employee profiles will appear here when added to your directory.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs text-muted">
                  <th className="px-5 py-3 font-medium">Employee</th>
                  <th className="px-4 py-3 font-medium">Department</th>
                  <th className="px-4 py-3 font-medium">Joining date</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3">
                    <span className="sr-only">Open profile</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {latest.map((employee) => (
                  <tr key={employee.id} className="border-t border-border">
                    <td className="px-5 py-3">
                      <Link
                        href={'/app/employees?id=' + employee.id}
                        className="flex items-center gap-3 hover:text-accent"
                      >
                        <Photo row={employee} />
                        <span>
                          <span className="block font-medium">
                            {full(employee)}
                          </span>
                          <span className="block text-xs text-muted">
                            {employee.code} ·{' '}
                            {employee.designation?.name ?? employee.branch.name}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {employee.department?.name ?? '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted">
                      {new Date(
                        employee.joiningDate.slice(0, 10) + 'T00:00:00',
                      ).toLocaleDateString(undefined, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={employee.status} />
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={'/app/employees?id=' + employee.id}
                        aria-label={'Open profile for ' + full(employee)}
                        className="inline-flex p-2 text-accent"
                      >
                        <ArrowRight size={16} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

export function PeopleArea() {
  const can = useAccess();
  const management = (
    <section className="space-y-3">
      <h2 className="!text-base">People management</h2>
      <WorkflowLinks
        actions={[
          {
            title: 'My Team',
            href: '/app/team',
            description: 'View direct reports and team availability.',
            icon: Network,
          },
          {
            title: 'Documents',
            href: '/app/documents',
            description:
              'Manage employee files, company documents and verification.',
            icon: FolderOpen,
          },
          {
            title: 'Salary assignments and revisions',
            href: '/app/salary-setup?section=assignments',
            description:
              'Review salary structures, assignments and compensation changes.',
            icon: Wallet,
          },
        ]}
      />
    </section>
  );
  return (
    <main className="space-y-6">
      <PageHeader
        title="People"
        icon="people"
        subtitle="Manage employee records, onboarding, team relationships and compensation."
      >
        {can('employees.read') && can('employees.manage') && (
          <Link
            className={buttonVariants() + ' shrink-0 px-5'}
            href="/app/employees?create=1"
          >
            <UserPlus size={18} /> Onboard employee
          </Link>
        )}
      </PageHeader>
      {can('employees.read') ? (
        <WorkforceOverview>{management}</WorkforceOverview>
      ) : (
        management
      )}
    </main>
  );
}

export function TimeLeaveArea() {
  const can = useAccess();
  const leave = useLeave(
    can('leave.manage') || can('leave.approve') ? 'admin' : 'self',
    false,
  );
  const applications = leave.data?.applications;
  return (
    <main className="space-y-6">
      <PageHeader
        title="Time & Leave"
        icon="leave"
        subtitle="Manage time off, attendance records and monthly attendance close."
      />
      {applications && (
        <section
          className="grid gap-3 sm:grid-cols-3"
          aria-label="Leave overview"
        >
          <MetricCard
            label="Leave requests"
            value={applications.length}
            detail="Applications in your scope"
            icon={<CalendarDays size={19} />}
          />
          <MetricCard
            label="Pending requests"
            value={
              applications.filter((row) => row.status === 'Pending').length
            }
            detail="Awaiting decisions"
            icon={<Clock3 size={19} />}
          />
          <MetricCard
            label="Approved requests"
            value={
              applications.filter((row) => row.status === 'Approved').length
            }
            detail="Approved applications"
            icon={<CheckCircle2 size={19} />}
          />
        </section>
      )}
      <WorkflowLinks
        title="Leave management"
        actions={[
          {
            title: 'Leave applications and balances',
            href: '/app/leave',
            description:
              'Apply for leave, review balances and view the leave calendar.',
            icon: CalendarDays,
          },
        ]}
      />
      <WorkflowLinks
        title="Daily time and attendance"
        actions={[
          {
            title: 'Capture and import attendance',
            href: '/app/attendance?section=capture',
            description: 'Record punches or import attendance records.',
          },
          {
            title: 'Daily attendance register',
            href: '/app/attendance?section=register',
            description:
              'Calculate and inspect attendance for individual work dates.',
          },
          {
            title: 'Regularization',
            href: '/app/attendance?section=regularization',
            description: 'Request and review corrections to attendance.',
          },
          {
            title: 'Verification and exceptions',
            href: '/app/attendance?section=verification',
            description: 'Verify daily records and resolve exceptions.',
          },
        ]}
      />
      <WorkflowLinks
        title="Monthly close"
        actions={[
          {
            title: 'Monthly summary',
            href: '/app/attendance?section=summary',
            description:
              'Review monthly attendance totals and employee calculations.',
          },
          {
            title: 'Monthly review and lock',
            href: '/app/attendance?section=review',
            description:
              'Resolve blockers, submit for approval and lock attendance.',
          },
        ]}
      />
    </main>
  );
}

const setupActions: Action[] = [
  {
    title: 'Company profile',
    group: 'Company and organization',
    description: 'Maintain legal and contact information.',
    href: '/app/organization?section=profile',
    permission: 'organization.manage',
  },
  {
    title: 'Branches',
    group: 'Company and organization',
    description: 'Create and manage company locations.',
    href: '/app/organization?section=branches',
    permission: 'branches.manage',
  },
  {
    title: 'Organization masters',
    group: 'Company and organization',
    description: 'Departments, designations, grades and reference data.',
    href: '/app/organization?section=departments',
    permission: 'organization.manage',
  },
  {
    title: 'Working calendar',
    group: 'Company and organization',
    description: 'Define holidays and working schedules.',
    href: '/app/organization?section=holidays',
    permission: 'branches.manage',
  },
  {
    title: 'Employee and organization sub masters',
    group: 'Company and organization',
    description: 'Employee status, codes and organization reference lists.',
    href: '/app/sub-master',
  },
  {
    title: 'Users and access',
    group: 'People and access',
    description: 'Manage invitations, roles and branch permissions.',
    href: '/admin',
  },
  {
    title: 'Document categories and types',
    group: 'People and access',
    description: 'Define document categories and verification requirements.',
    href: '/app/documents?tab=Categories',
    permission: 'documents.configure',
  },
  {
    title: 'Leave policies',
    group: 'Time and leave',
    description:
      'Configure entitlements, application rules, approvals, carry-forward and encashment.',
    href: '/app/leave?tab=Leave%20Policies',
    permission: 'leave.manage',
  },
  {
    title: 'Leave types',
    group: 'Time and leave',
    description: 'Manage paid and unpaid leave categories.',
    href: '/app/leave?tab=Leave%20Types',
    permission: 'leave.manage',
  },
  {
    title: 'Leave assignments',
    group: 'Time and leave',
    description: 'Assign leave policies to employees.',
    href: '/app/leave?tab=Policy%20Assignments',
    permission: 'leave.manage',
  },
  {
    title: 'Leave carry-forward and encashment',
    group: 'Time and leave',
    description:
      'Set unused leave treatment, encashment caps and payout formulas.',
    href: '/app/leave?tab=Leave%20Policies',
    permission: 'leave.manage',
  },
  {
    title: 'Calculation rules',
    group: 'Payroll and compensation',
    description: 'Create, test and activate versioned formulas.',
    href: '/app/formulas',
  },
  {
    title: 'Shift group master',
    group: 'Time and leave',
    description: 'Configure reusable branch shift groups and mappings.',
    href: '/app/attendance?section=shift-groups',
    permission: 'attendance.manage',
  },
  {
    title: 'Attendance rule master',
    group: 'Time and leave',
    description:
      'Configure attendance calculations, exceptions and flexible shift windows.',
    href: '/app/attendance?section=rules',
    permission: 'attendance.manage',
  },
  {
    title: 'Attendance policies',
    group: 'Time and leave',
    description: 'Configure attendance rules and effective policies.',
    href: '/app/attendance?section=policies',
    permission: 'attendance.manage',
  },
  {
    title: 'Attendance assignments',
    group: 'Time and leave',
    description: 'Assign attendance policies and shifts.',
    href: '/app/attendance?section=assignments',
    permission: 'attendance.manage',
  },
  {
    title: 'Salary components and structures',
    group: 'Payroll and compensation',
    description: 'Build components, salary structures and policies.',
    href: '/app/salary-setup?section=components',
  },
  {
    title: 'Payroll review rules',
    group: 'Payroll and compensation',
    description: 'Set independent payroll review stages.',
    href: '/app/payroll?section=configuration',
    permission: 'payroll.configure',
  },
  {
    title: 'Payslip branding',
    group: 'Payroll and compensation',
    description: 'Manage company details and payslip presentation.',
    href: '/app/payroll-outputs?section=branding',
    permission: 'payroll.read',
  },
];

type SetupStep = {
  key: string;
  title: string;
  configured: boolean;
  href: string;
};
export function SetupReadiness({
  compact = false,
}: { compact?: boolean } = {}) {
  const query = useOrganizationData<SetupStep[]>('/workspace/setup');
  const [expanded, setExpanded] = useState(false);
  const order = [
    'profile',
    'branches',
    'departments',
    'designations',
    'grades',
    'employment-types',
    'shifts',
    'weekly-offs',
    'documents',
    'leave',
    'formulas',
    'attendance',
    'salary',
    'payroll-workflow',
    'employees',
  ];
  const steps = [...(query.data ?? [])].sort(
    (a, b) => order.indexOf(a.key) - order.indexOf(b.key),
  );
  const next = steps.find((step) => !step.configured);
  const configured = steps.filter((step) => step.configured).length;
  const missing = steps.filter((step) => !step.configured);
  const visibleSteps = compact
    ? missing.slice(0, 3)
    : expanded
      ? steps
      : (missing.length ? missing : steps).slice(0, 3);
  return (
    <section className="panel space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="workflow-icon">
            <Settings2 size={21} />
          </span>
          <div>
            <h2 className="!text-base">Company setup checklist</h2>
            <p className="mt-1 text-xs text-muted">
              Configuration checks for company setup.
            </p>
          </div>
        </div>
        {next && (
          <Link
            className={buttonVariants({ variant: 'outline' })}
            href={next.href}
          >
            Continue setup <ArrowRight size={15} />
          </Link>
        )}
      </div>
      {query.isPending && <Loader label="Checking configuration" />}
      {query.isError && (
        <p role="alert" className="text-sm text-destructive">
          Unable to check setup.{' '}
          <button className="underline" onClick={() => query.refetch()}>
            Retry
          </button>
        </p>
      )}
      {query.data?.length === 0 && (
        <p className="text-sm text-muted">
          No setup checks available for your access.
        </p>
      )}
      {steps.length > 0 && (
        <div className="rounded-xl border border-border bg-surface-raised/45 p-4">
          <div className="flex justify-between text-sm">
            <span className="text-muted">Configuration checks present</span>
            <strong>
              {configured} / {steps.length}
            </strong>
          </div>
          <div
            role="progressbar"
            aria-label="Configuration checks present"
            aria-valuemin={0}
            aria-valuemax={steps.length}
            aria-valuenow={configured}
            className="mt-3 h-2 overflow-hidden rounded-full bg-surface-raised"
          >
            <div
              className="chart-fill h-full rounded-full"
              style={{ width: (configured / steps.length) * 100 + '%' }}
            />
          </div>
        </div>
      )}
      {visibleSteps.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {visibleSteps.map((step) => (
            <Link
              key={step.key}
              href={step.href}
              className="workspace-list-row group !flex-nowrap"
            >
              <div className="flex min-w-0 items-center gap-3">
                {step.configured ? (
                  <CheckCircle2
                    size={20}
                    className="shrink-0 text-emerald-600"
                  />
                ) : (
                  <CircleDashed size={20} className="shrink-0 text-muted" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-medium">{step.title}</p>
                  <p className="mt-1 text-xs text-muted">
                    {step.configured ? 'Configured' : 'Not configured'}
                  </p>
                </div>
              </div>
              <ArrowRight
                size={16}
                className="shrink-0 text-muted group-hover:text-accent"
              />
            </Link>
          ))}
        </div>
      )}
      {compact && steps.length > 0 && (
        <Link
          className="inline-flex items-center gap-2 text-sm text-accent"
          href="/app/settings"
        >
          View Feature & Options <ArrowRight size={14} />
        </Link>
      )}
      {!compact && steps.length > 3 && (
        <button
          type="button"
          className={buttonVariants({ variant: 'outline' })}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Show fewer checks' : 'View all configuration checks'}
        </button>
      )}
      {!compact && (
        <p className="text-xs text-muted">
          Payroll and attendance readiness are validated for each period.
        </p>
      )}
    </section>
  );
}

export function SettingsArea() {
  return (
    <main className="space-y-6">
      <PageHeader
        title="Feature & Options"
        icon="settings"
        subtitle="Configure your company, workforce policies, access and payroll rules."
      />
      <SetupReadiness />
      {[
        'Company and organization',
        'People and access',
        'Time and leave',
        'Payroll and compensation',
      ].map((group) => (
        <WorkflowLinks
          key={group}
          title={group}
          actions={setupActions.filter((action) => action.group === group)}
        />
      ))}
    </main>
  );
}

type InboxTask = { id: string; domain: string; title: string; href: string };
export function InboxTasks({ summary = false }: { summary?: boolean } = {}) {
  const tasks = useOrganizationData<InboxTask[]>('/workspace/inbox');
  return (
    <section className="panel space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="workflow-icon">
            <Inbox size={21} />
          </span>
          <div>
            <h2 className="!text-base">Pending review items</h2>
            <p className="mt-1 text-xs text-muted">
              {tasks.data
                ? tasks.data.length + ' items awaiting review'
                : 'Assigned workflow decisions'}
            </p>
          </div>
        </div>
        {summary && (
          <Link
            className={buttonVariants({ variant: 'outline' })}
            href="/app/approvals"
          >
            Open Inbox <ArrowRight size={15} />
          </Link>
        )}
      </div>
      {tasks.isPending && <Loader label="Loading review items" />}
      {tasks.isError && (
        <p role="alert" className="text-sm text-destructive">
          Unable to load review items.{' '}
          <button className="underline" onClick={() => tasks.refetch()}>
            Retry
          </button>
        </p>
      )}
      {tasks.data?.length === 0 && (
        <div className="workspace-empty">
          <CheckCircle2 size={28} className="text-emerald-600" />
          <p className="font-medium text-foreground">No pending reviews</p>
          <p>No pending review items found for your access.</p>
        </div>
      )}
      <div className="space-y-2">
        {tasks.data?.slice(0, summary ? 3 : undefined).map((task) => {
          const Icon = actionIcon(task.href);
          return (
            <Link
              key={task.domain + task.id}
              href={task.href}
              className="workspace-list-row group"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="workflow-icon">
                  <Icon size={19} />
                </span>
                <div>
                  <p className="text-xs text-muted">{task.domain}</p>
                  <p className="mt-0.5 text-sm font-medium">{task.title}</p>
                </div>
              </div>
              <span className="flex items-center gap-2 text-sm font-medium text-accent">
                Review <ArrowRight size={16} />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
