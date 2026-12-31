import type { ReferenceKind } from './reference-fields';

const sections: {
  kind: ReferenceKind | 'employee-code' | 'employee-status' | 'address';
  title: string;
}[] = [
  { kind: 'branches', title: 'Branch Master' },
  { kind: 'departments', title: 'Department Master' },
  { kind: 'designations', title: 'Designation Master' },
  { kind: 'grades', title: 'Grade Master' },
  { kind: 'employee-categories', title: 'Employee Category Master' },
  { kind: 'employee-status', title: 'Employee Status Master' },
  { kind: 'banks', title: 'Bank Master' },
  { kind: 'address', title: 'Address Master' },
  { kind: 'employee-code', title: 'Employee Code Setup' },
  { kind: 'employment-types', title: 'Employment Type Master' },
  { kind: 'bank-branches', title: 'Bank Branch Master' },
  { kind: 'shifts', title: 'Shift Master' },
  { kind: 'qualifications', title: 'Qualification Master' },
  { kind: 'separation-types', title: 'Separation Type Master' },
];

export function availableSubMasters(can: (permission: string) => boolean) {
  return sections.filter(({ kind }) =>
    can(kind === 'branches' ? 'branches.manage' : 'organization.manage'),
  );
}
export function selectedSubMaster(
  available: ReturnType<typeof availableSubMasters>,
  section?: string | null,
) {
  const selected = ['countries', 'states', 'cities'].includes(section ?? '')
    ? 'address'
    : section;
  return available.find(({ kind }) => kind === selected) ?? available[0];
}
