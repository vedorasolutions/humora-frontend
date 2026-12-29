'use client';

import { Loader } from '@/components/ui/loader';
import { useState, type FormEvent, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { apiRequest } from '@/lib/api-client';
import { selected } from '@/lib/company';
import { Button } from '@/components/ui/button';
import { useAccess } from '@/features/workspace/navigation';

type Employee = {
  id: string;
  code: string;
  firstName: string;
  lastName: string | null;
};
type Context = {
  employees: Employee[];
  today: string;
  viewerId: string;
  companyWide: boolean;
};
type Save = (path: string, body: unknown) => Promise<unknown>;
type Verification = {
  id: string;
  sequence: number;
  status: string;
  reason: string;
  createdBy: string;
  createdAt: string;
};
type Daily = {
  id: string;
  revision: number;
  status: string;
  createdBy: string;
  result: {
    pendingReason: string | null;
    netWorkedMinutes: string | null;
    presentFraction: string;
    absentFraction: string;
    paidLeaveFraction: string;
    unpaidLeaveFraction: string;
    eligibleOvertimeMinutes: string | null;
  };
  verifications: Verification[];
};
type Row = {
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  workDate: string;
  periodStatus: string | null;
  self: boolean;
  record: Daily | null;
};
type Stage = { primary: string; fallback: string };
type Workflow = {
  id: string;
  name: string;
  version: number;
  effectiveFrom: string;
  stages: Stage[];
};
type Review = {
  id: string;
  version: number;
  status: string;
  stageIndex: number;
  stageCount: number;
  createdBy: string;
  workflow: { id: string; name: string; version: number };
  snapshotId: string | null;
  payrollFinalized: boolean;
  canApprove: boolean;
  assigned: { id: string; name: string }[];
};
type MonthRow = {
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  review: Review | null;
};
type Blocker = {
  code: string;
  message: string;
  date?: string;
  referenceId?: string;
};
type DayReview = {
  workDate: string;
  dailyId?: string;
  revision?: number;
  status: string;
  verification: Verification | null;
  result?: Daily['result'];
};
type SnapshotData = {
  employeeId: string;
  employeeCode: string;
  month: string;
  monthStart: string;
  monthEnd: string;
  daily: DayReview[];
  summary: Record<string, unknown> | null;
};
type Snapshot = {
  id: string;
  digest: string;
  approvedAt: string;
  approvedBy: string;
  data: SnapshotData;
  payrollUsages: {
    id: string;
    payrollReference: string;
    finalizedAt: string;
  }[];
};
type Decision = {
  id: string;
  sequence: number;
  stageIndex: number;
  action: string;
  actorUserId: string;
  actorId: string;
  reason: string;
  createdAt: string;
};
type ReviewDetail = {
  review: Review & {
    data: SnapshotData;
    digest: string;
    workflow: Workflow;
    decisions: Decision[];
    snapshot: Snapshot | null;
    monthStart: string;
    monthEnd: string;
  };
  employee: { id: string; code: string; name: string };
  route: { assigned: { id: string; name: string }[]; canReview: boolean };
  canApprove: boolean;
  payrollFinalized: boolean;
  history: {
    id: string;
    version: number;
    status: string;
    createdAt: string;
    snapshot: { id: string } | null;
  }[];
  audit: {
    id: string;
    action: string;
    actorUserId: string;
    createdAt: string;
    metadata?: unknown;
  }[];
};
type Preview = {
  data: SnapshotData;
  blockers: Blocker[];
  ready: boolean;
  review: Review | null;
  workflow: Workflow | null;
};
const field = 'workspace-input w-full';
const panel = 'workspace-form space-y-4';
const dateOnly = (value: string) => value.slice(0, 10);
const statuses: Record<string, string> = {
  PENDING: 'Pending punches',
  PRESENT: 'Present',
  HALF_DAY: 'Half day',
  ABSENT: 'Absent',
  LEAVE: 'Leave',
  HOLIDAY: 'Holiday',
  WEEKLY_OFF: 'Weekly off',
  UNCALCULATED: 'Uncalculated',
  VERIFIED: 'Verified',
  EXCEPTION: 'Exception',
  UNVERIFIED: 'Unverified',
  SUBMITTED: 'Submitted',
  APPROVED: 'Approved',
  LOCKED: 'Locked',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
  REOPENED: 'Reopened',
};
function Status({ value }: { value: string }) {
  const color = ['VERIFIED', 'APPROVED', 'LOCKED', 'PRESENT'].includes(value)
    ? 'bg-emerald-500/10 text-emerald-700'
    : ['EXCEPTION', 'PENDING', 'REJECTED', 'ABSENT'].includes(value)
      ? 'bg-amber-500/10 text-amber-700'
      : 'bg-surface-raised text-muted-foreground';
  return (
    <span
      className={
        'inline-flex rounded px-2 py-1 text-xs font-medium whitespace-nowrap ' +
        color
      }
    >
      {statuses[value] ?? value}
    </span>
  );
}
function Label({ name, children }: { name: string; children: ReactNode }) {
  return (
    <label className="block space-y-1 text-sm font-medium">
      <span>{name}</span>
      {children}
    </label>
  );
}
function Select({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  required = true,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <select
      className={field}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required={required}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
function EmployeeSelect({
  data,
  value,
  onChange,
  all = false,
}: {
  data: Context;
  value: string;
  onChange: (v: string) => void;
  all?: boolean;
}) {
  return (
    <Select
      value={value}
      onChange={onChange}
      options={data.employees.map((e) => ({
        value: e.id,
        label: [e.code, e.firstName, e.lastName].filter(Boolean).join(' · '),
      }))}
      placeholder={all ? 'All accessible employees' : 'Select employee'}
      required={!all}
    />
  );
}
export function DailyVerification({
  data,
  busy,
  save,
}: {
  data: Context;
  busy: boolean;
  save: Save;
}) {
  const access = useAccess();
  const [employeeId, setEmployeeId] = useState(''),
    [from, setFrom] = useState(data.today),
    [to, setTo] = useState(data.today),
    [filter, setFilter] = useState(''),
    [id, setId] = useState(''),
    [reason, setReason] = useState('');
  const list = useQuery({
    queryKey: ['attendance-register', selected?.company, from, to, employeeId],
    queryFn: () =>
      apiRequest<Row[]>(
        '/attendance/register?from=' +
          from +
          '&to=' +
          to +
          (employeeId ? '&employeeId=' + employeeId : ''),
      ),
    enabled: !!from && !!to && from <= to,
  });
  const selectedRow = list.data?.find((r) => r.record?.id === id);
  const detail = useQuery({
    queryKey: ['attendance-trace', selected?.company, id],
    queryFn: () =>
      apiRequest<{
        record: Daily;
        history: { id: string; revision: number; status: string }[];
        verificationHistory: Verification[];
        periodStatus: string | null;
      }>('/attendance/daily/' + id),
    enabled: !!id,
  });
  const verification = (r: Row) =>
    r.record?.verifications[0]?.status ?? 'UNVERIFIED';
  const rows =
    list.data?.filter(
      (r) =>
        !filter ||
        (filter === 'PENDING'
          ? r.record?.status === 'PENDING'
          : filter === 'UNCALCULATED'
            ? !r.record
            : verification(r) === filter),
    ) ?? [];
  const frozen = !!selectedRow?.periodStatus || !!detail.data?.periodStatus;
  const canVerify =
    access('attendance.verify') &&
    !!selectedRow &&
    !selectedRow.self &&
    selectedRow.record?.createdBy !== data.viewerId &&
    selectedRow.record?.status !== 'PENDING' &&
    !frozen;
  async function decide(action: 'verify' | 'exception') {
    if (await save('/verification/' + id + '/' + action, { reason })) {
      setReason('');
    }
  }
  return (
    <div className="space-y-4">
      <section className={panel}>
        <h2 className="font-semibold">Daily verification & exceptions</h2>
        <div className="grid gap-3 md:grid-cols-4">
          <Label name="Employee">
            <EmployeeSelect
              data={data}
              value={employeeId}
              onChange={(v) => {
                setEmployeeId(v);
                setId('');
              }}
              all
            />
          </Label>
          <Label name="From">
            <input
              type="date"
              className={field}
              value={from}
              max={data.today}
              onChange={(e) => {
                setFrom(e.target.value);
                setId('');
              }}
            />
          </Label>
          <Label name="To">
            <input
              type="date"
              className={field}
              value={to}
              max={data.today}
              onChange={(e) => {
                setTo(e.target.value);
                setId('');
              }}
            />
          </Label>
          <Label name="Filter">
            <Select
              value={filter}
              onChange={setFilter}
              required={false}
              placeholder="All records"
              options={[
                'PENDING',
                'UNCALCULATED',
                'UNVERIFIED',
                'EXCEPTION',
                'VERIFIED',
              ].map((value) => ({ value, label: statuses[value] }))}
            />
          </Label>
        </div>
        {list.isLoading && <Loader label="Loading daily records" />}
        {list.isError && <p role="alert">{list.error.message}</p>}
        <div className="workspace-table overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-raised">
              <tr>
                {[
                  'Employee',
                  'Date',
                  'Attendance',
                  'Verification',
                  'Period',
                  'Action',
                ].map((h) => (
                  <th className="p-3" key={h}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr className="border-t" key={r.employeeId + r.workDate}>
                  <td className="p-3">{r.employeeName}</td>
                  <td className="p-3">{r.workDate}</td>
                  <td className="p-3">
                    <Status value={r.record?.status ?? 'UNCALCULATED'} />
                    {r.record?.result.pendingReason && (
                      <p className="text-xs mt-1 text-muted-foreground">
                        {r.record.result.pendingReason}
                      </p>
                    )}
                  </td>
                  <td className="p-3">
                    <Status value={verification(r)} />
                  </td>
                  <td className="p-3">
                    {r.periodStatus ? (
                      <Status value={r.periodStatus} />
                    ) : (
                      'Open'
                    )}
                  </td>
                  <td className="p-3">
                    {r.record && (
                      <Button
                        variant="outline"
                        onClick={() => {
                          setId(r.record!.id);
                          setReason('');
                        }}
                      >
                        v{r.record.revision} · Review
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && (
            <p className="p-4 text-muted-foreground">
              No matching attendance records.
            </p>
          )}
        </div>
      </section>
      {detail.isError && <p role="alert">{detail.error.message}</p>}
      {detail.data && (
        <section className={panel}>
          <h2 className="font-semibold">
            Daily revision {detail.data.record.revision}
          </h2>
          <div className="flex flex-wrap gap-2">
            <Status value={detail.data.record.status} />
            <Status
              value={detail.data.verificationHistory[0]?.status ?? 'UNVERIFIED'}
            />
            {frozen && (
              <Status
                value={
                  detail.data.periodStatus ??
                  selectedRow?.periodStatus ??
                  'LOCKED'
                }
              />
            )}
          </div>
          <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {[
              ['Worked minutes', detail.data.record.result.netWorkedMinutes],
              ['Presence', detail.data.record.result.presentFraction],
              ['Paid leave', detail.data.record.result.paidLeaveFraction],
              ['Unpaid leave', detail.data.record.result.unpaidLeaveFraction],
              ['Absence', detail.data.record.result.absentFraction],
            ].map(([k, v]) => (
              <div key={k} className="rounded border p-3">
                <p className="text-xs text-muted-foreground">{k}</p>
                <strong>{v ?? '—'}</strong>
              </div>
            ))}
          </div>
          {detail.data.record.result.pendingReason && (
            <p className="text-amber-700">
              {detail.data.record.result.pendingReason}
            </p>
          )}
          <p className="text-sm">
            <Link className="underline" href="/app/attendance?section=register">
              Daily calculation trace
            </Link>{' '}
            ·{' '}
            <Link
              className="underline"
              href="/app/attendance?section=regularization"
            >
              Request regularization
            </Link>
          </p>
          {access('attendance.verify') && !frozen && selectedRow && (
            <>
              <Label name="Verification or exception reason">
                <textarea
                  className={field}
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </Label>
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={busy || !canVerify || !reason.trim()}
                  onClick={() => decide('verify')}
                >
                  Verify daily attendance
                </Button>
                <Button
                  variant="outline"
                  disabled={busy || !reason.trim()}
                  onClick={() => decide('exception')}
                >
                  Flag exception
                </Button>
              </div>
              {!canVerify && (
                <p className="text-sm text-muted-foreground">
                  Verification requires a resolved revision and an independent
                  verifier.
                </p>
              )}
            </>
          )}
          <h3 className="font-medium">Verification history</h3>
          <ol className="space-y-2 text-sm">
            {detail.data.verificationHistory.map((v) => (
              <li key={v.id} className="border-t pt-2">
                <Status value={v.status} /> <span>{v.reason}</span>
                <p className="text-xs text-muted-foreground">
                  {new Date(v.createdAt).toLocaleString()} · {v.createdBy}
                </p>
              </li>
            ))}
          </ol>
          {!detail.data.verificationHistory.length && (
            <p className="text-sm text-muted-foreground">
              No decisions on this revision.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
export function ApprovalHierarchy({
  busy,
  save,
}: {
  busy: boolean;
  save: Save;
}) {
  const query = useQuery({
    queryKey: ['attendance-review-workflows', selected?.company],
    queryFn: () =>
      apiRequest<{
        rows: Workflow[];
        options: { id: string; name: string }[];
        editable: boolean;
      }>('/attendance/review/workflows'),
  });
  const [name, setName] = useState(''),
    [effective, setEffective] = useState(''),
    [stages, setStages] = useState<Stage[]>([{ primary: '', fallback: '' }]);
  const options =
    query.data?.options.map((o) => ({ value: o.id, label: o.name })) ?? [];
  function update(i: number, key: keyof Stage, value: string) {
    setStages(
      stages.map((s, index) => (i === index ? { ...s, [key]: value } : s)),
    );
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    await save('/review/workflows', { name, effectiveFrom: effective, stages });
  }
  return (
    <div className="space-y-4">
      {query.isError && <p role="alert">{query.error.message}</p>}
      {query.isLoading && <Loader label="Loading approval hierarchy" />}
      {query.data?.editable && (
        <form className={panel} onSubmit={submit}>
          <h2 className="font-semibold">Create approval hierarchy version</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <Label name="Workflow name">
              <input
                className={field}
                value={name}
                required
                onChange={(e) => setName(e.target.value)}
              />
            </Label>
            <Label name="Effective date">
              <input
                className={field}
                type="date"
                value={effective}
                required
                onChange={(e) => setEffective(e.target.value)}
              />
            </Label>
          </div>
          <p className="text-sm text-muted-foreground">
            Stages run in order. Each approver must be independent and
            authorized for the employee&apos;s branch.
          </p>
          {stages.map((stage, i) => (
            <div className="rounded-lg border p-3 space-y-2" key={i}>
              <div className="flex justify-between items-center">
                <h3 className="font-medium">Stage {i + 1}</h3>
                {stages.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStages(stages.filter((_, j) => j !== i))}
                  >
                    Remove
                  </Button>
                )}
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <Label name="Primary approver">
                  <Select
                    value={stage.primary}
                    onChange={(v) => update(i, 'primary', v)}
                    options={options}
                  />
                </Label>
                <Label name="Fallback approver">
                  <Select
                    value={stage.fallback}
                    onChange={(v) => update(i, 'fallback', v)}
                    options={options.filter((o) => o.value !== stage.primary)}
                    required={false}
                    placeholder="No fallback"
                  />
                </Label>
              </div>
            </div>
          ))}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={stages.length >= 5}
              onClick={() =>
                setStages([...stages, { primary: '', fallback: '' }])
              }
            >
              Add stage
            </Button>
            <Button type="submit" disabled={busy}>
              Save hierarchy
            </Button>
          </div>
        </form>
      )}
      <section className={panel}>
        <h2 className="font-semibold">Effective-dated hierarchies</h2>
        <div className="workspace-table overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface-raised">
              <tr>
                {['Name', 'Version', 'Effective date', 'Stages', 'Action'].map(
                  (v) => (
                    <th key={v} className="p-3">
                      {v}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {query.data?.rows.map((w) => (
                <tr key={w.id} className="border-t">
                  <td className="p-3">{w.name}</td>
                  <td className="p-3">{w.version}</td>
                  <td className="p-3">{dateOnly(w.effectiveFrom)}</td>
                  <td className="p-3">
                    {w.stages
                      .map(
                        (s) =>
                          query.data?.options.find((o) => o.id === s.primary)
                            ?.name ?? s.primary,
                      )
                      .join(' → ')}
                  </td>
                  <td className="p-3">
                    {query.data?.editable && (
                      <Button
                        variant="outline"
                        onClick={() => {
                          setName(w.name);
                          setEffective('');
                          setStages(w.stages);
                        }}
                      >
                        New version
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {query.data?.rows.length === 0 && (
            <p className="p-4 text-muted-foreground">
              No attendance approval hierarchy configured.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
function ReviewData({ data }: { data: SnapshotData }) {
  const metrics = [
    ['workingDays', 'Working days'],
    ['presentEquivalents', 'Present equivalents'],
    ['paidLeaveDays', 'Paid leave'],
    ['unpaidLeaveDays', 'Unpaid leave'],
    ['verifiedAbsenceDays', 'Verified absence'],
    ['classifiedAbsenceDays', 'Classified absence'],
    ['paidOffDays', 'Paid off days'],
    ['eligibleOvertimeMinutes', 'Eligible OT (min)'],
    ['pendingCount', 'Pending'],
  ];
  return (
    <div className="space-y-3">
      {data.summary && (
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {metrics.map(([key, name]) => (
            <div key={key} className="border rounded-lg p-3">
              <p className="text-xs text-muted-foreground">{name}</p>
              <strong>{String(data.summary?.[key] ?? '—')}</strong>
            </div>
          ))}
        </div>
      )}
      <details className="rounded border p-3" open>
        <summary className="text-sm font-medium cursor-pointer">
          Reviewed daily revisions
        </summary>
        <div className="mt-2 overflow-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface-raised">
              <tr>
                {[
                  'Date',
                  'Revision',
                  'Status',
                  'Verification',
                  'Presence',
                  'Absence',
                ].map((h) => (
                  <th key={h} className="p-2">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.daily.map((d) => (
                <tr key={d.workDate} className="border-t">
                  <td className="p-2">{d.workDate}</td>
                  <td className="p-2">{d.revision ?? '—'}</td>
                  <td className="p-2">
                    <Status value={d.status} />
                  </td>
                  <td className="p-2">
                    <Status value={d.verification?.status ?? 'UNVERIFIED'} />
                  </td>
                  <td className="p-2">{d.result?.presentFraction ?? '—'}</td>
                  <td className="p-2">{d.result?.absentFraction ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
export function MonthlyReview({
  data,
  busy,
  save,
  initialMonth,
  initialReviewId,
}: {
  data: Context;
  busy: boolean;
  save: Save;
  initialMonth?: string;
  initialReviewId?: string;
}) {
  const access = useAccess();
  const [month, setMonth] = useState(initialMonth ?? data.today.slice(0, 7)),
    [page, setPage] = useState(1),
    [employeeId, setEmployeeId] = useState(''),
    [reviewId, setReviewId] = useState(initialReviewId ?? ''),
    [picked, setPicked] = useState<Record<string, number>>({}),
    [reason, setReason] = useState('');
  const list = useQuery({
    queryKey: ['attendance-review-months', selected?.company, month, page],
    queryFn: () =>
      apiRequest<{
        rows: MonthRow[];
        total: number;
        page: number;
        limit: number;
      }>('/attendance/review/months?month=' + month + '&page=' + page),
    enabled: !!month,
  });
  const preview = useQuery({
    queryKey: [
      'attendance-review-preview',
      selected?.company,
      month,
      employeeId,
    ],
    queryFn: () =>
      apiRequest<Preview>(
        '/attendance/review/preview?month=' +
          month +
          '&employeeId=' +
          employeeId,
      ),
    enabled: !!month && !!employeeId && !reviewId,
  });
  const detail = useQuery({
    queryKey: ['attendance-review-detail', selected?.company, reviewId],
    queryFn: () => apiRequest<ReviewDetail>('/attendance/review/' + reviewId),
    enabled: !!reviewId,
  });
  const current = detail.data?.review;
  function selectEmployee(row: MonthRow) {
    setEmployeeId(row.employeeId);
    setReviewId(row.review?.id ?? '');
    setReason('');
  }
  function reset() {
    setPicked({});
    setReviewId('');
    setEmployeeId('');
    setReason('');
  }
  async function submit() {
    const output = (await save('/review/submit', {
      employeeId,
      month,
      reason: reason || 'Submitted monthly attendance',
    })) as { id?: string } | undefined;
    if (output?.id) {
      setReviewId(output.id);
      setReason('');
    }
  }
  async function decision(action: string) {
    if (!current) return;
    const output = await save('/review/' + current.id + '/' + action, {
      stage: current.stageIndex,
      reason: reason || undefined,
    });
    if (output) setReason('');
  }
  async function bulk() {
    const output = await save('/review/bulk-approve', {
      reviews: Object.entries(picked).map(([id, stage]) => ({ id, stage })),
      reason: reason || undefined,
    });
    if (output) {
      setPicked({});
      setReason('');
    }
  }
  const canSubmit =
    access('attendance.manage') &&
    preview.data?.ready &&
    (!preview.data.review ||
      ['REJECTED', 'WITHDRAWN', 'REOPENED'].includes(
        preview.data.review.status,
      ));
  return (
    <div className="space-y-4">
      <section className={panel}>
        <h2 className="font-semibold">Employee monthly attendance review</h2>
        <div className="flex flex-wrap gap-3 items-end">
          <Label name="Month">
            <input
              className={field}
              type="month"
              max={data.today.slice(0, 7)}
              value={month}
              onChange={(e) => {
                setMonth(e.target.value);
                setPage(1);
                reset();
              }}
            />
          </Label>
          <div className="flex-1 min-w-56">
            <Label name="Select employee">
              <EmployeeSelect
                data={data}
                value={employeeId}
                onChange={(v) => {
                  setEmployeeId(v);
                  setReviewId('');
                  setReason('');
                }}
              />
            </Label>
          </div>
        </div>
        {list.isLoading && <Loader label="Loading review queue" />}
        {list.isError && <p role="alert">{list.error.message}</p>}
        <div className="workspace-table overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface-raised">
              <tr>
                {[
                  'Select',
                  'Employee',
                  'Review',
                  'Stage',
                  'Assigned approvers',
                  'Snapshot',
                  'Action',
                ].map((h) => (
                  <th className="p-3" key={h}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.data?.rows.map((row) => (
                <tr key={row.employeeId} className="border-t">
                  <td className="p-3">
                    {row.review?.canApprove && (
                      <input
                        aria-label={
                          'Select ' + row.employeeName + ' for bulk approval'
                        }
                        type="checkbox"
                        checked={row.review.id in picked}
                        onChange={(e) => {
                          const r = row.review!;
                          if (e.target.checked) {
                            if (Object.keys(picked).length < 10)
                              setPicked({ ...picked, [r.id]: r.stageIndex });
                          } else
                            setPicked(
                              Object.fromEntries(
                                Object.entries(picked).filter(
                                  ([id]) => id !== r.id,
                                ),
                              ),
                            );
                        }}
                      />
                    )}
                  </td>
                  <td className="p-3">
                    {row.employeeCode} · {row.employeeName}
                  </td>
                  <td className="p-3">
                    {row.review ? (
                      <>
                        <Status value={row.review.status} />
                        <p className="text-xs">v{row.review.version}</p>
                      </>
                    ) : (
                      'Not submitted'
                    )}
                  </td>
                  <td className="p-3">
                    {row.review
                      ? Math.min(
                          row.review.stageIndex + 1,
                          row.review.stageCount,
                        ) +
                        ' / ' +
                        row.review.stageCount
                      : '—'}
                  </td>
                  <td className="p-3 text-xs">
                    {row.review?.assigned.map((a) => a.name).join(', ') || '—'}
                  </td>
                  <td className="p-3">
                    {row.review?.payrollFinalized
                      ? 'Finalized payroll'
                      : row.review?.snapshotId
                        ? 'Approved snapshot'
                        : '—'}
                  </td>
                  <td className="p-3">
                    <Button
                      variant="outline"
                      onClick={() => selectEmployee(row)}
                    >
                      {row.review ? 'View review' : 'Review month'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!list.data?.rows.length && !list.isLoading && (
            <p className="p-4 text-muted-foreground">No eligible employees.</p>
          )}
        </div>
        {list.data && (
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
              Page {page} · {list.data.total} employees
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={page === 1}
                onClick={() => {
                  setPage(page - 1);
                  setPicked({});
                }}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                disabled={page * list.data.limit >= list.data.total}
                onClick={() => {
                  setPage(page + 1);
                  setPicked({});
                }}
              >
                Next
              </Button>
            </div>
          </div>
        )}
        {access('attendance.approve') && Object.keys(picked).length > 0 && (
          <div className="rounded border p-3 space-y-2">
            <Label name="Bulk approval reason (optional)">
              <input
                className={field}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </Label>
            <Button disabled={busy} onClick={bulk}>
              Approve {Object.keys(picked).length} selected reviews
            </Button>
            <p className="text-xs text-muted-foreground">
              Up to ten reviews per atomic approval batch.
            </p>
          </div>
        )}
      </section>
      {preview.isLoading && (
        <Loader label="Checking attendance review readiness" />
      )}
      {preview.isError && <p role="alert">{preview.error.message}</p>}
      {preview.data && (
        <section className={panel}>
          <h2 className="font-semibold">Monthly review preview · {month}</h2>
          {preview.data.workflow && (
            <p className="text-sm">
              Hierarchy: {preview.data.workflow.name} · v
              {preview.data.workflow.version}
            </p>
          )}
          {preview.data.review && (
            <Button
              variant="outline"
              onClick={() => setReviewId(preview.data!.review!.id)}
            >
              View latest review
            </Button>
          )}
          {preview.data.blockers.length > 0 && (
            <div className="rounded border border-amber-500/40 p-3">
              <h3 className="font-medium text-amber-700">
                {preview.data.blockers.length} approval blockers
              </h3>
              <ul className="list-disc pl-5 mt-2 space-y-1 text-sm">
                {preview.data.blockers.map((b, i) => (
                  <li key={i}>
                    {b.date ? b.date + ' · ' : ''}
                    {b.message}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <ReviewData data={preview.data.data} />
          {canSubmit && (
            <>
              <Label name="Submission note">
                <input
                  className={field}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </Label>
              <Button disabled={busy} onClick={submit}>
                Submit monthly attendance
              </Button>
            </>
          )}
        </section>
      )}
      {detail.isLoading && <Loader label="Loading review and audit history" />}
      {detail.isError && <p role="alert">{detail.error.message}</p>}
      {current && detail.data && (
        <section className={panel}>
          <div className="flex flex-wrap justify-between items-center gap-2">
            <h2 className="font-semibold">
              {detail.data.employee.code} · Monthly review v{current.version}
            </h2>
            <Status value={current.status} />
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <Label name="Review history">
              <Select
                value={reviewId}
                onChange={(v) => {
                  setReviewId(v);
                  setReason('');
                }}
                options={detail.data.history.map((h) => ({
                  value: h.id,
                  label: 'v' + h.version + ' · ' + h.status,
                }))}
              />
            </Label>
            <div className="text-sm">
              <p>
                Workflow: {current.workflow.name} · v{current.workflow.version}
              </p>
              <p>
                Stage {Math.min(current.stageIndex + 1, current.stageCount)} of{' '}
                {current.stageCount}
              </p>
              <p className="text-muted-foreground">
                {detail.data.route.assigned.map((a) => a.name).join(', ')}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setReviewId('');
              setReason('');
            }}
          >
            Check current attendance
          </Button>
          {current.snapshot && (
            <div className="rounded border p-3 text-sm space-y-1">
              <h3 className="font-medium">Immutable approved snapshot</h3>
              <p className="break-all">{current.snapshot.id}</p>
              <p className="text-xs break-all text-muted-foreground">
                SHA-256: {current.snapshot.digest}
              </p>
              <p>
                Approved{' '}
                {new Date(current.snapshot.approvedAt).toLocaleString()}
              </p>
              {detail.data.payrollFinalized && (
                <p className="text-amber-700">
                  Linked to finalized payroll. Reopening is blocked.
                </p>
              )}
            </div>
          )}
          <ReviewData data={current.snapshot?.data ?? current.data} />
          {['SUBMITTED', 'APPROVED', 'LOCKED'].includes(current.status) && (
            <Label name="Decision note / mandatory rejection or reopening reason">
              <textarea
                className={field}
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </Label>
          )}
          <div className="flex flex-wrap gap-2">
            {detail.data.canApprove && (
              <>
                <Button disabled={busy} onClick={() => decision('approve')}>
                  Approve{' '}
                  {current.stageIndex + 1 === current.stageCount
                    ? 'final stage'
                    : 'stage ' + (current.stageIndex + 1)}
                </Button>
                <Button
                  variant="outline"
                  disabled={busy || !reason.trim()}
                  onClick={() => decision('reject')}
                >
                  Reject
                </Button>
              </>
            )}
            {current.status === 'SUBMITTED' &&
              access('attendance.manage') &&
              current.createdBy === data.viewerId && (
                <Button
                  variant="outline"
                  disabled={busy || !reason.trim()}
                  onClick={() => decision('withdraw')}
                >
                  Withdraw
                </Button>
              )}
            {current.status === 'APPROVED' && access('attendance.lock') && (
              <Button disabled={busy} onClick={() => decision('lock')}>
                Lock approved attendance
              </Button>
            )}
            {['APPROVED', 'LOCKED'].includes(current.status) &&
              access('attendance.reopen') && (
                <Button
                  variant="outline"
                  disabled={
                    busy || !reason.trim() || detail.data.payrollFinalized
                  }
                  onClick={() => decision('reopen')}
                >
                  Reopen attendance
                </Button>
              )}
          </div>
          <h3 className="font-semibold">Decision history</h3>
          <ol className="space-y-2 text-sm">
            {current.decisions.map((d) => (
              <li key={d.id} className="border-t pt-2">
                <strong>{d.action.replaceAll('_', ' ')}</strong> · {d.reason}
                <p className="text-xs text-muted-foreground">
                  {new Date(d.createdAt).toLocaleString()} · {d.actorUserId}
                </p>
              </li>
            ))}
          </ol>
          <details className="rounded border p-3 text-sm">
            <summary className="font-medium cursor-pointer">
              Tenant audit history
            </summary>
            <ol className="space-y-2 mt-2">
              {detail.data.audit.map((a) => (
                <li key={a.id} className="border-t pt-2">
                  {a.action}
                  <p className="text-xs text-muted-foreground">
                    {new Date(a.createdAt).toLocaleString()} · {a.actorUserId}
                  </p>
                  {a.metadata != null && (
                    <pre className="text-xs break-all whitespace-pre-wrap">
                      {JSON.stringify(a.metadata)}
                    </pre>
                  )}
                </li>
              ))}
            </ol>
          </details>
        </section>
      )}
    </div>
  );
}
