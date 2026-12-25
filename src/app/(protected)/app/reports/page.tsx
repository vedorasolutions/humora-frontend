'use client';
import { PayrollOutputs } from '@/features/payroll-outputs/outputs';
import { useState } from 'react';
import { PageHeader } from '@/components/ui/workspace';
import { Button } from '@/components/ui/button';
import { useAccess } from '@/features/workspace/navigation';
import { Tabs } from '@/features/people/schedule';
import { download } from '@/features/people/shared';
import { Loading, useOrganizationData } from '@/features/organization/shared';
import { Bars, type Report } from '@/features/people/analytics';

const categories: Record<string, Record<string, string>> = {
  Employees: {
    register: 'Employee register',
    headcount: 'Headcount by designation',
    departments: 'Department distribution',
    branches: 'Branch distribution',
    statuses: 'Employment status',
    movements: 'Joining and separation',
  },
  Leave: {
    balances: 'Employee leave balances',
    applications: 'Leave applications',
    utilization: 'Leave utilization',
    away: 'Currently on leave',
  },
  Documents: {
    documents: 'Employee document register',
    missing: 'Missing mandatory documents',
    expiry: 'Expired and expiring within 30 days',
    verification: 'Verification status',
  },
  Approvals: {
    pending: 'Pending approvals',
    history: 'Approval history',
    unassigned: 'Unassigned approvals',
  },
};
function PeopleReports() {
  const can = useAccess();
  const [category, open] = useState('Employees');
  const [name, select] = useState('register');
  const permitted = [
    'Employees',
    ...(can('leave.manage') ? ['Leave'] : []),
    ...(can('documents.read') ? ['Documents'] : []),
    ...(can('leave.manage') && can('leave.approve') ? ['Approvals'] : []),
  ];
  if (!can('employees.read') || !permitted.includes(category))
    return (
      <p role="alert" className="panel">
        Report access unavailable.
      </p>
    );
  return (
    <main>
      <Tabs
        items={permitted}
        active={category}
        onChange={(c) => {
          open(c);
          select(Object.keys(categories[c])[0]);
        }}
      />
      <section className="panel space-y-4 text-sm">
        <label className="block">
          Report
          <select
            className="field mt-1 block w-full sm:max-w-sm"
            value={name}
            onChange={(e) => select(e.target.value)}
          >
            {Object.entries(categories[category]).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <Results key={name} name={name} />
      </section>
    </main>
  );
}
function Results({ name }: { name: string }) {
  const [filters, set] = useState('');
  const [page, go] = useState(0);
  const [sort, order] = useState({ sort: '', desc: '0' });
  const can = useAccess();
  const path =
    '/reports/' + name + '?' + new URLSearchParams(sort) + '&' + filters;
  const q = useOrganizationData<Report>(path);
  const data = q.data;
  const [form, edit] = useState<Record<string, string>>({});
  const invalid = !!form.from && !!form.to && form.from > form.to;
  const rows = data?.rows ?? [];
  const pages = Math.ceil(rows.length / 10),
    index = Math.max(0, Math.min(page, pages - 1));
  const field = (key: string) => ({
    value: form[key] ?? '',
    onChange: (e: { target: { value: string } }) =>
      edit({ ...form, [key]: e.target.value }),
  });
  const summary = [
    'headcount',
    'departments',
    'branches',
    'statuses',
    'movements',
    'utilization',
    'verification',
  ].includes(name);
  if (!data) return <Loading error={q.error} retry={q.refetch} />;
  return (
    <>
      <form
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 [&_.field]:mt-1 [&_.field]:block [&_.field]:w-full"
        onSubmit={(e) => {
          e.preventDefault();
          set(new URLSearchParams(form).toString());
          go(0);
        }}
      >
        <label>
          Search
          <input
            className="field"
            type="search"
            maxLength={200}
            {...field('search')}
          />
        </label>
        {Object.entries(data.options).map(
          ([key, values]) =>
            values.length > 0 && (
              <label key={key}>
                {key}
                <select className="field" {...field(key)}>
                  <option value="">All</option>
                  {values.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            ),
        )}
        {data.dates &&
          ['from', 'to'].map((k) => (
            <label key={k}>
              {data.dates === 'Start' ? 'Leave period' : data.dates} {k}
              <input className="field" type="date" {...field(k)} />
            </label>
          ))}
        <div className="flex items-end gap-2">
          <Button disabled={invalid}>Apply</Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              edit({});
              set('');
              go(0);
            }}
          >
            Reset
          </Button>
        </div>
        {invalid && <p role="alert">End date must follow start date.</p>}
      </form>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p>
          {data.count} matching records &middot; {data.today}{' '}
          {['balances', 'utilization'].includes(name) &&
            ' / Current leave cycle'}
        </p>
        {can('employees.export') && (
          <Button
            variant="outline"
            disabled={
              !rows.length ||
              q.isFetching ||
              !!q.error ||
              new URLSearchParams(form).toString() !== filters
            }
            onClick={() => download(path + '&csv=1', name + '.csv')}
          >
            Export CSV
          </Button>
        )}
      </div>
      {q.error ? (
        <Loading error={q.error} retry={q.refetch} />
      ) : !rows.length ? (
        <p className="text-muted">No matching records.</p>
      ) : (
        <>
          {summary && (
            <Bars
              rows={rows}
              label={data.columns[0]}
              metric={name === 'utilization' ? 'Used' : 'Count'}
            />
          )}
          <div className="workspace-table overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left">
              <thead>
                <tr>
                  {data.columns.map((k) => (
                    <th key={k} className="p-2 text-muted">
                      <button
                        onClick={() => {
                          order({
                            sort: k,
                            desc:
                              sort.sort === k && sort.desc === '0' ? '1' : '0',
                          });
                          go(0);
                        }}
                      >
                        {k}{' '}
                        {sort.sort === k ? (sort.desc === '1' ? 'v' : '^') : ''}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(index * 10, index * 10 + 10).map((row, i) => (
                  <tr className="border-t border-border" key={i}>
                    {data.columns.map((k) => (
                      <td key={k} className="p-2">
                        {row[k] ?? '-'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                disabled={!index}
                onClick={() => go(index - 1)}
              >
                Previous
              </Button>
              {index + 1} / {pages}
              <Button
                variant="outline"
                disabled={index + 1 === pages}
                onClick={() => go(index + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}

export default function Reports() {
  const can = useAccess();
  const people = can('employees.read');
  const payroll = can('payroll.reports') || can('payroll.bank_export');
  const [group, setGroup] = useState(people ? 'People' : 'Payroll');
  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports"
        icon="reports"
        subtitle="Explore workforce, leave, document and payroll reports available to your account."
      />
      {people && payroll && (
        <Tabs
          items={['People', 'Payroll']}
          active={group}
          onChange={setGroup}
        />
      )}
      {group === 'People' && people ? (
        <PeopleReports />
      ) : payroll ? (
        <PayrollOutputs fixedSection="reports" />
      ) : (
        <p>Report access unavailable.</p>
      )}
    </div>
  );
}
