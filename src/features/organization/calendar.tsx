import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmButton, useList } from '@/components/ui/workspace';
import {
  branchList,
  Editor,
  Loading,
  useOrganizationChange,
  useOrganizationData,
  value,
} from './shared';
import type { Branch } from './references';

interface Holiday {
  id: string;
  name: string;
  date: string;
  description: string | null;
  allBranches: boolean;
  branches: { branchId: string }[];
}
interface WeeklyOff {
  id: string;
  branchId: string | null;
  days: number[];
}
const weekdays = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];
function HolidayFields({
  row,
  branches,
}: {
  row: Holiday | null;
  branches: Branch[];
}) {
  const [all, setAll] = useState(row?.allBranches ?? true);
  return (
    <>
      <label>
        Holiday name
        <input
          className="field"
          name="name"
          defaultValue={row?.name}
          required
          maxLength={160}
        />
      </label>
      <label>
        Date
        <input
          type="date"
          className="field"
          name="date"
          min="1000-01-01"
          max="9999-12-31"
          defaultValue={row?.date.slice(0, 10)}
          required
        />
      </label>
      <label className="sm:col-span-2">
        Description
        <textarea
          className="field"
          name="description"
          maxLength={500}
          defaultValue={row?.description ?? ''}
        />
      </label>
      <label className="sm:col-span-2">
        Applies to
        <select
          name="scope"
          value={all ? 'all' : 'selected'}
          onChange={(e) => setAll(e.target.value === 'all')}
          className="field"
        >
          <option value="all">All branches</option>
          <option value="selected">Selected branches</option>
        </select>
      </label>
      {!all && (
        <fieldset className="max-h-48 space-y-2 overflow-y-auto sm:col-span-2">
          <legend className="text-muted">Select active branches</legend>
          {branches.map((b) => (
            <label className="block" key={b.id}>
              <input
                type="checkbox"
                name="branchIds"
                value={b.id}
                defaultChecked={row?.branches.some((a) => a.branchId === b.id)}
              />{' '}
              {b.name}
            </label>
          ))}
          {!branches.length && <p>No active branches available.</p>}
        </fieldset>
      )}
    </>
  );
}

function WeeklyFields({
  row,
  branches,
}: {
  row: WeeklyOff | null;
  branches: Branch[];
}) {
  return (
    <>
      <label className="sm:col-span-2">
        Applies to
        <select
          className="field"
          name="branchId"
          defaultValue={row?.branchId ?? ''}
        >
          <option value="">Company default</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="grid grid-cols-2 gap-2 sm:col-span-2">
        <legend className="mb-2 text-muted">Choose one to six days off</legend>
        {weekdays.map((day, i) => (
          <label
            key={day}
            className="rounded-lg border border-border p-2 has-checked:border-accent has-checked:bg-accent/10"
          >
            <input
              type="checkbox"
              name="days"
              value={i + 1}
              defaultChecked={row?.days.includes(i + 1)}
            />{' '}
            {day}
          </label>
        ))}
      </fieldset>
    </>
  );
}

