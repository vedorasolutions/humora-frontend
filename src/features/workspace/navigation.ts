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
  const overview = people && has('members.read_all');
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
      visible: has('branches.read'),
      description: 'Explore departments, locations and reporting lines.',
    },
    {
      href: '/app/employees',
      title: 'Employees',
      icon: Users,
      visible: people,
      description: 'Find employee profiles and work contact details.',
    },
    {
      href: '/app/documents',
      title: 'Documents',
      icon: Files,
      visible: true,
      description: 'Access your employment documents and company policies.',
    },
    {
      href: '/app/self-service',
      title: 'Self Service',
      icon: UserRound,
      visible: true,
      description:
        'Review your profile and request updates to personal details.',
    },
    {
      href: '/app/team',
      title: 'My Team',
      icon: Network,
      visible: people,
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
      visible: people && has('members.update'),
      description: 'Review requests awaiting your decision.',
    },
    {
      href: '/app/reports',
      title: 'Reports',
      icon: ChartColumn,
      visible: overview,
      description: 'Explore headcount, hiring and leave trends.',
    },
    { href: '/admin', title: 'Administration', icon: Settings, visible: admin },
  ].filter((item) => item.visible);
}
