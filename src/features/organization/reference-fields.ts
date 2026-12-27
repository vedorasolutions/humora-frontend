import type { FormSettings } from '../people/form-fields';
import type { BuilderField } from '../workspace/form-builder';

export const referenceLabels = {
  branches: 'branch',
  departments: 'department',
  designations: 'designation',
  grades: 'grade',
  'employment-types': 'employment type',
  banks: 'bank',
  shifts: 'shift',
  'employee-categories': 'employee category',
  qualifications: 'qualification',
  'separation-types': 'separation type',
  'bank-branches': 'bank branch',
  countries: 'country',
  states: 'state',
  cities: 'city',
};

export type ReferenceKind = keyof typeof referenceLabels;

export function referenceFormPath(kind: ReferenceKind) {
  return kind === 'branches'
    ? '/tenant-admin/branches/form-settings'
    : '/organization/form-settings/' + kind;
}

export function referenceKeys(kind: ReferenceKind) {
  return [
    'name',
    'code',
    ...(kind === 'bank-branches' ? ['bankId'] : []),
    ...(['states', 'cities'].includes(kind) ? ['parentId'] : []),
    ...(kind === 'shifts' ? ['startTime', 'endTime'] : []),
    ...(kind === 'branches'
      ? ['address']
      : kind === 'banks'
        ? []
        : ['description']),
    ...(kind === 'departments' ? ['head'] : []),
    'status',
  ];
}

export function referenceDefinition(
  kind: ReferenceKind,
  key: string,
): BuilderField {
  const title = referenceLabels[kind].replace(/\b\w/g, (value) =>
    value.toUpperCase(),
  );
  const required =
    ['name', 'startTime', 'endTime', 'status', 'bankId', 'parentId'].includes(
      key,
    ) ||
    (key === 'code' && kind !== 'banks' && kind !== 'employment-types');
  const fields: Record<
    string,
    Pick<BuilderField, 'label' | 'type' | 'validation'>
  > = {
    name: {
      label: title + ' Name',
      type: 'Text',
      validation: 'Nonblank · maximum 160 characters',
    },
    code: {
      label: kind === 'bank-branches' ? 'IFSC Code' : title + ' Code',
      type: 'Text',
      validation:
        kind === 'bank-branches'
          ? 'Unique 11-character IFSC'
          : 'Unique alphanumeric code',
    },
    parentId: {
      label: kind === 'states' ? 'Country' : 'State',
      type: 'Dropdown',
      validation: 'Active parent location',
    },
    bankId: {
      label: 'Bank',
      type: 'Dropdown',
      validation: 'Active Bank Master record',
    },
    address: {
      label: 'Address',
      type: 'Long text',
      validation: 'Maximum 500 characters',
    },
    description: {
      label: 'Description',
      type: 'Long text',
      validation: 'Maximum 500 characters',
    },
    startTime: { label: 'Start Time', type: 'Time', validation: 'HH:mm' },
    endTime: {
      label: 'End Time',
      type: 'Time',
      validation: 'HH:mm · different from start time',
    },
    head: {
      label: 'Department Head',
      type: 'Dropdown',
      validation: 'Eligible employee in department',
    },
    status: {
      label: 'Status',
      type: 'Dropdown',
      validation: 'Active or inactive',
    },
  };
  return {
    ...fields[key],
    required,
    visible: true,
    locked: required || key === 'head',
    source:
      key === 'head'
        ? 'Employee Master'
        : ['bankId', 'parentId'].includes(key)
          ? 'Sub Master'
          : 'User input',
    ...(key === 'status' ? { example: 'Active' } : {}),
  };
}

export function referenceField(
  kind: ReferenceKind,
  key: string,
  settings?: FormSettings,
) {
  return { ...referenceDefinition(kind, key), ...settings?.fields[key] };
}
