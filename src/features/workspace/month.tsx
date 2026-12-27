'use client';

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export type WorkspacePeriod =
  | { kind: 'month'; month: string }
  | { kind: 'range'; start: string; end: string };

export function monthKey(date: Date) {
  return (
    date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0')
  );
}

export function dateKey(date: Date) {
  return monthKey(date) + '-' + String(date.getDate()).padStart(2, '0');
}

export function monthDate(month: string) {
  const [year, number] = month.split('-').map(Number);
  return new Date(year, number - 1, 1);
}

function localDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function monthLabel(month: string) {
  return monthDate(month).toLocaleDateString(undefined, {
    month: 'short',
    year: 'numeric',
  });
}

export function periodLabel(period: WorkspacePeriod) {
  if (period.kind === 'month') return monthLabel(period.month);
  const start = localDate(period.start);
  const end = localDate(period.end);
  const format = (date: Date) =>
    date.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  if (period.start === period.end) return format(start);
  const startLabel =
    start.getFullYear() === end.getFullYear()
      ? start.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
      : format(start);
  return startLabel + ' – ' + format(end);
}

// The selected end date is inclusive; filters use the next day as an exclusive boundary.
export function periodRange(period: WorkspacePeriod) {
  const from =
    period.kind === 'month' ? monthDate(period.month) : localDate(period.start);
  const next =
    period.kind === 'month'
      ? new Date(from.getFullYear(), from.getMonth() + 1, 1)
      : localDate(period.end);
  if (period.kind === 'range') next.setDate(next.getDate() + 1);
  return { from, next, start: dateKey(from), end: dateKey(next) };
}

export function currentMonth(): WorkspacePeriod {
  return { kind: 'month', month: monthKey(new Date()) };
}

export const WorkspacePeriodContext =
  createContext<WorkspacePeriod>(currentMonth());

export function fiscalYear(date: Date) {
  return date.getMonth() >= 3 ? date.getFullYear() : date.getFullYear() - 1;
}

export function fiscalYearLabel(year: number) {
  return 'FY ' + year + '–' + String(year + 1).slice(-2);
}

export const WorkspacePeriodControlsContext = createContext<{
  changePeriod: (period: WorkspacePeriod) => void;
  changeFinancialYear: (year: number) => void;
}>({ changePeriod: () => {}, changeFinancialYear: () => {} });

export function useWorkspacePeriodControls() {
  return useContext(WorkspacePeriodControlsContext);
}

export function FinancialYearPicker({
  year,
  onChange,
}: {
  year: number;
  onChange: (year: number) => void;
}) {
  const current = fiscalYear(new Date());
  const years = [
    ...new Set([
      year,
      ...Array.from({ length: 11 }, (_, i) => current - 6 + i),
    ]),
  ].sort((a, b) => b - a);
  return (
    <select
      aria-label="Select financial year"
      className="field h-9 px-3 py-1.5 text-xs"
      value={year}
      onChange={(event) => onChange(Number(event.target.value))}
    >
      {years.map((value) => (
        <option key={value} value={value}>
          {fiscalYearLabel(value)}
        </option>
      ))}
    </select>
  );
}

export function useWorkspacePeriod() {
  return useContext(WorkspacePeriodContext);
}

