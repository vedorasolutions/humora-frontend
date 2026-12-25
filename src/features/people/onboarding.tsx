import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/workspace';
import { useAccess } from '../workspace/navigation';
import {
  Loading,
  message,
  useOrganizationData,
  workModes,
} from '../organization/shared';
import {
  dates,
  groups,
  sections,
  label,
  link,
  initial,
  useSave,
  type Fields,
  type Detail,
  type Item,
} from './shared';
const choices: Record<string, readonly string[]> = {
  workMode: workModes,
  gender: ['Female', 'Male', 'Non-binary', 'Prefer not to say'],
  maritalStatus: ['Single', 'Married', 'Divorced', 'Widowed', 'Other'],
  accountType: ['Savings', 'Current', 'Other'],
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
export function Onboarding({ row }: { row?: Detail }) {
  const router = useRouter(),
    can = useAccess(),
    save = useSave();
  const masters =
    useOrganizationData<Record<string, Item[]>>('/employees/masters');
  const [step, go] = useState(0),
    [data, set] = useState<Fields>(() => initial(row)),
    [same, copy] = useState(false),
    [photo, picture] = useState<File>();
  const back = '/app/employees' + (row ? '?id=' + row.id : '');
  if (!masters.data || masters.error)
    return <Loading error={masters.error} retry={masters.refetch} />;
  const options = masters.data;
  const privateAccess = can('employees.private');
  const keys = (i: number) => (i === 3 && !privateAccess ? [] : groups[i]);
  function update(key: string, v: string) {
    set((old) => ({
      ...old,
      [key]: v,
      ...(key === 'currentAddress' && same ? { permanentAddress: v } : {}),
    }));
  }
  function field(k: string) {
    const required = [
      'firstName',
      'mobile',
      'joiningDate',
      'branchId',
    ].includes(k);
    const props = {
      className: 'field mt-1 block w-full',
      value: data[k] || '',
      required,
      disabled:
        (k === 'code' && !!row) ||
        (same && k === 'permanentAddress') ||
        (row?.hiddenManager && k === 'managerId'),
      onChange: (e: { target: { value: string } }) => update(k, e.target.value),
    };
    const items = options[k]?.filter(
      (i) => k !== 'managerId' || i.id !== row?.id,
    );
    return (
      <div key={k}>
        <label>
          {label(k)}
          {required ? ' *' : ''}
          {items || choices[k] ? (
            <select {...props}>
              <option value="">
                {row?.hiddenManager && k === 'managerId'
                  ? 'Outside branch scope'
                  : 'Select'}
              </option>
              {items?.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              )) ?? choices[k].map((o) => <option key={o}>{o}</option>)}
            </select>
          ) : k.endsWith('Address') ? (
            <textarea {...props} maxLength={500} />
          ) : (
            <input
              {...props}
              maxLength={k === 'firstName' ? 100 : 500}
              type={
                dates.includes(k)
                  ? 'date'
                  : k.endsWith('Email')
                    ? 'email'
                    : 'text'
              }
              autoComplete="off"
              placeholder={
                k === 'code' ? 'Automatic if blank' : row?.masked?.[k] || ''
              }
            />
          )}
        </label>
        {k === 'permanentAddress' && (
          <label className="mt-2 block">
            <input
              type="checkbox"
              checked={same}
              onChange={(e) => {
                copy(e.target.checked);
                if (e.target.checked) update(k, data.currentAddress || '');
              }}
            />{' '}
            Same as current address
          </label>
        )}
      </div>
    );
  }
  function submit() {
    if (step < 4) {
      go(step + 1);
      return;
    }
    const form = new FormData();
    form.set('payload', JSON.stringify(data));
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
            '/app/employees?id=' + r.id + (r.inviteFailed ? '&failed=1' : ''),
          ),
      },
    );
  }
  return (
    <main>
      <PageHeader
        icon="onboarding"
        title={row ? 'Edit employee' : 'Add employee'}
        subtitle={'Step ' + (step + 1) + ' of 5 · ' + sections[step]}
      >
        <Link className={link} href={back}>
          Cancel
        </Link>
      </PageHeader>
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <ol className="mb-6 flex gap-2">
          {sections.map((n, i) => (
            <li
              key={n}
              className={
                'h-1 flex-1 rounded ' + (i <= step ? 'bg-accent' : 'bg-border')
              }
              title={n}
            />
          ))}
        </ol>
        <fieldset
          disabled={save.isPending}
          key={step}
          className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3"
        >
          {step < 4 && keys(step).map(field)}
          {step === 0 && (
            <label>
              Photograph · JPEG or PNG, 2 MiB
              <input
                className="field mt-1 block w-full"
                type="file"
                accept=".jpg,.jpeg,.png"
                onChange={(e) => picture(e.target.files?.[0])}
              />
              {photo?.name}
            </label>
          )}
          {step === 1 && can('organization.manage') && (
            <label>
              <input
                type="checkbox"
                checked={!!data.head}
                onChange={(e) => update('head', e.target.checked ? 'yes' : '')}
              />{' '}
              Head of selected department
            </label>
          )}
          {step === 1 &&
            row &&
            ['education', 'experience'].map((k) => (
              <Entries
                key={k}
                name={k}
                value={data[k]}
                onChange={(v) => update(k, v)}
              />
            ))}
          {step === 3 && (
            <div className="col-span-full space-y-2 text-muted">
              {privateAccess && (
                <p>
                  Bank and identifier fields are optional. Leave masked fields
                  blank to keep existing values.
                </p>
              )}
              {!row && can('members.invite') ? (
                <label>
                  <input
                    type="checkbox"
                    checked={!!data.invite}
                    onChange={(e) =>
                      update('invite', e.target.checked ? 'yes' : '')
                    }
                  />{' '}
                  Invite to portal using official email or, if blank, personal
                  email. Available from joining day.
                </label>
              ) : (
                <p>Contact changes leave the login email unchanged.</p>
              )}
            </div>
          )}
          {step === 4 &&
            groups.map((_, i) => (
              <section
                key={i}
                className="col-span-full border-b border-border pb-4"
              >
                <button type="button" className={link} onClick={() => go(i)}>
                  {sections[i]} · Edit
                </button>
                <dl className="mt-3 grid gap-3 sm:grid-cols-3">
                  {keys(i)
                    .filter((k) => data[k] || row?.masked?.[k] || k === 'code')
                    .map((k) => (
                      <div key={k}>
                        <dt className="text-muted">{label(k)}</dt>
                        <dd className="break-words">
                          {options[k]?.find((o) => o.id === data[k])?.name ??
                            (i === 3 && k !== 'bankId'
                              ? '••••'
                              : data[k] || 'Automatic')}
                        </dd>
                      </div>
                    ))}
                </dl>
              </section>
            ))}
          {step === 4 && (
            <p className="col-span-full">
              {photo?.name} {data.head ? ' · Department head ' : ''}{' '}
              {data.invite ? ' · Send portal invitation' : ''}
            </p>
          )}
        </fieldset>
        {save.error && (
          <p className="mt-4 text-rose-700 dark:text-rose-300" role="alert">
            {message(save.error)}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2 border-t border-border pt-4">
          {step > 0 && (
            <Button
              type="button"
              variant="outline"
              disabled={save.isPending}
              onClick={() => go(step - 1)}
            >
              Back
            </Button>
          )}
          <Button disabled={save.isPending} type="submit">
            {save.isPending
              ? 'Saving…'
              : step < 4
                ? 'Continue'
                : row
                  ? 'Save changes'
                  : 'Create employee'}
          </Button>
        </div>
      </form>
    </main>
  );
}
