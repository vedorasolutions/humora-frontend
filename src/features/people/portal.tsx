'use client';
import { MyPayslips } from '@/features/payroll-outputs/outputs';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { getSession } from '@/lib/auth-api';
import { Button } from '@/components/ui/button';
import { PageHeader, StatusBadge, useList } from '@/components/ui/workspace';
import { useLogout } from '../workspace/shell';
import { Loading, useOrganizationData, message } from '../organization/shared';
import { Entries } from './onboarding';
import { Documents, type Library } from './documents';
import { Photo } from './employees';
import {
  groups,
  full,
  label,
  link,
  useSave,
  type Row,
  type Item,
  type Fields,
} from './shared';

import { CalendarList, Tabs, type Schedule } from './schedule';
import { Leave, MyBalances, useLeave } from './leave';
type Employee = Row & {
  revision: number;
  profile: Fields;
  masked: Fields;
  bank?: Item;
  grade?: Item;
  shift?: Item;
};
const base = '/self-service';
const unlinked = (
  <p className="panel text-sm">
    This account has no eligible employee profile. Contact HR to check your
    portal link and branch assignment.
  </p>
);
function Summary({ row, self = false }: { row: Row; self?: boolean }) {
  return (
    <section className="panel space-y-4 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <Photo
          row={row}
          path={self ? base + '/photo' : base + '/team/' + row.id + '/photo'}
        />
        <div className="mr-auto">
          <h2>{full(row)}</h2>
          <p className="text-muted">
            {row.code} · {row.designation?.name || 'Designation unspecified'}
          </p>
        </div>
        <StatusBadge status={row.status.toUpperCase()} />
      </div>
      <Details
        data={{
          department: row.department?.name,
          branch: row.branch.name,
          employmentType: row.employmentType?.name,
          joiningDate: row.joiningDate.slice(0, 10),
          ...(self ? { managerId: full(row.manager) } : {}),
        }}
      />
    </section>
  );
}
function Details({ data }: { data: Record<string, string | undefined> }) {
  return (
    <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
      {Object.entries(data).map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-muted">{label(k)}</dt>
          <dd className="whitespace-pre-line break-words">{v || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}
const editable = [
  'preferredName',
  'personalEmail',
  'mobile',
  'alternatePhone',
  'bloodGroup',
  ...groups[2],
];
function Personal({ employee: e }: { employee: Employee }) {
  const [editing, set] = useState(false);
  const [revision, begin] = useState(e.revision);
  const save = useSave();
  const [education, study] = useState(e.profile.education),
    [experience, work] = useState(e.profile.experience);
  function start() {
    begin(e.revision);
    save.reset();
    study(e.profile.education);
    work(e.profile.experience);
    set(true);
  }
  return (
    <section className="panel space-y-5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>Personal information</h2>
        {!editing && <Button onClick={start}>Edit personal details</Button>}
      </div>
      {editing ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const fields = Object.fromEntries(
              editable.map((k) => [k, form.get(k)]),
            );
            const body = new FormData();
            body.set(
              'payload',
              JSON.stringify({
                ...fields,
                education,
                experience,
                revision: String(revision),
              }),
            );
            const file = form.get('photo');
            if (file instanceof File && file.size) body.set('file', file);
            save.mutate(
              { method: 'PUT', path: base, body },
              { onSuccess: () => set(false) },
            );
          }}
        >
          <p className="mb-4 text-muted">
            Your contact email is separate from your sign-in email.
          </p>
          <fieldset
            disabled={save.isPending}
            className="grid gap-4 sm:grid-cols-2"
          >
            {editable.map((k) => (
              <label key={k}>
                {label(k)}
                {k === 'mobile' ? ' *' : ''}
                <input
                  name={k}
                  defaultValue={
                    k === 'mobile'
                      ? e.profile[k]?.replace(/^\+91(?=[0-9]{10}$)/, '')
                      : e.profile[k]
                  }
                  className="field mt-1 block w-full"
                  maxLength={500}
                  required={k === 'mobile'}
                  type={
                    k === 'personalEmail'
                      ? 'email'
                      : k === 'mobile'
                        ? 'tel'
                        : 'text'
                  }
                  inputMode={k === 'mobile' ? 'numeric' : undefined}
                  pattern={k === 'mobile' ? '[0-9]{10}' : undefined}
                  title={
                    k === 'mobile'
                      ? 'Enter exactly 10 digits without country code'
                      : undefined
                  }
                />
              </label>
            ))}
            <label className="col-span-full">
              Photograph · JPEG or PNG up to 2 MiB
              <input
                name="photo"
                className="field mt-1 block w-full"
                type="file"
                accept=".jpg,.jpeg,.png"
              />
            </label>
            <Entries name="education" value={education} onChange={study} />
            <Entries name="experience" value={experience} onChange={work} />
          </fieldset>
          {save.error && (
            <p role="alert" className="mt-3 text-rose-700">
              {message(save.error)}
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={save.isPending}
              onClick={() => set(false)}
            >
              Cancel
            </Button>
            <Button disabled={save.isPending}>
              {save.isPending ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      ) : (
        <>
          <Details
            data={Object.fromEntries(
              [...groups[0], ...groups[2]].map((k) => [
                k,
                k === 'code'
                  ? e.code
                  : k === 'firstName'
                    ? e.firstName
                    : k === 'lastName'
                      ? e.lastName
                      : e.profile[k],
              ]),
            )}
          />
          <Entries name="education" value={e.profile.education} />
          <Entries name="experience" value={e.profile.experience} />
          <h2>Employment information</h2>
          <Details
            data={{
              grade: e.grade?.name,
              shift: e.shift?.name,
              ...Object.fromEntries(
                groups[1].slice(8).map((k) => [k, e.profile[k]]),
              ),
            }}
          />
          <h2>Bank and identifiers</h2>
          <Details data={{ bank: e.bank?.name, ...e.masked }} />
        </>
      )}
    </section>
  );
}
function DocumentSummary({ open }: { open: () => void }) {
  const q = useOrganizationData<Library>(base + '/documents/mine');
  if (q.error || !q.data) return <Loading error={q.error} retry={q.refetch} />;
  const { types, rows, today } = q.data;
  const due = rows.filter(
    (r) =>
      r.versions[0]?.expiry &&
      Date.parse(r.versions[0].expiry) <= Date.parse(today) + 30 * 86400000,
  );
  const missing = types.filter(
    (t) =>
      t.mandatory &&
      !rows.some(
        (r) => r.typeId === t.id && r.versions[0].status !== 'Rejected',
      ),
  );
  return (
    <section className="panel space-y-3 text-sm">
      <h2>My Documents</h2>
      <p>
        {missing.length} mandatory missing ·{' '}
        {rows.filter((r) => r.versions[0].status === 'Pending').length} pending
        verification
      </p>
      {due.length > 0 && (
        <p className="text-amber-700">
          {due.length} expired or expiring within 30 days
        </p>
      )}
      {missing.length > 0 && (
        <p className="text-amber-700">
          {missing.map((t) => t.name).join(', ')}
        </p>
      )}
      <button className={link} onClick={open}>
        Review and upload documents
      </button>
    </section>
  );
}
function Account() {
  const q = useQuery({ queryKey: ['auth', 'session'], queryFn: getSession });
  const logout = useLogout();
  if (!q.data || q.error) return <Loading error={q.error} retry={q.refetch} />;
  return (
    <section className="panel space-y-4 text-sm">
      <h2>Account settings</h2>
      <Details
        data={{
          name: q.data.user.name,
          loginEmail: q.data.user.email,
          sessionExpires: new Date(q.data.session.expiresAt).toLocaleString(),
        }}
      />
      <Button
        variant="outline"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        Sign out
      </Button>
    </section>
  );
}
const selfTabs = [
  'Overview',
  'My Profile',
  'My Documents',
  'Company Documents',
  'Holiday Calendar',
  'My Leaves',
  'My Payslips',
  'Account',
];
function RecentLeave() {
  const q = useLeave('self', true);
  if (q.error || !q.data) return <Loading error={q.error} retry={q.refetch} />;
  return (
    <section className="panel space-y-3 text-sm">
      <h2>Recent leave</h2>
      {!q.data.applications.length && <p>No applications yet.</p>}
      {q.data.applications.slice(0, 4).map((a) => (
        <p key={a.id}>
          {a.type} / {a.start.slice(0, 10)} /{' '}
          {a.cancelling ? 'Cancellation pending' : a.status} / Stage{' '}
          {a.progress.stage} of {a.progress.total}
        </p>
      ))}
      <Link href="/app/self-service?tab=leave" className={link}>
        View my leaves
      </Link>
    </section>
  );
}
export function EmployeeOverview() {
  const router = useRouter();
  const q = useOrganizationData<Schedule & { employee?: Employee }>(base);
  if (q.error || !q.data) return <Loading error={q.error} retry={q.refetch} />;
  if (!q.data.employee) return unlinked;
  return (
    <>
      <Summary row={q.data.employee} self />
      <div className="grid gap-4 lg:grid-cols-2">
        <MyBalances />
        <RecentLeave />
        <DocumentSummary
          open={() => {
            router.push('/app/self-service?tab=documents');
          }}
        />
        <CalendarList data={q.data} upcoming />
      </div>
    </>
  );
}
export function SelfService() {
  const [tab, open] = useState(() => {
    const view =
      typeof window === 'undefined'
        ? null
        : new URLSearchParams(window.location.search).get('tab');
    return view === 'documents'
      ? 'My Documents'
      : view === 'leave'
        ? 'My Leaves'
        : view === 'payslips'
          ? 'My Payslips'
          : 'Overview';
  });
  const q = useOrganizationData<Schedule & { employee?: Employee }>(base);
  const e = q.data?.employee;
  return (
    <main>
      <PageHeader
        icon="personal"
        title="My Space"
        subtitle="Personal details, documents, leave and payslips"
      />
      <Tabs items={selfTabs} active={tab} onChange={open} />
      <div className="space-y-4">
        {tab === 'Account' ? (
          <Account />
        ) : tab === 'My Payslips' ? (
          <MyPayslips />
        ) : tab === 'My Leaves' ? (
          <Leave mode="self" />
        ) : q.error || !q.data ? (
          <Loading error={q.error} retry={q.refetch} />
        ) : !e ? (
          unlinked
        ) : (
          <>
            {['Overview', 'My Profile'].includes(tab) && (
              <Summary row={e} self />
            )}
            {tab === 'Overview' && (
              <>
                <div className="flex flex-wrap gap-2">
                  {['My Profile', 'Company Documents', 'Holiday Calendar'].map(
                    (t) => (
                      <Button variant="outline" key={t} onClick={() => open(t)}>
                        {t}
                      </Button>
                    ),
                  )}
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                  <MyBalances />
                  <RecentLeave />
                  <DocumentSummary open={() => open('My Documents')} />
                  <CalendarList data={q.data} upcoming />
                </div>
              </>
            )}
            {tab === 'My Profile' && <Personal employee={e} />}
            {tab === 'My Documents' && <Documents portal="mine" />}
            {tab === 'Company Documents' && <Documents portal="company" />}
            {tab === 'Holiday Calendar' && <CalendarList data={q.data} />}
          </>
        )}
      </div>
    </main>
  );
}
function TeamMember({ id, back }: { id: string; back: () => void }) {
  const q = useOrganizationData<Row & { canViewDocuments: boolean }>(
    base + '/team/' + id,
  );
  return (
    <div className="space-y-4">
      <button className={link} onClick={back}>
        ← All direct reports
      </button>
      {q.error || !q.data || q.isFetching ? (
        <Loading error={q.error} retry={q.refetch} />
      ) : (
        <>
          <Summary row={q.data} />
          {q.data.canViewDocuments && <Documents portal={{ report: id }} />}
        </>
      )}
    </div>
  );
}
function Roster({
  rows,
  select,
}: {
  rows: Row[];
  select: (id: string) => void;
}) {
  const [status, set] = useState(''),
    [branch, filter] = useState('');
  const filtered = rows.filter(
    (r) =>
      (!status || r.status === status) && (!branch || r.branch.name === branch),
  );
  const list = useList(
    filtered,
    (r) => [r.code, full(r), r.department?.name, r.designation?.name].join(' '),
    'Search direct reports',
  );
  return (
    <section className="panel text-sm">
      <div className="flex flex-wrap items-center gap-2">
        {list.controls}
        <select
          className="field"
          aria-label="Status"
          value={status}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">All statuses</option>
          {[...new Set(rows.map((r) => r.status))].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <select
          className="field"
          aria-label="Branch"
          value={branch}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All branches</option>
          {[...new Set(rows.map((r) => r.branch.name))].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      {!filtered.length ? (
        <p className="py-5 text-muted">No direct reports in this view.</p>
      ) : (
        <div className="workspace-table overflow-x-auto">
          <table className="w-full min-w-[790px] text-left">
            <thead className="text-xs text-muted">
              <tr>
                {[
                  'Employee',
                  'Designation',
                  'Department',
                  'Branch',
                  'Status',
                  'Joined',
                ].map((k) => (
                  <th key={k} className="py-3">
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.rows.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 pr-3">
                    <button
                      className={'flex items-center gap-2 text-left ' + link}
                      onClick={() => select(r.id)}
                    >
                      <Photo row={r} path={base + '/team/' + r.id + '/photo'} />
                      <span>
                        {full(r)}
                        <small className="block text-muted">{r.code}</small>
                      </span>
                    </button>
                  </td>
                  <td>{r.designation?.name || '—'}</td>
                  <td>{r.department?.name || '—'}</td>
                  <td>{r.branch.name}</td>
                  <td>
                    <StatusBadge status={r.status.toUpperCase()} />
                  </td>
                  <td>{r.joiningDate.slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
export function Team() {
  const inbox = useLeave('inbox', false);
  const team = useLeave('team', false).data;
  const away = team
    ? new Set(
        team.applications
          .filter(
            (a) =>
              a.status === 'Approved' &&
              a.start <= team.today &&
              a.end >= team.today,
          )
          .map((a) => a.employee),
      ).size
    : '-';
  const [tab, open] = useState('Overview'),
    [member, select] = useState('');
  const q = useOrganizationData<Schedule & { rows?: Row[] }>(base + '/team');
  const rows = q.data?.rows;
  return (
    <main>
      <PageHeader
        icon="team"
        title="My Team"
        subtitle="Direct reports in your authorized branches"
      />
      <Link href="/app/approvals" className={link}>
        Open approval inbox
      </Link>
      <Tabs
        items={['Overview', 'Direct reports', 'Team Calendar']}
        active={tab}
        onChange={(t) => {
          void q.refetch();
          open(t);
          select('');
        }}
      />
      {q.error || !q.data ? (
        <Loading error={q.error} retry={q.refetch} />
      ) : !rows ? (
        unlinked
      ) : tab === 'Team Calendar' ? (
        <Leave mode="team" key="calendar" initial="Leave Calendar" />
      ) : tab === 'Direct reports' ? (
        member ? (
          <TeamMember
            id={member}
            back={() => {
              select('');
              void q.refetch();
            }}
          />
        ) : (
          <Roster rows={rows} select={select} />
        )
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-4">
            {[
              ['Pending approvals', inbox.data?.applications.length ?? '-'],
              ['Direct reports', rows.length],
              ['Active', rows.filter((r) => r.status === 'Active').length],
              ['On leave', away],
            ].map(([k, v]) => (
              <section className="panel" key={k}>
                <h2>{k}</h2>
                <strong className="mt-2 block text-2xl">{v}</strong>
              </section>
            ))}
          </div>
          <div className="flex gap-2">
            <Button onClick={() => open('Direct reports')}>
              View direct reports
            </Button>
            <Button variant="outline" onClick={() => open('Team Calendar')}>
              Team Calendar
            </Button>
          </div>
          {!rows.length ? (
            <p className="panel text-sm">
              No direct reports assigned within your branch access.
            </p>
          ) : (
            <CalendarList data={q.data} upcoming />
          )}
        </div>
      )}
    </main>
  );
}
