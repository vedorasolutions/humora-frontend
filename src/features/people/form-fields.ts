import { label } from './shared';

export const formPath = '/employees/form-settings';
export type FieldSettings = {
  label: string;
  required: boolean;
  visible: boolean;
};
export type FormSettings = { fields: Record<string, FieldSettings> };

const mandatory = new Set([
  'code',
  'firstName',
  'mobile',
  'joiningDate',
  'branchId',
  'departmentId',
  'designationId',
  'employmentTypeId',
  'categoryId',
  'qualificationId',
  'status',
]);
const privateFields = new Set([
  'bankId',
  'bankBranchId',
  'bankName',
  'accountHolder',
  'accountNumber',
  'ifsc',
  'secrets',
]);
const system = new Set([
  'id',
  'revision',
  'profile',
  'secrets',
  'status',
  'lastWorkingDate',
  'separationType',
  'reason',
  'departmentHead',
  'reportingManager',
  'bankName',
]);
const lookup = new Set([
  'branchId',
  'departmentId',
  'designationId',
  'employmentTypeId',
  'gradeId',
  'managerId',
  'shiftId',
  'bankId',
  'bankBranchId',
  'countryId',
  'stateId',
  'cityId',
  'departmentHead',
  'categoryId',
  'qualificationId',
  'reportingManager',
  'separationType',
]);
const conditional: Record<string, string> = {
  lastWorkingDate: 'Required for notice or separation',
  separationType: 'Required on separation',
  reason: 'Conditional on separation policy',
  shiftId: 'Required before attendance setup',
  bankId: 'Required for bank transfer',
  bankBranchId: 'Optional · verified from Bank Branch Master / IFSC',
  bankName: 'Derived from selected bank',
  managerId: 'Required for reporting workflows',
  reportingManager: 'Same reference as Manager',
  departmentHead: 'Required for department-head approvals',
  officialEmail: 'Required for portal invitation',
  confirmationDate: 'Required on confirmation',
  accountHolder: 'Required for bank transfer',
  accountNumber: 'Required for bank transfer',
  ifsc: 'Required for Indian bank transfer',
  institution: 'Required for formal qualification',
  passingYear: 'Required for completed qualification',
  academicScore: 'Required when score applies',
  previousEmployer: 'Optional for experienced hires',
  totalExperience: 'Experienced hires only',
};

const validations: Record<string, string> = {
  code: 'Unique within company · automatic · immutable',
  firstName: 'Unicode letters, spaces, hyphens and apostrophes',
  lastName: 'Same name validation as first name',
  mobile: 'Exactly 10 digits without country code',
  telephoneNumbers: 'Multiple numbers · 7–15 digits, optional leading +',
  countryId: 'Active country from Address Master',
  stateId: 'Active state or province belonging to the selected country',
  cityId: 'Active city belonging to the selected state or province',
  postalCode: 'Postal code · up to 20 characters',

  joiningDate: 'Valid date · future dates for upcoming employees',
  status: 'System lifecycle status',
  lastWorkingDate: 'On or after joining date',
  separationType: 'Active Separation Type Master',
  reason: 'Restricted HR access · maximum 500 characters',
  photo: 'JPEG or PNG, maximum 2 MiB',
  profile: 'Validated structured profile fields',
  secrets: 'Encrypted · masked · permission restricted',
  revision: 'Positive integer · increments on update',
  id: 'Immutable internal UUID',
  departmentHead: 'Derived from selected department head',
  reportingManager: 'Same employee reference as Manager',
  probationPeriod: 'Non-negative whole months',
  confirmationDate: 'On or after joining date',
  bankName: 'Derived from the selected active bank',
  bankBranchId: 'Active branch of selected bank · matching IFSC',
  accountHolder: 'Beneficiary name',
  accountNumber: 'Digits stored as text · masked',
  ifsc: '11-character Indian IFSC',
  institution: 'Required for a formal qualification',
  passingYear: 'Four-digit year · not later than current year',
  academicScore: 'Percentage 0–100 or CGPA within selected scale',
  totalExperience: 'Non-negative years and months (0–11)',
};

export function fieldDefinition(key: string) {
  const required = mandatory.has(key);
  const generated =
    key === 'code' || key === 'id' || key === 'revision' || key === 'status';
  const privateField = privateFields.has(key);
  const systemManaged = system.has(key);
  const type =
    lookup.has(key) || key === 'status'
      ? 'Dropdown'
      : ['joiningDate', 'lastWorkingDate', 'confirmationDate'].includes(key)
        ? 'Date'
        : key === 'officialEmail'
          ? 'Email'
          : ['mobile', 'telephoneNumbers'].includes(key)
            ? 'Phone'
            : key === 'photo'
              ? 'Image / file'
              : key === 'profile' || key === 'secrets'
                ? 'Structured data'
                : [
                      'revision',
                      'probationPeriod',
                      'passingYear',
                      'academicScore',
                      'totalExperience',
                    ].includes(key)
                  ? 'Number'
                  : key === 'reason'
                    ? 'Long text'
                    : 'Text';
  return {
    label: label(key).replace(/\b\w/g, (letter) => letter.toUpperCase()),
    required,
    visible: true,
    generated,
    source:
      generated || systemManaged
        ? 'System managed'
        : lookup.has(key)
          ? key === 'managerId'
            ? 'Employee Master'
            : 'Sub Master'
          : 'User input',
    type,
    validation:
      validations[key] ||
      (lookup.has(key) ? 'Active master record in company' : 'Text length'),
    locked:
      required ||
      privateField ||
      systemManaged ||
      key === 'photo' ||
      !!conditional[key],
    privateField,
    systemManaged,
    requirement:
      conditional[key] ||
      (systemManaged && key !== 'status' ? 'System managed' : undefined),
    visibilityLocked: systemManaged || required,
    ...(key === 'status' ? { example: 'Active / Upcoming' } : {}),
    ...(key === 'id' ? { example: 'Generated UUID' } : {}),
    ...(key === 'revision' ? { example: '1' } : {}),
    ...(key === 'secrets' ? { example: 'Restricted · masked' } : {}),
    ...(key === 'profile' ? { example: 'Structured profile data' } : {}),
  };
}

export function employeeField(key: string, settings: FormSettings | undefined) {
  const definition = fieldDefinition(key);
  const override = settings?.fields[key];
  return {
    ...definition,
    ...override,
    ...(definition.locked ? { required: definition.required } : {}),
    ...(definition.visibilityLocked ? { visible: true } : {}),
  };
}
