import { Loader } from '@/components/ui/loader';
import { useState } from 'react';
import { useAccess } from '../workspace/navigation';
import { full, type Row } from '../people/shared';
import { Button } from '@/components/ui/button';
import { ConfirmButton, StatusBadge, useList } from '@/components/ui/workspace';
import {
  branchList,
  Editor,
  Loading,
  useOrganizationChange,
  useOrganizationData,
  value,
} from './shared';

import type { FormSettings } from '../people/form-fields';
import {
  referenceLabels as labels,
  referenceField,
  referenceFormPath,
  type ReferenceKind,
} from './reference-fields';
export type { ReferenceKind } from './reference-fields';
export interface Branch {
  id: string;
  code: string;
  name: string;
  address: string | null;
  status: 'ACTIVE' | 'INACTIVE';
}
interface Reference {
  id: string;
  name: string;
  code: string | null;
  active?: boolean;
  status?: Branch['status'];
  address?: string | null;
  description?: string | null;
  startTime?: string;
  endTime?: string;
  bankId?: string;
  parentId?: string;
}
function status(row: Reference) {
  return row.status ?? (row.active ? 'ACTIVE' : 'INACTIVE');
}

function Head({
  department,
  readOnly = false,
}: {
  department: Reference;
  readOnly?: boolean;
}) {
  const query = useOrganizationData<Row[]>('/employees');
  const change = useOrganizationChange();
  const [open, set] = useState(false);
  const current = query.data?.find(
    (r) => r.headsDepartmentId === department.id,
  );
  if (query.error) return <span className="text-muted">Unavailable</span>;
  if (!query.data) return <Loader label="Loading" inline />;
  if (readOnly) return <span>{current ? full(current) : 'Unassigned'}</span>;
  return (
    <>
      <Button
        variant="outline"
        onClick={() => {
          change.reset();
          set(true);
        }}
      >
        {current ? full(current) : 'Assign head'}
      </Button>
      {open && (
        <Editor
          title={department.name + ' department head'}
          pending={change.isPending || !query.data}
          error={change.error || query.error}
          onClose={() => set(false)}
          onSave={(form) =>
            change.mutate(
              {
                path: '/employees/departments/' + department.id + '/head',
                method: 'PUT',
                body: { employeeId: value(form, 'head') },
              },
              { onSuccess: () => set(false) },
            )
          }
        >
          <label className="col-span-full">
            Employee
            <select
              name="head"
              className="field"
              defaultValue={current?.id || ''}
            >
              <option value="">Unassigned</option>
              {query.data
                ?.filter(
                  (r) =>
                    r.department?.id === department.id &&
                    ['Active', 'Notice Period'].includes(r.status),
                )
                .map((r) => (
                  <option value={r.id} key={r.id}>
                    {r.code} · {full(r)}
                  </option>
                ))}
            </select>
          </label>
        </Editor>
      )}
    </>
  );
}

