'use client';
import { PageHeader } from '@/components/ui/workspace';
import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/api-client';
import { selected } from '@/lib/company';
import { useAccess } from '@/features/workspace/navigation';

type Stage = { primary: string; fallback: string };
type Workflow = {
  id: string;
  version: number;
  effectiveMonth: string;
  stages: Stage[];
};
type Review = {
  id: string;
  employeeId: string;
  draftId: string;
  version: number;
  stageIndex: number;
  status: string;
  digest: string;
};
type Finalized = {
  id: string;
  reviewId: string;
  employeeId: string;
  finalizedAt: string;
};
type Reversal = {
  id: string;
  finalizedId: string;
  status: string;
  reason: string;
  reversalData?: unknown;
  createdBy: string;
  reviewedBy?: string;
  reviewedAt?: string;
};
type Ledger = { code: string; category: string; amount: string };
type Detail = {
  review: Review;
  statutoryAssessment: {
    requiredCodes: string[];
    reason: string;
    status: string;
  };
  draft: {
    id: string;
    revision: number;
    data: {
      currency: string;
      gross: string;
      deductions: string;
      net: string;
      employerContributions: string;
      ledger: Ledger[];
      trace: unknown[];
    };
  };
  stages: Stage[];
  decisions: {
    id: string;
    action: string;
    actorUserId: string;
    reason: string;
    createdAt: string;
  }[];
  assigned: { id: string; name: string }[];
  canApprove: boolean;
  canFinalize?: boolean;
  canWithdraw?: boolean;
  exception: string | null;
  finalized?: Finalized;
};
type Props = {
  period: string;
  month: string;
  drafts: { id: string; employeeId: string; revision: number }[];
  name: (id: string) => string;
  refresh: () => Promise<unknown>;
  initialReviewId?: string;
  configurationOnly?: boolean;
};
const field = 'workspace-input';
export function PayrollReview({
  period,
  month,
  drafts,
  name,
  refresh,
  initialReviewId,
  configurationOnly = false,
}: Props) {
  const client = useQueryClient();
  const has = useAccess(),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [reason, setReason] = useState(''),
    [detailId, setDetailId] = useState(initialReviewId ?? ''),
    [picked, setPicked] = useState<string[]>([]),
    [stages, setStages] = useState<Stage[]>([{ primary: '', fallback: '' }]),
    [effective, setEffective] = useState(month);
  const hierarchy = useQuery({
    queryKey: ['payroll-workflows', selected?.company],
    queryFn: () =>
      apiRequest<{ rows: Workflow[]; options: { id: string; name: string }[] }>(
        '/payroll/review/workflows',
      ),
  });
  const list = useQuery({
    queryKey: ['payroll-reviews', selected?.company, period],
    queryFn: () =>
      apiRequest<{
        reviews: Review[];
        finalized: Finalized[];
        reversals: Reversal[];
        locked: boolean;
      }>('/payroll/review?periodId=' + period),
    enabled: !!period,
  });
  const detail = useQuery({
    queryKey: ['payroll-review-detail', selected?.company, detailId],
    queryFn: () => apiRequest<Detail>('/payroll/review/' + detailId),
    enabled: !!detailId,
  });
  const latest = drafts.filter(
    (x) =>
      !drafts.some(
        (y) => y.employeeId === x.employeeId && y.revision > x.revision,
      ),
  );
  async function act(path: string, body: object) {
    setBusy(true);
    setMessage('');
    try {
      const result = await apiRequest<{
        status?: string;
        exceptions?: { exception: string }[];
        id?: string;
      }>('/payroll/review/' + path, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setMessage(
        result.status === 'INVALIDATED'
          ? (result.exceptions?.map((x) => x.exception).join(' · ') ??
              'Approval invalidated')
          : 'Saved',
      );
      await Promise.all([
        hierarchy.refetch(),
        period ? list.refetch() : Promise.resolve(),
        detailId ? detail.refetch() : Promise.resolve(),
        refresh(),
        client.invalidateQueries({
          queryKey: ['payroll-payslips', selected?.company, period],
        }),
        client.invalidateQueries({ queryKey: ['organization'] }),
      ]);
      if (path === 'submit' && result.id) setDetailId(result.id);
      setPicked([]);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }
  function configure(e: FormEvent) {
    e.preventDefault();
    void act('workflows', { effectiveMonth: effective, stages });
  }
  function batch(finalize: boolean) {
    const reviews =
      list.data?.reviews
        .filter((x) => picked.includes(x.id))
        .map((x) => ({ id: x.id, stage: x.stageIndex })) ?? [];
    void act(finalize ? 'finalize' : 'approve', {
      reviews,
      reason: reason || undefined,
    });
  }
  const current = detail.data;
  return (
    <section className="workspace-form space-y-4">
      {!configurationOnly && (
        <h2 className="text-xl font-semibold">Payroll approval and locking</h2>
      )}
      {hierarchy.error && <p role="alert">{hierarchy.error.message}</p>}
      {list.error && <p role="alert">{list.error.message}</p>}
      <details
        open={configurationOnly || undefined}
        className="border rounded p-3"
      >
        <summary className="font-medium cursor-pointer">
          Approval hierarchy
        </summary>
        {hierarchy.data?.rows.map((w) => (
          <p className="text-sm py-1" key={w.id}>
            Version {w.version} · {w.effectiveMonth} ·{' '}
            {w.stages
              .map(
                (s) =>
                  hierarchy.data?.options.find((o) => o.id === s.primary)
                    ?.name ?? s.primary,
              )
              .join(' → ')}
          </p>
        ))}
        {has('payroll.configure') && (
          <form onSubmit={configure} className="space-y-2 mt-3">
            <label className="block">
              Effective month{' '}
              <input
                className={field}
                type="month"
                required
                value={effective}
                onChange={(e) => setEffective(e.target.value)}
              />
            </label>
            {stages.map((s, i) => (
              <div className="flex flex-wrap gap-2 items-center" key={i}>
                <span>Stage {i + 1}</span>
                {(['primary', 'fallback'] as const).map((k) => (
                  <select
                    key={k}
                    aria-label={'Stage ' + (i + 1) + ' ' + k}
                    required={k === 'primary'}
                    className={field}
                    value={s[k]}
                    onChange={(e) =>
                      setStages((old) =>
                        old.map((x, n) =>
                          n === i ? { ...x, [k]: e.target.value } : x,
                        ),
                      )
                    }
                  >
                    <option value="">
                      {k === 'primary'
                        ? 'Select approver'
                        : 'Optional fallback'}
                    </option>
                    {hierarchy.data?.options.map((o) => (
                      <option value={o.id} key={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                ))}
                {stages.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setStages((old) => old.filter((_, n) => i !== n))
                    }
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={stages.length >= 5}
                onClick={() =>
                  setStages((old) => [...old, { primary: '', fallback: '' }])
                }
              >
                Add stage
              </Button>
              <Button disabled={busy}>Save workflow version</Button>
            </div>
          </form>
        )}
      </details>
      {!configurationOnly && (
        <>
          <label className="block">
            Decision reason{' '}
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={field + ' w-full'}
              placeholder="Required for rejection, closure and reversal"
            />
          </label>
          {list.data?.locked && (
            <p className="font-semibold">Payroll period locked</p>
          )}
          <div className="workspace-table overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b">
                  <th>Select</th>
                  <th>Employee</th>
                  <th>Draft</th>
                  <th>Review status</th>
                  <th>Stage</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {latest.map((d) => {
                  const r = list.data?.reviews.find(
                      (x) => x.employeeId === d.employeeId,
                    ),
                    final = list.data?.finalized.find(
                      (x) => x.employeeId === d.employeeId,
                    );
                  return (
                    <tr key={d.id} className="border-b">
                      <td className="p-2">
                        {r && ['SUBMITTED', 'APPROVED'].includes(r.status) && (
                          <input
                            type="checkbox"
                            aria-label={'Select ' + name(d.employeeId)}
                            checked={picked.includes(r.id)}
                            onChange={(e) =>
                              setPicked((old) =>
                                e.target.checked
                                  ? [...old, r.id]
                                  : old.filter((x) => x !== r.id),
                              )
                            }
                          />
                        )}
                      </td>
                      <td>{name(d.employeeId)}</td>
                      <td>{d.revision}</td>
                      <td>{final ? 'FINALIZED' : (r?.status ?? 'DRAFT')}</td>
                      <td>{r ? r.stageIndex + 1 : '—'}</td>
                      <td className="flex flex-wrap gap-2 p-2">
                        {r && (
                          <Button
                            variant="outline"
                            onClick={() => setDetailId(r.id)}
                          >
                            Review details
                          </Button>
                        )}
                        {!final &&
                          !list.data?.locked &&
                          has('payroll.process') &&
                          (!r ||
                            ['REJECTED', 'INVALIDATED'].includes(r.status) ||
                            r.draftId !== d.id) && (
                            <Button
                              disabled={busy}
                              onClick={() =>
                                act('submit', {
                                  draftId: d.id,
                                  reason: reason || undefined,
                                })
                              }
                            >
                              Submit
                            </Button>
                          )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-2">
            {has('payroll.approve') && (
              <Button
                disabled={
                  busy ||
                  !picked.length ||
                  picked.some(
                    (id) =>
                      list.data?.reviews.find((r) => r.id === id)?.status !==
                      'SUBMITTED',
                  )
                }
                onClick={() => batch(false)}
              >
                Approve selected stage
              </Button>
            )}
            {has('payroll.finalize') && (
              <>
                <Button
                  disabled={
                    busy ||
                    !picked.length ||
                    picked.some(
                      (id) =>
                        list.data?.reviews.find((r) => r.id === id)?.status !==
                        'APPROVED',
                    )
                  }
                  onClick={() => batch(true)}
                >
                  Finalize selected
                </Button>
                <Button
                  variant="outline"
                  disabled={busy || !reason.trim() || list.data?.locked}
                  onClick={() =>
                    act('lock-period', { periodId: period, reason })
                  }
                >
                  Lock entire period
                </Button>
              </>
            )}
          </div>
          {detail.error && <p role="alert">{detail.error.message}</p>}
          {current && (
            <div className="border rounded p-3 space-y-3">
              <h3 className="font-semibold">
                {name(current.review.employeeId)} · Review{' '}
                {current.review.version} · {current.review.status}
              </h3>
              {current.exception && (
                <p role="alert" className="text-red-700 dark:text-red-300">
                  {current.exception}
                </p>
              )}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {(
                  [
                    'gross',
                    'deductions',
                    'net',
                    'employerContributions',
                  ] as const
                ).map((k) => (
                  <div key={k} className="border rounded p-2">
                    <p className="text-sm">
                      {k === 'employerContributions'
                        ? 'Employer contributions'
                        : k}
                    </p>
                    <strong>
                      {current.draft.data.currency} {current.draft.data[k]}
                    </strong>
                  </div>
                ))}
              </div>
              <table className="w-full text-sm text-left">
                <thead>
                  <tr>
                    <th>Component</th>
                    <th>Category</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {current.draft.data.ledger.map((l, i) => (
                    <tr className="border-t" key={i}>
                      <td>{l.code}</td>
                      <td>{l.category}</td>
                      <td>{l.amount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>
                Assigned approvers ·{' '}
                {current.assigned.map((a) => a.name).join(', ') || '—'}
              </p>
              <p className="text-sm">
                Statutory assessment ·{' '}
                {current.statutoryAssessment.requiredCodes.join(', ') ||
                  'None applicable'}{' '}
                · {current.statutoryAssessment.reason}
              </p>
              <p className="text-xs break-all">
                Review fingerprint {current.review.digest}
              </p>
              <div className="flex gap-2 flex-wrap">
                {current.canApprove && has('payroll.approve') && (
                  <>
                    <Button
                      disabled={busy}
                      onClick={() =>
                        act('approve', {
                          reviews: [
                            {
                              id: current.review.id,
                              stage: current.review.stageIndex,
                            },
                          ],
                          reason: reason || undefined,
                        })
                      }
                    >
                      Approve stage
                    </Button>
                    <Button
                      variant="outline"
                      disabled={busy || !reason.trim()}
                      onClick={() =>
                        act(current.review.id + '/reject', {
                          stage: current.review.stageIndex,
                          reason,
                        })
                      }
                    >
                      Reject
                    </Button>
                  </>
                )}
                {current.canFinalize && has('payroll.finalize') && (
                  <Button
                    disabled={busy || !!current.exception}
                    onClick={() =>
                      act('finalize', {
                        reviews: [{ id: current.review.id }],
                        reason: reason || undefined,
                      })
                    }
                  >
                    Finalize and lock
                  </Button>
                )}
                {current.exception && has('payroll.process') && (
                  <Button
                    disabled={busy}
                    onClick={() =>
                      act('submit', {
                        draftId: current.review.draftId,
                        reason: reason || undefined,
                      })
                    }
                  >
                    Resubmit after recalculation
                  </Button>
                )}
              </div>
              {current.canWithdraw && has('payroll.process') && (
                <Button
                  variant="outline"
                  disabled={busy || !reason.trim()}
                  onClick={() =>
                    act(current.review.id + '/withdraw', { reason })
                  }
                >
                  Withdraw review
                </Button>
              )}
              <div className="flex flex-wrap gap-2">
                {list.data?.reviews
                  .filter((r) => r.employeeId === current.review.employeeId)
                  .map((r) => (
                    <Button
                      key={r.id}
                      variant="outline"
                      onClick={() => setDetailId(r.id)}
                      disabled={r.id === current.review.id}
                    >
                      Version {r.version} · {r.status}
                    </Button>
                  ))}
              </div>
              <h4 className="font-medium">Approval history</h4>
              {current.decisions.map((d) => (
                <p key={d.id} className="text-sm">
                  {d.action} · {d.actorUserId} ·{' '}
                  {new Date(d.createdAt).toLocaleString()} · {d.reason}
                </p>
              ))}
              <details>
                <summary>Calculation trace</summary>
                <pre className="overflow-auto text-xs">
                  {JSON.stringify(current.draft.data.trace, null, 2)}
                </pre>
              </details>
              {current.finalized && (
                <p>Immutable finalized payroll · {current.finalized.id}</p>
              )}
            </div>
          )}
          {list.data?.finalized.map((f) => (
            <div key={f.id} className="border rounded p-3">
              <p>
                {name(f.employeeId)} · Finalized{' '}
                {new Date(f.finalizedAt).toLocaleString()}
              </p>
              {has('payroll.reverse') &&
                !list.data?.reversals.some(
                  (r) =>
                    r.finalizedId === f.id &&
                    ['PENDING', 'APPROVED'].includes(r.status),
                ) && (
                  <Button
                    disabled={busy || !reason.trim()}
                    variant="outline"
                    onClick={() =>
                      act('reversals', { finalizedId: f.id, reason })
                    }
                  >
                    Request full reversal
                  </Button>
                )}
              {list.data?.reversals
                .filter((r) => r.finalizedId === f.id)
                .map((r) => (
                  <div key={r.id}>
                    <p>
                      {r.status} · {r.reason} · Requested by {r.createdBy}
                      {r.reviewedBy && (
                        <>
                          {' '}
                          · Reviewed by {r.reviewedBy}
                          {r.reviewedAt && (
                            <> · {new Date(r.reviewedAt).toLocaleString()}</>
                          )}
                        </>
                      )}
                    </p>
                    {r.status === 'PENDING' &&
                      has('payroll.review_reversal') && (
                        <div className="flex gap-2">
                          {['approve', 'reject'].map((v) => (
                            <Button
                              key={v}
                              disabled={busy || !reason.trim()}
                              onClick={() =>
                                act('reversals/' + r.id + '/' + v, { reason })
                              }
                            >
                              {v} reversal
                            </Button>
                          ))}
                        </div>
                      )}
                    {r.reversalData != null && (
                      <details>
                        <summary>Compensating record</summary>
                        <pre className="overflow-x-auto">
                          {JSON.stringify(r.reversalData, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                ))}
            </div>
          ))}
        </>
      )}
      <p role="status">{message}</p>
    </section>
  );
}

export function PayrollConfiguration() {
  const has = useAccess();
  if (!has('payroll.read') || !has('payroll.configure'))
    return <p role="alert">Payroll configuration access required.</p>;
  return (
    <main className="space-y-5">
      <PageHeader
        title="Payroll approval rules"
        icon="settings"
        subtitle="Configure the independent review stages for monthly payroll."
      />
      <PayrollReview
        period=""
        month={new Date().toISOString().slice(0, 7)}
        drafts={[]}
        name={(id) => id}
        refresh={async () => undefined}
        configurationOnly
      />
    </main>
  );
}
