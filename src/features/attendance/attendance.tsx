'use client';

import { Loader } from '@/components/ui/loader';
import { PageHeader, StatusBadge } from '@/components/ui/workspace';
import { useState, type FormEvent, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { apiRequest } from '@/lib/api-client';
import { selected } from '@/lib/company';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { useAccess } from '@/features/workspace/navigation';
import { DailyVerification, MonthlyReview } from './review';

type Employee = {
  id: string;
  code: string;
  firstName: string;
  lastName: string | null;
  shiftId: string | null;
  status: string;
};
type Shift = {
  id: string;
  code: string;
  name: string;
  startTime: string;
  endTime: string;
  active: boolean;
};
type Formula = {
  id: string;
  code: string;
  version: number;
  effectiveFrom: string;
  template: { name: string };
  rule: { parameters?: Record<string, string> };
};
const scopeLabels = {
  branchIds: 'Branches',
  categoryIds: 'Employee categories',
  departmentIds: 'Departments',
  designationIds: 'Designations',
  gradeIds: 'Grades',
} as const;
type ScopeKey = keyof typeof scopeLabels;
type PolicyScope = Record<ScopeKey, string[]>;
const emptyScope: PolicyScope = {
  branchIds: [],
  categoryIds: [],
  departmentIds: [],
  designationIds: [],
  gradeIds: [],
};
type WeeklyOffPattern = {
  type: string;
  days: number[];
  weekNumbers?: number[];
  anchor?: string;
  cycleLength?: number;
  cycleDays?: number[];
};
const defaultPattern: WeeklyOffPattern = { type: 'BRANCH', days: [] };
type OvertimeLimits = {
  minMinutes: number;
  maxMinutes?: number;
  allowHolidayAttendance: boolean;
  allowWeeklyOffAttendance: boolean;
  holidayOvertime: boolean;
  weeklyOffOvertime: boolean;
};
type FlexibleStartWindow = { beforeMinutes: number; afterMinutes: number };
const defaultOvertimeLimits: OvertimeLimits = {
  minMinutes: 1,
  allowHolidayAttendance: true,
  allowWeeklyOffAttendance: true,
  holidayOvertime: false,
  weeklyOffOvertime: false,
};
type ExceptionRule = {
  type: 'LATE' | 'EARLY';
  markAfterMinutes: number;
  period: string;
  thresholds: { minMarks: number; maxMarks?: number; action: string }[];
};
type Policy = {
  id: string;
  code: string;
  name: string;
  version: number;
  effectiveFrom: string;
  policyNumber: string | null;
  ruleId?: string | null;
  shiftGroupId?: string | null;
  approvalStatus: string;
  createdBy: string;
  approvalRoutes: { stages: { primary: string; fallback: string }[] }[];
  config: Record<
    string,
    | number
    | string
    | boolean
    | PolicyScope
    | WeeklyOffPattern
    | OvertimeLimits
    | FlexibleStartWindow
    | ExceptionRule[]
    | undefined
  >;
  formulas: Record<string, string>;
};
type Assignment = {
  id: string;
  employeeId: string;
  policyId: string;
  shiftId: string;
  version: number;
  effectiveFrom: string;
  shiftSnapshot: {
    startTime: string;
    endTime: string;
    timeZone: string;
    shiftName: string;
  };
};
type Punch = { occurredAt: string; direction: 'IN' | 'OUT' };
type RawPunch = Punch & {
  id: string;
  assignmentId: string;
  workDate: string;
  source: string;
  reason: string;
};
type Correction = {
  id: string;
  employeeId: string;
  workDate: string;
  punches: Punch[];
  explicitAbsent: boolean;
  reason: string;
  status: string;
  createdBy: string;
  reviewReason: string | null;
};
type DailyResult = {
  status: string;
  pendingReason: string | null;
  shiftDuration: string;
  standardMinutes: string;
  grossWorkedMinutes: string | null;
  netWorkedMinutes: string | null;
  workingHours: string | null;
  lateMinutes: string | null;
  earlyMinutes: string | null;
  shortfallMinutes: string | null;
  eligibleOvertimeMinutes: string | null;
  presentFraction: string;
  paidLeaveFraction: string;
  unpaidLeaveFraction: string;
  absentFraction: string;
  explicitAbsent: boolean;
  paidOff: boolean;
  offDayWorked: boolean;
  scheduledWorking: boolean;
};
type Trace = {
  code: string;
  versionId: string;
  inputs: Record<string, unknown>;
  output: string;
};
type Daily = {
  id: string;
  correctionId: string | null;
  employeeId: string;
  workDate: string;
  revision: number;
  status: string;
  result: DailyResult;
  trace?: {
    policyId: string;
    policyVersion: number;
    rawPunchIds: string[];
    effectivePunches: Punch[];
    formulas: Trace[];
    calendar: unknown;
    shift: unknown;
    window: unknown;
  };
};
type RegisterRow = {
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  workDate: string;
  assigned: boolean;
  record: Daily | null;
};
type Summary = {
  reviewStatus?: 'APPROVED' | 'LOCKED';
  snapshotId?: string;
  month: string;
  asOf: string;
  calendarDays: string;
  workingDays: string;
  presentDays: string;
  halfDays: string;
  presentEquivalents: string;
  paidLeaveDays: string;
  unpaidLeaveDays: string;
  recordedAbsenceDays: string;
  classifiedAbsenceDays: string;
  holidayDays: string;
  weeklyOffDays: string;
  paidOffDays: string;
  lateCount: string;
  excessLateCount: string;
  earlyDepartureCount: string;
  pendingCount: string;
  uncalculatedDays: number;
  attendancePercentage: string | null;
  eligibleOvertimeMinutes: string;
  trace: Trace[];
  dailyRevisionIds: string[];
};
type ShiftGroup = {
  id: string;
  code: string;
  name: string;
  version: number;
  effectiveFrom: string;
  description: string;
  active: boolean;
  branchIds: string[];
  defaultShiftId: string;
  approvalStatus: string;
  createdBy: string;
  mappings: { shiftId: string }[];
};
type Library = {
  employees: Employee[];
  shifts: Shift[];
  policies: Policy[];
  shiftGroups: ShiftGroup[];
  ruleMasters: Pick<
    Policy,
    | 'id'
    | 'code'
    | 'name'
    | 'version'
    | 'effectiveFrom'
    | 'config'
    | 'approvalStatus'
    | 'createdBy'
  >[];
  masters?: Record<ScopeKey, { id: string; name: string }[]>;
  approvalOptions: { id: string; name: string }[];
  assignments: Assignment[];
  formulas: Formula[];
  corrections: Correction[];
  requiredFormulaCodes: string[];
  viewerId: string;
  companyWide: boolean;
  today: string;
};
type Save = (path: string, body: unknown) => Promise<unknown>;
const sections = [
  ['policies', 'Policies'],
  ['rules', 'Attendance rules'],
  ['shift-groups', 'Shift groups'],
  ['assignments', 'Assignments'],
  ['capture', 'Punch capture & import'],
  ['register', 'Daily register'],
  ['regularization', 'Regularization'],
  ['summary', 'Monthly summary'],
  ['verification', 'Verification & exceptions'],
  ['review', 'Monthly review'],
];
const field = 'workspace-input w-full';
const panel = 'workspace-form space-y-4';
const dateOnly = (value: string) => value.slice(0, 10);
const employeeName = (employee: Employee) =>
  [employee.code, employee.firstName, employee.lastName]
    .filter(Boolean)
    .join(' · ');
const policyTitle = (p: Policy) =>
  p.code +
  ' · ' +
  p.name +
  ' · v' +
  p.version +
  ' · ' +
  dateOnly(p.effectiveFrom);
const statusLabels: Record<string, string> = {
  PENDING: 'Pending verification',
  PRESENT: 'Present',
  HALF_DAY: 'Half day',
  ABSENT: 'Absent',
  LEAVE: 'Leave',
  HOLIDAY: 'Holiday',
  WEEKLY_OFF: 'Weekly off',
  UNCALCULATED: 'Uncalculated',
};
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
  disabled = false,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <select
      className={field}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required={required}
      disabled={disabled}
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
  data: Library;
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
        label: employeeName(e),
      }))}
      placeholder={all ? 'All accessible employees' : 'Select employee'}
      required={!all}
    />
  );
}
const numericFields = [
  ['minimumMinutes', 'Minimum working minutes', 1, 1440],
  ['fullDayMinutes', 'Full-day threshold (minutes)', 0, 1440],
  ['halfDayMinutes', 'Half-day threshold (minutes)', 0, 1440],
  ['scheduledBreakMinutes', 'Scheduled break (minutes)', 0, 1439],
  ['lateGraceMinutes', 'Late grace (minutes)', 0, 720],
  ['earlyGraceMinutes', 'Early grace (minutes)', 0, 720],
  ['overtimeThresholdMinutes', 'Overtime threshold (minutes)', 0, 1440],
  ['allowedLateCount', 'Allowed monthly late incidents', 0, 31],
  ['punchBeforeMinutes', 'Capture before shift (minutes)', 0, 720],
  ['punchAfterMinutes', 'Capture after shift (minutes)', 0, 720],
] as const;
const booleanFields = [
  ['overtimeOnWorkDays', 'Eligible overtime on working days'],
  ['overtimeOnOffDays', 'Eligible overtime on off days'],
  ['paidHoliday', 'Paid holidays'],
  ['paidWeeklyOff', 'Paid weekly offs'],
] as const;
function WeeklyOffFields({
  pattern,
  change,
  disabled = false,
}: {
  pattern: WeeklyOffPattern;
  change: (pattern: WeeklyOffPattern) => void;
  disabled?: boolean;
}) {
  const days = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];
  const needsDays = ['FIXED', 'ALTERNATE', 'WEEK_SPECIFIC'].includes(
    pattern.type,
  );
  return (
    <fieldset disabled={disabled} className="rounded-lg border p-3 space-y-3">
      <legend className="font-medium">Weekly off pattern</legend>
      <Label name="Pattern">
        <Select
          value={pattern.type}
          onChange={(type) => change({ ...pattern, type })}
          options={[
            { value: 'BRANCH', label: 'Branch schedule' },
            { value: 'NONE', label: 'None' },
            { value: 'FIXED', label: 'Fixed weekdays' },
            { value: 'ALTERNATE', label: 'Alternate weeks' },
            { value: 'WEEK_SPECIFIC', label: 'Specific weeks of month' },
            { value: 'ROTATIONAL', label: 'Rotational' },
          ]}
        />
      </Label>
      {needsDays && (
        <div className="flex flex-wrap gap-3">
          {days.map((day, index) => (
            <label key={day}>
              <input
                type="checkbox"
                checked={pattern.days.includes(index + 1)}
                onChange={(e) =>
                  change({
                    ...pattern,
                    days: e.target.checked
                      ? [...pattern.days, index + 1]
                      : pattern.days.filter((value) => value !== index + 1),
                  })
                }
              />{' '}
              {day}
            </label>
          ))}
        </div>
      )}
      {pattern.type === 'WEEK_SPECIFIC' && (
        <div className="flex gap-3">
          {[1, 2, 3, 4, 5].map((week) => (
            <label key={week}>
              <input
                type="checkbox"
                checked={pattern.weekNumbers?.includes(week) ?? false}
                onChange={(e) =>
                  change({
                    ...pattern,
                    weekNumbers: e.target.checked
                      ? [...(pattern.weekNumbers ?? []), week]
                      : (pattern.weekNumbers ?? []).filter(
                          (value) => value !== week,
                        ),
                  })
                }
              />{' '}
              Week {week}
            </label>
          ))}
        </div>
      )}
      {['ALTERNATE', 'ROTATIONAL'].includes(pattern.type) && (
        <Label name="Cycle anchor date">
          <input
            className={field}
            type="date"
            required
            value={pattern.anchor ?? ''}
            onChange={(e) => change({ ...pattern, anchor: e.target.value })}
          />
        </Label>
      )}
      {pattern.type === 'ROTATIONAL' && (
        <>
          <Label name="Cycle length (days)">
            <input
              className={field}
              type="number"
              min={1}
              max={366}
              required
              value={pattern.cycleLength ?? ''}
              onChange={(e) =>
                change({ ...pattern, cycleLength: Number(e.target.value) })
              }
            />
          </Label>
          <Label name="Off days within cycle">
            <select
              multiple
              required
              className={field}
              value={(pattern.cycleDays ?? []).map(String)}
              onChange={(e) =>
                change({
                  ...pattern,
                  cycleDays: Array.from(e.target.selectedOptions, (option) =>
                    Number(option.value),
                  ),
                })
              }
            >
              {Array.from(
                {
                  length: Math.min(366, Math.max(0, pattern.cycleLength ?? 0)),
                },
                (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    Day {i + 1}
                  </option>
                ),
              )}
            </select>
          </Label>
        </>
      )}
    </fieldset>
  );
}
function OvertimeFields({
  limits,
  change,
  disabled = false,
}: {
  limits: OvertimeLimits;
  change: (limits: OvertimeLimits) => void;
  disabled?: boolean;
}) {
  const fields = [
    ['allowHolidayAttendance', 'Allow holiday attendance'],
    ['allowWeeklyOffAttendance', 'Allow weekly off attendance'],
    ['holidayOvertime', 'Holiday overtime eligible'],
    ['weeklyOffOvertime', 'Weekly off overtime eligible'],
  ] as const;
  return (
    <fieldset disabled={disabled} className="rounded-lg border p-3 space-y-3">
      <legend className="font-medium">Overtime and holidays</legend>
      <div className="grid gap-3 md:grid-cols-2">
        <Label name="Minimum eligible overtime (minutes)">
          <input
            className={field}
            type="number"
            required
            min={1}
            max={1440}
            value={limits.minMinutes}
            onChange={(e) =>
              change({ ...limits, minMinutes: Number(e.target.value) })
            }
          />
        </Label>
        <Label name="Maximum eligible overtime (minutes)">
          <input
            className={field}
            type="number"
            min={limits.minMinutes}
            max={1440}
            value={limits.maxMinutes ?? ''}
            onChange={(e) =>
              change({
                ...limits,
                maxMinutes: e.target.value ? Number(e.target.value) : undefined,
              })
            }
          />
        </Label>
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        {fields.map(([key, label]) => (
          <label key={key}>
            <input
              type="checkbox"
              checked={limits[key]}
              onChange={(e) => change({ ...limits, [key]: e.target.checked })}
            />{' '}
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
function ExceptionFields({
  rules,
  change,
  disabled = false,
}: {
  rules: ExceptionRule[];
  change: (rules: ExceptionRule[]) => void;
  disabled?: boolean;
}) {
  function update(type: ExceptionRule['type'], value: ExceptionRule) {
    change(rules.map((rule) => (rule.type === type ? value : rule)));
  }
  return (
    <fieldset disabled={disabled} className="rounded-lg border p-3 space-y-3">
      <legend className="font-medium">
        Late arrival and early departure exceptions
      </legend>
      {(['LATE', 'EARLY'] as const).map((type) => {
        const rule = rules.find((row) => row.type === type);
        return (
          <fieldset key={type} className="rounded border p-3 space-y-3">
            <legend>
              {type === 'LATE' ? 'Late arrival' : 'Early departure'}
            </legend>
            <label>
              <input
                type="checkbox"
                checked={!!rule}
                onChange={(event) =>
                  change(
                    event.target.checked
                      ? [
                          ...rules,
                          {
                            type,
                            markAfterMinutes: 1,
                            period: 'MONTHLY',
                            thresholds: [{ minMarks: 1, action: 'WARNING' }],
                          },
                        ]
                      : rules.filter((row) => row.type !== type),
                  )
                }
              />{' '}
              Applicable
            </label>
            {rule && (
              <>
                <div className="grid gap-3 md:grid-cols-2">
                  <Label name="Mark after grace (minutes)">
                    <input
                      className={field}
                      type="number"
                      required
                      min={1}
                      max={1440}
                      value={rule.markAfterMinutes}
                      onChange={(event) =>
                        update(type, {
                          ...rule,
                          markAfterMinutes: Number(event.target.value),
                        })
                      }
                    />
                  </Label>
                  <Label name="Mark period">
                    <Select
                      value={rule.period}
                      onChange={(period) => update(type, { ...rule, period })}
                      options={['DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY'].map(
                        (value) => ({
                          value,
                          label: value[0] + value.slice(1).toLowerCase(),
                        }),
                      )}
                    />
                  </Label>
                </div>
                {rule.thresholds.map((threshold, index) => {
                  const edit = (value: typeof threshold) =>
                    update(type, {
                      ...rule,
                      thresholds: rule.thresholds.map((row, i) =>
                        i === index ? value : row,
                      ),
                    });
                  return (
                    <div key={index} className="grid gap-2 md:grid-cols-3">
                      <Label name="Minimum marks">
                        <input
                          className={field}
                          required
                          type="number"
                          min={1}
                          value={threshold.minMarks}
                          onChange={(e) =>
                            edit({
                              ...threshold,
                              minMarks: Number(e.target.value),
                            })
                          }
                        />
                      </Label>
                      <Label name="Maximum marks">
                        <input
                          className={field}
                          type="number"
                          min={threshold.minMarks}
                          value={threshold.maxMarks ?? ''}
                          onChange={(e) =>
                            edit({
                              ...threshold,
                              maxMarks: e.target.value
                                ? Number(e.target.value)
                                : undefined,
                            })
                          }
                        />
                      </Label>
                      <Label name="Action">
                        <Select
                          value={threshold.action}
                          onChange={(action) => edit({ ...threshold, action })}
                          options={[
                            { value: 'WARNING', label: 'Warning' },
                            { value: 'HALF_DAY', label: 'Half day' },
                            { value: 'REVIEW', label: 'Regularization review' },
                          ]}
                        />
                      </Label>
                      {rule.thresholds.length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() =>
                            update(type, {
                              ...rule,
                              thresholds: rule.thresholds.filter(
                                (_, i) => i !== index,
                              ),
                            })
                          }
                        >
                          Remove threshold
                        </Button>
                      )}
                    </div>
                  );
                })}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    update(type, {
                      ...rule,
                      thresholds: [
                        ...rule.thresholds,
                        {
                          minMarks:
                            (rule.thresholds.at(-1)?.maxMarks ??
                              rule.thresholds.at(-1)?.minMarks ??
                              0) + 1,
                          action: 'REVIEW',
                        },
                      ],
                    })
                  }
                >
                  Add threshold
                </Button>
              </>
            )}
          </fieldset>
        );
      })}
    </fieldset>
  );
}
function ShiftGroups({
  data,
  manage,
  approve,
  busy,
  save,
}: {
  data: Library;
  manage: boolean;
  approve: boolean;
  busy: boolean;
  save: Save;
}) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [branches, setBranches] = useState<string[]>([]);
  const [shifts, setShifts] = useState<string[]>([]);
  const [defaultShift, setDefaultShift] = useState('');
  const [enabled, setEnabled] = useState(true);
  const selectIds = (event: React.ChangeEvent<HTMLSelectElement>) =>
    Array.from(event.target.selectedOptions, (option) => option.value);
  return (
    <div className="space-y-4">
      {manage && (
        <form
          className={panel}
          onSubmit={(event) => {
            event.preventDefault();
            void save('/shift-groups', {
              code,
              name,
              description,
              effectiveFrom,
              branchIds: branches,
              shiftIds: shifts,
              defaultShiftId: defaultShift,
              active: enabled,
            });
          }}
        >
          <h2 className="font-semibold">Shift Group Master</h2>
          <div className="grid gap-3 md:grid-cols-3">
            <Label name="Group code">
              <input
                className={field}
                required
                pattern="[A-Z][A-Z0-9_]*"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
            </Label>
            <Label name="Group name">
              <input
                className={field}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Label>
            <Label name="Effective from">
              <input
                className={field}
                required
                type="date"
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
              />
            </Label>
            <Label name="Branches">
              <select
                className={field}
                multiple
                required
                value={branches}
                onChange={(e) => setBranches(selectIds(e))}
              >
                {data.masters?.branchIds.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </Label>
            <Label name="Shifts">
              <select
                className={field}
                multiple
                required
                value={shifts}
                onChange={(e) => {
                  const ids = selectIds(e);
                  setShifts(ids);
                  if (!ids.includes(defaultShift))
                    setDefaultShift(ids[0] ?? '');
                }}
              >
                {data.shifts
                  .filter((shift) => shift.active)
                  .map((shift) => (
                    <option key={shift.id} value={shift.id}>
                      {shift.name} · {shift.startTime}–{shift.endTime}
                    </option>
                  ))}
              </select>
            </Label>
            <Label name="Default shift">
              <Select
                value={defaultShift}
                onChange={setDefaultShift}
                options={data.shifts
                  .filter((shift) => shifts.includes(shift.id))
                  .map((shift) => ({ value: shift.id, label: shift.name }))}
              />
            </Label>
            <Label name="Description">
              <input
                className={field}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Label>
            <label>
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
              />{' '}
              Enabled
            </label>
          </div>
          <Button type="submit" disabled={busy}>
            Submit group for approval
          </Button>
        </form>
      )}
      <div className="workspace-table overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr>
              {[
                'Group',
                'Version',
                'Effective from',
                'Shifts',
                'Approval',
                'Actions',
              ].map((label) => (
                <th className="p-3" key={label}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.shiftGroups.map((group) => (
              <tr key={group.id} className="border-t">
                <td className="p-3">
                  {group.code} · {group.name}
                </td>
                <td className="p-3">{group.version}</td>
                <td className="p-3">{dateOnly(group.effectiveFrom)}</td>
                <td className="p-3">
                  {group.mappings
                    .map(
                      (mapping) =>
                        data.shifts.find(
                          (shift) => shift.id === mapping.shiftId,
                        )?.name,
                    )
                    .filter(Boolean)
                    .join(', ')}
                </td>
                <td className="p-3">{group.approvalStatus}</td>
                <td className="p-3 flex gap-2">
                  {approve &&
                    group.approvalStatus === 'PENDING' &&
                    group.createdBy !== data.viewerId && (
                      <>
                        <Button
                          disabled={busy}
                          onClick={() =>
                            save('/shift-groups/' + group.id + '/approve', {})
                          }
                        >
                          Approve
                        </Button>
                        <Button
                          disabled={busy}
                          variant="outline"
                          onClick={() =>
                            save('/shift-groups/' + group.id + '/reject', {})
                          }
                        >
                          Reject
                        </Button>
                      </>
                    )}
                  {manage && group.approvalStatus !== 'PENDING' && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setCode(group.code);
                        setName(group.name);
                        setDescription(group.description);
                        setEffectiveFrom('');
                        setBranches(group.branchIds);
                        setShifts(
                          group.mappings.map((mapping) => mapping.shiftId),
                        );
                        setDefaultShift(group.defaultShiftId);
                        setEnabled(group.active);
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
        {!data.shiftGroups.length && (
          <p className="p-4 text-muted-foreground">No shift groups.</p>
        )}
      </div>
    </div>
  );
}
function RuleMasters({
  data,
  manage,
  approve,
  busy,
  save,
}: {
  data: Library;
  manage: boolean;
  approve: boolean;
  busy: boolean;
  save: Save;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [effective, setEffective] = useState('');
  const [numbers, setNumbers] = useState<Record<string, string>>({});
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [breakMode, setBreakMode] = useState('PUNCHED');
  const [basis, setBasis] = useState('TOTAL_WORKING_HOURS');
  const [flexibleStartWindow, setFlexibleStartWindow] =
    useState<FlexibleStartWindow>({ beforeMinutes: 0, afterMinutes: 0 });
  const [weeklyOffPattern, setWeeklyOffPattern] = useState(defaultPattern);
  const [overtimeLimits, setOvertimeLimits] = useState(defaultOvertimeLimits);
  const [exceptions, setExceptions] = useState<ExceptionRule[]>([]);
  const [enabled, setEnabled] = useState(true);
  function startNewRule() {
    setCode('');
    setName('');
    setEffective('');
    setNumbers({});
    setFlags({});
    setBreakMode('PUNCHED');
    setBasis('TOTAL_WORKING_HOURS');
    setFlexibleStartWindow({ beforeMinutes: 0, afterMinutes: 0 });
    setWeeklyOffPattern(defaultPattern);
    setOvertimeLimits(defaultOvertimeLimits);
    setExceptions([]);
    setEnabled(true);
    setFormOpen(true);
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    const result = await save('/rules', {
      code,
      name,
      effectiveFrom: effective,
      config: {
        ...Object.fromEntries(
          numericFields.map(([key]) => [key, Number(numbers[key])]),
        ),
        ...Object.fromEntries(
          booleanFields.map(([key]) => [key, !!flags[key]]),
        ),
        calculationBasis: basis,
        ...(flexibleStartWindow.beforeMinutes ||
        flexibleStartWindow.afterMinutes
          ? { flexibleStartWindow }
          : {}),
        weeklyOffPattern,
        overtimeLimits,
        exceptions,
        breakMode,
        enabled,
      },
    });
    if (result !== undefined) setFormOpen(false);
  }
  return (
    <div className="space-y-4">
      {manage && formOpen && (
        <form className={panel} onSubmit={submit}>
          <h2 className="font-semibold">
            {code ? 'Create new rule version' : 'Add attendance rule'}
          </h2>
          <div className="grid gap-3 md:grid-cols-3">
            <Label name="Rule code">
              <input
                className={field}
                required
                pattern="[A-Z][A-Z0-9_]*"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
            </Label>
            <Label name="Rule name">
              <input
                className={field}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Label>
            <Label name="Effective from">
              <input
                type="date"
                className={field}
                required
                value={effective}
                onChange={(e) => setEffective(e.target.value)}
              />
            </Label>
            <Label name="Calculation basis">
              <Select
                value={basis}
                onChange={setBasis}
                options={[
                  {
                    value: 'TOTAL_WORKING_HOURS',
                    label: 'Total working hours',
                  },
                  { value: 'FIRST_IN_LAST_OUT', label: 'First in – last out' },
                ]}
              />
            </Label>
            <Label name="Break handling">
              <Select
                value={breakMode}
                onChange={setBreakMode}
                options={[
                  { value: 'PUNCHED', label: 'Punch gaps only' },
                  { value: 'FIXED', label: 'Fixed break' },
                  { value: 'NONE', label: 'No break deduction' },
                ]}
              />
            </Label>
            {numericFields.map(([key, label, min, max]) => (
              <Label key={key} name={label}>
                <input
                  className={field}
                  type="number"
                  min={min}
                  max={max}
                  step={1}
                  required
                  value={numbers[key] ?? ''}
                  onChange={(e) =>
                    setNumbers({ ...numbers, [key]: e.target.value })
                  }
                />
              </Label>
            ))}
          </div>
          <fieldset className="rounded-lg border p-3 space-y-3">
            <legend className="font-medium">Flexible shift start</legend>
            <p className="text-sm text-muted-foreground">
              Allow the first IN punch to set the day’s scheduled start within
              this range. The assigned shift duration stays the same.
            </p>
            <div className="grid gap-3 md:grid-cols-2">
              {(['beforeMinutes', 'afterMinutes'] as const).map((key) => (
                <Label
                  key={key}
                  name={
                    key === 'beforeMinutes'
                      ? 'Minutes before assigned start'
                      : 'Minutes after assigned start'
                  }
                >
                  <input
                    className={field}
                    type="number"
                    min="0"
                    max="720"
                    step="1"
                    value={flexibleStartWindow[key]}
                    onChange={(e) =>
                      setFlexibleStartWindow({
                        ...flexibleStartWindow,
                        [key]: Number(e.target.value),
                      })
                    }
                  />
                </Label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-2 md:grid-cols-2">
            {booleanFields.map(([key, label]) => (
              <label key={key} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={!!flags[key]}
                  onChange={(e) =>
                    setFlags({ ...flags, [key]: e.target.checked })
                  }
                />
                {label}
              </label>
            ))}
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
              />{' '}
              Enabled
            </label>
          </div>
          <WeeklyOffFields
            pattern={weeklyOffPattern}
            change={setWeeklyOffPattern}
          />
          <OvertimeFields limits={overtimeLimits} change={setOvertimeLimits} />
          <ExceptionFields rules={exceptions} change={setExceptions} />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Saving…' : 'Save rule'}
            </Button>
          </div>
        </form>
      )}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Attendance rules</h2>
          {manage && (
            <Button onClick={startNewRule}>
              <Plus size={16} /> Add rule
            </Button>
          )}
        </div>
        {!data.ruleMasters.length ? (
          <p className="panel text-center text-muted-foreground">
            No attendance rules yet.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {data.ruleMasters.map((row) => {
              const window = row.config.flexibleStartWindow as
                | FlexibleStartWindow
                | undefined;
              return (
                <article
                  key={row.id}
                  className="workspace-metric flex min-w-0 flex-col gap-4 !p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-all text-xs font-medium text-accent">
                        {row.code} · v{row.version}
                      </p>
                      <h3 className="mt-1 break-words text-base font-semibold">
                        {row.name}
                      </h3>
                    </div>
                    <StatusBadge status={row.approvalStatus} />
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-xs text-muted">Effective from</dt>
                      <dd className="mt-0.5">{dateOnly(row.effectiveFrom)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Calculation</dt>
                      <dd className="mt-0.5">
                        {row.config.calculationBasis === 'FIRST_IN_LAST_OUT'
                          ? 'First in – last out'
                          : 'Total working hours'}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-xs text-muted">
                        Flexible shift window
                      </dt>
                      <dd className="mt-0.5">
                        {window?.beforeMinutes ?? 0} min before /{' '}
                        {window?.afterMinutes ?? 0} min after
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-auto flex flex-wrap gap-2 border-t border-border pt-3">
                    {approve &&
                      row.createdBy !== data.viewerId &&
                      row.approvalStatus === 'PENDING' && (
                        <>
                          <Button
                            disabled={busy}
                            onClick={() =>
                              save('/rules/' + row.id + '/approve', {})
                            }
                          >
                            Approve
                          </Button>
                          <Button
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              save('/rules/' + row.id + '/reject', {})
                            }
                          >
                            Reject
                          </Button>
                        </>
                      )}
                    {manage && row.approvalStatus !== 'PENDING' && (
                      <Button
                        variant="outline"
                        onClick={() => {
                          setCode(row.code);
                          setName(row.name);
                          setEffective('');
                          setNumbers(
                            Object.fromEntries(
                              numericFields.map(([key]) => [
                                key,
                                String(row.config[key] ?? ''),
                              ]),
                            ),
                          );
                          setFlags(
                            Object.fromEntries(
                              booleanFields.map(([key]) => [
                                key,
                                !!row.config[key],
                              ]),
                            ),
                          );
                          setBreakMode(String(row.config.breakMode));
                          setExceptions(
                            (row.config.exceptions as
                              | ExceptionRule[]
                              | undefined) ?? [],
                          );
                          setOvertimeLimits(
                            (row.config.overtimeLimits as
                              | OvertimeLimits
                              | undefined) ?? {
                              ...defaultOvertimeLimits,
                              holidayOvertime: !!row.config.overtimeOnOffDays,
                              weeklyOffOvertime: !!row.config.overtimeOnOffDays,
                            },
                          );
                          setWeeklyOffPattern(
                            (row.config.weeklyOffPattern as
                              | WeeklyOffPattern
                              | undefined) ?? defaultPattern,
                          );
                          setBasis(
                            String(
                              row.config.calculationBasis ??
                                'TOTAL_WORKING_HOURS',
                            ),
                          );
                          setFlexibleStartWindow(
                            (row.config.flexibleStartWindow as
                              | FlexibleStartWindow
                              | undefined) ?? {
                              beforeMinutes: 0,
                              afterMinutes: 0,
                            },
                          );
                          setEnabled(row.config.enabled !== false);
                          setFormOpen(true);
                        }}
                      >
                        New version
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
function Policies({
  data,
  manage,
  approve,
  busy,
  save,
}: {
  data: Library;
  manage: boolean;
  approve: boolean;
  busy: boolean;
  save: Save;
}) {
  const [code, setCode] = useState(''),
    [policyNumber, setPolicyNumber] = useState(''),
    [name, setName] = useState(''),
    [effective, setEffective] = useState('');
  const [numbers, setNumbers] = useState<Record<string, string>>({}),
    [flags, setFlags] = useState<Record<string, boolean>>({}),
    [breakMode, setBreakMode] = useState('');
  const [approvalStages, setApprovalStages] = useState([
    { primary: 'Reporting manager', fallback: 'Tenant Admin' },
  ]);
  const [ruleId, setRuleId] = useState('');
  const [shiftGroupId, setShiftGroupId] = useState('');
  const [weeklyOffPattern, setWeeklyOffPattern] = useState(defaultPattern);
  const [overtimeLimits, setOvertimeLimits] = useState(defaultOvertimeLimits);
  const [exceptions, setExceptions] = useState<ExceptionRule[]>([]);
  const [policyScope, setPolicyScope] = useState<PolicyScope>(emptyScope);
  const [effectiveTo, setEffectiveTo] = useState('');
  const [description, setDescription] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [shiftStartTime, setShiftStartTime] = useState('');
  const [shiftEndTime, setShiftEndTime] = useState('');
  const [calculationBasis, setCalculationBasis] = useState(
    'TOTAL_WORKING_HOURS',
  );
  const candidates = Object.fromEntries(
    data.requiredFormulaCodes.map((code) => [
      code,
      data.formulas
        .filter(
          (f) =>
            f.code === code &&
            effective &&
            dateOnly(f.effectiveFrom) <= effective,
        )
        .sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))[0],
    ]),
  );
  const missing = data.requiredFormulaCodes.filter((c) => !candidates[c]);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const config = {
      ...Object.fromEntries(
        numericFields.map(([key]) => [key, Number(numbers[key])]),
      ),
      ...Object.fromEntries(booleanFields.map(([key]) => [key, !!flags[key]])),
      breakMode,
      calculationBasis,
      weeklyOffPattern,
      overtimeLimits,
      exceptions,
      enabled,
      description,
      ...(effectiveTo ? { effectiveTo } : {}),
      scope: policyScope,
      ...(shiftStartTime || shiftEndTime
        ? { shiftStartTime, shiftEndTime }
        : {}),
    };
    await save('/policies', {
      code: code || undefined,
      policyNumber,
      name,
      approvalStages,
      ruleId: ruleId || undefined,
      shiftGroupId: shiftGroupId || undefined,
      effectiveFrom: effective,
      config,
      formulas: Object.fromEntries(
        data.requiredFormulaCodes.map((key) => [key, candidates[key]?.id]),
      ),
    });
  }
  return (
    <div className="space-y-4">
      {manage && (
        <form className={panel} onSubmit={submit}>
          <h2 className="font-semibold">Create attendance policy version</h2>
          <div className="grid gap-3 md:grid-cols-3">
            <Label name="Policy code">
              <input
                className={field}
                readOnly
                value={code || 'Generated on save'}
              />
            </Label>
            <Label name="Policy number">
              <input
                className={field}
                required
                value={policyNumber}
                onChange={(e) => setPolicyNumber(e.target.value)}
              />
            </Label>
            <Label name="Policy name">
              <input
                className={field}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Label>
            <Label name="Effective date">
              <input
                type="date"
                className={field}
                required
                value={effective}
                onChange={(e) => setEffective(e.target.value)}
              />
            </Label>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <Label name="Effective to">
              <input
                type="date"
                className={field}
                value={effectiveTo}
                min={effective}
                onChange={(e) => setEffectiveTo(e.target.value)}
              />
            </Label>
            <Label name="Description">
              <input
                className={field}
                value={description}
                maxLength={1000}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
              />{' '}
              Enabled
            </label>
            {(Object.keys(scopeLabels) as ScopeKey[]).map((key) => (
              <Label key={key} name={scopeLabels[key]}>
                <select
                  multiple
                  className={field}
                  required={key === 'branchIds' || key === 'categoryIds'}
                  value={policyScope[key]}
                  onChange={(e) =>
                    setPolicyScope({
                      ...policyScope,
                      [key]: Array.from(
                        e.target.selectedOptions,
                        (option) => option.value,
                      ),
                    })
                  }
                >
                  {data.masters?.[key].map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </Label>
            ))}
          </div>
          <Label name="Reusable attendance rule">
            <Select
              value={ruleId}
              required={false}
              placeholder="Configure policy rule directly"
              onChange={(id) => {
                setRuleId(id);
                const rule = data.ruleMasters.find((r) => r.id === id);
                if (rule) {
                  setNumbers(
                    Object.fromEntries(
                      numericFields.map(([key]) => [
                        key,
                        String(rule.config[key] ?? ''),
                      ]),
                    ),
                  );
                  setFlags(
                    Object.fromEntries(
                      booleanFields.map(([key]) => [key, !!rule.config[key]]),
                    ),
                  );
                  setBreakMode(String(rule.config.breakMode));
                  setExceptions(
                    (rule.config.exceptions as ExceptionRule[] | undefined) ??
                      [],
                  );
                  setOvertimeLimits(
                    (rule.config.overtimeLimits as
                      OvertimeLimits | undefined) ?? {
                      ...defaultOvertimeLimits,
                      holidayOvertime: !!rule.config.overtimeOnOffDays,
                      weeklyOffOvertime: !!rule.config.overtimeOnOffDays,
                    },
                  );
                  setWeeklyOffPattern(
                    (rule.config.weeklyOffPattern as
                      WeeklyOffPattern | undefined) ?? defaultPattern,
                  );
                  setCalculationBasis(
                    String(
                      rule.config.calculationBasis ?? 'TOTAL_WORKING_HOURS',
                    ),
                  );
                }
              }}
              options={data.ruleMasters
                .filter(
                  (r) =>
                    r.approvalStatus === 'APPROVED' &&
                    r.config.enabled !== false &&
                    (!effective || dateOnly(r.effectiveFrom) <= effective),
                )
                .map((r) => ({
                  value: r.id,
                  label: r.code + ' · ' + r.name + ' · v' + r.version,
                }))}
            />
          </Label>
          <div className="grid gap-3 md:grid-cols-3">
            {numericFields.map(([key, label, min, max]) => (
              <Label key={key} name={label}>
                <input
                  className={field}
                  type="number"
                  min={min}
                  max={max}
                  step={1}
                  required
                  value={numbers[key] ?? ''}
                  readOnly={!!ruleId}
                  onChange={(e) =>
                    setNumbers({ ...numbers, [key]: e.target.value })
                  }
                />
              </Label>
            ))}
            <Label name="Shift group">
              <Select
                value={shiftGroupId}
                onChange={setShiftGroupId}
                required={false}
                placeholder="Any active shift"
                options={data.shiftGroups
                  .filter(
                    (group) =>
                      group.active &&
                      group.approvalStatus === 'APPROVED' &&
                      (!effective ||
                        dateOnly(group.effectiveFrom) <= effective),
                  )
                  .map((group) => ({
                    value: group.id,
                    label:
                      group.code + ' · ' + group.name + ' · v' + group.version,
                  }))}
              />
            </Label>
            <Label name="Policy shift start override">
              <input
                type="time"
                className={field}
                value={shiftStartTime}
                onChange={(e) => setShiftStartTime(e.target.value)}
                required={!!shiftEndTime}
              />
            </Label>
            <Label name="Policy shift end override">
              <input
                type="time"
                className={field}
                value={shiftEndTime}
                onChange={(e) => setShiftEndTime(e.target.value)}
                required={!!shiftStartTime}
              />
            </Label>
            <Label name="Calculation basis">
              <Select
                value={calculationBasis}
                disabled={!!ruleId}
                onChange={setCalculationBasis}
                options={[
                  {
                    value: 'TOTAL_WORKING_HOURS',
                    label: 'Total working hours',
                  },
                  { value: 'FIRST_IN_LAST_OUT', label: 'First in – last out' },
                ]}
              />
            </Label>
            <Label name="Break handling">
              <Select
                value={breakMode}
                disabled={!!ruleId}
                onChange={setBreakMode}
                options={[
                  {
                    value: 'FIXED',
                    label: 'Fixed unpaid break, adjusted for punched gaps',
                  },
                  { value: 'PUNCHED', label: 'Punch gaps only' },
                  { value: 'NONE', label: 'No break deduction' },
                ]}
              />
            </Label>
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            {booleanFields.map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={!!flags[key]}
                  disabled={!!ruleId}
                  onChange={(e) =>
                    setFlags({ ...flags, [key]: e.target.checked })
                  }
                />
                {label}
              </label>
            ))}
          </div>
          <WeeklyOffFields
            pattern={weeklyOffPattern}
            change={setWeeklyOffPattern}
            disabled={!!ruleId}
          />
          <ExceptionFields
            rules={exceptions}
            change={setExceptions}
            disabled={!!ruleId}
          />
          <OvertimeFields
            limits={overtimeLimits}
            change={setOvertimeLimits}
            disabled={!!ruleId}
          />
          <fieldset className="rounded-lg border p-3 space-y-3">
            <legend className="font-medium">Attendance approval levels</legend>
            {approvalStages.map((stage, index) => (
              <div key={index} className="grid gap-2 md:grid-cols-2">
                <Label name={'Level L' + index}>
                  <Select
                    value={stage.primary}
                    onChange={(primary) =>
                      setApprovalStages(
                        approvalStages.map((row, i) =>
                          i === index ? { ...row, primary } : row,
                        ),
                      )
                    }
                    options={data.approvalOptions.map((o) => ({
                      value: o.id,
                      label: o.name,
                    }))}
                  />
                </Label>
                <Label name="Fallback approver">
                  <Select
                    value={stage.fallback}
                    required={false}
                    placeholder="None"
                    onChange={(fallback) =>
                      setApprovalStages(
                        approvalStages.map((row, i) =>
                          i === index ? { ...row, fallback } : row,
                        ),
                      )
                    }
                    options={data.approvalOptions
                      .filter((o) => o.id !== stage.primary)
                      .map((o) => ({ value: o.id, label: o.name }))}
                  />
                </Label>
                {approvalStages.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setApprovalStages(
                        approvalStages.filter((_, i) => i !== index),
                      )
                    }
                  >
                    Remove level L{index}
                  </Button>
                )}
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              disabled={approvalStages.length >= 20}
              onClick={() =>
                setApprovalStages([
                  ...approvalStages,
                  { primary: 'HR role', fallback: '' },
                ])
              }
            >
              Add level
            </Button>
          </fieldset>
          <div className="rounded-lg border p-3 space-y-2">
            <h3 className="font-medium">Approved formula versions</h3>
            <p className="text-sm text-muted-foreground">
              {effective
                ? missing.length + ' required formula versions missing'
                : 'Choose the effective date to resolve approved formulas.'}{' '}
              <Link className="underline" href="/app/formulas">
                Open Formula Library
              </Link>
            </p>
            {effective && (
              <details open={missing.length > 0}>
                <summary className="cursor-pointer text-sm">
                  Formula references
                </summary>
                <div className="grid gap-2 text-sm mt-2 md:grid-cols-2">
                  {data.requiredFormulaCodes.map((key) => (
                    <p
                      key={key}
                      className={candidates[key] ? '' : 'text-destructive'}
                    >
                      {key}{' '}
                      {candidates[key]
                        ? candidates[key].template.name +
                          ' · v' +
                          candidates[key].version
                        : '· activation required'}
                      {candidates[key] &&
                        Object.keys(candidates[key].rule.parameters ?? {})
                          .length > 0 && (
                          <span className="block text-xs text-muted-foreground">
                            {Object.entries(
                              candidates[key].rule.parameters ?? {},
                            )
                              .map(([k, v]) => k + ' = ' + v)
                              .join(', ')}
                          </span>
                        )}
                    </p>
                  ))}
                </div>
              </details>
            )}
          </div>
          {code && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCode('');
                setPolicyNumber('');
              }}
            >
              Create new policy
            </Button>
          )}
          <Button disabled={busy || missing.length > 0} type="submit">
            Submit for approval
          </Button>
        </form>
      )}
      <div className="workspace-table overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-surface-raised">
            <tr>
              {[
                'Policy',
                'Version',
                'Approval',
                'Effective date',
                'Thresholds',
                'Break',
                'Actions',
              ].map((h) => (
                <th key={h} className="p-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.policies.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="p-3">
                  {p.code} · {p.name}
                  <br />
                  {p.policyNumber}
                </td>
                <td className="p-3">{p.version}</td>
                <td className="p-3">{p.approvalStatus}</td>
                <td className="p-3">{dateOnly(p.effectiveFrom)}</td>
                <td className="p-3">
                  {String(p.config.fullDayMinutes)} /{' '}
                  {String(p.config.halfDayMinutes)} min
                </td>
                <td className="p-3">
                  {String(p.config.scheduledBreakMinutes)} min ·{' '}
                  {String(p.config.breakMode)}
                </td>
                <td className="p-3">
                  {approve &&
                    p.createdBy !== data.viewerId &&
                    p.approvalStatus === 'PENDING' && (
                      <div className="flex gap-2">
                        <Button
                          disabled={busy}
                          onClick={() =>
                            save('/policies/' + p.id + '/approve', {})
                          }
                        >
                          Approve
                        </Button>
                        <Button
                          disabled={busy}
                          variant="outline"
                          onClick={() =>
                            save('/policies/' + p.id + '/reject', {})
                          }
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                  {manage && p.approvalStatus !== 'PENDING' && (
                    <Button
                      variant="outline"
                      type="button"
                      onClick={() => {
                        setCode(p.code);
                        setPolicyNumber(p.policyNumber ?? p.code);
                        setName(p.name);
                        setEffective('');
                        setRuleId(p.ruleId ?? '');
                        setShiftGroupId(p.shiftGroupId ?? '');
                        setExceptions(
                          (p.config.exceptions as
                            ExceptionRule[] | undefined) ?? [],
                        );
                        setOvertimeLimits(
                          (p.config.overtimeLimits as
                            OvertimeLimits | undefined) ?? {
                            ...defaultOvertimeLimits,
                            holidayOvertime: !!p.config.overtimeOnOffDays,
                            weeklyOffOvertime: !!p.config.overtimeOnOffDays,
                          },
                        );
                        setWeeklyOffPattern(
                          (p.config.weeklyOffPattern as
                            WeeklyOffPattern | undefined) ?? defaultPattern,
                        );
                        setApprovalStages(
                          p.approvalRoutes[0]?.stages ?? [
                            {
                              primary: 'Reporting manager',
                              fallback: 'Tenant Admin',
                            },
                          ],
                        );
                        setPolicyScope(
                          (p.config.scope as PolicyScope | undefined) ??
                            emptyScope,
                        );
                        setEffectiveTo(String(p.config.effectiveTo ?? ''));
                        setDescription(String(p.config.description ?? ''));
                        setEnabled(p.config.enabled !== false);
                        setNumbers(
                          Object.fromEntries(
                            numericFields.map(([key]) => [
                              key,
                              String(
                                p.config[key] ??
                                  (key === 'minimumMinutes' ? 1 : ''),
                              ),
                            ]),
                          ),
                        );
                        setFlags(
                          Object.fromEntries(
                            booleanFields.map(([key]) => [
                              key,
                              Boolean(p.config[key]),
                            ]),
                          ),
                        );
                        setBreakMode(String(p.config.breakMode));
                        setShiftStartTime(
                          String(p.config.shiftStartTime ?? ''),
                        );
                        setShiftEndTime(String(p.config.shiftEndTime ?? ''));
                        setCalculationBasis(
                          String(
                            p.config.calculationBasis ?? 'TOTAL_WORKING_HOURS',
                          ),
                        );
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
        {!data.policies.length && (
          <p className="p-4 text-muted-foreground">No attendance policies.</p>
        )}
      </div>
    </div>
  );
}
function Assignments({
  data,
  manage,
  busy,
  save,
  initialEmployeeId,
}: {
  data: Library;
  manage: boolean;
  busy: boolean;
  save: Save;
  initialEmployeeId?: string;
}) {
  const [employeeId, setEmployeeId] = useState(initialEmployeeId ?? ''),
    [policyId, setPolicyId] = useState(''),
    [shiftId, setShiftId] = useState(''),
    [effective, setEffective] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    await save('/assignments', {
      employeeId,
      policyId,
      shiftId,
      effectiveFrom: effective,
    });
  }
  return (
    <div className="space-y-4">
      {manage && (
        <form className={panel} onSubmit={submit}>
          <h2 className="font-semibold">Assign policy and shift</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <Label name="Employee">
              <EmployeeSelect
                data={data}
                value={employeeId}
                onChange={(v) => {
                  setEmployeeId(v);
                  setShiftId(
                    data.employees.find((e) => e.id === v)?.shiftId ?? '',
                  );
                }}
              />
            </Label>
            <Label name="Effective date">
              <input
                type="date"
                className={field}
                required
                value={effective}
                onChange={(e) => setEffective(e.target.value)}
              />
            </Label>
            <Label name="Attendance policy">
              <Select
                value={policyId}
                onChange={(id) => {
                  setPolicyId(id);
                  const group = data.shiftGroups.find(
                    (row) =>
                      row.id ===
                      data.policies.find((policy) => policy.id === id)
                        ?.shiftGroupId,
                  );
                  if (group) setShiftId(group.defaultShiftId);
                }}
                options={data.policies
                  .filter(
                    (p) =>
                      p.approvalStatus === 'APPROVED' &&
                      p.config.enabled !== false &&
                      (!effective ||
                        !p.config.effectiveTo ||
                        effective <= String(p.config.effectiveTo)) &&
                      (!effective || dateOnly(p.effectiveFrom) <= effective) &&
                      !data.policies.some(
                        (newer) =>
                          newer.approvalStatus === 'APPROVED' &&
                          newer.code === p.code &&
                          newer.effectiveFrom > p.effectiveFrom &&
                          effective &&
                          dateOnly(newer.effectiveFrom) <= effective,
                      ),
                  )
                  .map((p) => ({ value: p.id, label: policyTitle(p) }))}
              />
            </Label>
            <Label name="Shift">
              <Select
                value={shiftId}
                onChange={setShiftId}
                options={data.shifts
                  .filter((s) => {
                    const group = data.shiftGroups.find(
                      (row) =>
                        row.id ===
                        data.policies.find((policy) => policy.id === policyId)
                          ?.shiftGroupId,
                    );
                    return (
                      s.active &&
                      (!group ||
                        group.mappings.some(
                          (mapping) => mapping.shiftId === s.id,
                        ))
                    );
                  })
                  .map((s) => ({
                    value: s.id,
                    label: s.name + ' · ' + s.startTime + '–' + s.endTime,
                  }))}
              />
            </Label>
          </div>
          <Button disabled={busy} type="submit">
            Save assignment
          </Button>
        </form>
      )}
      <div className="workspace-table overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-surface-raised">
            <tr>
              {['Employee', 'Policy', 'Shift', 'Effective date', 'Version'].map(
                (h) => (
                  <th key={h} className="p-3">
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {data.assignments
              .filter(
                (a) => !initialEmployeeId || a.employeeId === initialEmployeeId,
              )
              .map((a) => (
                <tr key={a.id} className="border-t">
                  <td className="p-3">
                    {data.employees.find((e) => e.id === a.employeeId)?.code}
                  </td>
                  <td className="p-3">
                    {data.policies.find((p) => p.id === a.policyId)?.name}
                  </td>
                  <td className="p-3">
                    {a.shiftSnapshot.shiftName} · {a.shiftSnapshot.startTime}–
                    {a.shiftSnapshot.endTime}
                    <p className="text-xs text-muted-foreground">
                      {a.shiftSnapshot.timeZone}
                    </p>
                  </td>
                  <td className="p-3">{dateOnly(a.effectiveFrom)}</td>
                  <td className="p-3">{a.version}</td>
                </tr>
              ))}
          </tbody>
        </table>
        {!data.assignments.length && (
          <p className="p-4 text-muted-foreground">
            No employee attendance assignments.
          </p>
        )}
      </div>
    </div>
  );
}
const emptyPunches: Punch[] = [
  { direction: 'IN', occurredAt: '' },
  { direction: 'OUT', occurredAt: '' },
];
function PunchEditor({
  punches,
  setPunches,
}: {
  punches: Punch[];
  setPunches: (p: Punch[]) => void;
}) {
  return (
    <div className="space-y-2">
      {punches.map((p, i) => (
        <div
          key={i}
          className="grid gap-2 grid-cols-[100px_1fr_auto] items-end"
        >
          <Label name="Direction">
            <Select
              value={p.direction}
              onChange={(v) =>
                setPunches(
                  punches.map((x, j) =>
                    j === i ? { ...x, direction: v as Punch['direction'] } : x,
                  ),
                )
              }
              options={['IN', 'OUT'].map((value) => ({ value, label: value }))}
            />
          </Label>
          <Label name="Timestamp with offset">
            <input
              className={field}
              required
              placeholder="2026-12-18T09:00:00+05:30"
              value={p.occurredAt}
              onChange={(e) =>
                setPunches(
                  punches.map((x, j) =>
                    j === i ? { ...x, occurredAt: e.target.value } : x,
                  ),
                )
              }
            />
          </Label>
          <Button
            type="button"
            variant="outline"
            onClick={() => setPunches(punches.filter((_, j) => j !== i))}
          >
            Remove
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        onClick={() =>
          setPunches([
            ...punches,
            { direction: punches.length % 2 ? 'OUT' : 'IN', occurredAt: '' },
          ])
        }
      >
        Add punch
      </Button>
    </div>
  );
}
function RawTable({ rows }: { rows: RawPunch[] }) {
  return (
    <div className="workspace-table overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-surface-raised">
          <tr>
            {['Timestamp (UTC)', 'Direction', 'Source', 'Reason'].map((h) => (
              <th key={h} className="p-3">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t">
              <td className="p-3">{r.occurredAt}</td>
              <td className="p-3">{r.direction}</td>
              <td className="p-3">{r.source}</td>
              <td className="p-3">{r.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p className="p-4 text-muted-foreground">
          No raw punches for this date.
        </p>
      )}
    </div>
  );
}
function parseCsv(raw: string, data: Library) {
  // The four required columns have no embedded commas or newlines. Support quoted field values.
  const lines = raw
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim());
  const split = (line: string) =>
    line.split(',').map((v) => v.trim().replace(/^"([^"]*)"$/, '$1'));
  const header = split(lines.shift() ?? '');
  if (header.join(',') !== 'employeeCode,workDate,occurredAt,direction')
    throw new Error(
      'CSV header must be employeeCode,workDate,occurredAt,direction',
    );
  if (!lines.length || lines.length > 500)
    throw new Error('Import 1–500 punch rows per file.');
  return lines.map((line, i) => {
    const fields = split(line);
    if (fields.length !== 4) throw new Error('Invalid CSV row ' + (i + 2));
    const [employeeCode, workDate, occurredAt, direction] = fields;
    const employee = data.employees.find((e) => e.code === employeeCode);
    if (!employee)
      throw new Error('Employee not found or outside scope: ' + employeeCode);
    if (!['IN', 'OUT'].includes(direction))
      throw new Error('Invalid direction at row ' + (i + 2));
    return { employeeId: employee.id, workDate, occurredAt, direction };
  });
}
function Capture({
  data,
  manage,
  busy,
  save,
}: {
  data: Library;
  manage: boolean;
  busy: boolean;
  save: Save;
}) {
  const [employeeId, setEmployeeId] = useState(''),
    [workDate, setWorkDate] = useState(data.today),
    [reason, setReason] = useState(''),
    [punches, setPunches] = useState(emptyPunches);
  const [raw, setRaw] = useState(''),
    [importReason, setImportReason] = useState(''),
    [error, setError] = useState('');
  const [captureResult, setCaptureResult] = useState<{
    inserted: number;
    duplicates: number;
  }>();
  const query = useQuery({
    queryKey: ['attendance-raw', selected?.company, employeeId, workDate],
    queryFn: () =>
      apiRequest<RawPunch[]>(
        '/attendance/punches?employeeId=' + employeeId + '&date=' + workDate,
      ),
    enabled: !!employeeId && !!workDate,
  });
  async function capture(e: FormEvent) {
    e.preventDefault();
    const result = (await save('/punches', {
      reason,
      rows: punches.map((p) => ({ ...p, employeeId, workDate })),
    })) as typeof captureResult;
    if (result) {
      setCaptureResult(result);
      setPunches(emptyPunches);
      await query.refetch();
    }
  }
  async function importCsv(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const rows = parseCsv(raw, data);
      const result = (await save('/import', {
        reason: importReason,
        rows,
      })) as typeof captureResult;
      if (result) {
        setCaptureResult(result);
        await query.refetch();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid CSV');
    }
  }
  return (
    <div className="space-y-4">
      <form className={panel} onSubmit={capture}>
        <h2 className="font-semibold">Manual punches and raw history</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <Label name="Employee">
            <EmployeeSelect
              data={data}
              value={employeeId}
              onChange={setEmployeeId}
            />
          </Label>
          <Label name="Work date (shift start date)">
            <input
              className={field}
              type="date"
              max={data.today}
              required
              value={workDate}
              onChange={(e) => setWorkDate(e.target.value)}
            />
          </Label>
        </div>
        {manage && (
          <>
            <PunchEditor punches={punches} setPunches={setPunches} />
            <Label name="Capture reason">
              <input
                className={field}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </Label>
            <Button disabled={busy || !punches.length} type="submit">
              Save raw punches
            </Button>
          </>
        )}
        {query.isError && <p role="alert">{query.error.message}</p>}
        {query.data && <RawTable rows={query.data} />}
      </form>
      {manage && (
        <form className={panel} onSubmit={importCsv}>
          <h2 className="font-semibold">Bulk punch import</h2>
          <p className="text-sm text-muted-foreground">
            CSV columns: employeeCode,workDate,occurredAt,direction. Use
            explicit timestamp offsets and the shift&apos;s starting work date
            for overnight punches.
          </p>
          <input
            className={field}
            type="file"
            accept=".csv,text/csv"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setRaw(await f.text());
            }}
          />
          <Label name="CSV preview or paste">
            <textarea
              className={field + ' font-mono'}
              rows={6}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              required
              placeholder="employeeCode,workDate,occurredAt,direction"
            />
          </Label>
          <Label name="Import reason">
            <input
              className={field}
              value={importReason}
              required
              onChange={(e) => setImportReason(e.target.value)}
            />
          </Label>
          <Button type="submit" disabled={busy}>
            Import punches
          </Button>
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
        </form>
      )}
      {captureResult && (
        <p role="status" className="rounded-lg border p-3">
          {captureResult.inserted} added · {captureResult.duplicates} duplicates
          skipped. Calculate attendance from the daily register.
        </p>
      )}
    </div>
  );
}
function TraceTable({ trace }: { trace: Trace[] }) {
  return (
    <div className="overflow-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-surface-raised">
          <tr>
            {['Formula', 'Version ID', 'Inputs', 'Output'].map((h) => (
              <th key={h} className="p-3">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {trace.map((t, i) => (
            <tr key={t.code + i} className="border-t">
              <td className="p-3">{t.code}</td>
              <td className="p-3 text-xs break-all">{t.versionId}</td>
              <td className="p-3 text-xs break-all">
                {JSON.stringify(t.inputs)}
              </td>
              <td className="p-3">{t.output}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Register({
  data,
  manage,
  busy,
  save,
}: {
  data: Library;
  manage: boolean;
  busy: boolean;
  save: Save;
}) {
  const [employeeId, setEmployeeId] = useState(''),
    [from, setFrom] = useState(data.today),
    [to, setTo] = useState(data.today),
    [selectedId, setSelectedId] = useState('');
  const [calculation, setCalculation] = useState<{
    results: Daily[];
    skipped: { reason: string }[];
  }>();
  const query = useQuery({
    queryKey: ['attendance-register', selected?.company, from, to, employeeId],
    queryFn: () =>
      apiRequest<RegisterRow[]>(
        '/attendance/register?from=' +
          from +
          '&to=' +
          to +
          (employeeId ? '&employeeId=' + employeeId : ''),
      ),
    enabled: !!from && !!to && from <= to,
  });
  const detail = useQuery({
    queryKey: ['attendance-trace', selected?.company, selectedId],
    queryFn: () =>
      apiRequest<{
        record: Daily;
        history: {
          id: string;
          revision: number;
          status: string;
          createdAt: string;
        }[];
      }>('/attendance/daily/' + selectedId),
    enabled: !!selectedId,
  });
  async function calculate() {
    const result = (await save('/calculate', {
      from,
      to,
      ...(employeeId ? { employeeIds: [employeeId] } : {}),
    })) as typeof calculation;
    if (result) {
      setCalculation(result);
      await query.refetch();
    }
  }
  return (
    <div className="space-y-4">
      <section className={panel}>
        <h2 className="font-semibold">Daily attendance register</h2>
        <div className="grid gap-3 md:grid-cols-3">
          <Label name="Employee">
            <EmployeeSelect
              data={data}
              value={employeeId}
              onChange={setEmployeeId}
              all
            />
          </Label>
          <Label name="From">
            <input
              type="date"
              className={field}
              value={from}
              max={data.today}
              onChange={(e) => setFrom(e.target.value)}
            />
          </Label>
          <Label name="To">
            <input
              type="date"
              className={field}
              value={to}
              max={data.today}
              onChange={(e) => setTo(e.target.value)}
            />
          </Label>
        </div>
        {manage && (
          <Button
            disabled={busy || !from || !to || from > to}
            onClick={calculate}
          >
            Calculate / recalculate
          </Button>
        )}
        {calculation && (
          <p role="status" className="text-sm">
            {calculation.results.length} daily revisions calculated ·{' '}
            {calculation.skipped.length} skipped without an assignment
          </p>
        )}
        {query.isError && <p role="alert">{query.error.message}</p>}
        {query.isLoading && <Loader label="Loading register" />}
        <div className="workspace-table overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-raised">
              <tr>
                {[
                  'Employee',
                  'Date',
                  'Status',
                  'Worked min',
                  'Late min',
                  'Early min',
                  'Eligible OT min',
                  'Revision',
                ].map((h) => (
                  <th className="p-3" key={h}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {query.data?.map((row) => (
                <tr key={row.employeeId + row.workDate} className="border-t">
                  <td className="p-3">{row.employeeName}</td>
                  <td className="p-3">{row.workDate}</td>
                  <td className="p-3">
                    {row.record
                      ? statusLabels[row.record.status]
                      : row.assigned
                        ? 'Uncalculated'
                        : 'Unassigned'}
                    {row.record?.result.offDayWorked && (
                      <p className="text-xs">Off-day worked</p>
                    )}
                  </td>
                  <td className="p-3">
                    {row.record?.result.netWorkedMinutes ?? '—'}
                  </td>
                  <td className="p-3">
                    {row.record?.result.lateMinutes ?? '—'}
                  </td>
                  <td className="p-3">
                    {row.record?.result.earlyMinutes ?? '—'}
                  </td>
                  <td className="p-3">
                    {row.record?.result.eligibleOvertimeMinutes ?? '—'}
                  </td>
                  <td className="p-3">
                    {row.record && (
                      <Button
                        variant="outline"
                        onClick={() => setSelectedId(row.record!.id)}
                      >
                        v{row.record.revision} · View
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {query.data?.length === 0 && (
            <p className="p-4 text-muted-foreground">
              No eligible employee dates.
            </p>
          )}
        </div>
      </section>
      {detail.isError && <p role="alert">{detail.error.message}</p>}
      {detail.data && (
        <section className={panel}>
          <h2 className="font-semibold">
            Daily calculation trace · revision {detail.data.record.revision}
          </h2>
          <p>
            {statusLabels[detail.data.record.status]} ·{' '}
            {dateOnly(detail.data.record.workDate)}
          </p>
          {detail.data.record.correctionId && (
            <p className="text-sm text-muted-foreground">
              Approved correction {detail.data.record.correctionId}
            </p>
          )}
          {detail.data.record.result.pendingReason && (
            <p className="text-amber-700">
              {detail.data.record.result.pendingReason}
            </p>
          )}
          <div className="grid gap-3 md:grid-cols-4">
            {[
              ['Presence', detail.data.record.result.presentFraction],
              ['Paid leave', detail.data.record.result.paidLeaveFraction],
              ['Unpaid leave', detail.data.record.result.unpaidLeaveFraction],
              ['Absence', detail.data.record.result.absentFraction],
            ].map(([label, value]) => (
              <div key={label} className="rounded border p-3">
                <p className="text-xs text-muted-foreground">{label}</p>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <Label name="Calculation history">
            <Select
              value={selectedId}
              onChange={setSelectedId}
              options={detail.data.history.map((h) => ({
                value: h.id,
                label:
                  'v' +
                  h.revision +
                  ' · ' +
                  statusLabels[h.status] +
                  ' · ' +
                  new Date(h.createdAt).toLocaleString(),
              }))}
            />
          </Label>
          {detail.data.record.trace && (
            <>
              <TraceTable trace={detail.data.record.trace.formulas} />
              <details className="rounded border p-3">
                <summary className="cursor-pointer text-sm">
                  Shift, raw punch IDs, effective punches and leave/calendar
                  evidence
                </summary>
                <pre className="mt-2 overflow-auto text-xs whitespace-pre-wrap">
                  {JSON.stringify(
                    {
                      shift: detail.data.record.trace.shift,
                      window: detail.data.record.trace.window,
                      rawPunchIds: detail.data.record.trace.rawPunchIds,
                      effectivePunches:
                        detail.data.record.trace.effectivePunches,
                      calendar: detail.data.record.trace.calendar,
                    },
                    null,
                    2,
                  )}
                </pre>
              </details>
            </>
          )}
        </section>
      )}
    </div>
  );
}
function Regularization({
  data,
  requestAccess,
  reviewAccess,
  busy,
  save,
  initialCorrectionId,
}: {
  data: Library;
  requestAccess: boolean;
  reviewAccess: boolean;
  busy: boolean;
  save: Save;
  initialCorrectionId?: string;
}) {
  const [employeeId, setEmployeeId] = useState(''),
    [workDate, setWorkDate] = useState(data.today),
    [reason, setReason] = useState(''),
    [explicitAbsent, setExplicitAbsent] = useState(false),
    [punches, setPunches] = useState(emptyPunches);
  const [selectedId, setSelectedId] = useState(initialCorrectionId ?? ''),
    [reviewReason, setReviewReason] = useState('');
  const current = data.corrections.find((r) => r.id === selectedId);
  async function create(e: FormEvent) {
    e.preventDefault();
    if (
      await save('/regularizations', {
        employeeId,
        workDate,
        reason,
        explicitAbsent,
        punches: explicitAbsent ? [] : punches,
      })
    ) {
      setReason('');
      setPunches(emptyPunches);
    }
  }
  return (
    <div className="space-y-4">
      {requestAccess && (
        <form className={panel} onSubmit={create}>
          <h2 className="font-semibold">Request attendance regularization</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <Label name="Employee">
              <EmployeeSelect
                data={data}
                value={employeeId}
                onChange={setEmployeeId}
              />
            </Label>
            <Label name="Work date">
              <input
                className={field}
                type="date"
                max={data.today}
                required
                value={workDate}
                onChange={(e) => setWorkDate(e.target.value)}
              />
            </Label>
          </div>
          <label className="flex gap-2 items-center text-sm">
            <input
              type="checkbox"
              checked={explicitAbsent}
              onChange={(e) => setExplicitAbsent(e.target.checked)}
            />
            Record explicit absence
          </label>
          {!explicitAbsent && (
            <PunchEditor punches={punches} setPunches={setPunches} />
          )}
          <Label name="Reason">
            <textarea
              className={field}
              rows={2}
              value={reason}
              required
              onChange={(e) => setReason(e.target.value)}
            />
          </Label>
          <Button
            disabled={busy || (!explicitAbsent && !punches.length)}
            type="submit"
          >
            Submit correction
          </Button>
        </form>
      )}
      <section className={panel}>
        <h2 className="font-semibold">Regularization requests</h2>
        <div className="overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-raised">
              <tr>
                {['Employee', 'Work date', 'Type', 'Status', 'Action'].map(
                  (h) => (
                    <th key={h} className="p-3">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {data.corrections.map((c) => (
                <tr key={c.id} className="border-t">
                  <td className="p-3">
                    {data.employees.find((e) => e.id === c.employeeId)?.code}
                  </td>
                  <td className="p-3">{dateOnly(c.workDate)}</td>
                  <td className="p-3">
                    {c.explicitAbsent ? 'Absence' : 'Replacement punches'}
                  </td>
                  <td className="p-3">{c.status}</td>
                  <td className="p-3">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSelectedId(c.id);
                        setReviewReason('');
                      }}
                    >
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data.corrections.length && (
            <p className="p-4 text-muted-foreground">No requests.</p>
          )}
        </div>
        {current && (
          <div className="space-y-3 border-t pt-4">
            <h3 className="font-semibold">
              {current.status} · {dateOnly(current.workDate)}
            </h3>
            <p className="text-sm">{current.reason}</p>
            {current.reviewReason && (
              <p className="text-sm text-muted-foreground">
                {current.reviewReason}
              </p>
            )}
            {current.punches.map((p, i) => (
              <p key={i} className="text-sm">
                {p.direction} · {p.occurredAt}
              </p>
            ))}
            {reviewAccess &&
              current.status === 'PENDING' &&
              current.createdBy !== data.viewerId && (
                <>
                  <Label name="Rejection reason">
                    <input
                      className={field}
                      value={reviewReason}
                      onChange={(e) => setReviewReason(e.target.value)}
                    />
                  </Label>
                  <div className="flex gap-2">
                    <Button
                      disabled={busy}
                      onClick={() =>
                        save('/regularizations/' + current.id + '/approve', {})
                      }
                    >
                      Approve and recalculate
                    </Button>
                    <Button
                      variant="outline"
                      disabled={busy || !reviewReason.trim()}
                      onClick={() =>
                        save('/regularizations/' + current.id + '/reject', {
                          reason: reviewReason,
                        })
                      }
                    >
                      Reject
                    </Button>
                  </div>
                </>
              )}
          </div>
        )}
      </section>
    </div>
  );
}
function Monthly({ data }: { data: Library }) {
  const [employeeId, setEmployeeId] = useState(''),
    [month, setMonth] = useState(data.today.slice(0, 7));
  const query = useQuery({
    queryKey: ['attendance-summary', selected?.company, employeeId, month],
    queryFn: () =>
      apiRequest<Summary>(
        '/attendance/summary?employeeId=' + employeeId + '&month=' + month,
      ),
    enabled: !!employeeId && !!month,
  });
  const [page, setPage] = useState(1);
  const all = useQuery({
    queryKey: ['attendance-summary', selected?.company, month, page, 'all'],
    queryFn: () =>
      apiRequest<{
        page: number;
        limit: number;
        total: number;
        rows: {
          employeeId: string;
          employeeCode: string;
          employeeName: string;
          summary: Summary | null;
        }[];
      }>('/attendance/summaries?month=' + month + '&page=' + page),
    enabled: !employeeId && !!month,
  });
  const s = query.data;
  const metrics = s
    ? [
        ['Calendar days', s.calendarDays],
        ['Working days', s.workingDays],
        ['Full present days', s.presentDays],
        ['Half days', s.halfDays],
        ['Present equivalents', s.presentEquivalents],
        ['Paid leave', s.paidLeaveDays],
        ['Unpaid leave', s.unpaidLeaveDays],
        ['Classified absence', s.classifiedAbsenceDays],
        ['Explicit absence', s.recordedAbsenceDays],
        ['Holidays', s.holidayDays],
        ['Weekly offs', s.weeklyOffDays],
        ['Paid off days', s.paidOffDays],
        ['Late incidents', s.lateCount],
        ['Excess late incidents', s.excessLateCount],
        ['Early departures', s.earlyDepartureCount],
        ['Pending dates', s.pendingCount],
        ['Uncalculated dates', s.uncalculatedDays],
        ['Attendance %', s.attendancePercentage ?? '—'],
        ['Eligible overtime minutes', s.eligibleOvertimeMinutes],
      ]
    : [];
  return (
    <section className={panel}>
      <h2 className="font-semibold">Monthly attendance summary</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <Label name="Employee">
          <EmployeeSelect
            data={data}
            value={employeeId}
            onChange={(v) => {
              setEmployeeId(v);
              setPage(1);
            }}
            all
          />
        </Label>
        <Label name="Month">
          <input
            className={field}
            type="month"
            max={data.today.slice(0, 7)}
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              setPage(1);
            }}
          />
        </Label>
      </div>
      {all.isLoading && <Loader label="Loading monthly register" />}
      {all.isError && <p role="alert">{all.error.message}</p>}
      {!employeeId && all.data && (
        <div className="space-y-3">
          <div className="workspace-table overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-surface-raised">
                <tr>
                  {[
                    'Employee',
                    'Present equivalents',
                    'Paid leave',
                    'Classified absence',
                    'Pending',
                    'Eligible OT min',
                    'Action',
                  ].map((h) => (
                    <th className="p-3" key={h}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {all.data.rows.map((row) => (
                  <tr className="border-t" key={row.employeeId}>
                    <td className="p-3">
                      {row.employeeCode} · {row.employeeName}
                    </td>
                    <td className="p-3">
                      {row.summary?.presentEquivalents ?? '—'}
                    </td>
                    <td className="p-3">{row.summary?.paidLeaveDays ?? '—'}</td>
                    <td className="p-3">
                      {row.summary?.classifiedAbsenceDays ?? '—'}
                    </td>
                    <td className="p-3">{row.summary?.pendingCount ?? '—'}</td>
                    <td className="p-3">
                      {row.summary?.eligibleOvertimeMinutes ?? '—'}
                    </td>
                    <td className="p-3">
                      {row.summary ? (
                        <Button
                          variant="outline"
                          onClick={() => setEmployeeId(row.employeeId)}
                        >
                          View
                        </Button>
                      ) : (
                        'Unassigned'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!all.data.rows.length && (
              <p className="p-4 text-muted-foreground">
                No eligible employees.
              </p>
            )}
          </div>
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Page {all.data.page} · {all.data.total} employees
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                disabled={page * all.data.limit >= all.data.total}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}
      {query.isLoading && <Loader label="Loading summary" />}
      {query.isError && <p role="alert">{query.error.message}</p>}
      {s && (
        <>
          <p className="text-sm text-muted-foreground">
            {s.reviewStatus
              ? `Attendance snapshot · ${s.reviewStatus.toLowerCase()}`
              : `Provisional attendance through ${s.asOf}`}
            . Overtime shown is eligible minutes.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.map(([k, v]) => (
              <div key={k} className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">{k}</p>
                <p className="font-semibold text-lg tabular-nums">{v}</p>
              </div>
            ))}
          </div>
          <details className="rounded-lg border p-3">
            <summary className="cursor-pointer font-medium text-sm">
              Monthly formula trace · {s.dailyRevisionIds.length} daily
              revisions
            </summary>
            <TraceTable trace={s.trace} />
            <p className="text-xs text-muted-foreground break-all mt-3">
              Daily revision IDs: {s.dailyRevisionIds.join(', ')}
            </p>
          </details>
        </>
      )}
    </section>
  );
}
export function Attendance({
  section,
  employeeId,
  correctionId,
  month,
  reviewId,
}: {
  section?: string;
  employeeId?: string;
  correctionId?: string;
  month?: string;
  reviewId?: string;
}) {
  const access = useAccess(),
    client = useQueryClient(),
    key = ['attendance-library', selected?.company];
  const query = useQuery({
    queryKey: key,
    queryFn: () => apiRequest<Library>('/attendance'),
    enabled: access('attendance.read'),
  });
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [failed, setFailed] = useState(false);
  const active = sections.some(([key]) => key === section)
    ? section
    : section === 'hierarchy'
      ? 'policies'
      : 'register';
  async function save(path: string, body: unknown) {
    setBusy(true);
    setMessage('');
    setFailed(false);
    try {
      const result = await apiRequest('/attendance' + path, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      await client.invalidateQueries({
        predicate: (q) =>
          [
            'attendance-library',
            'attendance-register',
            'attendance-raw',
            'attendance-summary',
            'attendance-trace',
          ].includes(String(q.queryKey[0])) ||
          String(q.queryKey[0]).startsWith('attendance-review'),
      });
      setMessage('Saved successfully.');
      return result;
    } catch (e) {
      setFailed(true);
      setMessage(e instanceof Error ? e.message : 'Request failed');
      return undefined;
    } finally {
      setBusy(false);
    }
  }
  if (!access('attendance.read'))
    return <p>Attendance permission is required.</p>;
  const data =
      query.data && employeeId && active === 'assignments'
        ? {
            ...query.data,
            employees: query.data.employees.filter((e) => e.id === employeeId),
            assignments: query.data.assignments.filter(
              (a) => a.employeeId === employeeId,
            ),
          }
        : query.data,
    manage = access('attendance.manage');
  return (
    <div className="space-y-5">
      <PageHeader
        title={
          active === 'rules'
            ? 'Attendance Rule Master'
            : active === 'shift-groups'
              ? 'Shift Group Master'
              : active === 'policies'
                ? 'Attendance Policies'
                : active === 'assignments'
                  ? 'Attendance Assignments'
                  : sections.find(([key]) => key === active)?.[1] ??
                    'Attendance Management'
        }
        icon="attendance"
        subtitle={
          ['rules', 'shift-groups', 'policies', 'assignments'].includes(
            active ?? '',
          )
            ? 'Manage ' +
              (active === 'rules'
                ? 'attendance rules and their settings.'
                : active === 'shift-groups'
                  ? 'shift groups and flexible shift windows.'
                  : active === 'policies'
                    ? 'attendance policies and effective dates.'
                    : 'employee attendance policy assignments.')
            : 'Capture punches, calculate records, verify exceptions and close attendance periods.'
        }
      />
      {active &&
        ['policies', 'rules', 'shift-groups'].includes(active) &&
        manage &&
        !data?.companyWide && (
          <p className="rounded-lg border p-3 text-sm text-muted-foreground">
            Attendance masters are visible here. Creating or approving them
            requires company-wide attendance access.
          </p>
        )}
      <div className="flex flex-wrap gap-3 text-sm">
        {active === 'assignments' && employeeId && (
          <Link
            className="underline"
            href="/app/attendance?section=assignments"
          >
            All assignments
          </Link>
        )}
      </div>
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
      {query.isLoading && <Loader label="Loading attendance" />}
      {query.isError && <p role="alert">{query.error.message}</p>}
      {data && (
        <>
          {active === 'policies' && (
            <Policies
              data={data}
              manage={manage && data.companyWide}
              approve={access('attendance.approve') && data.companyWide}
              busy={busy}
              save={save}
            />
          )}
          {active === 'shift-groups' && (
            <ShiftGroups
              data={data}
              manage={manage && data.companyWide}
              approve={access('attendance.approve') && data.companyWide}
              busy={busy}
              save={save}
            />
          )}
          {active === 'rules' && (
            <RuleMasters
              data={data}
              manage={manage && data.companyWide}
              approve={access('attendance.approve') && data.companyWide}
              busy={busy}
              save={save}
            />
          )}
          {active === 'assignments' && (
            <Assignments
              data={data}
              manage={manage}
              busy={busy}
              save={save}
              initialEmployeeId={employeeId}
            />
          )}
          {active === 'capture' && (
            <Capture data={data} manage={manage} busy={busy} save={save} />
          )}
          {active === 'register' && (
            <Register data={data} manage={manage} busy={busy} save={save} />
          )}
          {active === 'regularization' && (
            <Regularization
              data={data}
              requestAccess={access('attendance.regularize')}
              reviewAccess={access('attendance.approve')}
              initialCorrectionId={correctionId}
              busy={busy}
              save={save}
            />
          )}
          {active === 'summary' && <Monthly data={data} />}
          {active === 'verification' && (
            <DailyVerification data={data} busy={busy} save={save} />
          )}
          {active === 'review' && (
            <MonthlyReview
              data={data}
              busy={busy}
              save={save}
              initialMonth={month}
              initialReviewId={reviewId}
            />
          )}
        </>
      )}
    </div>
  );
}
