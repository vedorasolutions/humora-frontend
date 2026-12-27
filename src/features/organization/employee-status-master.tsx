import { PageHeader, StatusBadge } from '@/components/ui/workspace';
import { LockKeyhole } from 'lucide-react';

const states = [
  {
    name: 'Upcoming',
    description: 'Joining date is in the future',
    next: 'Active, Inactive',
  },
  {
    name: 'Active',
    description: 'Currently employed',
    next: 'Notice Period, Inactive, Separated',
  },
  {
    name: 'Notice Period',
    description: 'Employee is serving notice',
    next: 'Active, Separated',
  },
  {
    name: 'Inactive',
    description: 'Employment access is inactive',
    next: 'Active',
  },
  { name: 'Separated', description: 'Employment has ended', next: '—' },
];

export function EmployeeStatusMaster() {
  return (
    <main>
      <PageHeader
        title="Employee Status Master"
        icon="people"
        subtitle="System-defined employment lifecycle and permitted transitions."
      />
      <section className="workspace-table overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="bg-surface-raised text-xs text-muted">
            <tr>
              {[
                'Status',
                'Description',
                'Allowed transitions',
                'Configuration',
              ].map((name) => (
                <th key={name} className="p-4">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {states.map((state) => (
              <tr key={state.name}>
                <td className="p-4">
                  <StatusBadge status={state.name} />
                </td>
                <td className="p-4">{state.description}</td>
                <td className="p-4">{state.next}</td>
                <td className="p-4">
                  <span className="flex items-center gap-2 text-muted">
                    <LockKeyhole size={14} /> System managed
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
