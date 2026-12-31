'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  Building2,
  ChartColumn,
  ChevronDown,
  CircleCheck,
  CalendarDays,
  Database,
  Home,
  Landmark,
  MapPin,
  Layers,
  ListChecks,
  Search,
  Settings,
  UserRound,
  Users,
  BriefcaseBusiness,
  GraduationCap,
  Clock3,
  type LucideIcon,
} from 'lucide-react';
import { navigation } from './navigation';
import {
  availableSubMasters,
  selectedSubMaster,
} from '../organization/sub-master-sections';

type NavigationLink = {
  href: string;
  title: string;
  icon: LucideIcon;
  active: boolean;
};

const referenceIcons: Record<string, LucideIcon> = {
  branches: Building2,
  address: MapPin,
  departments: Layers,
  designations: BriefcaseBusiness,
  grades: Layers,
  'employee-categories': Users,
  'employee-status': CircleCheck,
  banks: Landmark,
  'employee-code': ListChecks,
  'employment-types': UserRound,
  'bank-branches': Landmark,
  shifts: Clock3,
  qualifications: GraduationCap,
  'separation-types': UserRound,
};

export function SidebarNavigation({
  permissions,
  hasReports,
  compact,
  onNavigate,
}: {
  permissions: string[];
  hasReports: boolean;
  compact: boolean;
  onNavigate: () => void;
}) {
  const path = usePathname();
  const params = useSearchParams();
  const section = params.get('section');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState({
    MAIN: true,
    MASTERS: true,
    'SUB MASTERS': true,
    WORKSPACE: false,
  });
  const routes = navigation(permissions, hasReports);
  const can = (permission: string) =>
    permissions.includes('tenant.' + permission);
  const sub = availableSubMasters(can);
  const selected = selectedSubMaster(sub, section);
  const items: Record<keyof typeof expanded, NavigationLink[]> = {
    MAIN: [],
    MASTERS: [],
    'SUB MASTERS': [],
    WORKSPACE: [],
  };
  function add(
    group: keyof typeof expanded,
    target: string,
    title: string,
    icon: LucideIcon,
    href = target,
    active = path === target,
  ) {
    if (routes.some((route) => route.href === target))
      items[group].push({ href, title, icon, active });
  }
  add('MAIN', '/app', 'Dashboard', Home);
  add(
    'MAIN',
    '/app/settings',
    'Feature & Options',
    Settings,
    '/app/settings',
    ['/app/settings', '/app/organization', '/admin', '/app/formulas'].includes(
      path,
    ),
  );
  add('MAIN', '/app/graphical-analytics', 'Graphical Analytics', ChartColumn);
  add('MASTERS', '/app/masters', 'Employee Master', Users);
  if (can('attendance.manage')) {
    add(
      'MASTERS',
      '/app/attendance',
      'Attendance Rule Master',
      Clock3,
      '/app/attendance?section=rules',
      path === '/app/attendance' && section === 'rules',
    );
    add(
      'MASTERS',
      '/app/attendance',
      'Shift Group Master',
      Clock3,
      '/app/attendance?section=shift-groups',
      path === '/app/attendance' && section === 'shift-groups',
    );
    add(
      'MASTERS',
      '/app/attendance',
      'Attendance Policies',
      CalendarDays,
      '/app/attendance?section=policies',
      path === '/app/attendance' && section === 'policies',
    );
    add(
      'MASTERS',
      '/app/attendance',
      'Attendance Assignments',
      Users,
      '/app/attendance?section=assignments',
      path === '/app/attendance' && section === 'assignments',
    );
  }
  if (can('leave.manage')) {
    add(
      'MASTERS',
      '/app/leave',
      'Leave Types',
      CalendarDays,
      '/app/leave?tab=Leave%20Types',
      path === '/app/leave' && params.get('tab') === 'Leave Types',
    );
    add(
      'MASTERS',
      '/app/leave',
      'Leave Policies',
      ListChecks,
      '/app/leave?tab=Leave%20Policies',
      path === '/app/leave' && params.get('tab') === 'Leave Policies',
    );
    add(
      'MASTERS',
      '/app/leave',
      'Leave Assignments',
      Users,
      '/app/leave?tab=Policy%20Assignments',
      path === '/app/leave' && params.get('tab') === 'Policy Assignments',
    );
  }
  for (const item of sub) {
    items['SUB MASTERS'].push({
      href: '/app/sub-master?section=' + item.kind,
      title: item.title.replace(/ Master$/, ''),
      icon: referenceIcons[item.kind] ?? ListChecks,
      active: path === '/app/sub-master' && selected?.kind === item.kind,
    });
  }
  add(
    'SUB MASTERS',
    '/app/salary-setup',
    'Salary Setup',
    Database,
    '/app/salary-setup?section=assignments',
    path === '/app/salary-setup',
  );
  for (const route of routes) {
    if (
      [
        '/app/self-service',
        '/app/people',
        '/app/time-leave',
        '/app/payroll',
        '/app/approvals',
        '/app/reports',
      ].includes(route.href)
    )
      items.WORKSPACE.push({
        href: route.href,
        title: route.title,
        icon: route.icon,
        active: route.href === path,
      });
  }
  const term = search.trim().toLowerCase();
  return (
    <>
      {!compact && (
        <div className="px-2.5 pt-2.5">
          <label className="flex items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-1.5">
            <Search size={16} className="text-muted" />
            <input
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              aria-label="Search navigation"
              placeholder="Search..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>
      )}
      <nav
        aria-label="Workspace"
        className="flex-1 min-h-0 overflow-y-auto px-2.5 py-2"
      >
        {(Object.keys(items) as (keyof typeof expanded)[]).map((group) => {
          const links = items[group].filter(
            (item) => !term || item.title.toLowerCase().includes(term),
          );
          if (!links.length) return null;
          const open =
            compact ||
            !!term ||
            expanded[group] ||
            links.some((item) => item.active);
          return (
            <section key={group} className="mb-1.5 pb-1">
              {!compact && (
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() =>
                    setExpanded((old) => ({ ...old, [group]: !old[group] }))
                  }
                  className="flex w-full items-center justify-between gap-2 px-2 py-1 text-[11px] font-semibold tracking-wide text-muted"
                >
                  {group}
                  <ChevronDown size={12} className={open ? 'rotate-180' : ''} />
                </button>
              )}
              {open &&
                links.map(({ href, title, icon: Icon, active }) => (
                  <Link
                    key={href}
                    href={href}
                    title={title}
                    aria-label={title}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      onNavigate();
                      setSearch('');
                    }}
                    className={
                      'nav-link !gap-2 !px-2.5 !py-1.5 ' +
                      (compact ? 'justify-center' : '')
                    }
                  >
                    <Icon size={16} className="shrink-0" />
                    {!compact && (
                      <span className="min-w-0 truncate">{title}</span>
                    )}
                  </Link>
                ))}
            </section>
          );
        })}
        {!compact &&
          term &&
          !Object.values(items)
            .flat()
            .some((item) => item.title.toLowerCase().includes(term)) && (
            <p className="px-2 py-4 text-xs text-muted">No matching pages</p>
          )}
      </nav>
    </>
  );
}
