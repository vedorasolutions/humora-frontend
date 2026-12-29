'use client';

import { Loader } from '@/components/ui/loader';
import { PageHeader } from '@/components/ui/workspace';
import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api-client';
import { selected } from '@/lib/company';
import { useAccess } from '@/features/workspace/navigation';
import { Button } from '@/components/ui/button';
import { download } from '@/features/people/shared';
type Period = { id: string; month: string };
type Slip = {
  id: string;
  version: number;
  status: string;
  filename: string;
  createdBy: string;
  reviewedBy?: string;
  reviewReason?: string;
  publishedBy?: string;
  publishedAt?: string;
};
type FinalRow = {
  id: string;
  employeeCode: string;
  employeeName: string;
  currency: string;
  net: string;
  gross: string;
  deductions: string;
  contextSource: string | null;
  maskedAccount: string | null;
  reversal: string | null;
  slips: Slip[];
};
type Brand = {
  id: string;
  version: number;
  companyName: string;
  subtitle: string;
  address: string;
  accent: string;
  footer: string;
  logoId?: string;
};
type Report = {
  columns: string[];
  rows: Record<string, string | number>[];
  count: number;
  page: number;
  limit: number;
  summary: Record<string, string | number>[];
  periodLocked: boolean;
  finalizedCount: number;
  excludedBankCount?: number;
};
const field = 'workspace-input';
const reports = [
  ['register', 'Monthly salary register'],
  ['summary', 'Payroll summary'],
  ['history', 'Payroll history'],
  ['earnings', 'Earnings register'],
  ['deductions', 'Deductions & employer contributions'],
  ['attendance', 'Daily attendance register'],
  ['lop', 'Loss of pay register'],
  ['overtime', 'Overtime register'],
  ['adjustments', 'Adjustments & reversals'],
  ['revisions', 'Salary revisions'],
  ['statutory', 'Statutory contributions'],
  ['statutory-summary', 'Statutory contribution summary'],
  ['bank', 'Bank transfer statement'],
];
export function PayrollOutputs({
  initialSection,
  initialPeriod = '',
  fixedSection,
  fixedPeriod,
}: {
  initialSection?: string;
  initialPeriod?: string;
  fixedSection?: 'reports' | 'branding' | 'payslips';
  fixedPeriod?: string;
} = {}) {
  const has = useAccess(),
    [chosenPeriod, setPeriod] = useState(initialPeriod),
    [section, setSection] = useState(
      fixedSection ??
        (initialSection === 'branding' && has('payroll.read')
          ? 'branding'
          : initialSection === 'reports' &&
              (has('payroll.reports') || has('payroll.bank_export'))
            ? 'reports'
            : has('payroll.read')
              ? 'payslips'
              : 'reports'),
    );
  const period = fixedPeriod ?? chosenPeriod;
  const periods = useQuery({
    queryKey: ['payroll-output-periods', selected?.company],
    queryFn: () => apiRequest<Period[]>('/payroll/outputs/periods'),
    enabled: !fixedPeriod && section !== 'branding',
  });
  return (
    <section className="space-y-5">
      <PageHeader
        title={
          section === 'reports'
            ? 'Payroll reports'
            : section === 'branding'
              ? 'Payslip branding'
              : 'Payslips'
        }
        icon={section === 'reports' ? 'reports' : 'payroll'}
        subtitle={
          section === 'branding'
            ? 'Configure company details and payslip presentation.'
            : 'Review outputs from finalized payroll.'
        }
        compact={!!fixedPeriod || fixedSection === 'reports'}
      />
      {!fixedSection && (
        <nav className="workspace-tabs">
          {has('payroll.read') && (
            <Button
              variant={section === 'payslips' ? 'default' : 'outline'}
              onClick={() => setSection('payslips')}
            >
              Payslips
            </Button>
          )}
          {(has('payroll.reports') || has('payroll.bank_export')) && (
            <Button
              variant={section === 'reports' ? 'default' : 'outline'}
              onClick={() => setSection('reports')}
            >
              Registers & reports
            </Button>
          )}
          {has('payroll.read') && (
            <Button
              variant={section === 'branding' ? 'default' : 'outline'}
              onClick={() => setSection('branding')}
            >
              Branding
            </Button>
          )}
        </nav>
      )}
      {periods.error && <p role="alert">{periods.error.message}</p>}
      {section !== 'branding' && !fixedPeriod && (
        <label className="block">
          Payroll period{' '}
          <select
            className={field}
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="">Select period</option>
            {periods.data?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.month}
              </option>
            ))}
          </select>
        </label>
      )}
      {section === 'branding' && <Branding />}
      {section === 'payslips' && has('payroll.read') && period && (
        <Payslips key={period} period={period} />
      )}
      {section === 'reports' &&
        (has('payroll.reports') || has('payroll.bank_export')) && (
          <Reports key={period} period={period} />
        )}
    </section>
  );
}
function Branding() {
  const has = useAccess(),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  const q = useQuery({
    queryKey: ['payslip-branding', selected?.company],
    queryFn: () => apiRequest<Brand[]>('/payroll/outputs/branding'),
  });
  const current = q.data?.[0];
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    const input = new FormData(e.currentTarget),
      body = new FormData();
    const file = input.get('file');
    if (file instanceof File && file.size) body.append('file', file);
    body.append(
      'payload',
      JSON.stringify({
        companyName: input.get('companyName'),
        subtitle: input.get('subtitle'),
        address: input.get('address'),
        accent: input.get('accent'),
        footer: input.get('footer'),
        removeLogo: input.get('removeLogo') === 'on',
      }),
    );
    try {
      await apiRequest('/payroll/outputs/branding', { method: 'POST', body });
      await q.refetch();
      setMessage('Branding version saved');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Unable to save');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="workspace-form space-y-4">
      <h2 className="text-lg font-semibold">Payslip branding</h2>
      {q.error && <p role="alert">{q.error.message}</p>}
      {has('payroll.payslip_manage') && (
        <form
          key={current?.id ?? 'default'}
          onSubmit={save}
          className="grid gap-3 md:grid-cols-2"
        >
          <label>
            Company name{' '}
            <input
              className={field + ' w-full'}
              required
              name="companyName"
              defaultValue={current?.companyName}
            />
          </label>
          <label>
            Subtitle{' '}
            <input
              className={field + ' w-full'}
              name="subtitle"
              defaultValue={current?.subtitle}
            />
          </label>
          <label className="md:col-span-2">
            Address{' '}
            <textarea
              className={field + ' w-full'}
              name="address"
              defaultValue={current?.address}
            />
          </label>
          <label>
            Header color{' '}
            <input
              className={field + ' block'}
              type="color"
              name="accent"
              defaultValue={current?.accent ?? '#164e63'}
            />
          </label>
          <label>
            Footer{' '}
            <input
              className={field + ' w-full'}
              name="footer"
              defaultValue={current?.footer ?? 'Confidential payroll document'}
            />
          </label>
          <label>
            Company logo (JPEG){' '}
            <input
              className={field + ' w-full'}
              type="file"
              name="file"
              accept="image/jpeg"
            />
          </label>
          {current?.logoId && (
            <label>
              <input type="checkbox" name="removeLogo" /> Remove existing logo
            </label>
          )}
          <div className="md:col-span-2">
            <Button disabled={busy}>Save branding version</Button>
          </div>
        </form>
      )}
      {current && (
        <div className="overflow-hidden rounded border max-w-lg">
          <div
            className="text-white p-4"
            style={{ backgroundColor: current.accent }}
          >
            <p className="font-semibold">{current.companyName}</p>
            <p className="text-sm">PAYSLIP</p>
          </div>
          <div className="p-4 text-sm">
            <p>{current.subtitle}</p>
            <p>{current.address}</p>
            <p className="mt-5 text-muted-foreground">{current.footer}</p>
          </div>
        </div>
      )}
      {q.data?.map((b) => (
        <p key={b.id} className="text-sm">
          Version {b.version} · {b.companyName} · {b.accent}
          {b.logoId ? ' · Logo attached' : ''}
        </p>
      ))}
      <p role="status">{message}</p>
    </section>
  );
}
function Payslips({ period }: { period: string }) {
  const has = useAccess(),
    [chosen, pick] = useState<string[]>([]),
    [reason, setReason] = useState(''),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [history, setHistory] = useState('');
  const q = useQuery({
    queryKey: ['payroll-payslips', selected?.company, period],
    queryFn: () =>
      apiRequest<{ rows: FinalRow[] }>(
        '/payroll/outputs/payslips?periodId=' + period,
      ),
  });
  const audit = useQuery({
    queryKey: ['payroll-payslip-audit', selected?.company, history],
    queryFn: () =>
      apiRequest<
        {
          id: string;
          action: string;
          actorUserId: string;
          createdAt: string;
          metadata?: { reason?: string };
        }[]
      >('/payroll/outputs/payslips/' + history + '/history'),
    enabled: !!history,
  });
  async function act(path: string, body: object) {
    setBusy(true);
    setMessage('');
    try {
      const result = await apiRequest<unknown>('/payroll/outputs/' + path, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      const errors = Array.isArray(result)
        ? result.filter((x) => x?.exception).map((x) => String(x.exception))
        : [];
      setMessage(errors.length ? errors.join(' · ') : 'Saved');
      await q.refetch();
      if (history) await audit.refetch();
      pick([]);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Finalized payroll payslips</h2>
      {q.error && <p role="alert">{q.error.message}</p>}
      {q.isLoading && <Loader label="Loading finalized payroll" />}
      {has('payroll.payslip_manage') && (
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={busy || !chosen.length || chosen.length > 25}
            onClick={() => act('generate', { finalizedIds: chosen })}
          >
            Generate selected PDFs
          </Button>
          <Button
            variant="outline"
            disabled={busy || !chosen.length || chosen.length > 25}
            onClick={() => act('capture', { finalizedIds: chosen })}
          >
            Capture legacy metadata
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              pick((q.data?.rows ?? []).slice(0, 25).map((r) => r.id))
            }
          >
            Select up to 25
          </Button>
          <Button variant="outline" onClick={() => pick([])}>
            Clear selection
          </Button>
        </div>
      )}
      <label className="block">
        Decision reason{' '}
        <input
          className={field + ' w-full'}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason for review, rejection or publication"
        />
      </label>
      <div className="workspace-table overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-surface-raised">
            <tr>
              {[
                'Select',
                'Employee',
                'Net salary',
                'Metadata',
                'Status',
                'Payslip actions',
              ].map((x) => (
                <th className="p-3" key={x}>
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {q.data?.rows.map((r) => {
              const slip = r.slips[0];
              return (
                <tr key={r.id} className="border-t align-top">
                  <td className="p-3">
                    {has('payroll.payslip_manage') && (
                      <input
                        type="checkbox"
                        aria-label={'Select ' + r.employeeCode}
                        checked={chosen.includes(r.id)}
                        onChange={(e) =>
                          pick((old) =>
                            e.target.checked
                              ? [...old, r.id]
                              : old.filter((x) => x !== r.id),
                          )
                        }
                      />
                    )}
                  </td>
                  <td className="p-3">
                    <strong>{r.employeeCode}</strong>
                    <p>{r.employeeName}</p>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    {r.currency} {r.net}
                  </td>
                  <td className="p-3">
                    {r.contextSource === 'FINALIZATION'
                      ? 'At finalization'
                      : r.contextSource === 'LEGACY_CAPTURE'
                        ? 'Legacy capture'
                        : 'Pending capture'}
                    <p>{r.maskedAccount ?? 'No bank account'}</p>
                  </td>
                  <td className="p-3">
                    {slip?.status ?? 'Not generated'}
                    {r.reversal && (
                      <p className="text-amber-600">
                        Reversal {r.reversal.toLowerCase()}
                      </p>
                    )}
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      {has('payroll.payslip_manage') &&
                        (!slip || slip.status === 'REJECTED') && (
                          <Button
                            disabled={busy}
                            onClick={() =>
                              act('generate', { finalizedIds: [r.id] })
                            }
                          >
                            Generate PDF
                          </Button>
                        )}
                      {slip && (
                        <>
                          <Button
                            variant="outline"
                            onClick={() =>
                              download(
                                '/payroll/outputs/payslips/' + slip.id + '/pdf',
                                slip.filename,
                              )
                            }
                          >
                            Download
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => setHistory(slip.id)}
                          >
                            Audit
                          </Button>
                          {has('payroll.payslip_review') &&
                            slip.status === 'DRAFT' && (
                              <Button
                                disabled={busy}
                                onClick={() =>
                                  act('payslips/' + slip.id + '/review', {
                                    reason: reason || undefined,
                                  })
                                }
                              >
                                Review
                              </Button>
                            )}
                          {has('payroll.payslip_review') &&
                            ['DRAFT', 'REVIEWED'].includes(slip.status) && (
                              <Button
                                variant="outline"
                                disabled={busy || !reason.trim()}
                                onClick={() =>
                                  act('payslips/' + slip.id + '/reject', {
                                    reason,
                                  })
                                }
                              >
                                Reject
                              </Button>
                            )}
                          {has('payroll.payslip_publish') &&
                            slip.status === 'REVIEWED' &&
                            !r.reversal && (
                              <Button
                                disabled={busy}
                                onClick={() =>
                                  act('payslips/' + slip.id + '/publish', {
                                    reason: reason || undefined,
                                  })
                                }
                              >
                                Publish
                              </Button>
                            )}
                        </>
                      )}
                    </div>
                    {r.slips.length > 1 && (
                      <details>
                        <summary>Earlier versions</summary>
                        {r.slips.slice(1).map((s) => (
                          <p key={s.id}>
                            v{s.version} · {s.status}{' '}
                            <Button
                              variant="outline"
                              onClick={() =>
                                download(
                                  '/payroll/outputs/payslips/' + s.id + '/pdf',
                                  s.filename,
                                )
                              }
                            >
                              PDF
                            </Button>{' '}
                            <Button
                              variant="outline"
                              onClick={() => setHistory(s.id)}
                            >
                              Audit
                            </Button>
                          </p>
                        ))}
                      </details>
                    )}
                  </td>
                </tr>
              );
            })}
            {!q.isLoading && !q.data?.rows.length && (
              <tr>
                <td colSpan={6} className="p-4 text-muted-foreground">
                  No finalized payroll for this period.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {history && (
        <div className="border rounded p-3">
          <h3 className="font-semibold">Payslip audit trail</h3>
          {audit.error && <p role="alert">{audit.error.message}</p>}
          {audit.data?.map((x) => (
            <p key={x.id} className="text-sm">
              {x.action} · {x.actorUserId} ·{' '}
              {new Date(x.createdAt).toLocaleString()} ·{' '}
              {x.metadata?.reason ?? ''}
            </p>
          ))}
        </div>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
function Reports({ period }: { period: string }) {
  const has = useAccess(),
    allowed = reports.filter(([k]) =>
      k === 'bank' ? has('payroll.bank_export') : has('payroll.reports'),
    );
  const [kind, setKind] = useState(allowed[0]?.[0] ?? 'register'),
    [page, setPage] = useState(1),
    [employeeId, setEmployee] = useState('');
  const employees = useQuery({
    queryKey: ['payroll-report-employees', selected?.company, period],
    queryFn: () =>
      apiRequest<{ id: string; code: string; name: string }[]>(
        '/payroll/outputs/report-employees' +
          (period ? '?periodId=' + period : ''),
      ),
  });
  const path =
    '/payroll/outputs/reports/' +
    kind +
    '?' +
    new URLSearchParams({
      ...(period ? { periodId: period } : {}),
      ...(employeeId ? { employeeId } : {}),
    }).toString();
  const enabled = !!period || kind === 'history';
  const q = useQuery({
    queryKey: [
      'payroll-report',
      selected?.company,
      period,
      kind,
      page,
      employeeId,
    ],
    queryFn: () => apiRequest<Report>(path + '&page=' + page),
    enabled,
  });
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Payroll reporting</h2>
      <div className="flex gap-2 flex-wrap items-center">
        <label>
          Report{' '}
          <select
            className={field}
            value={kind}
            onChange={(e) => {
              setKind(e.target.value);
              setPage(1);
            }}
          >
            {allowed.map(([k, n]) => (
              <option value={k} key={k}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          Employee{' '}
          <select
            className={field}
            value={employeeId}
            onChange={(e) => {
              setEmployee(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All accessible employees</option>
            {employees.data?.map((e) => (
              <option key={e.id} value={e.id}>
                {e.code} · {e.name}
              </option>
            ))}
          </select>
        </label>
        {['csv', 'xlsx'].map((f) => (
          <Button
            key={f}
            variant="outline"
            disabled={!enabled || !q.data}
            onClick={() =>
              download(path + '&format=' + f, 'payroll-' + kind + '.' + f)
            }
          >
            {f === 'xlsx' ? 'Export Excel' : 'Export CSV'}
          </Button>
        ))}
      </div>
      {kind === 'bank' && (
        <p className="text-sm text-muted-foreground">
          Preview uses masked account details. Bank statement exports contain
          full captured bank details for authorized users. Reversed or pending
          reversal records are excluded.
        </p>
      )}
      {q.error && <p role="alert">{q.error.message}</p>}
      {q.isLoading && <Loader label="Loading report" />}
      {q.data && (
        <>
          <p className="text-sm">
            {q.data.count} records · {q.data.finalizedCount} finalized payrolls{' '}
            {period &&
              (q.data.periodLocked ? '· Period locked' : '· Period open')}
          </p>
          {kind === 'bank' && !!q.data.excludedBankCount && (
            <p className="text-sm">
              {q.data.excludedBankCount} finalized records excluded because of
              reversal or zero net salary.
            </p>
          )}
          {q.data.summary.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {q.data.summary.map((r, i) => (
                <div key={i} className="border rounded p-3">
                  {Object.entries(r).map(([k, v]) => (
                    <p key={k} className="text-sm">
                      {k} <strong>{v}</strong>
                    </p>
                  ))}
                </div>
              ))}
            </div>
          )}
          <div className="workspace-table overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-surface-raised">
                <tr>
                  {q.data.columns.map((k) => (
                    <th key={k} className="p-2 whitespace-nowrap">
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {q.data.rows.map((r, i) => (
                  <tr key={i} className="border-t">
                    {q.data?.columns.map((k) => (
                      <td key={k} className="p-2 whitespace-nowrap">
                        {r[k]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {!q.data.rows.length && (
              <p className="p-4">No matching finalized payroll records.</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <span>Page {page}</span>
            <Button
              variant="outline"
              disabled={page * q.data.limit >= q.data.count}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
export function MyPayslips() {
  const q = useQuery({
    queryKey: ['my-payslips', selected?.company],
    queryFn: () =>
      apiRequest<
        {
          id: string;
          month: string;
          currency: string;
          net: string;
          filename: string;
          publishedAt: string;
          reversal: string | null;
        }[]
      >('/self-service/payslips'),
  });
  return (
    <section className="panel space-y-3">
      <h2 className="text-lg font-semibold">My payslips</h2>
      {q.error && <p role="alert">{q.error.message}</p>}
      {q.isLoading && <Loader label="Loading payslips" />}
      {q.data?.map((s) => (
        <div
          key={s.id}
          className="border rounded p-3 flex justify-between items-center gap-2"
        >
          <div>
            <strong>{s.month}</strong>
            <p className="text-sm">
              {s.currency} {s.net}
            </p>
            {s.reversal && (
              <p className="text-sm text-amber-600">
                Reversal {s.reversal.toLowerCase()}
              </p>
            )}
          </div>
          <Button
            variant="outline"
            onClick={() =>
              download('/self-service/payslips/' + s.id + '/pdf', s.filename)
            }
          >
            Download PDF
          </Button>
        </div>
      ))}
      {q.data?.length === 0 && <p>No published payslips yet.</p>}
    </section>
  );
}
