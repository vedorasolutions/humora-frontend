'use client';

import { Loader } from '@/components/ui/loader';
import { PageHeader } from '@/components/ui/workspace';
import { useState, type FormEvent, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { apiRequest } from '@/lib/api-client';
import { selected } from '@/lib/company';
import { Button } from '@/components/ui/button';
import { useAccess } from '@/features/workspace/navigation';

type Master = {
  id: string;
  code: string;
  name: string;
  version: number;
  effectiveFrom: string;
};
type Formula = {
  id: string;
  code: string;
  version: number;
  effectiveFrom: string;
  template: { name: string };
  dependencySnapshot: Record<
    string,
    {
      variables: Record<string, 'decimal' | 'list'>;
      parameters: Record<string, string>;
      dependencies: Record<string, string>;
      kind: string;
    }
  >;
};
type Category =
  'EARNING' | 'EMPLOYEE_DEDUCTION' | 'EMPLOYER_CONTRIBUTION' | 'OTHER_CTC';
type Binding =
  { input: string } | { component: string } | { components: string[] };
type Component = Master & {
  category: Category;
  proratable: boolean;
  formulaVersionId: string;
};
type Policy = Master & {
  currency: string;
  precision: number;
  salaryBasis: string;
  fixedDays: number | null;
  prorationMode: string;
  totalFormulas: Record<string, string>;
};
type SalaryType = 'Monthly' | 'Daily' | 'Hourly';
type StructureSetup = {
  salaryType: SalaryType;
  standardDays: number;
  hoursPerDay: number;
  cashAllowed: boolean;
  components: Record<
    'basic' | 'hra' | 'conveyance' | 'specialAllowance',
    string
  >;
};
type PayrollSetup = {
  paymentMode: 'Bank Transfer' | 'Cash';
  pfApplicable: boolean;
  esicApplicable: boolean;
  professionalTax: boolean;
  tdsApplicable: boolean;
  taxRegime: '' | 'Old' | 'New';
  policyReason: string;
  identifiers: Record<string, string>;
};
const emptyStructureSetup: StructureSetup = {
  salaryType: 'Monthly',
  standardDays: 26,
  hoursPerDay: 8,
  cashAllowed: false,
  components: { basic: '', hra: '', conveyance: '', specialAllowance: '' },
};
const earningFields = [
  ['basic', 'Basic Salary'],
  ['hra', 'HRA'],
  ['conveyance', 'Conveyance Allowance'],
  ['specialAllowance', 'Special Allowance'],
] as const;
type Structure = Master & {
  setup?: StructureSetup;
  policy: Policy;
  policyId: string;
  lines: {
    componentId: string;
    component: Component;
    bindings: Record<string, Binding>;
  }[];
};
type Employee = {
  id: string;
  code: string;
  firstName: string;
  lastName: string | null;
  status: string;
};
type Result = {
  structureSetup?: StructureSetup;
  payrollSetup?: PayrollSetup;
  currency: string;
  gross: string;
  employeeDeductions: string;
  employerContributions: string;
  otherCtc: string;
  net: string;
  monthlyCtc: string;
  annualCtc: string;
  components: {
    code: string;
    name: string;
    category: Category;
    amount: string;
    unitAmount?: string;
    proratable: boolean;
  }[];
};
type Assignment = {
  id: string;
  employeeId: string;
  structureId: string;
  version: number;
  effectiveFrom: string;
  status: string;
  reason: string;
  previousId: string | null;
  reviewReason: string | null;
  createdBy: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  inputs: Record<string, unknown>;
  result: Result;
};
type Library = {
  components: Component[];
  policies: Policy[];
  structures: Structure[];
  employees: Employee[];
  assignments: Assignment[];
  formulas: Formula[];
  companyWide: boolean;
  viewerId: string;
};
type InputType = 'decimal' | 'list' | 'text';
const groups: Record<Category, string> = {
  EARNING: 'Earnings',
  EMPLOYEE_DEDUCTION: 'Employee deductions',
  EMPLOYER_CONTRIBUTION: 'Employer contributions',
  OTHER_CTC: 'Other CTC costs',
};
const totals = [
  ['gross', 'SAL-011', 'Gross earnings'],
  ['deductions', 'DED-006', 'Employee deductions'],
  ['net', 'DED-007', 'Net salary'],
  ['annualCtc', 'SAL-013', 'Annual CTC'],
  ['monthlyCtc', 'SAL-001', 'Monthly CTC'],
];
const sections = [
  ['components', 'Components'],
  ['policies', 'Payroll policies'],
  ['structures', 'Structures'],
  ['simulation', 'Simulation'],
  ['assignments', 'Assignments & revisions'],
  ['approvals', 'Approvals'],
];
const field = 'workspace-input w-full';
const panel = 'workspace-form space-y-4';
const dateOnly = (value: string) => value.slice(0, 10);
const title = (row: Master) =>
  row.code +
  ' · ' +
  row.name +
  ' · v' +
  row.version +
  ' · ' +
  dateOnly(row.effectiveFrom);
const formulaTitle = (row: Formula) =>
  row.code +
  ' · ' +
  row.template.name +
  ' · v' +
  row.version +
  ' · ' +
  dateOnly(row.effectiveFrom);
const employeeTitle = (row: Employee) =>
  row.code + ' · ' + row.firstName + ' ' + (row.lastName ?? '');
function formulaInputs(formula?: Formula) {
  const result: Record<string, InputType> = {};
  for (const rule of Object.values(formula?.dependencySnapshot ?? {})) {
    for (const [key, type] of Object.entries(rule.variables))
      if (!(key in rule.parameters) && !(key in rule.dependencies))
        result[key] = type;
    if (rule.kind === 'manual') result.manualReason = 'text';
  }
  return result;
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
function BaseFields({
  base,
  setBase,
}: {
  base: { code: string; name: string; effectiveFrom: string };
  setBase: (value: typeof base) => void;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <Label name="Code">
        <input
          required
          className={field}
          value={base.code}
          pattern="[A-Z][A-Z0-9_]*"
          onChange={(e) =>
            setBase({ ...base, code: e.target.value.toUpperCase() })
          }
        />
      </Label>
      <Label name="Name">
        <input
          required
          className={field}
          value={base.name}
          onChange={(e) => setBase({ ...base, name: e.target.value })}
        />
      </Label>
      <Label name="Effective date">
        <input
          required
          type="date"
          className={field}
          value={base.effectiveFrom}
          onChange={(e) => setBase({ ...base, effectiveFrom: e.target.value })}
        />
      </Label>
    </div>
  );
}
const emptyBase = { code: '', name: '', effectiveFrom: '' };
function Versions<T extends Master>({
  rows,
  details,
  onCopy,
}: {
  rows: T[];
  details: (row: T) => ReactNode;
  onCopy?: (id: string) => void;
}) {
  return (
    <div className="workspace-table overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-surface-raised">
          <tr>
            {[
              'Code',
              'Name',
              'Version',
              'Effective date',
              'Configuration',
              ...(onCopy ? ['Actions'] : []),
            ].map((h) => (
              <th className="p-3" key={h}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t">
              <td className="p-3 font-medium">{r.code}</td>
              <td className="p-3">{r.name}</td>
              <td className="p-3">{r.version}</td>
              <td className="p-3">{dateOnly(r.effectiveFrom)}</td>
              <td className="p-3">{details(r)}</td>
              {onCopy && (
                <td className="p-3">
                  <Button
                    variant="outline"

                    onClick={() => onCopy(r.id)}
                  >
                    New version
                  </Button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && (
        <p className="p-4 text-muted-foreground">No versions created.</p>
      )}
    </div>
  );
}
type Save = (path: string, body: unknown) => Promise<boolean>;
function ComponentMaster({
  data,
  manage,
  save,
  busy,
}: {
  data: Library;
  manage: boolean;
  save: Save;
  busy: boolean;
}) {
  const [base, setBase] = useState(emptyBase);
  const [category, setCategory] = useState<Category>('EARNING');
  const [proratable, setProratable] = useState(true);
  const [formulaId, setFormulaId] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (
      await save('/components', {
        ...base,
        category,
        proratable,
        formulaVersionId: formulaId,
      })
    )
      setBase(emptyBase);
  }
  return (
    <div className="space-y-4">
      {manage && (
        <form onSubmit={submit} className={panel}>
          <h2 className="font-semibold">Create component version</h2>
          <BaseFields base={base} setBase={setBase} />
          <div className="grid gap-3 md:grid-cols-2">
            <Label name="Category">
              <Select
                value={category}
                onChange={(v) => {
                  setCategory(v as Category);
                }}
                options={Object.entries(groups).map(([value, label]) => ({
                  value,
                  label,
                }))}
              />
            </Label>
            <Label name="Approved formula version">
              <Select
                value={formulaId}
                onChange={setFormulaId}
                options={data.formulas
                  .filter(
                    (f) =>
                      !base.effectiveFrom ||
                      dateOnly(f.effectiveFrom) <= base.effectiveFrom,
                  )
                  .map((f) => ({ value: f.id, label: formulaTitle(f) }))}
              />
            </Label>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={proratable}
              onChange={(e) => setProratable(e.target.checked)}
            />
            Eligible for proration
          </label>
          <Button disabled={busy} type="submit">
            Save component version
          </Button>
        </form>
      )}
      <Versions
        rows={data.components}
        details={(c) => (
          <>
            {groups[c.category]} ·{' '}
            {c.proratable ? 'Proratable' : 'Non-proratable'}
            <p className="text-muted-foreground">
              {data.formulas.find((f) => f.id === c.formulaVersionId)?.code ??
                c.formulaVersionId}
            </p>
          </>
        )}
        onCopy={
          manage
            ? (id) => {
                const c = data.components.find((r) => r.id === id)!;
                setBase({ code: c.code, name: c.name, effectiveFrom: '' });
                setCategory(c.category);
                setProratable(c.proratable);
                setFormulaId(c.formulaVersionId);
              }
            : undefined
        }
      />
    </div>
  );
}
function PolicyMaster({
  data,
  manage,
  save,
  busy,
}: {
  data: Library;
  manage: boolean;
  save: Save;
  busy: boolean;
}) {
  const [base, setBase] = useState(emptyBase);
  const [currency, setCurrency] = useState('INR');
  const [precision, setPrecision] = useState(2);
  const [basis, setBasis] = useState('CALENDAR');
  const [fixedDays, setFixedDays] = useState(30);
  const [proration, setProration] = useState('EARNINGS');
  const [formulas, setFormulas] = useState<Record<string, string>>({});
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (
      await save('/policies', {
        ...base,
        currency,
        precision,
        salaryBasis: basis,
        fixedDays: basis === 'FIXED' ? fixedDays : null,
        prorationMode: proration,
        totalFormulas: formulas,
      })
    )
      setBase(emptyBase);
  }
  return (
    <div className="space-y-4">
      {manage && (
        <form className={panel} onSubmit={submit}>
          <h2 className="font-semibold">Create payroll policy version</h2>
          <BaseFields base={base} setBase={setBase} />
          <div className="grid gap-3 md:grid-cols-4">
            <Label name="Currency">
              <input
                className={field}
                required
                maxLength={3}
                minLength={3}
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
              />
            </Label>
            <Label name="Currency precision">
              <input
                className={field}
                type="number"
                min={0}
                max={6}
                required
                value={precision}
                onChange={(e) => setPrecision(Number(e.target.value))}
              />
            </Label>
            <Label name="Salary day basis">
              <Select
                value={basis}
                onChange={setBasis}
                options={['CALENDAR', 'WORKING', 'FIXED'].map((value) => ({
                  value,
                  label: value,
                }))}
              />
            </Label>
            <Label name="Proration mode">
              <Select
                value={proration}
                onChange={setProration}
                options={[
                  { value: 'EARNINGS', label: 'Prorate earnings' },
                  { value: 'LOP_DEDUCTION', label: 'LOP deduction' },
                  { value: 'NONE', label: 'None' },
                ]}
              />
            </Label>
            {basis === 'FIXED' && (
              <Label name="Fixed salary days">
                <input
                  className={field}
                  type="number"
                  min={1}
                  max={31}
                  value={fixedDays}
                  onChange={(e) => setFixedDays(Number(e.target.value))}
                />
              </Label>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Monthly pay cycle. Select activated Formula Library versions for all
            five totals.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {totals.map(([key, code, label]) => (
              <Label name={label} key={key}>
                <Select
                  value={formulas[key] ?? ''}
                  onChange={(v) => setFormulas({ ...formulas, [key]: v })}
                  options={data.formulas
                    .filter(
                      (f) =>
                        f.code === code &&
                        (!base.effectiveFrom ||
                          dateOnly(f.effectiveFrom) <= base.effectiveFrom),
                    )
                    .map((f) => ({ value: f.id, label: formulaTitle(f) }))}
                />
              </Label>
            ))}
          </div>
          <Button disabled={busy} type="submit">
            Save policy version
          </Button>
        </form>
      )}
      <Versions
        rows={data.policies}
        details={(p) => (
          <>
            {p.currency} · {p.precision} decimals · {p.salaryBasis}
            <p className="text-muted-foreground">{p.prorationMode}</p>
          </>
        )}
        onCopy={
          manage
            ? (id) => {
                const p = data.policies.find((r) => r.id === id)!;
                setBase({ code: p.code, name: p.name, effectiveFrom: '' });
                setCurrency(p.currency);
                setPrecision(p.precision);
                setBasis(p.salaryBasis);
                setFixedDays(p.fixedDays ?? 30);
                setProration(p.prorationMode);
                setFormulas(p.totalFormulas);
              }
            : undefined
        }
      />
    </div>
  );
}
function StructureMaster({
  data,
  manage,
  save,
  busy,
}: {
  data: Library;
  manage: boolean;
  save: Save;
  busy: boolean;
}) {
  const [base, setBase] = useState(emptyBase);
  const [policyId, setPolicyId] = useState('');
  const [setup, setSetup] = useState<StructureSetup>(emptyStructureSetup);
  const [lines, setLines] = useState<
    { componentId: string; bindings: Record<string, Binding> }[]
  >([]);
  const [addId, setAddId] = useState('');
  function add() {
    const component = data.components.find((c) => c.id === addId);
    if (!component) return;
    const required = formulaInputs(
      data.formulas.find((f) => f.id === component.formulaVersionId),
    );
    setLines([
      ...lines,
      {
        componentId: addId,
        bindings: Object.fromEntries(
          Object.keys(required).map((key) => [
            key,
            { input: key.toUpperCase() },
          ]),
        ),
      },
    ]);
    setAddId('');
  }
  function update(index: number, key: string, binding: Binding) {
    setLines(
      lines.map((l, i) =>
        i === index ? { ...l, bindings: { ...l.bindings, [key]: binding } } : l,
      ),
    );
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (await save('/structures', { ...base, policyId, lines, setup })) {
      setBase(emptyBase);
      setLines([]);
      setSetup(emptyStructureSetup);
    }
  }
  return (
    <div className="space-y-4">
      {manage && (
        <form className={panel} onSubmit={submit}>
          <h2 className="font-semibold">Create salary structure version</h2>
          <BaseFields base={base} setBase={setBase} />
          <Label name="Payroll policy version">
            <Select
              value={policyId}
              onChange={setPolicyId}
              options={data.policies
                .filter(
                  (p) =>
                    !base.effectiveFrom ||
                    dateOnly(p.effectiveFrom) <= base.effectiveFrom,
                )
                .map((p) => ({ value: p.id, label: title(p) }))}
            />
          </Label>
          <section className="rounded-xl border border-border bg-surface/70 p-4 space-y-3">
            <h3 className="font-semibold">Salary type and payment policy</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Label name="Salary Type *">
                <Select
                  value={setup.salaryType}
                  onChange={(value) =>
                    setSetup((old) => ({
                      ...old,
                      salaryType: value as SalaryType,
                    }))
                  }
                  options={['Monthly', 'Daily', 'Hourly'].map((value) => ({
                    value,
                    label: value,
                  }))}
                />
              </Label>
              {setup.salaryType !== 'Monthly' && (
                <Label name="Standard days per month">
                  <input
                    className={field}
                    type="number"
                    min={1}
                    max={31}
                    required
                    value={setup.standardDays}
                    onChange={(e) =>
                      setSetup((old) => ({
                        ...old,
                        standardDays: Number(e.target.value),
                      }))
                    }
                  />
                </Label>
              )}
              {setup.salaryType === 'Hourly' && (
                <Label name="Standard hours per day">
                  <input
                    className={field}
                    type="number"
                    min={0.1}
                    max={24}
                    step="0.1"
                    required
                    value={setup.hoursPerDay}
                    onChange={(e) =>
                      setSetup((old) => ({
                        ...old,
                        hoursPerDay: Number(e.target.value),
                      }))
                    }
                  />
                </Label>
              )}
              <Label name="Allowed payment modes">
                <Select
                  value={setup.cashAllowed ? 'cash' : 'bank'}
                  onChange={(value) =>
                    setSetup((old) => ({
                      ...old,
                      cashAllowed: value === 'cash',
                    }))
                  }
                  options={[
                    { value: 'bank', label: 'Bank Transfer' },
                    { value: 'cash', label: 'Bank Transfer / Cash' },
                  ]}
                />
              </Label>
            </div>
            {setup.salaryType !== 'Monthly' && (
              <p className="text-xs text-muted">
                Daily and hourly rates use a working-day policy with earnings
                proration. Standard days and hours determine the nominal monthly
                salary; payroll uses verified attendance.
              </p>
            )}
          </section>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Label name="Add component">
                <Select
                  required={false}
                  value={addId}
                  onChange={setAddId}
                  options={data.components
                    .filter(
                      (c) =>
                        !lines.some(
                          (l) =>
                            data.components.find((x) => x.id === l.componentId)
                              ?.code === c.code,
                        ) &&
                        (!base.effectiveFrom ||
                          dateOnly(c.effectiveFrom) <= base.effectiveFrom),
                    )
                    .map((c) => ({ value: c.id, label: title(c) }))}
                />
              </Label>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={!addId}
              onClick={add}
            >
              Add
            </Button>
          </div>
          {lines.map((line, index) => {
            const component = data.components.find(
              (c) => c.id === line.componentId,
            );
            const vars = formulaInputs(
              data.formulas.find((f) => f.id === component?.formulaVersionId),
            );
            const others = lines
              .filter((l) => l.componentId !== line.componentId)
              .map((l) => data.components.find((c) => c.id === l.componentId)!)
              .filter(Boolean);
            return (
              <div
                key={line.componentId}
                className="space-y-3 rounded-lg border p-4"
              >
                <div className="flex justify-between">
                  <strong>
                    {component?.name} · {component?.code}
                  </strong>
                  <Button
                    type="button"

                    variant="outline"
                    onClick={() => {
                      setLines(lines.filter((_, i) => i !== index));
                      setSetup((old) => ({
                        ...old,
                        components: Object.fromEntries(
                          Object.entries(old.components).map(([key, value]) => [
                            key,
                            value === component?.code ? '' : value,
                          ]),
                        ) as StructureSetup['components'],
                      }));
                    }}
                  >
                    Remove
                  </Button>
                </div>
                {Object.entries(vars).map(([key, type]) => {
                  const binding = line.bindings[key] ?? {
                    input: key.toUpperCase(),
                  };
                  const source =
                    'input' in binding
                      ? 'input'
                      : 'component' in binding
                        ? 'component'
                        : 'components';
                  return (
                    <div
                      key={key}
                      className="grid gap-2 md:grid-cols-[1fr_1fr_2fr] items-center"
                    >
                      <span className="text-sm">
                        {key} ({type})
                      </span>
                      <Select
                        value={source}
                        onChange={(v) =>
                          update(
                            index,
                            key,
                            v === 'input'
                              ? { input: key.toUpperCase() }
                              : v === 'component'
                                ? { component: '' }
                                : { components: [] },
                          )
                        }
                        options={[
                          { value: 'input', label: 'Salary input' },
                          ...(type === 'decimal'
                            ? [
                                {
                                  value: 'component',
                                  label: 'Component output',
                                },
                              ]
                            : type === 'list'
                              ? [
                                  {
                                    value: 'components',
                                    label: 'Component outputs',
                                  },
                                ]
                              : []),
                        ]}
                      />
                      {'input' in binding ? (
                        <input
                          className={field}
                          required
                          value={binding.input}
                          onChange={(e) =>
                            update(index, key, {
                              input: e.target.value.toUpperCase(),
                            })
                          }
                          aria-label={key + ' input name'}
                        />
                      ) : 'component' in binding ? (
                        <Select
                          value={binding.component}
                          onChange={(v) => update(index, key, { component: v })}
                          options={others.map((c) => ({
                            value: c.code,
                            label: c.name + ' · ' + c.code,
                          }))}
                        />
                      ) : (
                        <div className="flex flex-wrap gap-3">
                          {others.map((c) => (
                            <label key={c.code} className="text-sm flex gap-1">
                              <input
                                type="checkbox"
                                checked={binding.components.includes(c.code)}
                                onChange={(e) =>
                                  update(index, key, {
                                    components: e.target.checked
                                      ? [...binding.components, c.code]
                                      : binding.components.filter(
                                          (v) => v !== c.code,
                                        ),
                                  })
                                }
                              />
                              {c.code}
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
          <section className="rounded-xl border border-border bg-surface/70 p-4 space-y-3">
            <h3 className="font-semibold">Salary structure fields</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {earningFields.map(([key, label]) => (
                <Label key={key} name={label + (key === 'basic' ? ' *' : '')}>
                  <Select
                    value={setup.components[key]}
                    onChange={(value) =>
                      setSetup((old) => ({
                        ...old,
                        components: { ...old.components, [key]: value },
                      }))
                    }
                    required={key === 'basic'}
                    placeholder={
                      key === 'basic'
                        ? 'Select earning component'
                        : 'Not configured (zero)'
                    }
                    options={lines
                      .map((line) =>
                        data.components.find(
                          (component) => component.id === line.componentId,
                        ),
                      )
                      .filter(
                        (component): component is Component =>
                          !!component && component.category === 'EARNING',
                      )
                      .map((component) => ({
                        value: component.code,
                        label: component.name + ' · ' + component.code,
                      }))}
                  />
                </Label>
              ))}
              <Label name="Gross Salary">
                <input
                  className={field}
                  readOnly
                  value="Calculated from earnings"
                />
              </Label>
              <Label name="CTC">
                <input
                  className={field}
                  readOnly
                  value="Calculated using CTC policy"
                />
              </Label>
            </div>
          </section>
          <Button
            type="submit"
            disabled={busy || !lines.length || !setup.components.basic}
          >
            Save structure version
          </Button>
        </form>
      )}
      <Versions
        rows={data.structures}
        details={(s) => (
          <>
            {s.policy.name} · {s.policy.currency} ·{' '}
            {s.setup?.salaryType ?? 'Monthly'}
            <p className="text-muted-foreground">
              {s.lines.map((l) => l.component.code).join(', ')}
            </p>
          </>
        )}
        onCopy={
          manage
            ? (id) => {
                const s = data.structures.find((r) => r.id === id)!;
                setBase({ code: s.code, name: s.name, effectiveFrom: '' });
                setPolicyId(s.policyId);
                setSetup(s.setup ?? emptyStructureSetup);
                setLines(
                  s.lines.map((l) => ({
                    componentId: l.componentId,
                    bindings: l.bindings,
                  })),
                );
              }
            : undefined
        }
      />
    </div>
  );
}
function Breakdown({ result }: { result: Result }) {
  const named = earningFields.map(([key, label]) => {
    const code = result.structureSetup?.components[key];
    const aliases: Record<string, string[]> = {
      basic: ['BASIC', 'BASIC_SALARY'],
      hra: ['HRA'],
      conveyance: ['CONVEYANCE', 'CONVEYANCE_ALLOWANCE'],
      specialAllowance: ['SPECIAL', 'SPECIAL_ALLOWANCE'],
    };
    const component = result.components.find((item) =>
      result.structureSetup
        ? item.code === code
        : aliases[key].includes(item.code),
    );
    return [label, component?.amount ?? '0.00'];
  });
  const summary = [
    ...named,
    ['Gross Salary', result.gross],
    ['Employee deductions', result.employeeDeductions],
    ['Employer contributions', result.employerContributions],
    ['Other CTC costs', result.otherCtc],
    ['Net salary', result.net],
    ['CTC (Monthly)', result.monthlyCtc],
    ['Annual CTC', result.annualCtc],
  ];
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {summary.map(([name, value]) => (
          <div key={name} className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">{name}</p>
            <p className="font-semibold text-lg tabular-nums">
              {result.currency} {value}
            </p>
          </div>
        ))}
      </div>
      {result.payrollSetup && (
        <section className="rounded-xl border border-border p-4">
          <h3 className="mb-3 font-semibold">Payment and statutory setup</h3>
          <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Payment Mode', result.payrollSetup.paymentMode],
              [
                'PF Applicable',
                result.payrollSetup.pfApplicable ? 'Yes' : 'No',
              ],
              ['PF Number', result.payrollSetup.identifiers.pfNumber],
              ['UAN Number', result.payrollSetup.identifiers.uan],
              [
                'ESIC Applicable',
                result.payrollSetup.esicApplicable ? 'Yes' : 'No',
              ],
              ...(result.payrollSetup.esicApplicable
                ? [['ESIC Number', result.payrollSetup.identifiers.esic]]
                : []),
              [
                'Professional Tax',
                result.payrollSetup.professionalTax ? 'Yes' : 'No',
              ],
              [
                'TDS Applicable',
                result.payrollSetup.tdsApplicable ? 'Yes' : 'No',
              ],
              ['Tax Regime', result.payrollSetup.taxRegime],
              ['PAN Number', result.payrollSetup.identifiers.pan],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="mt-1 break-words font-medium">{value || '—'}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <div className="workspace-table overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-surface-raised">
            <tr>
              {['Component', 'Category', 'Proration', 'Monthly amount'].map(
                (h) => (
                  <th className="p-3" key={h}>
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {result.components.map((c) => (
              <tr key={c.code} className="border-t">
                <td className="p-3">
                  {c.name} ({c.code})
                </td>
                <td className="p-3">{groups[c.category]}</td>
                <td className="p-3">{c.proratable ? 'Yes' : 'No'}</td>
                <td className="p-3 tabular-nums">{c.amount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
function SalaryForm({
  data,
  assignment,
  save,
  busy,
  manage,
  revision,
  initialEmployeeId,
}: {
  data: Library;
  assignment: boolean;
  save: Save;
  busy: boolean;
  manage: boolean;
  revision?: Assignment;
  initialEmployeeId?: string;
}) {
  const [structureId, setStructureId] = useState(revision?.structureId ?? '');
  const [employeeId, setEmployeeId] = useState(
    revision?.employeeId ?? initialEmployeeId ?? '',
  );
  const [when, setWhen] = useState('');
  const [reason, setReason] = useState('');
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(revision?.inputs ?? {}).map(([k, v]) => [
        k,
        Array.isArray(v) ? v.join(', ') : String(v),
      ]),
    ),
  );
  const priorSetup = revision?.result.payrollSetup;
  const can = useAccess();
  const [pay, setPay] = useState({
    paymentMode: priorSetup?.paymentMode ?? '',
    pfApplicable: priorSetup ? (priorSetup.pfApplicable ? 'Yes' : 'No') : '',
    esicApplicable: priorSetup
      ? priorSetup.esicApplicable
        ? 'Yes'
        : 'No'
      : '',
    professionalTax: priorSetup?.professionalTax ? 'Yes' : 'No',
    tdsApplicable: priorSetup ? (priorSetup.tdsApplicable ? 'Yes' : 'No') : '',
    taxRegime: String(priorSetup?.taxRegime ?? ''),
    policyReason: priorSetup?.policyReason ?? '',
    pfNumber: '',
    uan: '',
    esic: '',
    pan: '',
  });
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState('');
  const [calculating, setCalculating] = useState(false);
  const structure = data.structures.find((s) => s.id === structureId);
  const inputTypes: Record<string, InputType> = {};
  for (const line of structure?.lines ?? []) {
    const vars = formulaInputs(
      data.formulas.find((f) => f.id === line.component.formulaVersionId),
    );
    for (const [key, binding] of Object.entries(line.bindings))
      if ('input' in binding) inputTypes[binding.input] = vars[key];
  }
  const inputs = () =>
    Object.fromEntries(
      Object.entries(inputTypes).map(([name, type]) => [
        name,
        type === 'list'
          ? (values[name] ?? '')
              .split(',')
              .map((v) => v.trim())
              .filter(Boolean)
          : (values[name] ?? ''),
      ]),
    );
  const payload = () => ({
    structureId,
    effectiveFrom: when,
    inputs: inputs(),
  });
  function change() {
    setResult(undefined);
    setError('');
  }
  async function simulate() {
    setCalculating(true);
    setError('');
    try {
      setResult(
        await apiRequest<Result>('/salary-setup/simulate', {
          method: 'POST',
          body: JSON.stringify(payload()),
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Simulation failed');
    } finally {
      setCalculating(false);
    }
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!assignment) {
      await simulate();
      return;
    }
    if (
      await save(
        revision ? '/assignments/' + revision.id + '/revise' : '/assignments',
        {
          ...payload(),
          employeeId,
          reason,
          payrollSetup: {
            ...pay,
            pfApplicable: pay.pfApplicable === 'Yes',
            esicApplicable: pay.esicApplicable === 'Yes',
            professionalTax: pay.professionalTax === 'Yes',
            tdsApplicable: pay.tdsApplicable === 'Yes',
          },
        },
      )
    ) {
      setReason('');
      setResult(undefined);
    }
  }
  const hasApproved = (id: string) =>
    data.assignments.some(
      (a) => a.employeeId === id && a.status === 'APPROVED',
    );
  return (
    <form className={panel} onSubmit={submit}>
      <h2 className="font-semibold">
        {assignment
          ? revision
            ? 'Create salary revision'
            : 'Create salary assignment'
          : 'Simulate monthly salary'}
      </h2>
      {revision && (
        <p className="text-sm text-muted-foreground">
          Previous approved version {revision.version} ·{' '}
          {dateOnly(revision.effectiveFrom)}
        </p>
      )}
      <div className="grid gap-3 md:grid-cols-3">
        {assignment && (
          <Label name="Employee">
            {revision ? (
              <div className={field}>
                {employeeTitle(
                  data.employees.find((e) => e.id === employeeId)!,
                )}
              </div>
            ) : (
              <Select
                value={employeeId}
                onChange={(v) => {
                  setEmployeeId(v);
                  change();
                }}
                options={data.employees
                  .filter((e) => !hasApproved(e.id))
                  .map((e) => ({ value: e.id, label: employeeTitle(e) }))}
              />
            )}
          </Label>
        )}
        <Label name="Salary structure">
          <Select
            value={structureId}
            onChange={(v) => {
              setStructureId(v);
              setValues({});
              change();
            }}
            options={data.structures
              .filter((s) => !when || dateOnly(s.effectiveFrom) <= when)
              .map((s) => ({ value: s.id, label: title(s) }))}
          />
        </Label>
        <Label name="Effective date">
          <input
            className={field}
            required
            type="date"
            value={when}
            onChange={(e) => {
              setWhen(e.target.value);
              change();
            }}
          />
        </Label>
      </div>
      {structure && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Label name="Salary Type">
            <input
              className={field}
              readOnly
              value={structure.setup?.salaryType ?? 'Monthly'}
            />
          </Label>
          <Label name="Gross Salary">
            <input
              className={field}
              readOnly
              value={
                result
                  ? result.currency + ' ' + result.gross
                  : 'Calculated on simulation'
              }
            />
          </Label>
          <Label name="CTC">
            <input
              className={field}
              readOnly
              value={
                result
                  ? result.currency + ' ' + result.monthlyCtc
                  : 'Calculated on simulation'
              }
            />
          </Label>
        </div>
      )}
      {Object.keys(inputTypes).length > 0 && (
        <div className="grid gap-3 md:grid-cols-3">
          {Object.entries(inputTypes).map(([key, type]) => (
            <Label
              key={key}
              name={
                earningFields.find(([role]) => {
                  const componentCode = structure?.setup?.components[role];
                  return structure?.lines.some(
                    (line) =>
                      line.component.code === componentCode &&
                      Object.values(line.bindings).length === 1 &&
                      Object.values(line.bindings).some(
                        (binding) =>
                          'input' in binding && binding.input === key,
                      ),
                  );
                })?.[1] ?? key.replaceAll('_', ' ')
              }
            >
              <input
                className={field}
                required={type !== 'list'}
                placeholder={
                  type === 'list'
                    ? 'Comma-separated decimal values'
                    : type === 'text'
                      ? 'Reason'
                      : '0.00'
                }
                value={values[key] ?? ''}
                onChange={(e) => {
                  setValues({ ...values, [key]: e.target.value });
                  change();
                }}
              />
            </Label>
          ))}
        </div>
      )}
      {assignment && (
        <section className="rounded-xl border border-border bg-surface/70 p-4 space-y-4">
          <h3 className="font-semibold">Payment and statutory fields</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Label name="Payment Mode *">
              <Select
                value={pay.paymentMode}
                onChange={(value) =>
                  setPay((old) => ({ ...old, paymentMode: value }))
                }
                options={[
                  { value: 'Bank Transfer', label: 'Bank Transfer' },
                  ...(structure?.setup?.cashAllowed
                    ? [{ value: 'Cash', label: 'Cash' }]
                    : []),
                ]}
              />
            </Label>
            {(
              [
                ['pfApplicable', 'PF Applicable *'],
                ['esicApplicable', 'ESIC Applicable *'],
                ['professionalTax', 'Professional Tax'],
                ['tdsApplicable', 'TDS Applicable *'],
              ] as const
            ).map(([key, label]) => (
              <Label key={key} name={label}>
                <Select
                  value={pay[key]}
                  onChange={(value) =>
                    setPay((old) => ({ ...old, [key]: value }))
                  }
                  required={key !== 'professionalTax'}
                  options={['Yes', 'No'].map((value) => ({
                    value,
                    label: value,
                  }))}
                />
              </Label>
            ))}
            {pay.tdsApplicable === 'Yes' && (
              <Label name="Tax Regime *">
                <Select
                  value={pay.taxRegime}
                  onChange={(value) =>
                    setPay((old) => ({ ...old, taxRegime: value }))
                  }
                  options={['Old', 'New'].map((value) => ({
                    value,
                    label: value,
                  }))}
                />
              </Label>
            )}
            {can('employees.private') &&
              (
                [
                  ...(pay.pfApplicable === 'Yes'
                    ? [
                        { key: 'pfNumber', label: 'PF Number', max: 28 },
                        { key: 'uan', label: 'UAN Number (optional)', max: 12 },
                      ]
                    : []),
                  ...(pay.esicApplicable === 'Yes'
                    ? [{ key: 'esic', label: 'ESIC Number', max: 10 }]
                    : []),
                  { key: 'pan', label: 'PAN Number', max: 10 },
                ] as {
                  key: 'pfNumber' | 'uan' | 'esic' | 'pan';
                  label: string;
                  max: number;
                }[]
              ).map(({ key, label, max }) => (
                <Label name={label} key={key}>
                  <input
                    className={field + ' uppercase'}
                    value={pay[key]}
                    maxLength={max}
                    autoComplete="off"
                    placeholder={priorSetup?.identifiers[key] ?? ''}
                    onChange={(e) =>
                      setPay((old) => ({
                        ...old,
                        [key]: e.target.value.toUpperCase(),
                      }))
                    }
                  />
                </Label>
              ))}
          </div>
          <p className="text-xs text-muted">
            Statutory amounts are calculated using approved effective-dated
            payroll rules. Identifiers are encrypted and masked. Missing
            applicable identifiers and bank details must be completed before
            payroll.
          </p>
          <Label name="Applicable statutory policy / approved exception *">
            <textarea
              className={field}
              required
              maxLength={500}
              value={pay.policyReason}
              onChange={(e) =>
                setPay((old) => ({ ...old, policyReason: e.target.value }))
              }
            />
          </Label>
        </section>
      )}
      {assignment && (
        <Label name="Assignment or revision reason">
          <textarea
            className={field}
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Label>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          type={assignment ? 'button' : 'submit'}
          variant={assignment ? 'outline' : 'default'}
          disabled={busy || calculating || !structureId || !when}
          onClick={assignment ? () => void simulate() : undefined}
        >
          Simulate
        </Button>
        {assignment && manage && (
          <Button
            type="submit"
            disabled={
              busy || calculating || !structureId || !employeeId || !when
            }
          >
            Save draft
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {result && <Breakdown result={result} />}
    </form>
  );
}
function AssignmentList({
  data,
  manage,
  approve,
  save,
  busy,
  approvalsOnly = false,
  initialEmployeeId,
  initialAssignmentId,
}: {
  data: Library;
  manage: boolean;
  approve: boolean;
  save: Save;
  busy: boolean;
  approvalsOnly?: boolean;
  initialEmployeeId?: string;
  initialAssignmentId?: string;
}) {
  const [selectedId, setSelectedId] = useState(initialAssignmentId ?? '');
  const [revisionId, setRevisionId] = useState('');
  const [reason, setReason] = useState('');
  const [employeeId, setEmployeeId] = useState(initialEmployeeId ?? '');
  const [when, setWhen] = useState('');
  const [effective, setEffective] = useState<Assignment>();
  const [error, setError] = useState('');
  const rows = data.assignments.filter(
    (a) =>
      (!approvalsOnly || a.status === 'SUBMITTED') &&
      (!initialEmployeeId || a.employeeId === initialEmployeeId),
  );
  const current = rows.find((a) => a.id === selectedId);
  const prior = data.assignments.find((a) => a.id === current?.previousId);
  const audit = useQuery({
    queryKey: [
      'salary-assignment-audit',
      selected?.company,
      selectedId,
      current?.status,
    ],
    queryFn: () =>
      apiRequest<{
        audit: {
          id: string;
          action: string;
          actorUserId: string;
          createdAt: string;
        }[];
      }>('/salary-setup/assignments/' + selectedId),
    enabled: !!current,
  });

  const revision = data.assignments.find((a) => a.id === revisionId);
  const latest =
    current?.status === 'APPROVED' &&
    !data.assignments.some(
      (a) =>
        a.employeeId === current.employeeId &&
        a.status === 'APPROVED' &&
        a.effectiveFrom > current.effectiveFrom,
    );
  async function action(name: string) {
    if (
      current &&
      (await save('/assignments/' + current.id + '/' + name, { reason }))
    ) {
      setReason('');
    }
  }
  async function findEffective() {
    setError('');
    setEffective(undefined);
    try {
      setEffective(
        await apiRequest<Assignment>(
          '/salary-setup/employees/' + employeeId + '/effective?date=' + when,
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No salary found');
    }
  }
  return (
    <div className="space-y-4">
      {!approvalsOnly && manage && (
        <SalaryForm
          key={revisionId || 'initial'}
          data={data}
          assignment
          save={save}
          busy={busy}
          manage={manage}
          revision={revision}
          initialEmployeeId={initialEmployeeId}
        />
      )}
      {!approvalsOnly && revision && (
        <Button variant="outline" onClick={() => setRevisionId('')}>
          Return to new assignment
        </Button>
      )}
      {!approvalsOnly && (
        <section className={panel}>
          <h2 className="font-semibold">Find effective approved salary</h2>
          <div className="grid gap-3 md:grid-cols-[2fr_1fr_auto] items-end">
            <Label name="Employee">
              <Select
                value={employeeId}
                onChange={setEmployeeId}
                options={data.employees.map((e) => ({
                  value: e.id,
                  label: employeeTitle(e),
                }))}
              />
            </Label>
            <Label name="As of">
              <input
                className={field}
                type="date"
                value={when}
                onChange={(e) => setWhen(e.target.value)}
              />
            </Label>
            <Button disabled={!employeeId || !when} onClick={findEffective}>
              Find salary
            </Button>
          </div>
          {error && <p role="alert">{error}</p>}
          {effective && <Breakdown result={effective.result} />}
        </section>
      )}
      <section className={panel}>
        <h2 className="font-semibold">
          {approvalsOnly ? 'Pending salary approvals' : 'Salary history'}
        </h2>
        <div className="overflow-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface-raised">
              <tr>
                {[
                  'Employee',
                  'Version',
                  'Effective date',
                  'Status',
                  'Monthly CTC',
                  'Actions',
                ].map((h) => (
                  <th key={h} className="p-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className="border-t">
                  <td className="p-3">
                    {data.employees.find((e) => e.id === a.employeeId)?.code}
                  </td>
                  <td className="p-3">{a.version}</td>
                  <td className="p-3">{dateOnly(a.effectiveFrom)}</td>
                  <td className="p-3">{a.status}</td>
                  <td className="p-3">
                    {a.result.currency} {a.result.monthlyCtc}
                  </td>
                  <td className="p-3">
                    <Button
                      variant="outline"

                      onClick={() => {
                        setSelectedId(a.id);
                        setReason('');
                      }}
                    >
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && (
            <p className="p-4 text-muted-foreground">No salary records.</p>
          )}
        </div>
        {current && (
          <div className="space-y-4 border-t pt-4">
            <h3 className="font-semibold">
              Salary version {current.version} · {current.status}
            </h3>
            <p className="text-sm">{current.reason}</p>
            {current.reviewReason && (
              <p className="text-sm text-muted-foreground">
                {current.reviewReason}
              </p>
            )}
            {prior && (
              <div className="rounded-lg border p-3 text-sm">
                <h4 className="font-medium">Revision comparison</h4>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-muted-foreground">
                      Previous monthly CTC
                    </p>
                    <strong>
                      {prior.result.currency} {prior.result.monthlyCtc}
                    </strong>
                    <p>Net {prior.result.net}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Revised monthly CTC</p>
                    <strong>
                      {current.result.currency} {current.result.monthlyCtc}
                    </strong>
                    <p>Net {current.result.net}</p>
                  </div>
                </div>
              </div>
            )}
            <Breakdown result={current.result} />
            <details className="rounded-lg border p-3 text-sm">
              <summary className="cursor-pointer font-medium">
                Calculation inputs and audit history
              </summary>
              <dl className="grid gap-2 mt-3 md:grid-cols-2">
                {Object.entries(current.inputs).map(([key, value]) => (
                  <div key={key}>
                    <dt className="text-muted-foreground">{key}</dt>
                    <dd>
                      {Array.isArray(value) ? value.join(', ') : String(value)}
                    </dd>
                  </div>
                ))}
              </dl>
              {audit.isLoading && <Loader label="Loading audit history" />}
              {audit.isError && <p role="alert">{audit.error.message}</p>}
              <ol className="mt-3 space-y-2">
                {audit.data?.audit.map((event) => (
                  <li key={event.id} className="border-t pt-2">
                    <strong>
                      {event.action.replace('salary.', '').replaceAll('.', ' ')}
                    </strong>
                    <span className="block text-muted-foreground">
                      {new Date(event.createdAt).toLocaleString()} ·{' '}
                      {event.actorUserId}
                    </span>
                  </li>
                ))}
              </ol>
            </details>
            {current.status !== 'APPROVED' && current.status !== 'REJECTED' && (
              <Label name="Rejection or withdrawal reason">
                <input
                  className={field}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </Label>
            )}
            <div className="flex flex-wrap gap-2">
              {manage &&
                current.createdBy === data.viewerId &&
                current.status === 'DRAFT' && (
                  <Button disabled={busy} onClick={() => action('submit')}>
                    Submit for approval
                  </Button>
                )}
              {approve &&
                current.createdBy !== data.viewerId &&
                current.status === 'SUBMITTED' && (
                  <>
                    <Button disabled={busy} onClick={() => action('approve')}>
                      Approve
                    </Button>
                    <Button
                      variant="outline"
                      disabled={busy || !reason.trim()}
                      onClick={() => action('reject')}
                    >
                      Reject
                    </Button>
                  </>
                )}
              {manage &&
                current.createdBy === data.viewerId &&
                ['DRAFT', 'SUBMITTED'].includes(current.status) && (
                  <Button
                    variant="outline"
                    disabled={busy || !reason.trim()}
                    onClick={() => action('withdraw')}
                  >
                    Withdraw
                  </Button>
                )}
              {manage && latest && !approvalsOnly && (
                <Button onClick={() => setRevisionId(current.id)}>
                  Create revision
                </Button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
export function SalarySetup({
  section,
  employeeId,
  assignmentId,
}: {
  section?: string;
  employeeId?: string;
  assignmentId?: string;
}) {
  const access = useAccess();
  const client = useQueryClient();
  const queryKey = ['salary-setup', selected?.company];
  const query = useQuery({
    queryKey,
    queryFn: () => apiRequest<Library>('/salary-setup'),
    enabled: access('salary.read'),
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const active = sections.some(([key]) => key === section)
    ? section
    : 'components';
  async function save(path: string, body: unknown) {
    setBusy(true);
    setMessage('');
    setFailed(false);
    try {
      await apiRequest('/salary-setup' + path, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      await client.invalidateQueries({ queryKey });
      setMessage('Saved successfully.');
      return true;
    } catch (e) {
      setFailed(true);
      setMessage(e instanceof Error ? e.message : 'Request failed');
      return false;
    } finally {
      setBusy(false);
    }
  }
  if (!access('salary.read'))
    return <p>Salary setup permission is required.</p>;
  const data =
    query.data && employeeId && active === 'assignments'
      ? {
          ...query.data,
          employees: query.data.employees.filter((e) => e.id === employeeId),
          assignments: query.data.assignments.filter(
            (a) => a.employeeId === employeeId,
          ),
        }
      : query.data;
  const manage = access('salary.manage'),
    masters = manage && !!data?.companyWide,
    approve = access('salary.approve');
  return (
    <div className="space-y-5">
      <PageHeader
        title={
          active === 'components'
            ? 'Salary Components'
            : active === 'policies'
              ? 'Salary Policies'
              : active === 'structures'
                ? 'Salary Structures'
                : active === 'assignments'
                  ? 'Employee Salary Setup'
                  : active === 'approvals'
                    ? 'Salary Approvals'
                    : 'Salary Simulation'
        }
        icon="payroll"
        subtitle={
          active === 'components'
            ? 'Manage reusable earning and deduction components.'
            : active === 'policies'
              ? 'Configure salary calculation and payroll policies.'
              : active === 'structures'
                ? 'Build and maintain salary structures.'
                : active === 'assignments'
                  ? 'Assign salary structures and maintain employee revisions.'
                  : active === 'approvals'
                    ? 'Review and approve employee salary revisions.'
                    : 'Simulate monthly salary amounts before applying changes.'
        }
      />
      <nav className="workspace-tabs" aria-label="Salary setup">
        {sections.map(([key, label]) => (
          <Link
            key={key}
            href={'/app/salary-setup?section=' + key}
            aria-current={key === active ? 'page' : undefined}
            className="workspace-tab"
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="flex flex-wrap gap-3 text-sm">
        {active === 'assignments' && (
          <Link className="underline" href="/app/masters">
            Employee Master
          </Link>
        )}
        {active === 'assignments' && employeeId && (
          <Link
            className="underline"
            href="/app/salary-setup?section=assignments"
          >
            All salary assignments
          </Link>
        )}
        {active === 'approvals' && (
          <Link className="underline" href="/app/approvals">
            Inbox
          </Link>
        )}
        {!['assignments', 'approvals'].includes(active ?? '') && (
          <Link className="underline" href="/app/settings">
            Settings
          </Link>
        )}
      </div>
      {query.isLoading && <Loader label="Loading salary setup" />}
      {query.isError && <p role="alert">{query.error.message}</p>}
      {message && (
        <p
          role={failed ? 'alert' : 'status'}
          className={
            'rounded-lg border p-3 text-sm ' +
            (failed ? 'text-destructive' : '')
          }
        >
          {message}
        </p>
      )}
      {data && (
        <>
          <div className="rounded-lg border p-3 text-sm text-muted-foreground">
            Only activated nonstatutory salary formulas are available.{' '}
            <Link className="underline" href="/app/formulas">
              Open Formula Library
            </Link>
          </div>
          {active === 'components' && (
            <ComponentMaster
              data={data}
              manage={masters}
              save={save}
              busy={busy}
            />
          )}
          {active === 'policies' && (
            <PolicyMaster
              data={data}
              manage={masters}
              save={save}
              busy={busy}
            />
          )}
          {active === 'structures' && (
            <StructureMaster
              data={data}
              manage={masters}
              save={save}
              busy={busy}
            />
          )}
          {active === 'simulation' && (
            <SalaryForm
              data={data}
              assignment={false}
              save={save}
              busy={busy}
              manage={manage}
            />
          )}
          {active === 'assignments' && (
            <AssignmentList
              data={data}
              manage={manage}
              approve={approve}
              initialEmployeeId={employeeId}
              initialAssignmentId={assignmentId}
              save={save}
              busy={busy}
            />
          )}
          {active === 'approvals' && (
            <AssignmentList
              data={data}
              manage={manage}
              approve={approve}
              initialEmployeeId={employeeId}
              initialAssignmentId={assignmentId}
              save={save}
              busy={busy}
              approvalsOnly
            />
          )}
        </>
      )}
    </div>
  );
}