export function References({
  kind,
  title,
  quickAdd,
}: {
  kind: ReferenceKind;
  title: string;
  quickAdd?: {
    onClose: () => void;
    onCreated: (id: string) => void;
  };
}) {
  const branch = kind === 'branches';
  const bankBranch = kind === 'bank-branches';
  const parentKind =
    kind === 'states' ? 'countries' : kind === 'cities' ? 'states' : undefined;
  const parents = useOrganizationData<Reference[]>(
    '/organization/employee-lookups/' + (parentKind ?? 'countries'),
    !!parentKind,
  );
  const banks = useOrganizationData<Reference[]>(
    '/organization/banks',
    bankBranch,
  );
  const configuration = useOrganizationData<FormSettings>(
    referenceFormPath(kind),
  );
  const field = (key: string) => referenceField(kind, key, configuration.data);
  const can = useAccess();
  const heads =
    kind === 'departments' &&
    can('employees.read') &&
    can('employees.manage') &&
    (can('members.read_all') || can('branches.manage')) &&
    field('head').visible;
  const shift = kind === 'shifts';
  const hasDescription = !branch && kind !== 'banks';
  const showDescription = hasDescription && field('description').visible;
  const showAddress = branch && field('address').visible;
  const showCode = field('code').visible;
  const path = branch
    ? '/tenant-admin/branches'
    : '/organization/' +
      ([
        'employee-categories',
        'qualifications',
        'separation-types',
        'bank-branches',
        'countries',
        'states',
        'cities',
      ].includes(kind)
        ? 'employee-lookups/'
        : '') +
      kind;
  const query = useOrganizationData<Reference[]>(
    branch ? branchList : path,
    !quickAdd,
  );
  const change = useOrganizationChange<{ id: string }>();
  const [editor, setEditor] = useState<Reference | null | undefined>(
    quickAdd ? null : undefined,
  );
  const [filter, setFilter] = useState('');
  const rows = (query.data ?? []).filter(
    (row) => !filter || status(row) === filter,
  );
  const list = useList(
    rows,
    (r) =>
      [r.name, r.code, r.description, r.address, r.startTime, r.endTime].join(
        ' ',
      ),
    'Search ' + title.toLowerCase(),
  );
  const label = labels[kind];
  const fieldLabel = label.charAt(0).toUpperCase() + label.slice(1);
  const nameLabel = field('name').label;
  const codeLabel = field('code').label;
  const [view, setView] = useState(false);
  function open(row: Reference | null, readOnly = false) {
    setView(readOnly);
    change.reset();
    setEditor(row);
  }
  function fields(row: Partial<Reference>, active: boolean) {
    const common = { name: row.name, code: row.code };
    if (branch)
      return {
        ...common,
        address: row.address,
        status: active ? 'ACTIVE' : 'INACTIVE',
      };
    return {
      ...common,
      active,
      ...(hasDescription ? { description: row.description } : {}),
      ...(shift ? { startTime: row.startTime, endTime: row.endTime } : {}),
      ...(bankBranch ? { bankId: row.bankId } : {}),
      ...(parentKind ? { parentId: row.parentId } : {}),
    };
  }
  function save(form: FormData) {
    const body = fields(
      {
        name: value(form, 'name'),
        code: showCode
          ? value(form, 'code').toUpperCase() || null
          : (editor?.code ?? null),
        address: showAddress
          ? value(form, 'address') || null
          : (editor?.address ?? null),
        description: showDescription
          ? value(form, 'description') || null
          : (editor?.description ?? null),
        bankId: value(form, 'bankId'),
        parentId: value(form, 'parentId'),
        startTime: value(form, 'startTime'),
        endTime: value(form, 'endTime'),
      },
      !!quickAdd || value(form, 'status') === 'ACTIVE',
    );
    change.mutate(
      {
        method: editor ? 'PUT' : 'POST',
        path: editor ? path + '/' + editor.id : path,
        body,
      },
      {
        onSuccess: (record) => {
          if (quickAdd) quickAdd.onCreated(record.id);
          else setEditor(undefined);
        },
      },
    );
  }
  const closeEditor = () => {
    if (quickAdd) quickAdd.onClose();
    else setEditor(undefined);
  };
  if (quickAdd && (!configuration.data || configuration.error)) {
    return (
      <Editor
        title={'Add ' + fieldLabel}
        hideSave
        pending={false}
        error={configuration.error}
        onClose={closeEditor}
        onSave={() => {}}
      >
        {configuration.error ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => configuration.refetch()}
          >
            Retry loading master fields
          </Button>
        ) : (
          <Loader label="Loading master fields" />
        )}
      </Editor>
    );
  }
  if (!configuration.data || configuration.error)
    return (
      <Loading error={configuration.error} retry={configuration.refetch} />
    );
  if (!quickAdd && (!query.data || query.error))
    return <Loading error={query.error} retry={query.refetch} />;
  if (parentKind && (!parents.data || parents.error))
    return <Loading error={parents.error} retry={parents.refetch} />;
  if (bankBranch && (!banks.data || banks.error))
    return <Loading error={banks.error} retry={banks.refetch} />;
  const editorDialog = editor !== undefined && (
    <Editor
      readOnly={view}
      title={(view ? 'View ' : editor ? 'Edit ' : 'Add ') + fieldLabel}
      onClose={closeEditor}
      onSave={save}
      pending={change.isPending}
      error={change.error}
    >
      <label>
        {nameLabel}
        <input
          name="name"
          className="field"
          maxLength={160}
          defaultValue={editor?.name}
          required
        />
      </label>
      {showCode && (
        <label>
          {codeLabel}
          {field('code').required ? '' : ' (optional)'}
          <input
            className="field uppercase"
            name="code"
            required={field('code').required}
            maxLength={bankBranch ? 11 : 64}
            defaultValue={editor?.code ?? ''}
            pattern={
              bankBranch
                ? '[A-Za-z]{4}0[A-Za-z0-9]{6}'
                : '[A-Za-z0-9][A-Za-z0-9_\\-]*'
            }
            title="Letters, numbers, underscores and hyphens"
          />
        </label>
      )}
      {parentKind && (
        <label>
          {field('parentId').label}
          <select
            name="parentId"
            required
            className="field"
            defaultValue={editor?.parentId ?? ''}
          >
            <option value="">
              Select {field('parentId').label.toLowerCase()}
            </option>
            {parents.data
              ?.filter(
                (parent) => parent.active || parent.id === editor?.parentId,
              )
              .map((parent) => (
                <option value={parent.id} key={parent.id}>
                  {parent.name}
                </option>
              ))}
          </select>
        </label>
      )}
      {bankBranch && (
        <label>
          {field('bankId').label}
          <select
            name="bankId"
            className="field"
            required
            defaultValue={editor?.bankId ?? ''}
          >
            <option value="">Select bank</option>
            {banks.data
              ?.filter((bank) => bank.active || bank.id === editor?.bankId)
              .map((bank) => (
                <option key={bank.id} value={bank.id}>
                  {bank.name}
                </option>
              ))}
          </select>
        </label>
      )}
      {shift && (
        <>
          <label>
            {field('startTime').label}
            <input
              type="time"
              className="field"
              name="startTime"
              required
              defaultValue={editor?.startTime}
            />
          </label>
          <label>
            {field('endTime').label}
            <input
              type="time"
              className="field"
              name="endTime"
              required
              defaultValue={editor?.endTime}
            />
          </label>
          <p className="text-xs text-muted sm:col-span-2">
            An earlier end time means the shift ends the next day.
          </p>
        </>
      )}
      {showAddress && (
        <label className="sm:col-span-2">
          {field('address').label}
          <textarea
            className="field"
            name="address"
            required={field('address').required}
            maxLength={500}
            defaultValue={editor?.address ?? ''}
          />
        </label>
      )}
      {showDescription && (
        <label className="sm:col-span-2">
          {field('description').label}
          <textarea
            className="field"
            name="description"
            required={field('description').required}
            maxLength={500}
            defaultValue={editor?.description ?? ''}
          />
        </label>
      )}
      {heads && editor && view && (
        <div className="sm:col-span-2">
          <p className="mb-1.5">{field('head').label}</p>
          <Head department={editor} readOnly />
        </div>
      )}
      {heads && !editor && (
        <p className="text-xs text-muted sm:col-span-2">
          A department head can be assigned after the department is created and
          employees are assigned to it.
        </p>
      )}
      {!quickAdd && (
        <label>
          {field('status').label}
          <select
            className="field"
            name="status"
            defaultValue={editor ? status(editor) : 'ACTIVE'}
          >
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </label>
      )}
    </Editor>
  );
  if (quickAdd) return editorDialog;
  return (
    <section className="panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>
          {title}{' '}
          <span className="ml-1 text-xs text-muted">
            {query.data?.length ?? 0}
          </span>
        </h2>
        <Button disabled={change.isPending} onClick={() => open(null)}>
          Add {fieldLabel}
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-x-3">
        {list.controls}
        <select
          aria-label="Filter by status"
          className="field"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>
      {!rows.length ? (
        <p className="py-8 text-center text-sm text-muted">
          {filter
            ? 'No records with this status.'
            : 'No ' + title.toLowerCase() + ' yet.'}
        </p>
      ) : (
        <div className="workspace-table overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th className="py-3">{nameLabel}</th>
                {showCode && <th>{codeLabel}</th>}
                {bankBranch && <th>{field('bankId').label}</th>}
                {parentKind && <th>{field('parentId').label}</th>}
                {shift && (
                  <>
                    <th>{field('startTime').label}</th>
                    <th>{field('endTime').label}</th>
                  </>
                )}
                {heads && <th>{field('head').label}</th>}
                {(showAddress || showDescription) && (
                  <th>{field(branch ? 'address' : 'description').label}</th>
                )}
                <th>{field('status').label}</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.rows.map((row) => {
                const active = status(row) === 'ACTIVE';
                const action = active ? 'Deactivate' : 'Activate';
                const url = path + '/' + row.id;
                return (
                  <tr key={row.id}>
                    <td className="max-w-52 py-3 font-medium">
                      <button
                        className="text-left text-accent hover:underline"
                        title="View details"
                        onClick={() => open(row, true)}
                      >
                        {row.name}
                      </button>
                    </td>
                    {showCode && (
                      <td className="max-w-32 text-muted">{row.code || '—'}</td>
                    )}
                    {parentKind && (
                      <td>
                        {parents.data?.find(
                          (parent) => parent.id === row.parentId,
                        )?.name ?? '—'}
                      </td>
                    )}
                    {bankBranch && (
                      <td>
                        {banks.data?.find((bank) => bank.id === row.bankId)
                          ?.name ?? '—'}
                      </td>
                    )}
                    {shift && (
                      <>
                        <td className="whitespace-nowrap">{row.startTime}</td>
                        <td className="whitespace-nowrap">
                          {row.endTime}
                          {row.endTime &&
                            row.startTime &&
                            row.endTime < row.startTime && (
                              <span className="block text-xs text-accent">
                                Next day
                              </span>
                            )}
                        </td>
                      </>
                    )}
                    {heads && (
                      <td>
                        <Head department={row} />
                      </td>
                    )}
                    {(showAddress || showDescription) && (
                      <td className="max-w-60 whitespace-pre-line text-muted">
                        {row.address || row.description || '—'}
                      </td>
                    )}
                    <td>
                      <StatusBadge status={status(row)} />
                    </td>
                    <td className="py-2">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          disabled={change.isPending}
                          onClick={() => open(row)}
                        >
                          Edit
                        </Button>
                        <ConfirmButton
                          label={action}
                          message={action + ' ' + row.name + '?'}
                          disabled={change.isPending}
                          onConfirm={() =>
                            change.mutate({
                              method: 'PUT',
                              path: url,
                              body: fields(row, !active),
                            })
                          }
                        />
                        <ConfirmButton
                          label="Delete"
                          message={'Permanently delete ' + row.name + '?'}
                          disabled={change.isPending}
                          onConfirm={() =>
                            change.mutate({ method: 'DELETE', path: url })
                          }
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {editorDialog}
    </section>
  );
}
