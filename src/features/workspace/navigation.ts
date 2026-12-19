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
} from 'lucide-react';
import { createContext, useContext } from 'react';

export interface Workspace {
  companyName: string;
  companyStatus?: string;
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

export function navigation(permissions: string[]) {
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
      title: 'Self Service',
      icon: UserRound,
      visible: true,
      description:
        'Manage personal information, documents and your holiday calendar.',
    },
    {
      href: '/app/team',
      title: 'My Team',
      icon: Network,
      visible: true,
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
      title: 'Approvals',
      icon: ListChecks,
      visible: true,
      description: 'Review requests awaiting your decision.',
    },
    {
      href: '/app/reports',
      title: 'Reports',
      icon: ChartColumn,
      visible: overview,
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
    { href: '/admin', title: 'Administration', icon: Settings, visible: admin },
  ].filter((item) => item.visible);
}
