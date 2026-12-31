'use client';

import { Loader } from '@/components/ui/loader';
import { useState, type ReactNode, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getSession } from '@/lib/auth-api';
import { apiRequest } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { StatusBadge, ConfirmButton, useList } from '@/components/ui/workspace';
import { Editor, Loading, value, message } from '../organization/shared';
import { Tabs, CalendarList, type Schedule } from './schedule';
import { useSave, link, download, type Item } from './shared';
import { Rules, readRules, type Rule, type ScopeMasters } from './leave-rules';
type Kind = Item & {
  code: string;
  description: string;
  active: boolean;
  paid: boolean;
  allocated: boolean;
};
type Policy = Item & {
  created: string;
  approvalStatus: string;
  createdBy: string | null;
  leaveRules: { config: Rule; type: Kind }[];
};
type Balance = {
  type: Kind;
  rule: Rule;
  available: string | null;
  reserved: string;
  used: string;
  adjustments: string;
  entitlement: string;
};
type Employee = Item & {
  assigned: boolean;
  own: boolean;
  policyId?: string;
  balances: Balance[];
};
type Application = {
  professional: string;
  version: number;
  redacted: boolean;
  progress: {
    request: string;
    outcome: string;
    labels: string[];
    name: string;
    assigned: string[];
    stage: number;
    total: number;
    pending: boolean;
    choices: Item[];
  };
  id: string;
  typeId?: string | null;
  employee: string;
  type: string;
  start: string;
  end: string;
  part: string;
  days: string;
  status: string;
  cancelling: boolean;
  own: boolean;
  review: boolean;
  reason: string;
  filename?: string;
  history: {
    id: string;
    created: string;
    action: string;
    reason: string;
    actor: string;
    assigned?: string[];
    previous?: string[];
    stage?: number;
  }[];
};
type Data = Schedule & {
  manage: boolean;
  types: Kind[];
  policies: Policy[];
  canApprovePolicies: boolean;
  approvalOptions: { id: string; name: string }[];
  scopeMasters: ScopeMasters;
  leaveFormulas: {
    id: string;
    code: string;
    version: number;
    effectiveFrom: string;
  }[];
  viewerId: string;
  config?: { month: number; cycle: string; policyId: string };
  employees: Employee[];
  applications: Application[];
};
type Mode = 'inbox' | 'history' | 'monitor' | 'self' | 'admin' | 'team';
type Dialog = {
  title: string;
  fields: ReactNode;
  save?: (form: FormData) => void;
};
const conversions = 'Leave Conversions';
const encashments = 'Leave Encashment';
const accruals = 'Leave Accrual';
const types = 'Leave Types',
  policies = 'Leave Policies',
  assign = 'Policy Assignments',
  balances = 'Leave Balances',
  apps = 'Leave Applications',
  calendar = 'Leave Calendar';
const short = (s: string) => s.slice(0, 10);
const policyName = (p: Policy) =>
  p.name + ' / ' + p.created.slice(0, 19).replace('T', ' ') + ' UTC';
