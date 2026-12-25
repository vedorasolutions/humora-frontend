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

const labels = {
  branches: 'branch',
  departments: 'department',
  designations: 'designation',
  grades: 'grade',
  'employment-types': 'employment type',
  banks: 'bank',
  shifts: 'shift',
};
export type ReferenceKind = keyof typeof labels;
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
}
function status(row: Reference) {
  return row.status ?? (row.active ? 'ACTIVE' : 'INACTIVE');
}

function Head({ department }: { department: Reference }) {
  const query = useOrganizationData<Row[]>('/employees');
  const change = useOrganizationChange();
  const [open, set] = useState(false);
  const current = query.data?.find(
    (r) => r.headsDepartmentId === department.id,
  );
  return (
    <>
      <Button
        variant="outline"
        onClick={() => {
          change.reset();
          set(true);
        }}
      >
        Head · {full(current)}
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
}: {
  kind: ReferenceKind;
  title: string;
}) {
  const branch = kind === 'branches';
  const can = useAccess();
  const heads =
    kind === 'departments' &&
    can('employees.read') &&
    can('employees.manage') &&
    (can('members.read_all') || can('branches.manage'));
  const shift = kind === 'shifts';
  const optional = kind === 'banks' || kind === 'employment-types';
  const hasDescription = !branch && kind !== 'banks';
  const path = branch ? '/tenant-admin/branches' : '/organization/' + kind;
  const query = useOrganizationData<Reference[]>(branch ? branchList : path);
  const change = useOrganizationChange();
  const [editor, setEditor] = useState<Reference | null | undefined>();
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
    };
  }
  function save(form: FormData) {
    const body = fields(
      {
        name: value(form, 'name'),
        code: value(form, 'code').toUpperCase() || null,
        address: value(form, 'address') || null,
        description: value(form, 'description') || null,
        startTime: value(form, 'startTime'),
        endTime: value(form, 'endTime'),
      },
      editor ? status(editor) === 'ACTIVE' : form.has('active'),
    );
    change.mutate(
      {
        method: editor ? 'PUT' : 'POST',
        path: editor ? path + '/' + editor.id : path,
        body,
      },
      { onSuccess: () => setEditor(undefined) },
    );
  }
  if (!query.data || query.error)
    return <Loading error={query.error} retry={query.refetch} />;
  return (
    <section className="panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>
          {title}{' '}
          <span className="ml-1 text-xs text-muted">{query.data.length}</span>
        </h2>
        <Button disabled={change.isPending} onClick={() => open(null)}>
          Add {label}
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
                <th className="py-3">Name</th>
                <th>Code</th>
                {shift && <th>Local time</th>}
                {(branch || hasDescription) && (
                  <th>{branch ? 'Address' : 'Description'}</th>
                )}
                <th>Status</th>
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
                    <td className="max-w-32 text-muted">{row.code || '—'}</td>
                    {shift && (
                      <td className="whitespace-nowrap">
                        {row.startTime} – {row.endTime}
                        {row.endTime &&
                          row.startTime &&
                          row.endTime < row.startTime && (
                            <span className="block text-xs text-accent">
                              Next day
                            </span>
                          )}
                      </td>
                    )}
                    {(branch || hasDescription) && (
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
                        {heads && <Head department={row} />}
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
      {editor !== undefined && (
        <Editor
          readOnly={view}
          title={(view ? 'View ' : editor ? 'Edit ' : 'Add ') + label}
          onClose={() => setEditor(undefined)}
          onSave={save}
          pending={change.isPending}
          error={change.error}
        >
          <label>
            Name
            <input
              name="name"
              className="field"
              maxLength={160}
              defaultValue={editor?.name}
              required
            />
          </label>
          <label>
            Code{optional ? ' (optional)' : ''}
            <input
              className="field uppercase"
              name="code"
              required={!optional}
              maxLength={64}
              defaultValue={editor?.code ?? ''}
              pattern="[A-Za-z0-9][A-Za-z0-9_\-]*"
              title="Letters, numbers, underscores and hyphens"
            />
          </label>
          {shift && (
            <>
              <label>
                Start time
                <input
                  type="time"
                  className="field"
                  name="startTime"
                  required
                  defaultValue={editor?.startTime}
                />
              </label>
              <label>
                End time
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
          {branch && (
            <label className="sm:col-span-2">
              Address
              <textarea
                className="field"
                name="address"
                maxLength={500}
                defaultValue={editor?.address ?? ''}
              />
            </label>
          )}
          {hasDescription && (
            <label className="sm:col-span-2">
              Description
              <textarea
                className="field"
                name="description"
                maxLength={500}
                defaultValue={editor?.description ?? ''}
              />
            </label>
          )}
          {view && editor && (
            <p>
              Status <StatusBadge status={status(editor)} />
            </p>
          )}
          {!editor && (
            <label>
              <input type="checkbox" name="active" defaultChecked /> Active
            </label>
          )}
        </Editor>
      )}
    </section>
  );
}