export function PeriodPicker({
  period,
  onChange,
  showRange = false,
}: {
  period: WorkspacePeriod;
  onChange: (value: WorkspacePeriod) => void;
  showRange?: boolean;
}) {
  const { from, next } = periodRange(period);
  const last = new Date(next);
  last.setDate(last.getDate() - 1);
  const display = (value: Date) =>
    value.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  const label = showRange
    ? display(from) + ' – ' + display(last)
    : periodLabel(period);
  const [year, setYear] = useState(from.getFullYear());
  const [mode, setMode] = useState<WorkspacePeriod['kind']>(period.kind);
  const [start, setStart] = useState(dateKey(from));
  const [end, setEnd] = useState(dateKey(last));
  const details = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      if (
        details.current?.open &&
        event.target instanceof Node &&
        !details.current.contains(event.target)
      ) {
        details.current.open = false;
      }
    }
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, []);

  function select(value: WorkspacePeriod) {
    onChange(value);
    if (details.current) {
      details.current.open = false;
      details.current.querySelector('summary')?.focus();
    }
  }

  const valid = start.length === 10 && end.length === 10 && start <= end;

  return (
    <details
      ref={details}
      className="relative ml-auto max-w-full shrink-0"
      onToggle={(event) => {
        if (event.currentTarget.open) {
          setYear(from.getFullYear());
          setMode(period.kind);
          setStart(dateKey(from));
          setEnd(dateKey(last));
        }
      }}
      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          event.currentTarget.open = false;
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary')?.focus();
        }
      }}
    >
      <summary
        aria-label={'Select dashboard period, ' + label}
        className="flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs hover:border-accent"
      >
        <CalendarDays size={14} className="shrink-0 text-accent" />
        <span className="truncate">{label}</span>
        <ChevronDown size={13} className="shrink-0 text-muted" />
      </summary>
      <div className="popover right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] p-3">
        <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-surface p-1">
          {(['month', 'range'] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={mode === item}
              className={
                'rounded-md py-2 text-xs font-medium ' +
                (mode === item
                  ? 'bg-surface-raised text-accent'
                  : 'text-muted hover:text-foreground')
              }
              onClick={() => setMode(item)}
            >
              {item === 'month' ? 'Month' : 'Date range'}
            </button>
          ))}
        </div>
        {mode === 'month' ? (
          <>
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                aria-label="Previous year"
                className="grid size-8 place-items-center rounded-md hover:bg-surface"
                onClick={() => setYear((y) => y - 1)}
                disabled={year <= 1900}
              >
                <ChevronLeft size={16} />
              </button>
              <strong className="text-sm">{year}</strong>
              <button
                type="button"
                aria-label="Next year"
                className="grid size-8 place-items-center rounded-md hover:bg-surface"
                onClick={() => setYear((y) => y + 1)}
                disabled={year >= 9999}
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {Array.from({ length: 12 }, (_, index) => {
                const value = monthKey(new Date(year, index, 1));
                const selected =
                  period.kind === 'month' && period.month === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    aria-label={monthLabel(value)}
                    className={
                      'rounded-md border px-2 py-2.5 text-xs font-medium ' +
                      (selected
                        ? 'border-accent bg-accent/15 text-accent'
                        : 'border-transparent text-muted hover:bg-surface hover:text-foreground')
                    }
                    onClick={() => select({ kind: 'month', month: value })}
                  >
                    {new Date(year, index, 1).toLocaleDateString(undefined, {
                      month: 'short',
                    })}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (valid) select({ kind: 'range', start, end });
            }}
          >
            <label className="block space-y-1 text-xs text-muted">
              <span>Start date</span>
              <input
                className="field w-full"
                type="date"
                value={start}
                min="1900-01-01"
                max="9999-12-31"
                required
                onChange={(event) => setStart(event.target.value)}
              />
            </label>
            <label className="block space-y-1 text-xs text-muted">
              <span>End date</span>
              <input
                className="field w-full"
                type="date"
                value={end}
                min={start || '1900-01-01'}
                max="9999-12-31"
                required
                onChange={(event) => setEnd(event.target.value)}
              />
            </label>
            {start && end && start > end && (
              <p role="alert" className="text-xs text-destructive">
                End date must be on or after the start date.
              </p>
            )}
            <Button className="w-full" type="submit" disabled={!valid}>
              Apply range
            </Button>
          </form>
        )}
        <button
          type="button"
          className="mt-3 w-full rounded-md border border-border py-2 text-xs text-accent hover:bg-surface"
          onClick={() => select(currentMonth())}
        >
          Current month
        </button>
      </div>
    </details>
  );
}
