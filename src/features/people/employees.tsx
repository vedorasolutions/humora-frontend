'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { PageHeader, StatusBadge, useList } from '@/components/ui/workspace';
import { useAccess } from '../workspace/navigation';
import {
  Editor,
  Loading,
  useOrganizationData,
  value,
} from '../organization/shared';
import { Documents } from './documents';
import { Onboarding } from './onboarding';
import { employeeField, formPath, type FormSettings } from './form-fields';
import {
  binary,
  download,
  masterGroups,
  masterSections,
  full,
  initial,
  link,
  useSave,
  type Row,
  type Detail,
  type Item,
} from './shared';
export function Photo({ row, path }: { row: Row; path?: string }) {
  const [src, set] = useState('');
  useEffect(() => {
    if (!row.photo) return;
    let url = '',
      done = false;
    void binary(path ?? '/employees/' + row.id + '/photo')
      .then((blob) => {
        if (!done) {
          url = URL.createObjectURL(blob);
          set(url);
        }
      })
      .catch(() => {});
    return () => {
      done = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [row, path]);
  return (
    <span
      aria-hidden
      className="grid size-9 shrink-0 place-items-center rounded-full bg-accent/10 bg-cover bg-center text-accent"
      style={{ backgroundImage: src ? 'url(' + src + ')' : undefined }}
    >
      {!src && row.firstName[0]}
    </span>
  );
}
export function Employees({
  id,
  create,
  edit,
  failed,
  embedded = false,
}: {
  id?: string;
  create?: string;
  edit?: string;
  failed?: string;
  embedded?: boolean;
}) {
  const can = useAccess();
  if (!can('employees.read')) return <p>Directory access required.</p>;
  if (create && can('employees.manage')) return <Onboarding />;
  return (
    <Directory id={id} edit={!!edit} failed={!!failed} embedded={embedded} />
  );
}
function Directory({
  id,
  edit,
  failed,
  embedded,
}: {
  id?: string;
  edit: boolean;
  failed: boolean;
  embedded: boolean;
}) {
  const base = usePathname();
  const directory = base === '/app/masters' ? base + '?records=1' : base;
  const can = useAccess(),
    query = useOrganizationData<Row[]>('/employees');
  const [status, filter] = useState(''),
    [branch, choose] = useState(''),
    [department, select] = useState(''),
    [sort, order] = useState('Name');
  const all = query.data ?? [];
  const rows = all.filter(
    (r) =>
      (!status || r.status === status) &&
      (!branch || r.branch.name === branch) &&
      (!department || r.department?.name === department),
  );
  const key = (r: Row) =>
    sort === 'Code' ? r.code : sort === 'Newest' ? r.joiningDate : full(r);
  rows.sort(
    (a, b) =>
      key(a).localeCompare(key(b), undefined, { numeric: true }) *
      (sort === 'Newest' ? -1 : 1),
  );
  const list = useList(
    rows,
    (r) =>
      [
        r.code,
        full(r),
        r.designation?.name,
        full(r.manager),
        r.employmentType?.name,
      ].join(' '),
    'Search employees',
  );
  if (query.error || !query.data)
    return <Loading error={query.error} retry={query.refetch} />;
  if (id) {
    const row = all.find((r) => r.id === id);
    return row ? (
      <Profile key={id} row={row} edit={edit} failed={failed} />
    ) : (
      <p>
        Employee unavailable.{' '}
        <Link className={link} href={directory}>
          Return to directory
        </Link>
      </p>
    );
  }
  function selectFilter(
    name: string,
    options: (string | undefined)[],
    v: string,
    set: (s: string) => void,
  ) {
    return (
      <select
        className="field"
        aria-label={name}
        value={v}
        onChange={(e) => set(e.target.value)}
      >
        {name !== 'Sort' && <option value="">{name}</option>}
        {[...new Set(options.filter(Boolean))].map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    );
  }
  const actions = (
    <>
      {can('employees.export') && (
        <Button
          variant="outline"
          onClick={() => download('/employees/export', 'employees.csv')}
        >
          Export all CSV
        </Button>
      )}
      {!embedded && can('employees.manage') && (
        <Link
          className="rounded-lg neon-button px-4 py-2.5 text-sm font-medium"
          href={base + '?create=1'}
        >
          Add employee
        </Link>
      )}
    </>
  );
  return (
    <main>
      {!embedded && (
        <PageHeader
          icon="people"
          title={base === '/app/masters' ? 'Employee Master' : 'Employees'}
          subtitle={rows.length + ' employees in view'}
        >
          {actions}
        </PageHeader>
      )}
      <section className="panel">
        {embedded && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2>
              Employee records{' '}
              <span className="ml-2 text-xs text-muted">
                {rows.length} in view
              </span>
            </h2>
            <div className="flex gap-2">{actions}</div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {list.controls}
          {selectFilter(
            'All branches',
            all.map((r) => r.branch.name),
            branch,
            choose,
          )}
          {selectFilter(
            'All departments',
            all.map((r) => r.department?.name),
            department,
            select,
          )}
          {selectFilter(
            'All statuses',
            all.map((r) => r.status),
            status,
            filter,
          )}
          {selectFilter('Sort', ['Name', 'Code', 'Newest'], sort, order)}
        </div>
        {!rows.length ? (
          <p className="py-8 text-center text-muted">
            No employees in this view.
          </p>
        ) : (
          <div className="workspace-table overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  {[
                    'Employee',
                    'Branch',
                    'Department',
                    'Designation',
                    'Employment type',
                    'Manager',
                    'Joined',
                    'Status',
                    'Actions',
                  ].map((k) => (
                    <th key={k} className="py-3 pr-3">
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {list.rows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 pr-4">
                      <Link
                        href={base + '?id=' + r.id}
                        className="flex items-center gap-2"
                      >
                        <Photo row={r} />
                        <span className={link}>
                          {full(r)}
                          <small className="block text-muted">{r.code}</small>
                        </span>
                      </Link>
                    </td>
                    {[
                      r.branch.name,
                      r.department?.name,
                      r.designation?.name,
                      r.employmentType?.name,
                      full(r.manager),
                      r.joiningDate.slice(0, 10),
                    ].map((v, i) => (
                      <td className="pr-3" key={i}>
                        {v || '—'}
                      </td>
                    ))}
                    <td className="whitespace-nowrap pr-2">
                      <StatusBadge status={r.status.toUpperCase()} />
                    </td>
                    <td>
                      <Link className={link} href={base + '?id=' + r.id}>
                        View
                      </Link>{' '}
                      {can('employees.manage') && (
                        <Link
                          className={link}
                          href={base + '?id=' + r.id + '&edit=1'}
                        >
                          Edit
                        </Link>
                      )}
                      {can('salary.read') && (
                        <Link
                          className={link + ' ml-2 whitespace-nowrap'}
                          href={
                            '/app/salary-setup?section=assignments&employeeId=' +
                            r.id
                          }
                        >
                          Salary Setup
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
function Profile({
  row,
  edit,
  failed,
}: {
  row: Row;
  edit: boolean;
  failed: boolean;
}) {
  const base = usePathname();
  const can = useAccess(),
    router = useRouter(),
    save = useSave();
  const path = '/employees/' + row.id,
    url = base + '?id=' + row.id;
  const q = useOrganizationData<Detail>(path);
  const config = useOrganizationData<FormSettings>(formPath);
  const separationTypes = useOrganizationData<Item[]>(
    '/employees/separation-types',
    can('employees.separate'),
  );
  const [tab, open] = useState('Overview'),
    [action, change] = useState('');
  if (q.error || !q.data) return <Loading error={q.error} retry={q.refetch} />;
  const d = q.data;
  if (edit && can('employees.manage')) return <Onboarding row={d} />;
  const info = initial(d);
  const labels: Record<string, string | undefined> = {
    branchId: row.branch.name,
    departmentId: row.department?.name,
    designationId: row.designation?.name,
    employmentTypeId: row.employmentType?.name,
    managerId: d.hiddenManager ? 'Outside branch scope' : full(row.manager),
    gradeId: d.grade?.name,
    shiftId: d.shift?.name,
    bankId: d.bank?.name,
    bankName: d.bank?.name,
    bankBranchId: d.bankBranch?.name,
    categoryId: d.category?.name,
    qualificationId: d.qualification?.name,
    reportingManager: d.hiddenManager
      ? 'Outside branch scope'
      : full(row.manager),
    departmentHead: full(d.departmentHead),
    id: row.id,
    revision: String(d.revision),
    status: row.status,
    lastWorkingDate: d.lastWorkingDate?.slice(0, 10),
    separationType: d.separationType,
    reason: d.reason,
    photo: row.photo ? 'Uploaded' : 'Not uploaded',
    profile: 'Structured employee profile',
    secrets:
      d.masked && Object.keys(d.masked).length ? 'Restricted · masked' : '—',
    officialEmail: d.portalEmail || info.officialEmail,
    totalExperience:
      info.experienceLevel === 'Experienced'
        ? (info.experienceYears || '0') +
          ' years, ' +
          (info.experienceMonths || '0') +
          ' months'
        : info.experienceLevel === 'Fresher'
          ? 'Fresher'
          : '—',
    academicScore:
      info.academicScoreType === 'Not applicable'
        ? 'Not applicable'
        : info.academicScore
          ? info.academicScore +
            (info.academicScoreType === 'CGPA'
              ? ' / ' + (info.academicScoreScale || '10') + ' CGPA'
              : '%')
          : '—',
  };
  const choices: Record<string, string[]> = {
    Active: ['Notice Period', 'Inactive', 'Separated'],
    Upcoming: ['Active', 'Inactive'],
    Inactive: ['Active'],
    'Notice Period': ['Active', 'Separated'],
  };
  const tabs = [
    'Overview',
    ...masterSections.slice(0, 4),
    'Documents',
    'Employment history',
    ...(can('salary.read') || can('attendance.read') || can('leave.manage')
      ? ['Assignments']
      : []),
  ];
  const group = masterSections.indexOf(tab);
  const eligible = ['Active', 'Notice Period'].includes(row.status);
  return (
    <main>
      <PageHeader
        icon="people"
        title={full(row)}
        subtitle={row.code + ' · ' + row.branch.name}
      >
        <Link
          className={link}
          href={base === '/app/masters' ? base + '?records=1' : base}
        >
          All employees
        </Link>
      </PageHeader>
      <section className="panel mb-4 flex flex-wrap items-center gap-3">
        <Photo row={row} />
        <StatusBadge status={row.status.toUpperCase()} />
        <span className="mr-auto text-sm">
          {row.designation?.name} {row.department?.name}
        </span>
        {can('employees.manage') && (
          <Link className={link} href={url + '&edit=1'}>
            Edit profile
          </Link>
        )}
        {can('salary.read') && (
          <Link
            className="rounded-lg border border-border px-3 py-2 text-sm text-accent hover:bg-surface-raised"
            href={'/app/salary-setup?section=assignments&employeeId=' + row.id}
          >
            Salary Setup
          </Link>
        )}

        {can('employees.lifecycle') &&
          (choices[row.status] ?? [])
            .filter((k) => k !== 'Separated' || can('employees.separate'))
            .map((k) => (
              <Button
                key={k}
                variant="outline"
                onClick={() => {
                  save.reset();
                  change(k);
                }}
              >
                {k === 'Active' && row.status === 'Notice Period'
                  ? 'Withdraw notice'
                  : k === 'Notice Period'
                    ? 'Start notice'
                    : 'Set ' + k}
              </Button>
            ))}
      </section>
      <nav className="workspace-tabs mb-4">
        {tabs
          .filter(
            (t) =>
              (t !== masterSections[2] || can('employees.private')) &&
              (t !== 'Documents' || can('documents.read')),
          )
          .map((t) => (
            <button
              className="workspace-tab"
              aria-pressed={tab === t}
              key={t}
              onClick={() => open(t)}
            >
              {t}
            </button>
          ))}
      </nav>
      {tab === 'Documents' ? (
        <Documents employeeId={row.id} />
      ) : (
        <section className="panel space-y-4 text-sm">
          <h2>{tab}</h2>
          {tab === 'Overview' && (
            <>
              <p>
                Reports to {labels.managerId}{' '}
                {d.headsDepartmentId ? ' · Department head' : ''}
              </p>
              <p>
                Joined {row.joiningDate.slice(0, 10)} ·{' '}
                {row.employmentType?.name || 'Employment type unspecified'}
              </p>
              <p>
                Portal access · {d.membership?.status || 'No invitation'}{' '}
                {d.portalEmail}
              </p>
              {failed && (
                <p role="alert" className="text-amber-700 dark:text-amber-300">
                  Employee saved. The invitation failed. Check email and retry.
                </p>
              )}
              {eligible &&
                can('members.invite') &&
                can('employees.manage') &&
                (!d.membership || d.membership.status === 'INVITED') && (
                  <Button
                    disabled={save.isPending}
                    onClick={() =>
                      save.mutate(
                        { path: path + '/invite', body: {} },
                        { onSuccess: () => router.replace(url) },
                      )
                    }
                  >
                    {d.membership ? 'Resend invitation' : 'Invite to portal'}
                  </Button>
                )}
            </>
          )}
          {group >= 0 && (
            <dl className="grid gap-4 sm:grid-cols-3">
              {masterGroups[group]
                .filter((k) => {
                  const field = employeeField(k, config.data);
                  return (
                    field.visible &&
                    (!field.privateField || can('employees.private')) &&
                    (k !== 'reason' || can('employees.separate')) &&
                    (k !== 'previousEmployer' ||
                      info.experienceLevel === 'Experienced') &&
                    (![
                      'institution',
                      'course',
                      'specialization',
                      'passingYear',
                      'academicScore',
                    ].includes(k) ||
                      d.qualification?.code !== 'NONE')
                  );
                })
                .map((k) => (
                  <div key={k}>
                    <dt className="text-muted">
                      {employeeField(k, config.data).label}
                    </dt>
                    <dd className="whitespace-pre-line break-words">
                      {labels[k] || d.masked?.[k] || info[k] || '—'}
                    </dd>
                  </div>
                ))}
            </dl>
          )}
          {tab === 'Assignments' && <EmployeeAssignments employeeId={row.id} />}
          {tab === 'Employment history' && (
            <>
              {d.lastWorkingDate && (
                <p>
                  Last working date · {d.lastWorkingDate.slice(0, 10)}{' '}
                  {d.separationType} {d.reason}
                </p>
              )}
              {d.events.map((e, i) => (
                <p key={i} className="break-words">
                  <span className="mr-3 text-muted">
                    {new Date(e.createdAt).toLocaleString()}
                  </span>
                  {e.summary}
                </p>
              ))}
            </>
          )}
        </section>
      )}
      {action && (
        <Editor
          title={'Change status to ' + action}
          pending={save.isPending}
          error={save.error}
          onClose={() => change('')}
          onSave={(f) =>
            save.mutate(
              {
                path: path + '/status',
                body: {
                  status: action,
                  lastWorkingDate: value(f, 'lastWorkingDate'),
                  reason: value(f, 'reason'),
                  separationType: value(f, 'separationType'),
                },
              },
              { onSuccess: () => change('') },
            )
          }
        >
          <p className="col-span-full">
            {full(row)} · {row.status} → {action}
          </p>
          {['Separated', 'Notice Period'].includes(action) && (
            <label>
              Last working date
              <input
                name="lastWorkingDate"
                type="date"
                required
                defaultValue={d.lastWorkingDate?.slice(0, 10)}
                className="field"
              />
            </label>
          )}
          {action === 'Separated' && (
            <>
              <label>
                Separation type
                <select
                  name="separationType"
                  required
                  className="field"
                  defaultValue=""
                >
                  <option value="">Select separation type</option>
                  {separationTypes.data?.map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Restricted reason
                <textarea name="reason" className="field" />
              </label>
            </>
          )}
          {['Separated', 'Inactive'].includes(action) && (
            <p className="col-span-full text-amber-700 dark:text-amber-300">
              This revokes linked portal access immediately.
            </p>
          )}
        </Editor>
      )}
    </main>
  );
}

function EmployeeAssignments({ employeeId }: { employeeId: string }) {
  const query = useOrganizationData<
    { title: string; detail: string; href: string }[]
  >('/workspace/employees/' + employeeId + '/assignments');
  if (!query.data || query.error)
    return <Loading error={query.error} retry={query.refetch} />;
  return (
    <div className="space-y-3">
      {query.data.length === 0 && <p>No assignment access available.</p>}
      {query.data.map((item) => (
        <div key={item.title} className="border-b pb-3 space-y-1">
          <h3>{item.title}</h3>
          <p>{item.detail}</p>
          <Link className={link} href={item.href}>
            Open {item.title.toLowerCase()} assignment
          </Link>
        </div>
      ))}
    </div>
  );
}
