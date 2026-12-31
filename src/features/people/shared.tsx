import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiRequest, API_BASE_URL } from '@/lib/api-client';
import { companyHeaders } from '@/lib/company';
import { message } from '../organization/shared';
export function useSave() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      path,
      body,
      method = 'POST',
    }: {
      path: string;
      body: object;
      method?: string;
    }) =>
      apiRequest<{ id: string; inviteFailed?: boolean }>(path, {
        method,
        body: body instanceof FormData ? body : JSON.stringify(body),
      }),
    onSuccess: async (result) => {
      if (result.inviteFailed)
        toast.warning(
          'Employee saved. Invitation failed. Retry from Overview.',
        );
      else toast.success('Changes saved.');
      await Promise.all(
        ['organization', 'tenant-admin'].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
    onError: (e) => toast.error(message(e)),
  });
}
export async function binary(path: string) {
  const response = await fetch(API_BASE_URL + path, {
    headers: companyHeaders(),
    credentials: 'include',
    cache: 'no-store',
  });
  if (!response.ok) throw Error('Unable to access this file.');
  return response.blob();
}
export async function download(path: string, name: string, preview = false) {
  const tab = preview ? window.open('about:blank', '_blank') : null;
  try {
    if (preview && !tab) throw Error('Allow pop-ups to preview files.');
    const url = URL.createObjectURL(
      await binary(path + (preview ? '?preview=1' : '')),
    );
    if (tab) {
      tab.opener = null;
      tab.location.replace(url);
    } else {
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) {
    tab?.close();
    toast.error(e instanceof Error ? e.message : 'Download failed.');
  }
}
export const link = 'text-sm text-accent hover:underline';
export type Item = {
  id: string;
  name: string;
  code?: string;
  departmentId?: string;
  bankId?: string;
  parentId?: string;
};
export type Person = {
  id: string;
  firstName: string;
  lastName?: string;
  code: string;
};
export type Row = Person & {
  headsDepartmentId?: string;
  photo: boolean;
  branch: Item;
  department?: Item;
  designation?: Item;
  telephoneNumbers?: string[];
  country?: Item;
  employmentType?: Item;
  manager?: Person;
  joiningDate: string;
  status: string;
};
export type Fields = Record<string, string>;
export type Detail = Person & {
  photo?: boolean;
  category?: Item;
  qualification?: Item;
  country?: Item;
  state?: Item;
  city?: Item;
  bankBranch?: Item;
  bankBranchId?: string;
  departmentHead?: Person;

  profile: Fields;
  masked?: Fields;
  revision: number;
  status: string;
  membership?: { status: string };
  portalEmail?: string;
  events: { summary: string; createdAt: string }[];
  headsDepartmentId?: string;
  hiddenManager: boolean;
  grade?: Item;
  bank?: Item;
  shift?: Item;
  reason?: string;
  lastWorkingDate?: string;
  separationType?: string;
};
export const full = (p?: Person) =>
  p ? [p.firstName, p.lastName].filter(Boolean).join(' ') : '—';
export const groups = [
  'code firstName middleName lastName preferredName mobile personalEmail officialEmail alternatePhone birthDate gender maritalStatus bloodGroup nationality',
  'joiningDate branchId departmentId designationId employmentTypeId gradeId managerId shiftId workMode probationDate confirmationDate contractStart contractEnd',
  'currentAddress permanentAddress emergencyName relationship emergencyPhone emergencyName2 relationship2 emergencyPhone2',
  'bankId accountHolder accountNumber ifsc accountType pan uan esic',
].map((g) => g.split(' '));
export const sections = [
  'Personal information',
  'Employment information',
  'Address and emergency contacts',
  'Bank and identifiers',
  'Review and submit',
];
// Employee Master uses the approved field list. The legacy groups above
// still support existing self-service profiles and historical values.
export const masterGroups = [
  [
    'code',
    'firstName',
    'mobile',
    'lastName',
    'photo',
    'id',
    'profile',
    'secrets',
    'revision',
  ],
  [
    'joiningDate',
    'status',
    'lastWorkingDate',
    'separationType',
    'reason',
    'branchId',
    'departmentId',
    'designationId',
    'telephoneNumbers',
    'gradeId',
    'employmentTypeId',
    'shiftId',
    'managerId',
    'departmentHead',
    'categoryId',
    'reportingManager',
    'probationPeriod',
    'confirmationDate',
    'officialEmail',
  ],
  [
    'bankId',
    'bankName',
    'accountHolder',
    'accountNumber',
    'ifsc',
    'bankBranchId',
  ],
  [
    'qualificationId',
    'institution',
    'course',
    'specialization',
    'passingYear',
    'academicScore',
    'previousEmployer',
    'totalExperience',
  ],
  [
    'countryId',
    'stateId',
    'cityId',
    'postalCode',
    'currentAddress',
    'permanentAddress',
  ],
];
export const masterSections = [
  'Personal information',
  'Employment information',
  'Bank details',
  'Qualification and experience',
  'Address details',
  'Review and submit',
];

export const dates = [
  'joiningDate',
  'birthDate',
  'probationDate',
  'confirmationDate',
  'contractStart',
  'contractEnd',
];
const labels: Fields = {
  birthDate: 'Date of birth',
  id: 'Employee ID',
  status: 'Employment Status',
  lastWorkingDate: 'Date of Leaving',
  reason: 'Separation Reason',
  photo: 'Employee Photo',
  profile: 'Profile Data',
  secrets: 'Protected Employee Secrets',
  revision: 'Revision Number',
  categoryId: 'Employee Category',
  managerId: 'Manager',
  reportingManager: 'Reporting Manager',
  departmentHead: 'Department Head',
  officialEmail: 'Portal Email',
  probationPeriod: 'Probation Period',
  bankId: 'Bank',
  bankName: 'Bank Name',
  bankBranchId: 'Branch Name',
  qualificationId: 'Highest Qualification',
  institution: 'University / Institute',
  passingYear: 'Passing Year',
  academicScore: 'Percentage / CGPA',
  totalExperience: 'Total Experience',

  ifsc: 'IFSC Code',
  uan: 'UAN',
  pan: 'PAN',
  esic: 'ESIC',
  emergencyName: 'Emergency contact',
  emergencyName2: 'Second emergency contact',
  code: 'Employee code',
  mobile: 'Mobile number',
  telephoneNumbers: 'Telephone number',
  countryId: 'Country',
  stateId: 'State / province',
  cityId: 'City',
  postalCode: 'PIN / postal code',
  accountHolder: 'Account holder name',
};
export const label = (k: string) =>
  labels[k] ??
  k
    .replace(/Id$/, '')
    .replace(/[A-Z0-9]/g, (c) => ' ' + c.toLowerCase())
    .replace(/^./, (c) => c.toUpperCase());
export function initial(row?: Detail) {
  if (!row) return {};
  const out: Fields = { ...row.profile, revision: String(row.revision) };
  for (const k of [
    ...groups.flat(),
    'categoryId',
    'qualificationId',
    'bankBranchId',
  ]) {
    const v: unknown = Reflect.get(row, k);
    if (typeof v === 'string') out[k] = dates.includes(k) ? v.slice(0, 10) : v;
  }
  if (out.mobile) out.mobile = out.mobile.replace(/^\+91(?=[0-9]{10}$)/, '');
  if (row.headsDepartmentId) out.head = 'yes';
  if (row.portalEmail && !out.officialEmail)
    out.officialEmail = row.portalEmail;

  return out;
}
