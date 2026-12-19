'use client';
import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api-client';
import { selected } from '@/lib/company';
import { useAccess } from '@/features/workspace/navigation';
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
export function Payroll() {
  const has = useAccess(),
    [period, setPeriod] = useState(''),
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
  const field = 'border rounded p-2';
  return (
    <main className="space-y-5">
      <h1 className="text-2xl font-semibold">Payroll</h1>
      {q.error && <p role="alert">{q.error.message}</p>}
      {has('payroll.configure') && (
        <details>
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
      <label>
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
      {period && (
        <>
          <section className="space-y-2">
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
        <PayrollReview
          key={period}
          period={period}
          month={data?.periods.find((p) => p.id === period)?.month ?? ''}
          drafts={data?.drafts ?? []}
          name={name}
          refresh={() => q.refetch()}
        />
      )}
      <p role="status">{message}</p>
    </main>
  );
}
