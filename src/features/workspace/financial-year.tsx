'use client';

import { CalendarDays } from 'lucide-react';
import { PageHeader } from '@/components/ui/workspace';
import {
  fiscalYear,
  fiscalYearLabel,
  monthKey,
  periodRange,
  useWorkspacePeriod,
  useWorkspacePeriodControls,
  FinancialYearPicker,
} from './month';

export function FinancialYear() {
  const period = useWorkspacePeriod();
  const { changePeriod, changeFinancialYear } = useWorkspacePeriodControls();
  const { from } = periodRange(period);
  const year = fiscalYear(from);
  return (
    <main className="space-y-5">
      <PageHeader
        title="Financial Year"
        icon="attendance"
        subtitle="Select the reporting year and month."
      >
        <FinancialYearPicker year={year} onChange={changeFinancialYear} />
      </PageHeader>
      <section className="panel">
        <div className="flex items-center gap-3">
          <span className="workflow-icon">
            <CalendarDays size={22} />
          </span>
          <div>
            <h2>{fiscalYearLabel(year)}</h2>
            <p className="mt-1 text-sm text-muted">
              1 April {year} – 31 March {year + 1}
            </p>
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 12 }, (_, index) => {
            const month = new Date(year, index + 3, 1);
            const value = monthKey(month);
            const selected = period.kind === 'month' && period.month === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => changePeriod({ kind: 'month', month: value })}
                aria-pressed={selected}
                className={
                  'rounded-lg border p-4 text-left hover:border-accent ' +
                  (selected ? 'border-accent bg-accent/10' : 'border-border')
                }
              >
                <span className="font-medium">
                  {month.toLocaleDateString('en-GB', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
                <span className="mt-1 block text-xs text-muted">
                  Select reporting month
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
