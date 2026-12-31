import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { value } from '../organization/shared';
import type { Item } from './shared';
const defaults = {
  typeId: '',
  annual: '12',
  frequency: 'Annual',
  rounding: 'Exact',
  threshold: 50,
  min: '0.5',
  max: '30',
  advance: 0,
  back: 0,
  full: true,
  half: true,
  sandwich: false,
  attachment: false,
  prorate: false,
};
type Stage = { primary: string; fallback: string };
type ApprovalBand = { maximum: string | null; stages: Stage[] };
const scopeLabels = {
  branchIds: 'Branches',
  categoryIds: 'Employee categories',
  departmentIds: 'Departments',
  designationIds: 'Designations',
  gradeIds: 'Grades',
} as const;
type ScopeKey = keyof typeof scopeLabels;
export type ScopeMasters = Record<ScopeKey, { id: string; name: string }[]>;
type LeaveScope = Record<ScopeKey, string[]> & {
  effectiveFrom: string;
  effectiveTo: string | null;
};
type LeaveFormula = {
  id: string;
  code: string;
  version: number;
  effectiveFrom: string;
};
type ApprovalOption = { id: string; name: string };
export type Rule = typeof defaults & {
  scope?: LeaveScope;
  application?: {
    advanceAllowed: boolean;
    retrospectiveAllowed: boolean;
    maxAdvanceDays: number | null;
    cancellationAllowed: boolean;
    negativeLimit: string;
    maxApplications: number | null;
    attachmentAfterDays: string | null;
  };
  carryForward?: { limit: string; expiryDays: number | null };
  conversion?: {
    targetTypeId: string;
    sourceQuantity: string;
    targetQuantity: string;
    maximum: string | null;
    employeeAllowed: boolean;
    hrAllowed: boolean;
    approval: Stage[];
  };
  encashment?: {
    maximum: string;
    formulaVersionId: string;
    employeeAllowed: boolean;
    hrAllowed: boolean;
    approval: Stage[];
  };
  unusedTreatment?: 'LAPSE' | 'CARRY_FORWARD' | 'ENCASHMENT';
  accrualApproval?: Stage[];
  applicationBands?: ApprovalBand[];
  cancellationBands?: ApprovalBand[];
  applicationApproval?: Stage[];
  cancellationApproval?: Stage[];
  accrual?: {
    threshold: string;
    quantity: string;
    proportional: boolean;
    includeHoliday: boolean;
    includeWeeklyOff: boolean;
    includeOvertime?: boolean;
    includePaidLeave?: boolean;
    formulaVersionId?: string;
  };
};
type Type = Item & { allocated: boolean };
export function readRules(form: FormData) {
  return form.getAll('rule').map((key) => {
    const get = (field: string) => value(form, key + '-' + field);
    const stages = (purpose: string) =>
      form.getAll(key + '-' + purpose + '-primary').map((primary, index) => ({
        primary: String(primary),
        fallback: String(
          form.getAll(key + '-' + purpose + '-fallback')[index] ?? '',
        ),
      }));
    const route = (purpose: string) =>
      get(purpose + '-tiered')
        ? {
            [purpose + 'Bands']: form
              .getAll(key + '-' + purpose + '-band')
              .map((id) => ({
                maximum: get(purpose + '-band-' + id + '-maximum') || null,
                stages: stages(purpose + '-band-' + id),
              })),
          }
        : { [purpose + 'Approval']: stages(purpose) };
    return {
      typeId: get('typeId'),
      ...Object.fromEntries(
        Object.keys(scopeLabels).map((keyName) => [
          keyName,
          form.getAll(key + '-' + keyName).map(String),
        ]),
      ),
      effectiveFrom: get('effectiveFrom'),
      effectiveTo: get('effectiveTo'),
      ...(get('requireAccrualApproval')
        ? { accrualApproval: stages('accrual') }
        : {}),
      ...route('application'),
      ...route('cancellation'),
      carryForward: !!get('carryForward'),
      unusedTreatment: get('unusedTreatment') || 'LAPSE',
      carryForwardLimit: get('carryForwardLimit'),
      carryForwardExpiryDays: get('carryForwardExpiryDays')
        ? Number(get('carryForwardExpiryDays'))
        : '',
      conversionTargetId: get('conversionTargetId'),
      conversionSourceQuantity: get('conversionSourceQuantity'),
      conversionTargetQuantity: get('conversionTargetQuantity'),
      conversionMaximum: get('conversionMaximum'),
      conversionEmployeeAllowed: !!get('conversionEmployeeAllowed'),
      conversionHrAllowed: !!get('conversionHrAllowed'),
      conversionApproval: stages('conversion'),
      encashmentEnabled: !!get('encashmentEnabled'),
      encashmentMaximum: get('encashmentMaximum'),
      encashmentFormulaVersionId: get('encashmentFormulaVersionId'),
      encashmentEmployeeAllowed: !!get('encashmentEmployeeAllowed'),
      encashmentHrAllowed: !!get('encashmentHrAllowed'),
      encashmentApproval: stages('encashment'),
      annual: get('annual') || '0',
      frequency: get('frequency') || 'Annual',
      earningThreshold: get('earningThreshold'),
      formulaVersionId: get('formulaVersionId'),
      earningQuantity: get('earningQuantity'),
      proportional: !!get('proportional'),
      includeHoliday: !!get('includeHoliday'),
      includeWeeklyOff: !!get('includeWeeklyOff'),
      includeOvertime: !!get('includeOvertime'),
      includePaidLeave: !!get('includePaidLeave'),
      rounding: get('rounding') || 'Exact',
      threshold: Number(get('threshold') || 50),
      min: get('min'),
      max: get('max'),
      advance: Number(get('advance')),
      back: Number(get('back')),
      advanceAllowed: !!get('advanceAllowed'),
      retrospectiveAllowed: !!get('retrospectiveAllowed'),
      cancellationAllowed: !!get('cancellationAllowed'),
      maxAdvanceDays: get('maxAdvanceDays')
        ? Number(get('maxAdvanceDays'))
        : '',
      negativeLimit: get('negativeLimit') || '0',
      maxApplications: get('maxApplications')
        ? Number(get('maxApplications'))
        : '',
      attachmentAfterDays: get('attachmentAfterDays'),
      full: !!get('full'),
      half: !!get('half'),
      prorate: !!get('prorate'),
      attachment: !!get('attachment'),
      sandwich: !!get('sandwich'),
    };
  });
}
function ApprovalLevels({
  name,
  initial,
  options,
  title,
}: {
  name: string;
  initial: Stage[];
  options: ApprovalOption[];
  title: string;
}) {
  const [stages, setStages] = useState(initial);
  return (
    <fieldset className="sm:col-span-2 space-y-2 rounded border p-3">
      <legend>{title}</legend>
      {stages.map((stage, index) => (
        <div key={index} className="grid gap-2 sm:grid-cols-2">
          <label>
            Level L{index}
            <select
              className="field"
              name={name + '-primary'}
              required
              value={stage.primary}
              onChange={(event) =>
                setStages(
                  stages.map((row, i) =>
                    i === index ? { ...row, primary: event.target.value } : row,
                  ),
                )
              }
            >
              {options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Fallback
            <select
              className="field"
              name={name + '-fallback'}
              value={stage.fallback}
              onChange={(event) =>
                setStages(
                  stages.map((row, i) =>
                    i === index
                      ? { ...row, fallback: event.target.value }
                      : row,
                  ),
                )
              }
            >
              <option value="">None</option>
              {options
                .filter((option) => option.id !== stage.primary)
                .map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
            </select>
          </label>
          {stages.length > 1 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setStages(stages.filter((_, i) => i !== index))}
            >
              Remove level L{index}
            </Button>
          )}
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        disabled={stages.length >= 20}
        onClick={() =>
          setStages([
            ...stages,
            { primary: options[0]?.id ?? '', fallback: '' },
          ])
        }
      >
        Add level
      </Button>
    </fieldset>
  );
}
function ApprovalRouting({
  name,
  initial,
  bands,
  options,
  title,
}: {
  name: string;
  initial: Stage[];
  bands?: ApprovalBand[];
  options: ApprovalOption[];
  title: string;
}) {
  const [tiered, setTiered] = useState(!!bands);
  const [rows, setRows] = useState(
    (bands ?? [{ maximum: null, stages: initial }]).map((band, index) => ({
      ...band,
      id: index,
    })),
  );
  return (
    <fieldset className="sm:col-span-2 rounded border p-3 space-y-2">
      <legend>{title}</legend>
      <label>
        <input
          type="checkbox"
          name={name + '-tiered'}
          checked={tiered}
          onChange={(e) => setTiered(e.target.checked)}
        />{' '}
        Vary approval by duration
      </label>
      {tiered ? (
        <>
          {rows.map((band, index) => (
            <div key={band.id} className="rounded border p-2 space-y-2">
              <input type="hidden" name={name + '-band'} value={band.id} />
              {index === rows.length - 1 ? (
                <p>All remaining durations</p>
              ) : (
                <label>
                  Up to days
                  <input
                    className="field"
                    required
                    type="number"
                    min="0.5"
                    step="0.5"
                    name={name + '-band-' + band.id + '-maximum'}
                    defaultValue={band.maximum ?? ''}
                  />
                </label>
              )}
              <ApprovalLevels
                name={name + '-band-' + band.id}
                initial={band.stages}
                options={options}
                title="Sequential levels"
              />
              {rows.length > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setRows(rows.filter((row) => row.id !== band.id))
                  }
                >
                  Remove band
                </Button>
              )}
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            disabled={rows.length >= 20}
            onClick={() =>
              setRows([
                ...rows,
                {
                  id: Math.max(...rows.map((row) => row.id)) + 1,
                  maximum: null,
                  stages: initial,
                },
              ])
            }
          >
            Add duration band
          </Button>
        </>
      ) : (
        <ApprovalLevels
          name={name}
          initial={initial}
          options={options}
          title="Sequential levels"
        />
      )}
    </fieldset>
  );
}
function RuleFields({
  types,
  index,
  rule,
  approvalOptions,
  leaveFormulas,
  scopeMasters,
  today,
}: {
  scopeMasters: ScopeMasters;
  today: string;
  approvalOptions: ApprovalOption[];
  leaveFormulas: LeaveFormula[];
  types: Type[];
  index: number;
  rule: Rule;
}) {
  const [id, set] = useState(rule.typeId || types[0]?.id);
  const [carryForward, setCarryForward] = useState(
    !!rule.carryForward || rule.unusedTreatment === 'CARRY_FORWARD',
  );
  const [conversionTarget, setConversionTarget] = useState(
    rule.conversion?.targetTypeId ?? '',
  );
  const [frequency, setFrequency] = useState(rule.frequency);
  const [requireAccrualApproval, setAccrualApproval] = useState(
    !!rule.accrualApproval,
  );
  const earned = [
    'Working hours',
    'Working days',
    'Service duration',
    'Overtime',
    'Formula based',
  ].includes(frequency);
  const [rounding, round] = useState(rule.rounding);
  const name = (k: string) => index + '-' + k;
  const input = (k: keyof Rule, text: string, step = '1') => (
    <label>
      {text}
      <input
        className="field"
        required
        type="number"
        min="0"
        step={step}
        defaultValue={String(rule[k])}
        name={name(k)}
      />
    </label>
  );
  const toggle = (k: keyof Rule, text: string) => (
    <label>
      <input type="checkbox" name={name(k)} defaultChecked={!!rule[k]} /> {text}
    </label>
  );
  return (
    <>
      <input type="hidden" name="rule" value={index} />
      <label className="sm:col-span-2">
        Leave type
        <select
          className="field"
          name={name('typeId')}
          required
          value={id}
          onChange={(e) => set(e.target.value)}
        >
          {types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="sm:col-span-2 rounded border p-3 grid gap-2 sm:grid-cols-2">
        <legend>Applicability and effective dates</legend>
        <label>
          Effective from
          <input
            className="field"
            type="date"
            required
            name={name('effectiveFrom')}
            defaultValue={rule.scope?.effectiveFrom ?? today.slice(0, 10)}
          />
        </label>
        <label>
          Effective to
          <input
            className="field"
            type="date"
            name={name('effectiveTo')}
            defaultValue={rule.scope?.effectiveTo ?? ''}
          />
        </label>
        {(Object.keys(scopeLabels) as ScopeKey[]).map((key) => (
          <label key={key}>
            {scopeLabels[key]}
            <select
              multiple
              className="field"
              name={name(key)}
              required={key === 'branchIds' || key === 'categoryIds'}
              defaultValue={
                rule.scope?.[key] ??
                (key === 'branchIds' || key === 'categoryIds'
                  ? scopeMasters[key].map((option) => option.id)
                  : [])
              }
            >
              {scopeMasters[key].map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
          </label>
        ))}
      </fieldset>
      {types.find((t) => t.id === id)?.allocated && (
        <>
          {frequency === 'Manual' ? (
            <input type="hidden" name={name('annual')} value="0" />
          ) : (
            input(
              'annual',
              earned ? 'Annual credit cap' : 'Annual entitlement',
              '0.0001',
            )
          )}
          <label>
            Allocation
            <select
              className="field"
              name={name('frequency')}
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
            >
              <option>Annual</option>
              <option>Monthly</option>
              <option>Working hours</option>
              <option>Working days</option>
              <option>Service duration</option>
              <option value="Overtime">Overtime (locked attendance)</option>
              <option>Formula based</option>
              <option>Manual</option>
            </select>
          </label>
          <label>
            Rounding
            <select
              className="field"
              name={name('rounding')}
              value={rounding}
              onChange={(e) => round(e.target.value)}
            >
              {['Exact', 'Up', 'Down', 'Threshold'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {rounding === 'Threshold' &&
            input('threshold', 'Round up at % (1-99)')}
          {earned ? (
            <>
              {frequency === 'Formula based' && (
                <label>
                  Approved leave formula
                  <select
                    className="field"
                    name={name('formulaVersionId')}
                    required
                    defaultValue={rule.accrual?.formulaVersionId ?? ''}
                  >
                    <option value="">
                      Choose an activated LEV-001 formula
                    </option>
                    {leaveFormulas.map((version) =>
                      version.code === 'LEV-001' ? (
                        <option key={version.id} value={version.id}>
                          {version.code} · v{version.version} ·{' '}
                          {version.effectiveFrom.slice(0, 10)}
                        </option>
                      ) : null,
                    )}
                  </select>
                </label>
              )}
              <label>
                {frequency === 'Service duration'
                  ? 'Completed service months per credit'
                  : 'Eligible units per credit'}
                <input
                  className="field"
                  name={name('earningThreshold')}
                  type="number"
                  min="0.0001"
                  step="0.0001"
                  required
                  defaultValue={rule.accrual?.threshold ?? '42'}
                />
              </label>
              <label>
                Leave days per threshold
                <input
                  className="field"
                  name={name('earningQuantity')}
                  type="number"
                  min="0.0001"
                  step="0.0001"
                  required
                  defaultValue={rule.accrual?.quantity ?? '1'}
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  name={name('proportional')}
                  defaultChecked={rule.accrual?.proportional}
                />{' '}
                Proportional credit
              </label>
              <label>
                <input
                  type="checkbox"
                  name={name('includeHoliday')}
                  defaultChecked={rule.accrual?.includeHoliday}
                />{' '}
                Include holidays
              </label>
              <label>
                <input
                  type="checkbox"
                  name={name('includeWeeklyOff')}
                  defaultChecked={rule.accrual?.includeWeeklyOff}
                />{' '}
                Include weekly offs
              </label>
              <label>
                <input
                  type="checkbox"
                  name={name('includeOvertime')}
                  defaultChecked={rule.accrual?.includeOvertime}
                />{' '}
                Include overtime hours
              </label>
              <label>
                <input
                  type="checkbox"
                  name={name('includePaidLeave')}
                  defaultChecked={rule.accrual?.includePaidLeave}
                />{' '}
                Include paid leave
              </label>
            </>
          ) : (
            frequency !== 'Manual' &&
            toggle('prorate', 'Prorate from joining date')
          )}
        </>
      )}
      {earned && (
        <fieldset className="sm:col-span-2 rounded border p-3 space-y-2">
          <legend>Accrual posting</legend>
          <label>
            <input
              type="checkbox"
              name={name('requireAccrualApproval')}
              checked={requireAccrualApproval}
              onChange={(e) => setAccrualApproval(e.target.checked)}
            />{' '}
            Require approval before earned leave is credited
          </label>
          {requireAccrualApproval && (
            <ApprovalLevels
              name={name('accrual')}
              title="Accrual approval"
              initial={
                rule.accrualApproval ?? [
                  { primary: 'HR role', fallback: 'Tenant Admin' },
                ]
              }
              options={approvalOptions}
            />
          )}
        </fieldset>
      )}
      {input('min', 'Minimum days', '0.5')}
      {input('max', 'Maximum days', '0.5')}
      <label>
        <input
          type="checkbox"
          name={name('advanceAllowed')}
          defaultChecked={rule.application?.advanceAllowed ?? true}
        />{' '}
        Allow advance application
      </label>
      <label>
        <input
          type="checkbox"
          name={name('retrospectiveAllowed')}
          defaultChecked={
            rule.application?.retrospectiveAllowed ?? rule.back > 0
          }
        />{' '}
        Allow retrospective application
      </label>
      {input('advance', 'Advance notice (days)')}
      <label>
        Maximum advance window
        <input
          className="field"
          name={name('maxAdvanceDays')}
          type="number"
          min="0"
          defaultValue={rule.application?.maxAdvanceDays ?? ''}
        />
      </label>
      <label>
        Negative balance limit
        <input
          className="field"
          name={name('negativeLimit')}
          type="number"
          min="0"
          step="0.0001"
          defaultValue={rule.application?.negativeLimit ?? '0'}
        />
      </label>
      <label>
        Maximum applications per cycle
        <input
          className="field"
          name={name('maxApplications')}
          type="number"
          min="1"
          defaultValue={rule.application?.maxApplications ?? ''}
        />
      </label>
      <label>
        Attachment required from days
        <input
          className="field"
          name={name('attachmentAfterDays')}
          type="number"
          min="0.5"
          step="0.5"
          defaultValue={rule.application?.attachmentAfterDays ?? ''}
        />
      </label>
      <label>
        <input
          type="checkbox"
          name={name('cancellationAllowed')}
          defaultChecked={rule.application?.cancellationAllowed ?? true}
        />{' '}
        Allow cancellation
      </label>
      {input('back', 'Backdating (days)')}
      {toggle('full', 'Full days')}
      {toggle('half', 'Half days')}
      {toggle('attachment', 'Require attachment')}
      {toggle('sandwich', 'Count enclosed days off')}
      {types.find((type) => type.id === id)?.allocated && (
        <fieldset className="sm:col-span-2 rounded border p-3 space-y-2">
          <legend>Unused leave</legend>
          <label>
            <input
              type="checkbox"
              name={name('carryForward')}
              checked={carryForward}
              onChange={(e) => setCarryForward(e.target.checked)}
            />{' '}
            Carry forward unused balance
          </label>
          {carryForward && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                Carry-forward limit
                <input
                  className="field"
                  required
                  name={name('carryForwardLimit')}
                  type="number"
                  min="0.0001"
                  step="0.0001"
                  defaultValue={rule.carryForward?.limit ?? '5'}
                />
              </label>
              <label>
                Expiry after cycle start (days)
                <input
                  className="field"
                  name={name('carryForwardExpiryDays')}
                  type="number"
                  min="1"
                  max="366"
                  defaultValue={rule.carryForward?.expiryDays ?? ''}
                />
              </label>
            </div>
          )}
        </fieldset>
      )}
      <fieldset className="sm:col-span-2 rounded-lg border p-3 space-y-3">
        <legend>Leave encashment</legend>
        <label>
          Unused leave treatment
          <select
            className="field"
            name={name('unusedTreatment')}
            defaultValue={
              rule.unusedTreatment ??
              (rule.carryForward ? 'CARRY_FORWARD' : 'LAPSE')
            }
            onChange={(event) =>
              setCarryForward(event.target.value === 'CARRY_FORWARD')
            }
          >
            <option value="LAPSE">Lapse at cycle end</option>
            <option value="CARRY_FORWARD">Carry forward</option>
            <option value="ENCASHMENT">Eligible for encashment request</option>
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            name={name('encashmentEnabled')}
            defaultChecked={!!rule.encashment}
          />{' '}
          Enable employee encashment requests
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            Maximum days per cycle
            <input
              className="field"
              type="number"
              min="0.0001"
              step="0.0001"
              name={name('encashmentMaximum')}
              defaultValue={rule.encashment?.maximum ?? ''}
            />
          </label>
          <label>
            Approved payout formula
            <select
              className="field"
              name={name('encashmentFormulaVersionId')}
              defaultValue={rule.encashment?.formulaVersionId ?? ''}
            >
              <option value="">Choose LEV-ENCASH-001</option>
              {leaveFormulas
                .filter((version) => version.code === 'LEV-ENCASH-001')
                .map((version) => (
                  <option key={version.id} value={version.id}>
                    {version.code} · v{version.version} ·{' '}
                    {version.effectiveFrom.slice(0, 10)}
                  </option>
                ))}
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              name={name('encashmentEmployeeAllowed')}
              defaultChecked={rule.encashment?.employeeAllowed ?? true}
            />{' '}
            Employee requests
          </label>
          <label>
            <input
              type="checkbox"
              name={name('encashmentHrAllowed')}
              defaultChecked={rule.encashment?.hrAllowed ?? false}
            />{' '}
            HR requests
          </label>
        </div>
        <ApprovalLevels
          name={name('encashment')}
          title="Encashment approval"
          initial={
            rule.encashment?.approval ?? [
              { primary: 'HR role', fallback: 'Tenant Admin' },
            ]
          }
          options={approvalOptions}
        />
      </fieldset>
      {types.find((type) => type.id === id)?.allocated && (
        <fieldset className="sm:col-span-2 rounded-lg border p-3 space-y-3">
          <legend>Balance conversion</legend>
          <label>
            Target leave type
            <select
              className="field"
              name={name('conversionTargetId')}
              value={conversionTarget}
              onChange={(e) => setConversionTarget(e.target.value)}
            >
              <option value="">Disabled</option>
              {types
                .filter((type) => type.allocated && type.id !== id)
                .map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
            </select>
          </label>
          {conversionTarget && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label>
                  Source quantity
                  <input
                    className="field"
                    type="number"
                    required
                    min="0.0001"
                    step="0.0001"
                    name={name('conversionSourceQuantity')}
                    defaultValue={rule.conversion?.sourceQuantity ?? '1'}
                  />
                </label>
                <label>
                  Target quantity
                  <input
                    className="field"
                    type="number"
                    required
                    min="0.0001"
                    step="0.0001"
                    name={name('conversionTargetQuantity')}
                    defaultValue={rule.conversion?.targetQuantity ?? '1'}
                  />
                </label>
                <label>
                  Maximum source days per cycle
                  <input
                    className="field"
                    type="number"
                    min="0.0001"
                    step="0.0001"
                    name={name('conversionMaximum')}
                    defaultValue={rule.conversion?.maximum ?? ''}
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    name={name('conversionEmployeeAllowed')}
                    defaultChecked={rule.conversion?.employeeAllowed ?? true}
                  />{' '}
                  Employee requests
                </label>
                <label>
                  <input
                    type="checkbox"
                    name={name('conversionHrAllowed')}
                    defaultChecked={rule.conversion?.hrAllowed ?? false}
                  />{' '}
                  HR requests
                </label>
              </div>
              <ApprovalLevels
                name={name('conversion')}
                title="Conversion approval"
                initial={
                  rule.conversion?.approval ?? [
                    { primary: 'HR role', fallback: 'Tenant Admin' },
                  ]
                }
                options={approvalOptions}
              />
            </>
          )}
        </fieldset>
      )}
      <ApprovalRouting
        name={name('application')}
        bands={rule.applicationBands}
        title="Application approval"
        initial={
          rule.applicationApproval ?? [
            { primary: 'Reporting manager', fallback: 'HR role' },
          ]
        }
        options={approvalOptions}
      />
      <ApprovalRouting
        name={name('cancellation')}
        bands={rule.cancellationBands}
        title="Cancellation approval"
        initial={
          rule.cancellationApproval ?? [
            { primary: 'HR role', fallback: 'Reporting manager' },
          ]
        }
        options={approvalOptions}
      />
    </>
  );
}
export function Rules({
  types,
  rules,
  approvalOptions,
  leaveFormulas,
  scopeMasters,
  today,
}: {
  scopeMasters: ScopeMasters;
  today: string;
  types: Type[];
  leaveFormulas: LeaveFormula[];
  rules: Rule[];
  approvalOptions: ApprovalOption[];
}) {
  const [rows, set] = useState(
    (rules.length ? rules : [defaults]).map((rule, index) => ({ index, rule })),
  );
  return (
    <div className="space-y-3 sm:col-span-2">
      <p className="text-muted">
        Saving submits a new version for independent approval. Assign it after
        approval. Existing cycle activity locks employee assignments.
      </p>
      {rows.map((r) => (
        <fieldset
          className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2"
          key={r.index}
        >
          <RuleFields
            {...r}
            types={types}
            approvalOptions={approvalOptions}
            leaveFormulas={leaveFormulas}
            scopeMasters={scopeMasters}
            today={today}
          />
          {rows.length > 1 && (
            <button
              type="button"
              className="text-left text-rose-700"
              onClick={() => set(rows.filter((x) => x !== r))}
            >
              Remove rule
            </button>
          )}
        </fieldset>
      ))}
      <Button
        variant="outline"
        type="button"
        disabled={rows.length >= types.length}
        onClick={() =>
          set([
            ...rows,
            { index: rows[rows.length - 1].index + 1, rule: defaults },
          ])
        }
      >
        Add rule
      </Button>
    </div>
  );
}