export function post<T>(path: string, body: object) {
  return apiRequest<T>('/leave/' + path, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
export function useLeave(mode: Mode, sync: boolean, enabled = true) {
  const session = useQuery({
    queryKey: ['auth', 'session'],
    queryFn: getSession,
  });
  return useQuery({
    queryKey: ['organization', session.data?.session.id, 'leave', mode, sync],
    enabled: enabled && !!session.data,
    queryFn: () => post<Data>('workspace/' + mode, { sync }),
    gcTime: 0,
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: true,
  });
}
export function MyBalances() {
  const q = useLeave('self', true);
  const rows = q.data?.employees[0]?.balances ?? [];
  return (
    <section className="panel text-sm">
      <h2>Available leave</h2>
      {q.error ? (
        <p className="text-muted">{message(q.error)}</p>
      ) : !q.data ? (
        <Loader label="Loading leave balances" />
      ) : !rows.length ? (
        'No policy assigned.'
      ) : (
        rows.map((b) => (
          <div
            key={b.type.id}
            className="flex justify-between border-b border-border py-2"
          >
            {b.type.name}
            <strong>{b.available ?? 'Unallocated'}</strong>
          </div>
        ))
      )}
    </section>
  );
}
export function Table({
  headers,
  rows,
}: {
  headers: string[];
  rows: { key: string; filter: string; search: string; cells: ReactNode[] }[];
}) {
  const [filter, set] = useState('');
  const list = useList(
    rows.filter((r) => !filter || r.filter === filter),
    (r) => r.search + ' ' + r.filter,
    'Search records',
  );
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {list.controls}
        <select
          className="field"
          aria-label="Filter records"
          value={filter}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">All records</option>
          {Array.from(new Set(rows.map((x) => x.filter))).map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      <div className="workspace-table overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-muted">
            <tr>
              {headers.map((h) => (
                <th className="px-2 py-3 font-medium" key={h}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.rows.map((r) => (
              <tr key={r.key} className="border-t border-border">
                {r.cells.map((c, i) => (
                  <td className="px-2 py-3" key={headers[i]}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!list.rows.length && (
        <p className="py-4 text-muted">No matching records.</p>
      )}
    </>
  );
}
function RequestFields({ rows }: { rows: Balance[] }) {
  const [id, set] = useState(rows[0]?.type.id ?? ''),
    [start, from] = useState(''),
    [end, to] = useState(''),
    [part, choose] = useState('');
  const b = rows.find((b) => b.type.id === id);
  const selected = part || (b?.rule.full ? 'Full' : 'AM');
  const query = {
    typeId: id,
    start,
    end: selected === 'Full' ? end : start,
    part: selected,
  };
  const q = useQuery({
    queryKey: ['leave-preview', query],
    queryFn: () =>
      post<{ days: string; available: string | null }>('preview', query),
    enabled: !!(id && start && query.end),
    gcTime: 0,
    retry: false,
  });
  if (!b) return <p>No eligible types.</p>;
  const attachmentRequired =
    b.rule.attachment ||
    !!(
      b.rule.application?.attachmentAfterDays &&
      q.data &&
      Number(q.data.days) >= Number(b.rule.application.attachmentAfterDays)
    );
  return (
    <>
      <label>
        Leave type
        <select
          className="field"
          name="typeId"
          value={id}
          onChange={(e) => {
            set(e.target.value);
            choose('');
          }}
        >
          {rows.map((r) => (
            <option value={r.type.id} key={r.type.id}>
              {r.type.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Day portion
        <select
          className="field"
          name="part"
          value={selected}
          onChange={(e) => choose(e.target.value)}
        >
          {b.rule.full && <option>Full</option>}
          {b.rule.half && (
            <>
              <option>AM</option>
              <option>PM</option>
            </>
          )}
        </select>
      </label>
      <label>
        Start
        <input
          required
          className="field"
          type="date"
          name="start"
          value={start}
          onChange={(e) => from(e.target.value)}
        />
      </label>
      <label>
        End
        <input
          required
          className="field"
          type="date"
          name="end"
          min={start}
          readOnly={selected !== 'Full'}
          value={query.end}
          onChange={(e) => to(e.target.value)}
        />
      </label>
      <div
        className="sm:col-span-2 rounded-lg bg-surface-raised p-3"
        aria-live="polite"
      >
        Available {q.data?.available ?? b.available ?? 'Unallocated'} &middot;
        Deductible {q.data?.days ?? '-'} days
        <p className="text-muted">
          {b.rule.min} to {b.rule.max} days / {b.rule.advance} days notice /{' '}
          {b.rule.back} days backdating
        </p>
        {q.error && <p className="text-rose-700">{message(q.error)}</p>}
      </div>
      <label className="sm:col-span-2">
        Reason
        <textarea className="field" name="reason" required maxLength={1000} />
      </label>
      <label className="sm:col-span-2">
        Supporting file {attachmentRequired ? '(required)' : '(optional)'}
        <input
          className="field"
          type="file"
          name="file"
          required={attachmentRequired}
        />
      </label>
    </>
  );
}
function Detail({
  a,
  mode,
  today,
  act,
}: {
  a: Application;
  mode: Mode;
  today: string;
  act: (action: string, reason: string, target?: string) => void;
}) {
  const [reason, set] = useState('');
  const [target, pick] = useState('');
  const p = a.progress;
  const reassign = mode === 'monitor' && p.pending && !a.own;
  const decide = (action: string) => {
    if (
      window.confirm(
        action +
          ' this ' +
          (a.cancelling ? 'cancellation' : 'leave request') +
          '?',
      )
    )
      act(action, reason, target);
  };
  const actions =
    mode === 'self' && a.own
      ? a.status === 'Pending'
        ? ['Withdraw']
        : a.status === 'Approved' &&
            !a.cancelling &&
            short(a.start) >= short(today)
          ? ['Request cancellation']
          : []
      : mode !== 'self' && a.review && (a.status === 'Pending' || a.cancelling)
        ? ['Approve', 'Reject']
        : [];
  return (
    <div className="space-y-3 break-words sm:col-span-2">
      <strong>
        {a.employee} / {a.type}
      </strong>
      <p>
        {short(a.start)} to {short(a.end)} &middot; {a.part} &middot; {a.days}{' '}
        days
      </p>
      <p className="text-muted">{a.professional}</p>
      <p>{a.reason}</p>
      <p>
        <strong>{p.name}</strong> / Stage {p.stage} of {p.total}
      </p>
      <ol className="space-y-1 text-muted">
        {p.labels.map((label, i) => (
          <li key={i}>
            Stage {i + 1} / {label} /{' '}
            {i + 1 < p.stage
              ? 'Completed'
              : i + 1 === p.stage
                ? p.outcome
                : p.pending
                  ? 'Upcoming'
                  : 'Closed'}
          </li>
        ))}
      </ol>
      {p.pending && <p>Awaiting {p.assigned.join(', ') || 'assignment'}</p>}
      {a.filename && (
        <button
          type="button"
          className={link}
          onClick={() =>
            download('/leave/applications/' + a.id + '/file', a.filename!)
          }
        >
          {a.filename}
        </button>
      )}
      {a.history.map((h) => (
        <div key={h.id} className="border-t border-border pt-2">
          <strong>{h.action}</strong> {h.reason}
          {h.previous?.length ? (
            <p>Assigned to {h.previous.join(', ')}</p>
          ) : null}
          {h.stage &&
            h.assigned &&
            [
              'Submitted',
              'Approve stage',
              'Approve cancellation stage',
              'Reassign',
              'Request cancellation',
            ].includes(h.action) && (
              <p>
                Stage {h.stage} / {h.assigned.join(', ') || 'Unassigned'}
              </p>
            )}
          <p className="text-xs text-muted">
            {new Date(h.created).toLocaleString()} / {h.actor}
          </p>
        </div>
      ))}
      <p>Leave status / {a.status}</p>
      {a.cancelling && (
        <p className="text-amber-700">
          Cancellation pending. Leave remains approved.
        </p>
      )}
      {reassign && (
        <label>
          Reassign stage
          <select
            className="field"
            value={target}
            onChange={(e) => pick(e.target.value)}
          >
            <option value="">
              {p.choices.length
                ? 'Select an approver'
                : 'No other authorized approvers'}
            </option>
            {p.choices.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {(actions.length > 0 || reassign) && (
        <>
          <label>
            Comment (required for rejection or reassignment)
            <textarea
              className="field"
              value={reason}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <div className="flex gap-2">
            {reassign && (
              <Button
                type="button"
                disabled={!target || !reason.trim()}
                onClick={() => decide('Reassign')}
              >
                Reassign
              </Button>
            )}
            {actions.map((action) => (
              <Button
                type="button"
                key={action}
                variant={action === 'Reject' ? 'outline' : 'default'}
                disabled={action === 'Reject' && !reason.trim()}
                onClick={() => decide(action)}
              >
                {action}
                {a.cancelling ? ' cancellation' : ''}
              </Button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

type AccrualRow = {
  id: string;
  employeeName: string;
  type: Kind;
  amount: string;
  status: string;
  stageIndex: number;
  evidence: {
    method: string;
    eligibleUnits: string;
    calculatedCredit: string;
    through: string;
  };
  canReview: boolean;
};
export function AccrualRequests() {
  const save = useSave();
  const query = useQuery({
    queryKey: ['organization', 'leave-accrual-requests'],
    queryFn: () => apiRequest<AccrualRow[]>('/leave/accrual-requests'),
  });
  const [reasons, setReasons] = useState<Record<string, string>>({});
  return (
    <div className="space-y-4">
      {query.isLoading && <Loader label="Loading accrual approvals" />}
      {query.error && <p role="alert">{message(query.error)}</p>}
      {query.data?.map((row) => (
        <section key={row.id} className="rounded-lg border p-4 space-y-2">
          <div className="flex justify-between gap-2">
            <strong>
              {row.employeeName} · {row.type.name}
            </strong>
            <StatusBadge status={row.status} />
          </div>
          <p>
            {row.evidence.method} · {row.evidence.eligibleUnits} eligible units
          </p>
          <p>
            {row.amount} days credit adjustment · calculated through{' '}
            {row.evidence.through}
          </p>
          {row.status === 'Pending' && <p>Approval level L{row.stageIndex}</p>}
          {row.canReview && (
            <>
              <label>
                Decision reason
                <input
                  className="field"
                  value={reasons[row.id] ?? ''}
                  onChange={(e) =>
                    setReasons({ ...reasons, [row.id]: e.target.value })
                  }
                />
              </label>
              <div className="flex gap-2">
                {['Approve', 'Reject'].map((action) => (
                  <Button
                    key={action}
                    disabled={
                      save.isPending ||
                      (action === 'Reject' && !reasons[row.id]?.trim())
                    }
                    variant={action === 'Approve' ? 'default' : 'outline'}
                    onClick={() =>
                      save.mutate({
                        path: '/leave/accrual-requests/' + row.id + '/decision',
                        body: {
                          action,
                          stage: row.stageIndex,
                          reason: reasons[row.id] ?? '',
                        },
                      })
                    }
                  >
                    {action}
                  </Button>
                ))}
              </div>
            </>
          )}
        </section>
      ))}
      {query.data?.length === 0 && (
        <p className="text-muted">No accrual approval requests.</p>
      )}
    </div>
  );
}
type ConversionRow = {
  id: string;
  employeeName: string;
  sourceType: Kind;
  targetType: Kind;
  applicationId: string | null;
  application?: { start: string; end: string } | null;
  sourceAmount: string;
  targetAmount: string;
  status: string;
  stageIndex: number;
  canReview: boolean;
  canWithdraw: boolean;
  reason: string;
};
export function ConversionRequests({
  employees,
  applications,
  manage,
  mode,
}: {
  employees: Employee[];
  applications?: Application[];
  manage: boolean;
  mode: Mode;
}) {
  const save = useSave();
  const q = useQuery({
    queryKey: ['organization', 'leave-conversions'],
    queryFn: () => apiRequest<ConversionRow[]>('/leave/conversions'),
  });
  const [employeeId, setEmployee] = useState(employees[0]?.id ?? '');
  const [sourceTypeId, setSource] = useState('');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [applicationId, setApplicationId] = useState('');
  const [decisionReasons, setDecisionReasons] = useState<
    Record<string, string>
  >({});
  const employee = employees.find((e) => e.id === employeeId);
  const available =
    employee?.balances.filter(
      (balance) =>
        balance.type.active &&
        !!balance.rule.conversion &&
        (mode === 'self'
          ? balance.rule.conversion.employeeAllowed
          : balance.rule.conversion.hrAllowed),
    ) ?? [];
  const source =
    available.find((balance) => balance.type.id === sourceTypeId) ??
    available[0];
  function request(event: FormEvent) {
    event.preventDefault();
    if (!source) return;
    save.mutate(
      {
        path: '/leave/conversions',
        body: {
          ...(mode === 'self' ? {} : { employeeId }),
          sourceTypeId: source.type.id,
          amount,
          reason,
        },
      },
      {
        onSuccess: () => {
          setAmount('');
          setReason('');
        },
      },
    );
  }
  const approvedApplications = (applications ?? []).filter(
    (application) =>
      application.status === 'Approved' && !application.cancelling,
  );
  function requestApplied(event: FormEvent) {
    event.preventDefault();
    const application = approvedApplications.find(
      (row) => row.id === applicationId,
    );
    const source = employee?.balances.find(
      (balance) => balance.type.id === application?.typeId,
    );
    if (!application || !source?.rule.conversion) return;
    save.mutate(
      {
        path: '/leave/conversions',
        body: {
          ...(mode === 'self' ? {} : { employeeId }),
          applicationId: application.id,
          sourceTypeId: source.type.id,
          amount: application.days,
          reason,
        },
      },
      {
        onSuccess: () => {
          setApplicationId('');
          setReason('');
        },
      },
    );
  }
  return (
    <div className="space-y-4">
      {(mode === 'self' || (manage && mode === 'admin')) && (
        <form className="workspace-form space-y-3" onSubmit={request}>
          <h2 className="font-semibold">Request balance conversion</h2>
          {mode !== 'self' && (
            <label>
              Employee
              <select
                className="field"
                required
                value={employeeId}
                onChange={(e) => {
                  setEmployee(e.target.value);
                  setSource('');
                }}
              >
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {source ? (
            <>
              <label>
                Source leave
                <select
                  className="field"
                  required
                  value={source.type.id}
                  onChange={(e) => setSource(e.target.value)}
                >
                  {available.map((balance) => (
                    <option key={balance.type.id} value={balance.type.id}>
                      {balance.type.name} ({balance.available} available)
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Source leave days
                <input
                  className="field"
                  required
                  type="number"
                  min="0.0001"
                  step="0.0001"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>
              <p className="text-muted">
                Conversion target:{' '}
                {
                  employee?.balances.find(
                    (b) => b.type.id === source.rule.conversion?.targetTypeId,
                  )?.type.name
                }{' '}
                · {source.rule.conversion?.sourceQuantity} source days for{' '}
                {source.rule.conversion?.targetQuantity} target days
              </p>
              <label>
                Reason
                <textarea
                  className="field"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
              <Button type="submit" disabled={save.isPending}>
                Request conversion
              </Button>
            </>
          ) : (
            <p>No eligible balance conversion policies.</p>
          )}
        </form>
      )}
      {(mode === 'self' || (manage && mode === 'admin')) && (
        <form className="workspace-form space-y-3" onSubmit={requestApplied}>
          <h2 className="font-semibold">
            Convert an approved leave application
          </h2>
          {mode !== 'self' && (
            <label>
              Employee
              <select
                className="field"
                required
                value={employeeId}
                onChange={(e) => {
                  setEmployee(e.target.value);
                  setApplicationId('');
                }}
              >
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Approved leave application
            <select
              className="field"
              required
              value={applicationId}
              onChange={(e) => setApplicationId(e.target.value)}
            >
              <option value="">Select application</option>
              {approvedApplications
                .filter((a) => mode === 'self' || a.employee === employee?.name)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.employee} · {a.type} · {short(a.start)} to {short(a.end)}{' '}
                    · {a.days} days
                  </option>
                ))}
            </select>
          </label>
          <p className="text-muted">
            The target type and approval route come from the source leave type’s
            conversion rule. Dates and approved duration remain unchanged.
          </p>
          <label>
            Reason
            <textarea
              className="field"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <Button type="submit" disabled={save.isPending || !applicationId}>
            Request applied leave conversion
          </Button>
        </form>
      )}
      {q.isLoading && <Loader label="Loading conversion requests" />}
      {q.error && <p role="alert">{message(q.error)}</p>}
      {q.data?.map((row) => (
        <section key={row.id} className="rounded-lg border p-4 space-y-2">
          <div className="flex justify-between gap-2">
            <strong>{row.employeeName}</strong>
            <StatusBadge status={row.status} />
          </div>
          <p>
            {row.sourceAmount} {row.sourceType.name} → {row.targetAmount}{' '}
            {row.targetType.name}
          </p>
          {row.applicationId && (
            <p>
              Applied leave ·{' '}
              {row.application
                ? `${short(row.application.start)} to ${short(row.application.end)}`
                : row.applicationId}
            </p>
          )}
          <p>{row.reason}</p>
          {row.status === 'Pending' && <p>Approval level L{row.stageIndex}</p>}
          {(row.canReview || row.canWithdraw) && (
            <>
              <label>
                Decision reason
                <input
                  className="field"
                  value={decisionReasons[row.id] ?? ''}
                  onChange={(e) =>
                    setDecisionReasons({
                      ...decisionReasons,
                      [row.id]: e.target.value,
                    })
                  }
                />
              </label>
              <div className="flex gap-2">
                {(row.canReview ? ['Approve', 'Reject'] : ['Withdraw']).map(
                  (action) => (
                    <Button
                      key={action}
                      disabled={
                        save.isPending ||
                        (action !== 'Approve' &&
                          !decisionReasons[row.id]?.trim())
                      }
                      variant={action === 'Approve' ? 'default' : 'outline'}
                      onClick={() =>
                        save.mutate({
                          path: '/leave/conversions/' + row.id + '/decision',
                          body: {
                            action,
                            stage: row.stageIndex,
                            reason: decisionReasons[row.id] ?? '',
                          },
                        })
                      }
                    >
                      {action}
                    </Button>
                  ),
                )}
              </div>
            </>
          )}
        </section>
      ))}
      {q.data?.length === 0 && (
        <p className="text-muted">No conversion requests.</p>
      )}
    </div>
  );
}
type EncashmentRow = {
  id: string;
  employeeName: string;
  type: Kind;
  days: string;
  dailyRate: string | null;
  payoutAmount: string | null;
  status: string;
  stageIndex: number;
  reason: string;
  canReview: boolean;
  canWithdraw: boolean;
};
export function EncashRequests({
  employees,
  manage,
  mode,
}: {
  employees: Employee[];
  manage: boolean;
  mode: Mode;
}) {
  const save = useSave();
  const query = useQuery({
    queryKey: ['organization', 'leave-encashments'],
    queryFn: () => apiRequest<EncashmentRow[]>('/leave/encashments'),
  });
  const [employeeId, setEmployee] = useState(employees[0]?.id ?? '');
  const [typeId, setType] = useState('');
  const [days, setDays] = useState('');
  const [reason, setReason] = useState('');
  const [rates, setRates] = useState<Record<string, string>>({});
  const employee = employees.find((row) => row.id === employeeId);
  const options =
    employee?.balances.filter(
      (balance) =>
        !!balance.rule.encashment &&
        (mode === 'self'
          ? balance.rule.encashment.employeeAllowed
          : balance.rule.encashment.hrAllowed),
    ) ?? [];
  const selected =
    options.find((balance) => balance.type.id === typeId) ?? options[0];
  function request(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    save.mutate(
      {
        path: '/leave/encashments',
        body: {
          ...(mode === 'self' ? {} : { employeeId }),
          typeId: selected.type.id,
          days,
          reason,
        },
      },
      {
        onSuccess: () => {
          setDays('');
          setReason('');
        },
      },
    );
  }
  function decide(row: EncashmentRow, action: string) {
    save.mutate({
      path: '/leave/encashments/' + row.id + '/decision',
      body: {
        action,
        stage: row.stageIndex,
        reason: rates['reason-' + row.id] ?? '',
        ...(action === 'Approve' ? { dailyRate: rates[row.id] ?? '' } : {}),
      },
    });
  }
  return (
    <div className="space-y-4">
      {(mode === 'self' || (manage && mode === 'admin')) && (
        <form className="workspace-form space-y-3" onSubmit={request}>
          <h3 className="font-semibold">Request leave encashment</h3>
          {mode !== 'self' && (
            <label>
              Employee
              <select
                className="field"
                required
                value={employeeId}
                onChange={(e) => {
                  setEmployee(e.target.value);
                  setType('');
                }}
              >
                {employees.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Leave type
            <select
              className="field"
              required
              value={selected?.type.id ?? ''}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="">Select leave type</option>
              {options.map((balance) => (
                <option key={balance.type.id} value={balance.type.id}>
                  {balance.type.name} · {balance.available} available · max{' '}
                  {balance.rule.encashment?.maximum}
                </option>
              ))}
            </select>
          </label>
          <label>
            Days to encash
            <input
              className="field"
              type="number"
              required
              min="0.0001"
              max={selected?.rule.encashment?.maximum}
              step="0.0001"
              value={days}
              onChange={(e) => setDays(e.target.value)}
            />
          </label>
          <label>
            Reason
            <textarea
              className="field"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <p className="text-muted">
            The final approver enters the verified daily rate. The approved
            formula calculates the payout, which is added to the current payroll
            as an earning.
          </p>
          <Button type="submit" disabled={save.isPending || !selected}>
            Request encashment
          </Button>
        </form>
      )}
      {query.isLoading && <Loader label="Loading leave encashments" />}
      {query.error && <p role="alert">{message(query.error)}</p>}
      {query.data?.map((row) => (
        <section key={row.id} className="rounded-lg border p-4 space-y-2">
          <div className="flex justify-between gap-2">
            <strong>
              {row.employeeName} · {row.type.name}
            </strong>
            <StatusBadge status={row.status} />
          </div>
          <p>
            {row.days} days
            {row.payoutAmount ? ` · payout ${row.payoutAmount}` : ''}
          </p>
          <p>{row.reason}</p>
          {row.status === 'Pending' && <p>Approval level L{row.stageIndex}</p>}
          {(row.canReview || row.canWithdraw) && (
            <>
              {row.canReview && (
                <label>
                  Verified daily rate
                  <input
                    className="field"
                    type="number"
                    min="0.0001"
                    step="0.0001"
                    value={rates[row.id] ?? ''}
                    onChange={(e) =>
                      setRates({ ...rates, [row.id]: e.target.value })
                    }
                  />
                </label>
              )}
              <label>
                Decision reason
                <input
                  className="field"
                  value={rates['reason-' + row.id] ?? ''}
                  onChange={(e) =>
                    setRates({ ...rates, ['reason-' + row.id]: e.target.value })
                  }
                />
              </label>
              <div className="flex gap-2">
                {(row.canReview ? ['Approve', 'Reject'] : ['Withdraw']).map(
                  (action) => (
                    <Button
                      key={action}
                      disabled={
                        save.isPending ||
                        (action === 'Approve' && !rates[row.id]) ||
                        (action !== 'Approve' &&
                          !rates['reason-' + row.id]?.trim())
                      }
                      variant={action === 'Approve' ? 'default' : 'outline'}
                      onClick={() => decide(row, action)}
                    >
                      {action}
                    </Button>
                  ),
                )}
              </div>
            </>
          )}
        </section>
      ))}
      {query.data?.length === 0 && (
        <p className="text-muted">No leave encashment requests.</p>
      )}
    </div>
  );
}
export function Leave({
  mode,
  initial,
  employeeId,
  configurationOnly = false,
}: {
  mode: Mode;
  initial?: string;
  employeeId?: string;
  configurationOnly?: boolean;
}) {
  const [tab, open] = useState(initial ?? (mode === 'self' ? balances : apps));
  const [dialog, edit] = useState<Dialog | null>(null);
  const [month, pick] = useState<string | null>(null);
  const save = useSave();
  const q = useLeave(
    mode,
    tab === balances ||
      tab === conversions ||
      tab === accruals ||
      tab === encashments ||
      mode === 'self',
  );
  if (q.error || !q.data) return <Loading error={q.error} retry={q.refetch} />;
  const d = q.data,
    active = d.types.filter((t) => t.active),
    mine = d.employees[0]?.balances.filter((b) => b.type.active) ?? [];
  const queue = ['inbox', 'history', 'monitor'].includes(mode);
  const tabs = [
    ...(d.manage && configurationOnly ? [types, policies, assign] : []),
    ...(!configurationOnly && (d.manage || mode === 'self') ? [balances] : []),
    ...(!configurationOnly
      ? [apps, calendar, conversions, encashments, accruals]
      : []),
  ];
  const send = (path: string, body: object) =>
    save.mutate(
      { path: '/leave/' + path, body },
      { onSuccess: () => edit(null) },
    );
  function kind(t?: Kind) {
    edit({
      title: t ? 'Edit leave type' : 'New leave type',
      fields: (
        <>
          <label>
            Name
            <input
              className="field"
              required
              name="name"
              defaultValue={t?.name}
            />
          </label>
          <label>
            Code
            <input
              className="field"
              required
              name="code"
              defaultValue={t?.code}
            />
          </label>
          <label className="sm:col-span-2">
            Description
            <textarea
              className="field"
              name="description"
              defaultValue={t?.description}
            />
          </label>
          {(['active', 'paid', 'allocated'] as const).map((k) => (
            <label key={k} className="capitalize">
              <input type="checkbox" name={k} defaultChecked={t?.[k] ?? true} />{' '}
              {k}
            </label>
          ))}
        </>
      ),
      save: (f) =>
        send('types', {
          id: t?.id,
          name: value(f, 'name'),
          code: value(f, 'code'),
          description: value(f, 'description'),
          paid: f.has('paid'),
          allocated: f.has('allocated'),
          active: f.has('active'),
        }),
    });
  }
  function publish(p?: Policy) {
    edit({
      title: p ? 'Submit revised policy' : 'New leave policy',
      fields: (
        <>
          <label className="sm:col-span-2">
            Policy name
            <input
              className="field"
              name="name"
              required
              defaultValue={p?.name}
            />
          </label>
          <Rules
            types={active}
            approvalOptions={d.approvalOptions}
            leaveFormulas={d.leaveFormulas}
            scopeMasters={d.scopeMasters}
            today={d.today}
            rules={p?.leaveRules.map((r) => r.config) ?? []}
          />
        </>
      ),
      save: (f) =>
        send('policies', { name: value(f, 'name'), rules: readRules(f) }),
    });
  }
  function configure(e?: Employee) {
    edit({
      title: e ? 'Assign policy to ' + e.name : 'Annual cycle and default',
      fields: (
        <>
          {!e && (
            <label>
              First month
              <select
                className="field"
                name="month"
                defaultValue={d.config?.month}
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {new Date(2020, i).toLocaleString('en', { month: 'long' })}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="sm:col-span-2">
            Policy version
            <select
              className="field"
              required={!!e}
              name="policyId"
              defaultValue={e?.policyId ?? d.config?.policyId ?? ''}
            >
              <option value="">No default</option>
              {d.policies
                .filter((p) => p.approvalStatus === 'APPROVED')
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {policyName(p)}
                  </option>
                ))}
            </select>
          </label>
          <p className="sm:col-span-2 text-muted">
            New joiners inherit the default. Assign overrides before processing
            balances. The first assignment locks the cycle month.
          </p>
        </>
      ),
      save: (f) =>
        send('assignments', {
          employeeId: e?.id,
          month: Number(f.get('month')),
          policyId: value(f, 'policyId'),
        }),
    });
  }
  function adjust(e: Employee, b: Balance) {
    edit({
      title: 'Adjust ' + b.type.name,
      fields: (
        <>
          <p className="sm:col-span-2">
            {e.name} / {b.available} available
          </p>
          <label>
            Days (+ credit, - debit)
            <input
              type="number"
              step="0.0001"
              required
              className="field"
              name="amount"
            />
          </label>
          <label>
            Reason
            <input className="field" required name="reason" />
          </label>
        </>
      ),
      save: (f) =>
        send('adjustments', {
          employeeId: e.id,
          typeId: b.type.id,
          amount: value(f, 'amount'),
          reason: value(f, 'reason'),
        }),
    });
  }
  const detail = (a: Application) =>
    edit({
      title: a.status + ' leave',
      fields: (
        <Detail
          mode={mode}
          a={a}
          today={d.today}
          act={(action, reason, target) =>
            send('applications/' + a.id + '/decision', {
              action,
              target,
              reason,
              cancelling: a.cancelling,
              version: a.version,
            })
          }
        />
      ),
    });
  const selected = month ?? d.today.slice(0, 7);
  const visible =
    tab === calendar
      ? d.applications
          .filter(
            (a) =>
              a.status === 'Approved' &&
              a.start.slice(0, 7) <= selected &&
              a.end.slice(0, 7) >= selected,
          )
          .sort((a, b) => a.start.localeCompare(b.start))
      : d.applications;
  const policy = (id?: string) => d.policies.find((p) => p.id === id);
  const defaultPolicy = policy(d.config?.policyId);
  return (
    <div className="space-y-4">
      {!queue && <Tabs active={tab} items={tabs} onChange={open} />}
      <section className="panel text-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2>{tab}</h2>
          {tab === types && <Button onClick={() => kind()}>New type</Button>}
          {tab === policies && (
            <Button disabled={!active.length} onClick={() => publish()}>
              {active.length ? 'New policy' : 'Add an active type first'}
            </Button>
          )}
          {tab === assign && (
            <Button onClick={() => configure()}>Cycle and default</Button>
          )}
          {mode === 'self' && tab !== calendar && (
            <Button
              disabled={!mine.length}
              onClick={() =>
                edit({
                  title: 'Apply for leave',
                  fields: <RequestFields rows={mine} />,
                  save: (f) => send('applications', f),
                })
              }
            >
              Apply for leave
            </Button>
          )}
          {tab === calendar && (
            <input
              aria-label="Calendar month"
              className="field"
              type="month"
              value={selected}
              onChange={(e) => pick(e.target.value || null)}
            />
          )}
        </div>
        {tab === assign && (
          <p className="my-3 text-muted">
            Cycle starts {short(d.config!.cycle)} &middot; Default{' '}
            {defaultPolicy ? policyName(defaultPolicy) : 'Unassigned'}. Set
            overrides before opening balances.
          </p>
        )}
        {tab === balances && (
          <p className="my-3 text-muted">
            Current cycle from {short(d.config!.cycle)}. Credits posted through{' '}
            {short(d.today)}.
          </p>
        )}
        {tab === calendar && (
          <p className="mt-2 text-muted">
            Approved leave overlapping the selected month
          </p>
        )}
        {tab === accruals ? (
          <AccrualRequests />
        ) : tab === conversions ? (
          <ConversionRequests
            employees={d.employees}
            applications={d.applications}
            manage={d.manage}
            mode={mode}
          />
        ) : tab === encashments ? (
          <EncashRequests
            employees={d.employees}
            manage={d.manage}
            mode={mode}
          />
        ) : tab === types ? (
          <Table
            key={tab}
            headers={['Code', 'Name', 'Pay', 'Balance', 'Status', 'Actions']}
            rows={d.types.map((t) => ({
              key: t.id,
              filter: t.active ? 'Active' : 'Inactive',
              search: t.name + ' ' + t.code + ' ' + t.description,
              cells: [
                t.code,
                <div key="name">
                  {t.name}
                  <p className="text-muted">{t.description}</p>
                </div>,
                t.paid ? 'Paid' : 'Unpaid',
                t.allocated ? 'Allocated' : 'Unallocated',
                <StatusBadge
                  key="badge"
                  status={t.active ? 'ACTIVE' : 'INACTIVE'}
                />,
                <div key="actions" className="flex gap-3">
                  <button className={link} onClick={() => kind(t)}>
                    Edit
                  </button>
                  <ConfirmButton
                    label="Delete"
                    message={'Delete ' + t.name + '?'}
                    disabled={save.isPending}
                    onConfirm={() => send('types/' + t.id + '/delete', {})}
                  />
                </div>,
              ],
            }))}
          />
        ) : tab === policies ? (
          <Table
            key={tab}
            headers={['Version', 'Approval', 'Rules', 'Actions']}
            rows={d.policies.map((p) => ({
              key: p.id,
              filter: p.id === defaultPolicy?.id ? 'Default' : p.approvalStatus,
              search:
                p.name + ' ' + p.leaveRules.map((r) => r.type.name).join(' '),
              cells: [
                policyName(p),
                p.approvalStatus,
                p.leaveRules.map((r) => (
                  <p key={r.type.id}>
                    {r.type.name} /{' '}
                    {r.type.allocated
                      ? r.config.annual + ' per year, ' + r.config.frequency
                      : 'Unallocated'}
                  </p>
                )),
                <div key="edit" className="flex gap-2">
                  <button className={link} onClick={() => publish(p)}>
                    Review / revise
                  </button>
                  {d.canApprovePolicies &&
                    p.createdBy !== d.viewerId &&
                    p.approvalStatus === 'PENDING' && (
                      <>
                        <button
                          className={link}
                          onClick={() =>
                            send('policies/' + p.id + '/approve', {})
                          }
                        >
                          Approve
                        </button>
                        <button
                          className={link}
                          onClick={() =>
                            send('policies/' + p.id + '/reject', {})
                          }
                        >
                          Reject
                        </button>
                      </>
                    )}
                </div>,
              ],
            }))}
          />
        ) : tab === assign ? (
          <Table
            key={tab}
            headers={['Employee', 'Policy', 'Source', 'Action']}
            rows={d.employees
              .filter((e) => !employeeId || e.id === employeeId)
              .map((e) => {
                const p = policy(e.policyId),
                  source = e.assigned
                    ? 'Assigned'
                    : p
                      ? 'Default'
                      : 'Unassigned';
                return {
                  key: e.id,
                  filter: source,
                  search: e.name + ' ' + (p?.name ?? ''),
                  cells: [
                    e.name,
                    p ? policyName(p) : '-',
                    source,
                    <button
                      key="assign"
                      className={link}
                      onClick={() => configure(e)}
                    >
                      Assign
                    </button>,
                  ],
                };
              })}
          />
        ) : tab === balances ? (
          <Table
            key={tab}
            headers={[
              'Employee',
              'Type',
              'Allocated',
              'Adjustments',
              'Used',
              'Reserved',
              'Available',
              'Action',
            ]}
            rows={d.employees.flatMap((e) =>
              e.balances.map((b) => ({
                key: e.id + b.type.id,
                filter: b.type.name,
                search: e.name,
                cells: [
                  e.name,
                  b.type.name,
                  b.type.allocated ? b.entitlement : '-',
                  b.adjustments,
                  b.used,
                  b.reserved,
                  b.available ?? 'Unallocated',
                  d.manage && !e.own && b.type.allocated && b.type.active && (
                    <button
                      key="adjust"
                      className={link}
                      onClick={() => adjust(e, b)}
                    >
                      Adjust
                    </button>
                  ),
                ],
              })),
            )}
          />
        ) : (
          <Table
            key={tab}
            headers={[
              'Employee',
              'Type',
              'Dates',
              'Days',
              'Status',
              'Progress',
              'Action',
            ]}
            rows={visible.map((a) => {
              const p = a.progress;
              const status = a.cancelling ? 'Cancellation pending' : a.status;
              const request = p.request;
              const stage = p.pending
                ? p.assigned.join(', ') || 'Unassigned'
                : p.outcome;
              return {
                key: a.id + (a.history[0]?.id ?? ''),
                filter: queue
                  ? stage === 'Unassigned'
                    ? 'Unassigned'
                    : request + ' / ' + (p.pending ? 'Pending' : stage)
                  : status,
                search: [
                  a.employee,
                  a.type,
                  a.start,
                  a.end,
                  a.professional,
                  stage,
                  status,
                  request,
                ].join(' '),
                cells: [
                  a.employee,
                  queue ? request + ' / ' + a.type : a.type,
                  short(a.start) + ' - ' + short(a.end) + ' / ' + a.part,
                  a.days,
                  <StatusBadge
                    key="status"
                    status={queue ? p.outcome : status}
                  />,
                  !a.redacted && (
                    <span key="progress">
                      {p.stage}/{p.total} / {stage}
                    </span>
                  ),
                  !a.redacted && (
                    <button
                      key="open"
                      className={link}
                      onClick={() => detail(a)}
                    >
                      {mode !== 'self' &&
                      a.review &&
                      (a.cancelling || a.status === 'Pending')
                        ? 'Review'
                        : 'Details'}
                    </button>
                  ),
                ],
              };
            })}
          />
        )}
      </section>
      {tab === calendar && <CalendarList data={d} />}
      {dialog && (
        <Editor
          title={dialog.title}
          onClose={() => {
            save.reset();
            edit(null);
          }}
          hideSave={!dialog.save}
          pending={save.isPending}
          error={save.error}
          onSave={(f) => dialog.save?.(f)}
        >
          {dialog.fields}
        </Editor>
      )}
    </div>
  );
}
