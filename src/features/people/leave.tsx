'use client';

import { Loader } from '@/components/ui/loader';
import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getSession } from '@/lib/auth-api';
import { apiRequest } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { StatusBadge, ConfirmButton, useList } from '@/components/ui/workspace';
import { Editor, Loading, value, message } from '../organization/shared';
import { Tabs, CalendarList, type Schedule } from './schedule';
import { useSave, link, download, type Item } from './shared';
import { Rules, readRules, type Rule } from './leave-rules';
type Kind = Item & {
  code: string;
  description: string;
  active: boolean;
  paid: boolean;
  allocated: boolean;
};
type Policy = Item & {
  created: string;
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
        Supporting file {b.rule.attachment ? '(required)' : '(optional)'}
        <input
          className="field"
          type="file"
          name="file"
          required={b.rule.attachment}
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
  const q = useLeave(mode, tab === balances || mode === 'self');
  if (q.error || !q.data) return <Loading error={q.error} retry={q.refetch} />;
  const d = q.data,
    active = d.types.filter((t) => t.active),
    mine = d.employees[0]?.balances.filter((b) => b.type.active) ?? [];
  const queue = ['inbox', 'history', 'monitor'].includes(mode);
  const tabs = [
    ...(d.manage && configurationOnly ? [types, policies, assign] : []),
    ...(!configurationOnly && (d.manage || mode === 'self') ? [balances] : []),
    ...(!configurationOnly ? [apps, calendar] : []),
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
      title: p ? 'Publish revised policy' : 'New leave policy',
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
              {d.policies.map((p) => (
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
        {tab === types ? (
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
            headers={['Version', 'Rules', 'Actions']}
            rows={d.policies.map((p) => ({
              key: p.id,
              filter: p.id === defaultPolicy?.id ? 'Default' : 'Published',
              search:
                p.name + ' ' + p.leaveRules.map((r) => r.type.name).join(' '),
              cells: [
                policyName(p),
                p.leaveRules.map((r) => (
                  <p key={r.type.id}>
                    {r.type.name} /{' '}
                    {r.type.allocated
                      ? r.config.annual + ' per year, ' + r.config.frequency
                      : 'Unallocated'}
                  </p>
                )),
                <button key="edit" className={link} onClick={() => publish(p)}>
                  Review / revise
                </button>,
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
