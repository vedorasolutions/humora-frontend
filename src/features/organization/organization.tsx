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
        className="rounded-md px-3 py-2 text-sm text-muted hover:bg-surface-raised hover:text-foreground aria-[current=page]:bg-accent/10 aria-[current=page]:text-accent"
      >
        {label}
      </Link>
    );
  }
  return (
    <main>
      <PageHeader
        title="Organization"
        subtitle="Company details, reference data and working calendars"
      />
      <nav
        aria-label="Organization"
        className="panel mb-5 divide-y divide-border !py-1"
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
