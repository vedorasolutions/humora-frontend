import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  UserRound,
  BriefcaseBusiness,
  Wallet,
  GraduationCap,
  Eye,
  EyeOff,
  Plus,
  X,
  MapPin,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/workspace';
import { useAccess } from '../workspace/navigation';
import { Loading, message, useOrganizationData } from '../organization/shared';
import {
  dates,
  masterGroups,
  masterSections,
  label,
  link,
  initial,
  useSave,
  type Fields,
  type Detail,
  type Item,
} from './shared';
import { employeeField, formPath, type FormSettings } from './form-fields';
import { EmployeeIdPreview } from './employee-id-preview';
import { References } from '../organization/references';
import {
  referenceLabels,
  type ReferenceKind,
} from '../organization/reference-fields';

const employeeReferenceKinds: Record<string, ReferenceKind | undefined> = {
  branchId: 'branches',
  departmentId: 'departments',
  designationId: 'designations',
  employmentTypeId: 'employment-types',
  categoryId: 'employee-categories',
  qualificationId: 'qualifications',
  gradeId: 'grades',
  shiftId: 'shifts',
  bankId: 'banks',
  countryId: 'countries',
};
export function Entries({
  name,
  value,
  onChange,
}: {
  name: string;
  value?: string;
  onChange?: (value: string) => void;
}) {
  const rows: string[] = JSON.parse(value || '[]');
  return (
    <section className="space-y-2 sm:col-span-2">
      <h3 className="font-medium">{label(name)}</h3>
      {rows.map((r, i) =>
        onChange ? (
          <div key={i} className="flex gap-2">
            <input
              className="field flex-1"
              required
              maxLength={500}
              aria-label={label(name) + ' ' + (i + 1)}
              placeholder={
                name === 'education'
                  ? 'Qualification, institution and year'
                  : 'Employer, role and dates'
              }
              value={r}
              onChange={(e) =>
                onChange(
                  JSON.stringify(
                    rows.map((v, j) => (i === j ? e.target.value : v)),
                  ),
                )
              }
            />
            <button
              type="button"
              className={link}
              onClick={() =>
                onChange(JSON.stringify(rows.filter((_, j) => i !== j)))
              }
            >
              Remove
            </button>
          </div>
        ) : (
          <p key={i}>{r}</p>
        ),
      )}
      {onChange ? (
        <button
          type="button"
          className={link}
          onClick={() => onChange(JSON.stringify([...rows, '']))}
        >
          + Add entry
        </button>
      ) : (
        !rows.length && <p className="text-muted">No entries</p>
      )}
    </section>
  );
}
function telephoneRows(value?: string): string[] {
  return value ? (JSON.parse(value) as string[]) : [];
}

function TelephoneFields({
  label: fieldLabel,
  value,
  required,
  onChange,
}: {
  label: string;
  value?: string;
  required: boolean;
  onChange: (value: string) => void;
}) {
  const numbers = telephoneRows(value);
  const rows = numbers.length ? numbers : [''];
  return (
    <div className="min-w-0 space-y-1">
      <label htmlFor="employee-telephone-0">
        {fieldLabel}
        {required ? ' *' : ''}
      </label>
      {rows.map((number, index) => (
        <div key={index} className="flex items-center gap-2">
          <input
            id={'employee-telephone-' + index}
            aria-label={fieldLabel + ' ' + (index + 1)}
            className="field min-w-0 flex-1"
            type="tel"
            inputMode="tel"
            pattern="\+?[0-9]{7,15}"
            title="Enter 7–15 digits, with an optional leading +"
            placeholder="Area code and number"
            value={number}
            required={required && index === 0}
            onChange={(event) =>
              onChange(
                JSON.stringify(
                  rows.map((old, i) =>
                    index === i ? event.target.value : old,
                  ),
                ),
              )
            }
          />
          {index === 0 ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="shrink-0"
              title="Add telephone number"
              aria-label="Add telephone number"
              onClick={() => onChange(JSON.stringify([...rows, '']))}
            >
              <Plus size={18} />
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="shrink-0"
              aria-label={'Remove telephone number ' + (index + 1)}
              onClick={() =>
                onChange(JSON.stringify(rows.filter((_, i) => i !== index)))
              }
            >
              <X size={17} />
            </Button>
          )}
        </div>
      ))}
      <p className="text-xs text-muted">7–15 digits, optional leading +.</p>
    </div>
  );
}

