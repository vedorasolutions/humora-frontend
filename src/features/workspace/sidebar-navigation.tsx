'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  Building2,
  CalendarDays,
  ChevronDown,
  CircleCheck,
  Database,
  Home,
  Landmark,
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
  const sub = availableSubMasters(can).filter(
    ({ kind }) => !['countries', 'states', 'cities'].includes(kind),
  );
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
  add('MAIN', '/app/financial-year', 'Financial Year', CalendarDays);
  add(
    'MAIN',
    '/app/settings',
    'Company Configuration',
    Settings,
    '/app/settings',
    ['/app/settings', '/app/organization', '/admin', '/app/formulas'].includes(
      path,
    ),
  );
  add('MASTERS', '/app/masters', 'Employee Master', Users);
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
        <div className="px-3 pt-3">
          <label className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2">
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
      <nav aria-label="Workspace" className="flex-1 overflow-y-auto px-3 py-3">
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
            <section
              key={group}
              className="border-b border-border/70 pb-2 mb-2 last:border-0"
            >
              {!compact && (
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() =>
                    setExpanded((old) => ({ ...old, [group]: !old[group] }))
                  }
                  className="flex w-full items-center justify-between gap-2 px-2 py-1.5 text-[11px] font-semibold tracking-wide text-muted"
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
                      'nav-link !gap-2.5 !px-2.5 !py-2 ' +
                      (compact ? 'justify-center' : '')
                    }
                  >
                    <Icon size={17} className="shrink-0" />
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
