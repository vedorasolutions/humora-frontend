'use client';
import { PageHeader, MetricCard } from '@/components/ui/workspace';
import { Users, FileText, ListChecks, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { WorkflowLinks } from '@/features/workspace/functional-areas';
import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api-client';
import { selected } from '@/lib/company';
import { useAccess } from '@/features/workspace/navigation';
import { PayrollOutputs } from '@/features/payroll-outputs/outputs';
import { PayrollReview } from './review';
import { Button } from '@/components/ui/button';
type Data = {
  periods: { id: string; month: string }[];
  employees?: { id: string; code: string; firstName: string }[];
  adjustments?: {
    id: string;
    employeeId: string;
    kind: string;
    amount: string;
    reason: string;
    status: string;
    sourceFinalizedId?: string;
  }[];
  rules?: {
    id: string;
    employeeId: string;
    evidence: string;
    verifiedBy: string | null;
  }[];
  drafts?: { id: string; employeeId: string; revision: number }[];
};
type Result = {
  employeeId: string;
  exception?: string;
  data?: { gross: string; deductions: string; net: string; currency: string };
};
export function Payroll({
  initialPeriod = '',
  reviewId,
}: { initialPeriod?: string; reviewId?: string } = {}) {
  const has = useAccess(),
    [period, setPeriod] = useState(initialPeriod),
    [employees, pick] = useState<string[]>([]),
    [results, setResults] = useState<Result[]>([]),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  const q = useQuery({
    queryKey: ['payroll', selected?.company, period],
    queryFn: () =>
      apiRequest<Data>('/payroll' + (period ? '?periodId=' + period : '')),
    enabled: has('payroll.read'),
  });
  const data = q.data;
  const name = (id: string) =>
    data?.employees?.find((e) => e.id === id)?.code ?? id;
  async function action(path: string, body: object) {
    setBusy(true);
    setMessage('');
    try {
      const v = await apiRequest('/payroll/' + path, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      if (Array.isArray(v)) setResults(v);
      else setMessage('Saved');
      await q.refetch();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }
  function form(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    return Object.fromEntries(new FormData(e.currentTarget));
  }
  const field = 'workspace-input';
  return (
    <main className="space-y-5">
      <PageHeader
        title="Monthly payroll"
        icon="payroll"
        subtitle="Prepare, review and finalize payroll for the selected period."
      >
        <label className="flex flex-wrap items-center gap-3 text-sm font-medium">
          Payroll period{' '}
          <select
            className={field}
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              pick([]);
              setResults([]);
              setMessage('');
            }}
          >
            <option value="">Select month</option>
            {data?.periods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.month}
              </option>
            ))}
          </select>
        </label>
      </PageHeader>
      {period && data?.employees && (
        <section
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
          aria-label="Selected payroll period"
        >
          <MetricCard
            label="Eligible employees"
            value={data.employees.length}
            detail="In the selected period"
            icon={<Users size={19} />}
          />
          <MetricCard
            label="Draft coverage"
            value={new Set(data.drafts?.map((draft) => draft.employeeId)).size}
            detail="Employees with drafts"
            icon={<FileText size={19} />}
          />
          <MetricCard
            label="Pending adjustments"
            value={
              data.adjustments?.filter((row) => row.status === 'PENDING')
                .length ?? 0
            }
            detail="Awaiting review"
            icon={<ListChecks size={19} />}
          />
          <MetricCard
            label="Statutory checks"
            value={data.rules?.filter((row) => !row.verifiedBy).length ?? 0}
            detail="Awaiting verification"
            icon={<ShieldCheck size={19} />}
          />
        </section>
      )}
      <section className="panel space-y-3">
        <h2>Period workflow</h2>
        <ol className="payroll-steps">
          <li>Confirm effective salary and locked attendance.</li>
          <li>Preview readiness, process drafts and resolve adjustments.</li>
          <li>Submit for independent review and finalize.</li>
          <li>Generate, review and publish payslips; lock the period.</li>
        </ol>
        <WorkflowLinks
          actions={[
            {
              title: 'Salary assignments',
              description:
                'Confirm employee compensation and effective salary.',
              href: '/app/salary-setup?section=assignments',
            },
            {
              title: 'Attendance monthly close',
              description:
                'Resolve exceptions and lock attendance for the month.',
              href:
                '/app/attendance?section=review' +
                (data?.periods.find((p) => p.id === period)?.month
                  ? '&month=' + data.periods.find((p) => p.id === period)!.month
                  : ''),
            },
            {
              title: 'Payslips and reports',
              description: 'Review payroll outputs, registers and publication.',
              href:
                '/app/payroll-outputs' +
                (period ? '?period=' + encodeURIComponent(period) : ''),
            },
          ]}
        />
        {period && (
          <Link href="#payroll-review" className="underline text-sm">
            Go to review and finalization
          </Link>
        )}
      </section>
      {q.error && <p role="alert">{q.error.message}</p>}
      {has('payroll.configure') && (
        <details className="workspace-form">
          <summary>Create payroll period</summary>
          <form
            className="flex flex-wrap gap-2 p-3"
            onSubmit={(e) => {
              const b = form(e);
              void action('periods', {
                ...b,
                requiredCodes: String(b.codes)
                  .split(',')
                  .map((x) => x.trim())
                  .filter(Boolean),
              });
            }}
          >
            <input
              aria-label="Payroll month"
              className={field}
              name="month"
              type="month"
              required
            />
            <input
              className={field}
              name="codes"
              placeholder="Applicable STAT codes, comma separated"
            />
            <input
              required
              name="reason"
              className={field}
              placeholder="Statutory applicability assessment"
            />
            <Button disabled={busy}>Create period</Button>
          </form>
        </details>
      )}
      {period && (
        <>
          <section className="workspace-form space-y-3">
            <h2>Eligible employees</h2>
            {data?.employees?.map((e) => (
              <label key={e.id} className="block">
                <input
                  type="checkbox"
                  checked={employees.includes(e.id)}
                  onChange={(v) =>
                    pick(
                      v.target.checked
                        ? [...employees, e.id]
                        : employees.filter((x) => x !== e.id),
                    )
                  }
                />{' '}
                {e.code} · {e.firstName}
              </label>
            ))}
            <div className="flex gap-2">
              {['preview', 'process', 'recalculate']
                .filter((x) => x === 'preview' || has('payroll.process'))
                .map((x) => (
                  <Button
                    disabled={!employees.length || busy}
                    key={x}
                    onClick={() =>
                      action(x, { periodId: period, employeeIds: employees })
                    }
                  >
                    {x === 'preview'
                      ? 'Check readiness and preview'
                      : x === 'process'
                        ? 'Process drafts'
                        : 'Recalculate drafts'}
                  </Button>
                ))}
            </div>
          </section>
          {employees.length === 1 && has('payroll.adjust') && (
            <form
              className="flex gap-2 flex-wrap"
              onSubmit={(e) =>
                action('adjustments', {
                  ...form(e),
                  periodId: period,
                  employeeId: employees[0],
                })
              }
            >
              <select
                name="kind"
                aria-label="Adjustment type"
                className={field}
              >
                <option>EARNING</option>
                <option>DEDUCTION</option>
                <option>OT_RATE</option>
              </select>
              <input
                className={field}
                name="amount"
                placeholder="Amount"
                required
              />
              <input
                className={field}
                name="reason"
                placeholder="Adjustment reason"
                required
              />
              <input
                className={field}
                name="sourceFinalizedId"
                placeholder="Earlier finalized payroll ID (correction)"
              />
              <Button disabled={busy}>Request adjustment</Button>
            </form>
          )}
          {data?.adjustments?.map((x) => (
            <div key={x.id}>
              {name(x.employeeId)} · {x.kind} {x.amount} · {x.reason} ·{' '}
              {x.status}
              {x.sourceFinalizedId && (
                <span> · Correction of {x.sourceFinalizedId}</span>
              )}{' '}
              {x.status === 'PENDING' &&
                has('payroll.review_adjustment') &&
                ['approve', 'reject'].map((v) => (
                  <Button
                    key={v}
                    disabled={busy}
                    onClick={() => action('adjustments/' + x.id + '/' + v, {})}
                  >
                    {v}
                  </Button>
                ))}
            </div>
          ))}
          {employees.length === 1 && has('payroll.configure') && (
            <details>
              <summary>Configure statutory rule</summary>
              <form
                className="grid gap-2"
                onSubmit={(e) => {
                  const b = form(e);
                  try {
                    void action('statutory', {
                      ...b,
                      periodId: period,
                      employeeId: employees[0],
                      bindings: JSON.parse(String(b.bindings)),
                    });
                  } catch {
                    setMessage('Enter valid JSON bindings');
                  }
                }}
              >
                <input
                  required
                  name="formulaId"
                  placeholder="Approved statutory version ID"
                  className={field}
                />
                <select name="category" className={field}>
                  <option>EMPLOYEE_DEDUCTION</option>
                  <option>EMPLOYER_CONTRIBUTION</option>
                </select>
                <textarea
                  required
                  name="bindings"
                  placeholder='Formula inputs, e.g. {"APPLICABLE_PF_WAGES":"GROSS"}'
                  className={field}
                />
                <input
                  required
                  name="reason"
                  placeholder="Verification evidence and applicability"
                  className={field}
                />
                <Button disabled={busy}>Submit rule for verification</Button>
              </form>
            </details>
          )}
          {data?.rules?.map((x) => (
            <p key={x.id}>
              {name(x.employeeId)} · {x.evidence} ·{' '}
              {x.verifiedBy ? 'Verified' : 'Awaiting verification'}{' '}
              {!x.verifiedBy && has('payroll.verify_statutory') && (
                <Button
                  disabled={busy}
                  onClick={() => action('statutory/' + x.id + '/verify', {})}
                >
                  Verify rule
                </Button>
              )}
            </p>
          ))}
          {results.map((x) => (
            <details key={x.employeeId}>
              <summary>
                {name(x.employeeId)} ·{' '}
                {x.exception ?? 'Net ' + x.data?.currency + ' ' + x.data?.net}
              </summary>
              <pre className="overflow-auto">{JSON.stringify(x, null, 2)}</pre>
            </details>
          ))}
          {data?.drafts?.length ? (
            <section>
              <h2>Calculation history</h2>
              {data.drafts.map((x) => (
                <Button
                  key={x.id}
                  variant="outline"
                  onClick={async () => {
                    try {
                      setResults([
                        await apiRequest<Result>('/payroll/drafts/' + x.id),
                      ]);
                    } catch (e) {
                      setMessage(String(e));
                    }
                  }}
                >
                  {name(x.employeeId)} · Revision {x.revision}
                </Button>
              ))}
            </section>
          ) : null}
        </>
      )}
      {period && (
        <section id="payroll-review">
          <PayrollReview
            key={period}
            period={period}
            initialReviewId={period === initialPeriod ? reviewId : undefined}
            month={data?.periods.find((p) => p.id === period)?.month ?? ''}
            drafts={data?.drafts ?? []}
            name={name}
            refresh={() => q.refetch()}
          />
        </section>
      )}
      {period && has('payroll.read') && (
        <section id="payroll-outputs">
          <PayrollOutputs
            key={period}
            fixedSection="payslips"
            fixedPeriod={period}
          />
        </section>
      )}
      <p role="status">{message}</p>
    </main>
  );
}
