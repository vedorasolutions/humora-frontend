'use client';
import Link from 'next/link';
import { useAccess } from '@/features/workspace/navigation';
import { PageHeader } from '@/components/ui/workspace';
import { CompanyProfile } from './profile';
import { References, type ReferenceKind } from './references';
import { CalendarSettings } from './calendar';

const masters: [ReferenceKind, string][] = [
  ['departments', 'Departments'],
  ['designations', 'Designations'],
  ['grades', 'Grades'],
  ['employment-types', 'Employment Types'],
  ['banks', 'Banks'],
  ['shifts', 'Shifts'],
];
export function Organization({ section }: { section?: string }) {
  const can = useAccess();
  const manage = can('organization.manage');
  const branches = can('branches.manage');
  const calendar = manage && branches;
  const active = section ?? (manage ? 'profile' : 'branches');
  const master = masters.find(([key]) => active === key);
  function tab(key: string, label: string) {
    return (
      <Link
        key={key}
        href={'/app/organization?section=' + key}
        aria-current={key === active ? 'page' : undefined}
        className="workspace-tab"
      >
        {label}
      </Link>
    );
  }
  const pageTitle =
    active === 'profile'
      ? 'Company Profile'
      : active === 'branches'
        ? 'Branch Master'
        : active === 'holidays'
          ? 'Holiday Master'
          : active === 'weekly-offs'
            ? 'Weekly Off Master'
            : master
              ? master[1] + ' Master'
              : 'Organization';
  return (
    <main>
      <PageHeader
        icon="company"
        title={pageTitle}
        subtitle={
          active === 'profile'
            ? 'Manage company details and contact information.'
            : active === 'holidays'
              ? 'Configure company holidays by branch and date.'
              : active === 'weekly-offs'
                ? 'Configure weekly off days by branch.'
                : 'Manage ' + pageTitle.toLowerCase() + ' records.'
        }
      />
      <nav
        aria-label="Organization"
        className="mb-5 rounded-xl border border-border bg-surface px-3 divide-y divide-border"
      >
        <div className="flex flex-wrap items-center gap-1 py-2">
          <span className="w-full text-xs font-semibold uppercase tracking-wide text-muted sm:w-30">
            Organization
          </span>
          {manage && tab('profile', 'Company Profile')}
          {branches && tab('branches', 'Branches')}
          {calendar && tab('holidays', 'Holidays')}
          {calendar && tab('weekly-offs', 'Weekly Offs')}
        </div>
        {manage && (
          <div className="flex flex-wrap items-center gap-1 py-2">
            <span className="w-full text-xs font-semibold uppercase tracking-wide text-muted sm:w-30">
              Masters
            </span>
            {masters.map(([key, label]) => tab(key, label))}
          </div>
        )}
      </nav>
      {active === 'profile' && manage ? (
        <CompanyProfile />
      ) : active === 'branches' && branches ? (
        <References kind="branches" title="Branches" />
      ) : master && manage ? (
        <References key={master[0]} kind={master[0]} title={master[1]} />
      ) : calendar && (active === 'holidays' || active === 'weekly-offs') ? (
        <CalendarSettings key={active} kind={active} />
      ) : (
        <p role="alert">This section is unavailable for your account.</p>
      )}
    </main>
  );
}