export function CalendarSettings({
  kind,
}: {
  kind: 'holidays' | 'weekly-offs';
}) {
  const holiday = kind === 'holidays';
  const [year, setYear] = useState(new Date().getFullYear());
  const [filter, setFilter] = useState('');
  const [editor, setEditor] = useState<
    Holiday | WeeklyOff | null | undefined
  >();
  const path = '/organization/' + kind;
  const branches = useOrganizationData<Branch[]>(branchList);
  const query = useOrganizationData<(Holiday | WeeklyOff)[]>(
    path + (holiday ? '?year=' + year : ''),
  );
  const change = useOrganizationChange();
  const available = (branches.data ?? []).filter((b) => b.status === 'ACTIVE');
  function branchName(id: string) {
    return available.find((b) => b.id === id)?.name ?? 'Unavailable branch';
  }
  const rows = (query.data ?? [])
    .map((row) => {
      if ('date' in row)
        return {
          row,
          name: row.name,
          details: row.date.slice(0, 10),
          scope: row.allBranches
            ? 'All branches'
            : row.branches.map((a) => branchName(a.branchId)).join(', '),
          ids: row.branches.map((a) => a.branchId),
        };
      return {
        row,
        name: row.branchId ? branchName(row.branchId) : 'Company default',
        details: row.days.map((day) => weekdays[day - 1]).join(', '),
        scope: row.branchId ? 'Override' : 'Default',
        ids: row.branchId ? [row.branchId] : [],
      };
    })
    .filter((r) => !filter || !r.ids.length || r.ids.includes(filter));
  const list = useList(
    rows,
    (r) => [r.name, r.scope, r.details].join(' '),
    holiday ? 'Search holidays' : 'Search branches or days',
  );
  const label = holiday ? 'holiday' : 'weekly off';
  const [view, setView] = useState(false);
  function open(row: Holiday | WeeklyOff | null, readOnly = false) {
    setView(readOnly);
    change.reset();
    setEditor(row);
  }
  function save(form: FormData) {
    const date = value(form, 'date');
    const body = holiday
      ? {
          name: value(form, 'name'),
          date,
          description: value(form, 'description') || null,
          allBranches: value(form, 'scope') === 'all',
          branchIds: form.getAll('branchIds'),
        }
      : {
          branchId: value(form, 'branchId') || null,
          days: form.getAll('days').map(Number),
        };
    change.mutate(
      {
        path: editor ? path + '/' + editor.id : path,
        method: editor ? 'PUT' : 'POST',
        body,
      },
      {
        onSuccess: () => {
          if (holiday) setYear(Number(date.slice(0, 4)));
          setFilter('');
          setEditor(undefined);
        },
      },
    );
  }
  if (!branches.data || branches.error)
    return <Loading error={branches.error} retry={branches.refetch} />;
  return (
    <section className="panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>{holiday ? 'Holidays' : 'Weekly Offs'}</h2>
        <Button disabled={change.isPending} onClick={() => open(null)}>
          Add {label}
        </Button>
      </div>
      <p className="mt-2 text-sm text-muted">
        {holiday
          ? 'A branch can have one holiday on a given date.'
          : 'A branch override replaces the company default. Changes apply immediately.'}
      </p>
      <div className="my-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        {holiday && (
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              aria-label="Previous year"
              disabled={year <= 1000}
              onClick={() => setYear(year - 1)}
            >
              ‹
            </Button>
            <strong>{year}</strong>
            <Button
              variant="outline"
              aria-label="Next year"
              disabled={year >= 9999}
              onClick={() => setYear(year + 1)}
            >
              ›
            </Button>
          </div>
        )}
        <select
          className="field max-w-full"
          aria-label="Filter by branch"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">All branches</option>
          {available.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        {list.controls}
      </div>
      {query.error || !query.data ? (
        <Loading error={query.error} retry={query.refetch} />
      ) : !rows.length ? (
        <p className="py-6 text-center text-sm text-muted">
          No {holiday ? 'holidays for ' + year : 'weekly offs configured'}.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {list.rows.map(({ row, name, scope, details }) => (
            <li
              key={row.id}
              className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm"
            >
              <div className="min-w-0 flex-1 basis-48">
                <h3 className="font-medium">
                  <button
                    className="text-left text-accent hover:underline"
                    title="View details"
                    onClick={() => open(row, true)}
                  >
                    {name}
                  </button>
                </h3>
                <p className="mt-1 text-muted">{scope}</p>
                {'description' in row && row.description && (
                  <p className="mt-1 whitespace-pre-line text-muted">
                    {row.description}
                  </p>
                )}
              </div>
              <span className="text-accent">{details}</span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={change.isPending}
                  onClick={() => open(row)}
                >
                  Edit
                </Button>
                <ConfirmButton
                  label="Delete"
                  message={'Delete ' + label + ' for ' + name + '?'}
                  disabled={change.isPending}
                  onConfirm={() =>
                    change.mutate({
                      method: 'DELETE',
                      path: path + '/' + row.id,
                    })
                  }
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      {editor !== undefined && (
        <Editor
          readOnly={view}
          title={(view ? 'View ' : editor ? 'Edit ' : 'Add ') + label}
          pending={change.isPending}
          error={change.error}
          onSave={save}
          onClose={() => setEditor(undefined)}
        >
          {holiday ? (
            <HolidayFields
              branches={available}
              row={editor && 'date' in editor ? editor : null}
            />
          ) : (
            <WeeklyFields
              branches={available}
              row={editor && 'days' in editor ? editor : null}
            />
          )}
        </Editor>
      )}
    </section>
  );
}
