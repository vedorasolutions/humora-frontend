import {
  Building2,
  LayoutDashboard,
  Users,
  Files,
  UserRound,
  Network,
  CalendarDays,
  ListChecks,
  ChartColumn,
  Settings,
  Database,
  ListTree,
} from 'lucide-react';
import { createContext, useContext } from 'react';

export interface Workspace {
  companyName: string;
  companyStatus?: string;
  hasReports?: boolean;
  permissions: string[];
}
export const WorkspaceContext = createContext<Workspace>({
  companyName: '',
  permissions: [],
});
export function useAccess() {
  const { permissions } = useContext(WorkspaceContext);
  return (permission: string) => permissions.includes('tenant.' + permission);
}

export function navigation(permissions: string[], hasReports = false) {
  const has = (permission: string) =>
    permissions.includes('tenant.' + permission);
  const people = has('members.read');
  const overview = has('employees.read');
  const admin =
    people ||
    has('members.invite') ||
    has('branches.manage') ||
    has('roles.read');
  return [
    { href: '/app', title: 'Dashboard', icon: LayoutDashboard, visible: true },
    {
      href: '/app/financial-year',
      title: 'Financial Year',
      icon: CalendarDays,
      visible: true,
    },
    {
      href: '/app/masters',
      title: 'Employee Master',
      icon: Database,
      visible: overview,
    },
    {
      href: '/app/sub-master',
      title: 'Sub Master',
      icon: ListTree,
      visible: has('organization.manage') || has('branches.manage'),
    },
    {
      href: '/app/organization',
      title: 'Organization',
      icon: Building2,
      visible: has('organization.manage') || has('branches.manage'),
    },
    {
      href: '/app/employees',
      title: 'Employees',
      icon: Users,
      visible: has('employees.read'),
      description: 'Find employee profiles and work contact details.',
    },
    {
      href: '/app/documents',
      title: 'Documents',
      icon: Files,
      visible: has('documents.read'),
      description: 'Manage company and employee documents.',
    },
    {
      href: '/app/self-service',
      title: 'My Space',
      icon: UserRound,
      visible: true,
      description:
        'Manage personal information, documents and your holiday calendar.',
    },
    {
      href: '/app/team',
      title: 'My Team',
      icon: Network,
      visible:
        hasReports ||
        has('members.read') ||
        has('employees.read') ||
        has('leave.approve'),
      description: 'See your team roster and availability.',
    },
    {
      href: '/app/leave',
      title: 'Leave Management',
      icon: CalendarDays,
      visible: true,
      description: 'Check your leave balance and request time off.',
    },
    {
      href: '/app/approvals',
      title: 'Inbox',
      icon: ListChecks,
      visible: true,
      description: 'Review requests awaiting your decision.',
    },
    {
      href: '/app/reports',
      title: 'Reports',
      icon: ChartColumn,
      visible: overview || has('payroll.reports') || has('payroll.bank_export'),
      description: 'Explore employee, leave, document and approval reports.',
    },
    {
      href: '/app/formulas',
      title: 'Formula Library',
      icon: ListChecks,
      visible: has('formulas.read'),
    },
    {
      href: '/app/salary-setup',
      title: 'Salary Setup',
      icon: ChartColumn,
      visible: has('salary.read'),
    },
    {
      href: '/app/payroll',
      title: 'Payroll',
      icon: ChartColumn,
      visible: has('payroll.read'),
    },
    {
      href: '/app/payroll-outputs',
      title: 'Payslips & Reports',
      icon: ChartColumn,
      visible:
        has('payroll.read') ||
        has('payroll.reports') ||
        has('payroll.bank_export'),
    },
    {
      href: '/app/attendance',
      title: 'Attendance',
      icon: CalendarDays,
      visible: has('attendance.read'),
    },
    {
      href: '/app/people',
      title: 'People',
      icon: Users,
      visible:
        overview ||
        hasReports ||
        has('documents.read') ||
        has('members.read') ||
        has('leave.approve') ||
        has('salary.read'),
    },
    {
      href: '/app/time-leave',
      title: 'Time & Leave',
      icon: CalendarDays,
      visible: true,
    },
    {
      href: '/app/settings',
      title: 'Feature & Options',
      icon: Settings,
      visible:
        admin ||
        has('organization.manage') ||
        has('formulas.read') ||
        has('salary.read') ||
        has('attendance.manage') ||
        has('leave.manage') ||
        has('payroll.read') ||
        has('documents.configure'),
    },
    {
      href: '/app/graphical-analytics',
      title: 'Graphical Analytics',
      icon: ChartColumn,
      visible: overview,
      description: 'Graphical workforce analytics will be available here.',
    },
    { href: '/admin', title: 'Administration', icon: Settings, visible: admin },
  ].filter((item) => item.visible);
}

export const functionalGroups = [
  { href: '/app', children: [] },
  { href: '/app/graphical-analytics', children: [] },
  { href: '/app/masters', children: [] },
  { href: '/app/sub-master', children: [] },
  { href: '/app/self-service', children: [] },
  {
    href: '/app/people',
    children: ['/app/employees', '/app/team', '/app/documents'],
  },
  { href: '/app/time-leave', children: ['/app/leave', '/app/attendance'] },
  { href: '/app/payroll', children: ['/app/payroll-outputs'] },
  { href: '/app/approvals', children: [] },
  { href: '/app/reports', children: [] },
  {
    href: '/app/settings',
    children: [
      '/app/organization',
      '/admin',
      '/app/formulas',
      '/app/salary-setup',
    ],
  },
];

export function functionalNavigation(
  permissions: string[],
  hasReports = false,
) {
  const items = navigation(permissions, hasReports);
  return functionalGroups.flatMap((group) => {
    const entry = items.find((item) => item.href === group.href);
    if (entry) return [{ ...entry, children: group.children }];
    return [];
  });
}