export function Onboarding({ row }: { row?: Detail }) {
  const base = usePathname();
  const router = useRouter(),
    can = useAccess(),
    save = useSave();
  const masters =
    useOrganizationData<Record<string, Item[]>>('/employees/masters');
  const configuration = useOrganizationData<FormSettings>(formPath);
  const codePreview = useOrganizationData<{ preview: string }>(
    '/employees/code-preview',
    !row,
  );
  const [data, set] = useState<Fields>(() => ({
      experienceLevel: 'Fresher',
      experienceYears: '0',
      experienceMonths: '0',
      academicScoreScale: '10',
      ...initial(row),
    })),
    [photo, picture] = useState<File>();
  const [showPassword, setShowPassword] = useState(false);
  const [addingMaster, setAddingMaster] = useState<{
    field: string;
    kind: ReferenceKind;
  }>();
  const back =
    base +
    (row ? '?id=' + row.id : base === '/app/masters' ? '?records=1' : '');
  if (!masters.data || masters.error)
    return <Loading error={masters.error} retry={masters.refetch} />;
  if (!configuration.data || configuration.error)
    return (
      <Loading error={configuration.error} retry={configuration.refetch} />
    );
  const options = masters.data;
  const settings = configuration.data;
  const privateAccess = can('employees.private');
  const qualification = options.qualificationId?.find(
    (item) => item.id === data.qualificationId,
  );
  const formalQualification =
    !!data.qualificationId && qualification?.code !== 'NONE';
  const experienced = data.experienceLevel === 'Experienced';
  const employmentStatus =
    row?.status ??
    (data.joiningDate &&
    data.joiningDate > new Intl.DateTimeFormat('sv-SE').format(new Date())
      ? 'Upcoming'
      : 'Active');
  const departmentHead = options.departmentHead?.find(
    (item) => item.departmentId === data.departmentId,
  );
  const keys = (i: number) =>
    masterGroups[i].filter((key) => {
      const field = employeeField(key, settings);
      if (!field.visible || (field.privateField && !privateAccess))
        return false;
      if (['lastWorkingDate', 'separationType', 'reason'].includes(key))
        return (
          !!row?.lastWorkingDate &&
          (key === 'lastWorkingDate' || row.status === 'Separated') &&
          (key !== 'reason' || can('employees.separate'))
        );
      if (
        [
          'institution',
          'course',
          'specialization',
          'passingYear',
          'academicScore',
        ].includes(key)
      )
        return formalQualification;
      if (key === 'previousEmployer') return experienced;
      return true;
    });
  function update(key: string, v: string) {
    set((old) => ({
      ...old,
      [key]: v,
      ...(key === 'departmentId' && v !== old.departmentId ? { head: '' } : {}),
      ...(key === 'countryId' && v !== old.countryId
        ? { stateId: '', cityId: '' }
        : {}),
      ...(key === 'stateId' && v !== old.stateId ? { cityId: '' } : {}),
      ...(key === 'academicScoreType' ? { academicScore: '' } : {}),
      ...(key === 'bankId' && v !== old.bankId
        ? { bankBranchId: 'none', ifsc: '' }
        : {}),
      ...(key === 'ifsc'
        ? {
            bankBranchId:
              options.bankBranchId?.find(
                (item) =>
                  item.bankId === old.bankId && item.code === v.toUpperCase(),
              )?.id ?? 'none',
          }
        : {}),
      ...(key === 'bankBranchId' && v !== 'none'
        ? {
            ifsc:
              options.bankBranchId?.find((item) => item.id === v)?.code ??
              old.ifsc,
          }
        : {}),

      ...(key === 'qualificationId' &&
      options.qualificationId?.find((item) => item.id === v)?.code === 'NONE'
        ? {
            institution: '',
            course: '',
            specialization: '',
            passingYear: '',
            academicScoreType: '',
            academicScore: '',
            academicScoreScale: '10',
          }
        : {}),
      ...(key === 'experienceLevel' && v === 'Fresher'
        ? { previousEmployer: '', experienceYears: '0', experienceMonths: '0' }
        : {}),
    }));
  }
  function display(k: string): string {
    switch (k) {
      case 'telephoneNumbers':
        return telephoneRows(data.telephoneNumbers).join(', ') || '—';
      case 'officialEmail':
        return row?.portalEmail ?? data.officialEmail ?? '—';
      case 'code':
        return row?.code ?? codePreview.data?.preview ?? 'Generated on save';
      case 'id':
        return row?.id ?? 'Generated on save';
      case 'status':
        return employmentStatus;
      case 'revision':
        return String(row?.revision ?? 1);
      case 'profile':
        return row ? 'Structured employee profile' : 'Saved on submission';
      case 'secrets':
        return row?.masked && Object.keys(row.masked).length
          ? 'Restricted · masked'
          : 'Encrypted when saved';
      case 'photo':
        return photo?.name ?? (row?.photo ? 'Photo uploaded' : '—');
      case 'lastWorkingDate':
        return row?.lastWorkingDate?.slice(0, 10) ?? '—';
      case 'separationType':
        return row?.separationType ?? '—';
      case 'reason':
        return row?.reason ?? '—';
      case 'departmentHead':
        return data.head
          ? 'This employee'
          : (departmentHead?.name ?? 'Unassigned');
      case 'reportingManager':
        return row?.hiddenManager
          ? 'Outside branch scope'
          : (options.managerId?.find((item) => item.id === data.managerId)
              ?.name ?? 'Unassigned');
      case 'bankId':
      case 'bankName':
        return (
          options.bankId?.find((item) => item.id === data.bankId)?.name ??
          row?.bank?.name ??
          '—'
        );
      case 'bankBranchId':
        return (
          options.bankBranchId?.find((item) => item.id === data.bankBranchId)
            ?.name ??
          (data.bankBranchId !== 'none' ? row?.bankBranch?.name : undefined) ??
          '—'
        );
      case 'totalExperience':
        return experienced
          ? (data.experienceYears || '0') +
              ' years, ' +
              (data.experienceMonths || '0') +
              ' months'
          : 'Fresher';
      case 'academicScore':
        return data.academicScoreType === 'Not applicable'
          ? 'Not applicable'
          : data.academicScore
            ? data.academicScore +
              (data.academicScoreType === 'CGPA'
                ? ' / ' + (data.academicScoreScale || '10') + ' CGPA'
                : '%')
            : '—';
      default:
        return (
          options[k]?.find((item) => item.id === data[k])?.name ??
          (employeeField(k, settings).privateField
            ? data[k]
              ? '••••'
              : (row?.masked?.[k] ?? '—')
            : data[k] || '—')
        );
    }
  }
  function field(k: string) {
    const definition = employeeField(k, settings);
    if (k === 'telephoneNumbers')
      return (
        <TelephoneFields
          key={k}
          label={definition.label}
          value={data[k]}
          required={definition.required}
          onChange={(value) => update(k, value)}
        />
      );
    if (['currentAddress', 'permanentAddress'].includes(k))
      return (
        <label key={k} className="sm:col-span-2">
          {definition.label}
          {definition.required ? ' *' : ''}
          <textarea
            className="field mt-1 block w-full"
            rows={3}
            maxLength={500}
            required={definition.required}
            value={data[k] || ''}
            onChange={(event) => update(k, event.target.value)}
          />
        </label>
      );
    if (k === 'photo')
      return (
        <label key={k}>
          {definition.label}
          <input
            className="field mt-1 block w-full"
            type="file"
            accept=".jpg,.jpeg,.png"
            onChange={(e) => picture(e.target.files?.[0])}
          />
          <span className="mt-1 block text-xs text-muted">
            {photo?.name ??
              (row?.photo ? 'Existing photo retained' : 'JPEG or PNG, 2 MiB')}
          </span>
        </label>
      );
    if (k === 'code' || definition.systemManaged)
      return (
        <div key={k}>
          <label>
            {definition.label}
            <input
              className="field mt-1 block w-full"
              value={display(k)}
              readOnly
            />
          </label>
          {k === 'code' && !row && (
            <p className="mt-1 text-xs text-muted">
              Final unique code is assigned when saved.
            </p>
          )}
          {k === 'departmentHead' &&
            can('organization.manage') &&
            data.departmentId && (
              <label className="mt-2 block text-xs">
                <input
                  type="checkbox"
                  checked={!!data.head}
                  onChange={(e) =>
                    update('head', e.target.checked ? 'yes' : '')
                  }
                />{' '}
                Set this employee as department head
              </label>
            )}
        </div>
      );
    if (k === 'totalExperience')
      return (
        <div key={k} className="space-y-2">
          <label>
            Experience type
            <select
              className="field mt-1 block w-full"
              value={data.experienceLevel}
              onChange={(e) => update('experienceLevel', e.target.value)}
            >
              <option>Fresher</option>
              <option>Experienced</option>
            </select>
          </label>
          {experienced && (
            <div className="grid grid-cols-2 gap-2">
              <label>
                Years
                <input
                  className="field mt-1 w-full"
                  type="number"
                  min={0}
                  max={80}
                  step={1}
                  required
                  value={data.experienceYears}
                  onChange={(e) => update('experienceYears', e.target.value)}
                />
              </label>
              <label>
                Months
                <input
                  className="field mt-1 w-full"
                  type="number"
                  min={0}
                  max={11}
                  step={1}
                  required
                  value={data.experienceMonths}
                  onChange={(e) => update('experienceMonths', e.target.value)}
                />
              </label>
            </div>
          )}
        </div>
      );
    if (k === 'bankBranchId') {
      const branches =
        options.bankBranchId?.filter((item) => item.bankId === data.bankId) ??
        [];
      return (
        <label key={k}>
          {definition.label} (optional)
          <select
            className="field mt-1 block w-full"
            disabled={!data.bankId}
            value={data.bankBranchId || 'none'}
            onChange={(e) => update('bankBranchId', e.target.value)}
          >
            <option value="none">Select verified bank branch</option>
            {data.bankBranchId &&
              data.bankBranchId !== 'none' &&
              !branches.some((item) => item.id === data.bankBranchId) && (
                <option value={data.bankBranchId}>
                  {row?.bankBranch?.name || 'Existing branch'}
                </option>
              )}
            {branches.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {item.code}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-muted">
            Selecting a branch fills its IFSC. Entering a matching IFSC selects
            the branch automatically.
          </span>
        </label>
      );
    }
    if (k === 'academicScore')
      return (
        <div key={k} className="space-y-2">
          <label>
            {definition.label} *
            <select
              className="field mt-1 block w-full"
              required
              value={data.academicScoreType || ''}
              onChange={(e) => update('academicScoreType', e.target.value)}
            >
              <option value="">Select score type</option>
              <option>Percentage</option>
              <option>CGPA</option>
              <option>Not applicable</option>
            </select>
          </label>
          {data.academicScoreType &&
            data.academicScoreType !== 'Not applicable' && (
              <div className="grid grid-cols-2 gap-2">
                <label>
                  Score
                  <input
                    className="field mt-1 w-full"
                    type="number"
                    min={0}
                    max={
                      data.academicScoreType === 'CGPA'
                        ? Number(data.academicScoreScale || 10)
                        : 100
                    }
                    step="any"
                    required
                    value={data.academicScore || ''}
                    onChange={(e) => update('academicScore', e.target.value)}
                  />
                </label>
                {data.academicScoreType === 'CGPA' && (
                  <label>
                    CGPA scale
                    <input
                      className="field mt-1 w-full"
                      type="number"
                      min={1}
                      max={100}
                      step="any"
                      required
                      value={data.academicScoreScale || '10'}
                      onChange={(e) =>
                        update('academicScoreScale', e.target.value)
                      }
                    />
                  </label>
                )}
              </div>
            )}
        </div>
      );
    const required =
      definition.required ||
      (formalQualification && ['institution', 'passingYear'].includes(k));
    const items = options[k]?.filter(
      (item) =>
        (k !== 'managerId' || item.id !== row?.id) &&
        (k !== 'stateId' || item.parentId === data.countryId) &&
        (k !== 'cityId' || item.parentId === data.stateId),
    );
    const current =
      k === 'officialEmail' && row?.portalEmail
        ? row.portalEmail
        : data[k] || '';
    const props = {
      className: 'field mt-1 block w-full',
      value: current,
      required: required && !(row?.hiddenManager && k === 'managerId'),
      disabled:
        !!(row?.hiddenManager && k === 'managerId') ||
        (k === 'officialEmail' && !!row?.portalEmail) ||
        (k === 'stateId' && !data.countryId) ||
        (k === 'cityId' && !data.stateId),
      onChange: (e: { target: { value: string } }) => update(k, e.target.value),
    };
    const masterKind = employeeReferenceKinds[k];
    const canAddMaster =
      !!items &&
      !!masterKind &&
      (required || k === 'shiftId' || k === 'bankId' || k === 'countryId') &&
      can(
        masterKind === 'branches' ? 'branches.manage' : 'organization.manage',
      );
    const number = k === 'passingYear' || k === 'probationPeriod';
    const type = dates.includes(k)
      ? 'date'
      : number
        ? 'number'
        : k === 'officialEmail'
          ? 'email'
          : k === 'mobile'
            ? 'tel'
            : 'text';
    return (
      <div key={k}>
        <div className="flex items-end gap-2">
          <label className="min-w-0 flex-1">
            {definition.label}
            {k === 'probationPeriod' ? ' (months)' : ''}
            {required ? ' *' : ''}
            {items ? (
              <select {...props}>
                <option value="">
                  {row?.hiddenManager && k === 'managerId'
                    ? 'Outside branch scope'
                    : 'Select'}
                </option>
                {current && !items.some((item) => item.id === current) && (
                  <option value={current}>
                    {(k === 'categoryId'
                      ? row?.category?.name
                      : k === 'qualificationId'
                        ? row?.qualification?.name
                        : k === 'countryId'
                          ? row?.country?.name
                          : k === 'stateId'
                            ? row?.state?.name
                            : k === 'cityId'
                              ? row?.city?.name
                              : undefined) ?? 'Existing selection'}
                  </option>
                )}
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                {...props}
                maxLength={
                  k === 'firstName' || k === 'lastName'
                    ? 100
                    : k === 'ifsc'
                      ? 11
                      : k === 'accountNumber'
                        ? 34
                        : k === 'postalCode'
                          ? 20
                          : 500
                }
                type={type}
                min={
                  k === 'passingYear'
                    ? 1900
                    : k === 'probationPeriod'
                      ? 0
                      : k === 'confirmationDate'
                        ? data.joiningDate
                        : undefined
                }
                max={
                  k === 'passingYear'
                    ? new Date().getFullYear()
                    : k === 'probationPeriod'
                      ? 120
                      : undefined
                }
                step={number ? 1 : undefined}
                inputMode={
                  k === 'accountNumber' || k === 'mobile'
                    ? 'numeric'
                    : undefined
                }
                pattern={
                  k === 'ifsc'
                    ? '[A-Za-z]{4}0[A-Za-z0-9]{6}'
                    : k === 'accountNumber'
                      ? '[0-9]+'
                      : k === 'mobile'
                        ? '[0-9]{10}'
                        : undefined
                }
                title={
                  k === 'mobile'
                    ? 'Enter exactly 10 digits without country code'
                    : undefined
                }
                autoComplete="off"
                placeholder={
                  row?.masked?.[k] ||
                  (k === 'mobile' ? '10-digit mobile number' : '')
                }
              />
            )}
          </label>
          {canAddMaster && masterKind && (
            <Button
              type="button"
              variant="outline"
              className="h-10 shrink-0 px-3"
              title={'Add ' + referenceLabels[masterKind] + ' to Sub Master'}
              aria-label={'Add ' + referenceLabels[masterKind]}
              onClick={() => setAddingMaster({ field: k, kind: masterKind })}
            >
              <Plus size={16} /> Add
            </Button>
          )}
        </div>
        {k === 'mobile' && (
          <p className="mt-1 text-xs text-muted">
            Enter exactly 10 digits without country code.
          </p>
        )}
        {definition.requirement && (
          <p className="mt-1 text-xs text-muted">{definition.requirement}</p>
        )}
      </div>
    );
  }
  function submit() {
    const form = new FormData();
    const payload: Fields = { ...data, setupComplete: 'yes' };
    if (payload.telephoneNumbers)
      payload.telephoneNumbers = JSON.stringify(
        telephoneRows(payload.telephoneNumbers).filter(
          (number) => number !== '',
        ),
      );
    if (payload.academicScoreType === 'Not applicable') {
      delete payload.academicScore;
      delete payload.academicScoreScale;
    }
    form.set('payload', JSON.stringify(payload));
    if (photo) form.set('file', photo);
    save.mutate(
      {
        path: '/employees' + (row ? '/' + row.id : ''),
        method: row ? 'PUT' : 'POST',
        body: form,
      },
      {
        onSuccess: (r) =>
          router.replace(
            base +
              (base === '/app/masters' ? '?records=1&saved=' : '?id=') +
              encodeURIComponent(r.id) +
              (r.inviteFailed ? '&failed=1' : ''),
          ),
      },
    );
  }
  return (
    <main>
      <PageHeader
        icon="onboarding"
        title={row ? 'Edit employee' : 'Add employee'}
        subtitle="Complete the employee details and save the record."
      >
        <Link
          className={
            link +
            ' inline-flex h-10 items-center justify-center rounded-lg px-3'
          }
          href={back}
        >
          Cancel
        </Link>
        <Button
          type="submit"
          form="employee-master-form"
          disabled={save.isPending}
        >
          {save.isPending ? 'Saving…' : 'Save'}
        </Button>
      </PageHeader>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <form
          id="employee-master-form"
          className="panel min-w-0 [&_input.field]:h-10 [&_select.field]:h-10"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <fieldset disabled={save.isPending} className="space-y-5 text-sm">
            {masterGroups.map((_, i) => {
              const Icon = [
                UserRound,
                BriefcaseBusiness,
                Wallet,
                GraduationCap,
                MapPin,
              ][i];
              const fields = keys(i);
              if (!fields.length) return null;
              return (
                <section
                  key={i}
                  id={'employee-section-' + i}
                  aria-labelledby={'employee-section-title-' + i}
                  className="scroll-mt-28 overflow-hidden rounded-xl border border-border bg-surface/60"
                >
                  <header className="flex items-center gap-3 border-b border-border bg-accent/10 px-4 py-3">
                    <Icon size={20} className="text-accent" />
                    <h2
                      id={'employee-section-title-' + i}
                      className="font-semibold text-base"
                    >
                      {masterSections[i]}
                    </h2>
                  </header>
                  <div className="grid items-start gap-x-4 gap-y-4 p-4 sm:grid-cols-2 2xl:grid-cols-3">
                    {fields.map(field)}
                    {i === 1 && !row?.membership && can('members.invite') && (
                      <div>
                        <label htmlFor="employee-password">
                          Password (optional)
                        </label>
                        <div className="relative mt-1">
                          <input
                            id="employee-password"
                            className="field block w-full !pr-12"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={128}
                            value={data.password || ''}
                            onChange={(e) => update('password', e.target.value)}
                          />
                          <button
                            type="button"
                            aria-label={
                              showPassword ? 'Hide password' : 'Show password'
                            }
                            aria-pressed={showPassword}
                            onClick={() =>
                              setShowPassword((visible) => !visible)
                            }
                            className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3 text-muted hover:text-foreground focus-visible:outline-accent"
                          >
                            {showPassword ? (
                              <EyeOff size={18} />
                            ) : (
                              <Eye size={18} />
                            )}
                          </button>
                        </div>
                        <span className="mt-1 block text-xs text-muted">
                          At least 8 characters. The employee can sign in with
                          their official or personal email and this password
                          once active.
                        </span>
                      </div>
                    )}
                    {i === 2 && privateAccess && (
                      <p className="col-span-full text-xs text-muted">
                        Bank transfer requires bank, account holder, account
                        number and IFSC. Leave masked fields blank to retain
                        existing values.
                      </p>
                    )}
                  </div>
                </section>
              );
            })}
          </fieldset>
          {save.error && (
            <p className="mt-4 text-rose-700" role="alert">
              {message(save.error)}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2 border-t border-border pt-4">
            <Link
              className="inline-flex items-center rounded-lg border border-border px-4 py-2 text-sm"
              href={back}
            >
              Cancel
            </Link>
            <Button disabled={save.isPending} type="submit">
              {save.isPending
                ? 'Saving…'
                : row
                  ? 'Save changes'
                  : 'Create employee'}
            </Button>
          </div>
        </form>
        <EmployeeIdPreview
          employeeId={row?.id}
          hasPhoto={row?.photo}
          photo={photo}
          name={[data.firstName, data.lastName]
            .filter(Boolean)
            .join(' ')
            .trim()}
          code={row?.code ?? codePreview.data?.preview ?? ''}
          designation={
            options.designationId?.find(
              (item) => item.id === data.designationId,
            )?.name ?? ''
          }
        />
      </div>
      {addingMaster && (
        <References
          key={addingMaster.kind}
          kind={addingMaster.kind}
          title={referenceLabels[addingMaster.kind]}
          quickAdd={{
            onClose: () => setAddingMaster(undefined),
            onCreated: (id) => {
              update(addingMaster.field, id);
              setAddingMaster(undefined);
            },
          }}
        />
      )}
    </main>
  );
}
