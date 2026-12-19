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
export type Rule = typeof defaults;
type Type = Item & { allocated: boolean };
export function readRules(form: FormData) {
  return form.getAll('rule').map((key) => {
    const get = (field: string) => value(form, key + '-' + field);
    return {
      typeId: get('typeId'),
      annual: get('annual') || '0',
      frequency: get('frequency') || 'Annual',
      rounding: get('rounding') || 'Exact',
      threshold: Number(get('threshold') || 50),
      min: get('min'),
      max: get('max'),
      advance: Number(get('advance')),
      back: Number(get('back')),
      full: !!get('full'),
      half: !!get('half'),
      prorate: !!get('prorate'),
      attachment: !!get('attachment'),
      sandwich: !!get('sandwich'),
    };
  });
}
function RuleFields({
  types,
  index,
  rule,
}: {
  types: Type[];
  index: number;
  rule: Rule;
}) {
  const [id, set] = useState(rule.typeId || types[0]?.id);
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
      {types.find((t) => t.id === id)?.allocated && (
        <>
          {input('annual', 'Annual entitlement', '0.0001')}
          <label>
            Allocation
            <select
              className="field"
              name={name('frequency')}
              defaultValue={rule.frequency}
            >
              <option>Annual</option>
              <option>Monthly</option>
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
          {toggle('prorate', 'Prorate from joining date')}
        </>
      )}
      {input('min', 'Minimum days', '0.5')}
      {input('max', 'Maximum days', '0.5')}
      {input('advance', 'Advance notice (days)')}
      {input('back', 'Backdating (days)')}
      {toggle('full', 'Full days')}
      {toggle('half', 'Half days')}
      {toggle('attachment', 'Require attachment')}
      {toggle('sandwich', 'Count enclosed days off')}
    </>
  );
}
export function Rules({ types, rules }: { types: Type[]; rules: Rule[] }) {
  const [rows, set] = useState(
    (rules.length ? rules : [defaults]).map((rule, index) => ({ index, rule })),
  );
  return (
    <div className="space-y-3 sm:col-span-2">
      <p className="text-muted">
        Saving publishes a new version. Assign it separately. Existing cycle
        activity locks employee assignments.
      </p>
      {rows.map((r) => (
        <fieldset
          className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2"
          key={r.index}
        >
          <RuleFields {...r} types={types} />
          {rows.length > 1 && (
            <button
              type="button"
              className="text-left text-rose-700 dark:text-rose-300"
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
