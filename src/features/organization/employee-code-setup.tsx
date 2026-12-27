'use client';

import { useState } from 'react';
import { Eye, LockKeyhole, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '@/components/ui/workspace';
import { Button } from '@/components/ui/button';
import {
  Loading,
  message,
  useOrganizationChange,
  useOrganizationData,
} from './shared';

const path = '/employees/code-settings';

type CodeSettings = {
  prefix: string;
  suffix: string;
  startingNumber: number;
  digits: number;
  nextNumber: number;
  preview: string;
};

export function EmployeeCodeSetup() {
  const query = useOrganizationData<CodeSettings>(path);
  if (!query.data || query.error)
    return <Loading error={query.error} retry={query.refetch} />;
  return (
    <CodeForm
      key={JSON.stringify([
        query.data.prefix,
        query.data.suffix,
        query.data.startingNumber,
        query.data.digits,
      ])}
      settings={query.data}
    />
  );
}

function CodeForm({ settings }: { settings: CodeSettings }) {
  const [prefix, setPrefix] = useState(settings.prefix);
  const [suffix, setSuffix] = useState(settings.suffix);
  const [startingNumber, setStartingNumber] = useState(
    String(settings.startingNumber),
  );
  const [digits, setDigits] = useState(String(settings.digits));
  const change = useOrganizationChange();
  const [mode, setMode] = useState<'fields' | 'preview'>('fields');
  const [selected, select] = useState<
    'prefix' | 'suffix' | 'startingNumber' | 'digits'
  >('prefix');
  const properties = {
    prefix: {
      label: 'Prefix',
      type: 'Text',
      requirement: 'Optional',
      validation: 'Up to 14 alphanumeric characters, hyphens or underscores',
    },
    suffix: {
      label: 'Suffix',
      type: 'Text',
      requirement: 'Optional',
      validation: 'Up to 14 alphanumeric characters, hyphens or underscores',
    },
    startingNumber: {
      label: 'Starting Number',
      type: 'Number',
      requirement: 'Mandatory',
      validation: 'Integer from 1 to 999999999999',
    },
    digits: {
      label: 'Number of Digits',
      type: 'Number',
      requirement: 'Mandatory',
      validation: 'Integer from 1 to 12',
    },
  };
  const field = properties[selected];
  const sameFormat =
    prefix === settings.prefix &&
    suffix === settings.suffix &&
    Number(digits) === settings.digits;
  const number = sameFormat
    ? Math.max(Number(startingNumber), settings.nextNumber)
    : Number(startingNumber);
  const valid =
    /^(?:[A-Z0-9][A-Z0-9_-]{0,13})?$/.test(prefix) &&
    /^[A-Z0-9_-]{0,14}$/.test(suffix) &&
    Number.isInteger(Number(startingNumber)) &&
    Number(startingNumber) >= 1 &&
    Number(startingNumber) <= 999999999999 &&
    Number.isInteger(Number(digits)) &&
    Number(digits) >= 1 &&
    Number(digits) <= 12;
  const preview = valid
    ? prefix + String(number).padStart(Number(digits), '0') + suffix
    : '—';

  return (
    <div>
      <PageHeader
        icon="people"
        title="Employee Code Setup"
        subtitle="Configure the format used when creating employees in this company."
      >
        <Button
          variant="outline"
          onClick={() => setMode(mode === 'fields' ? 'preview' : 'fields')}
        >
          {mode === 'fields' ? (
            <>
              <Eye size={16} /> Preview form
            </>
          ) : (
            'Back to fields'
          )}
        </Button>
      </PageHeader>
      <nav
        aria-label="Employee code views"
        className="mb-5 flex gap-2 border-b border-border"
      >
        {(['fields', 'preview'] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={mode === item}
            onClick={() => setMode(item)}
            className={
              'rounded-t-lg border-b-2 px-6 py-3 text-sm font-medium ' +
              (mode === item
                ? 'border-accent bg-accent/15 text-foreground'
                : 'border-transparent text-muted hover:text-foreground')
            }
          >
            {item === 'fields' ? 'Field Configuration' : 'Form Preview'}
          </button>
        ))}
      </nav>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(19rem,1fr)]">
        <section className="panel">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <h2>
              {mode === 'fields'
                ? 'Employee Code Fields'
                : 'Employee Code Form (Preview)'}
            </h2>
            {mode === 'preview' && (
              <span className="flex items-center gap-2 text-xs text-muted">
                <LockKeyhole size={14} /> Read-only preview
              </span>
            )}
          </div>
          <form
            className="mt-5 space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              if (valid && !change.isPending)
                change.mutate({
                  path,
                  method: 'PUT',
                  body: {
                    prefix,
                    suffix,
                    startingNumber: Number(startingNumber),
                    digits: Number(digits),
                  },
                });
            }}
          >
            <fieldset
              disabled={change.isPending}
              className="grid gap-4 text-sm sm:grid-cols-2 [&_.field]:mt-1 [&_.field]:block [&_.field]:w-full"
            >
              <label>
                Prefix (optional)
                <input
                  className={
                    'field uppercase ' +
                    (selected === 'prefix' ? 'ring-2 ring-accent/70' : '')
                  }
                  readOnly={mode === 'preview'}
                  onFocus={() => select('prefix')}
                  value={prefix}
                  maxLength={14}
                  placeholder="EMP-"
                  onChange={(event) =>
                    setPrefix(event.target.value.toUpperCase())
                  }
                />
              </label>
              <label>
                Suffix (optional)
                <input
                  className={
                    'field uppercase ' +
                    (selected === 'suffix' ? 'ring-2 ring-accent/70' : '')
                  }
                  readOnly={mode === 'preview'}
                  onFocus={() => select('suffix')}
                  value={suffix}
                  maxLength={14}
                  placeholder="-IN"
                  onChange={(event) =>
                    setSuffix(event.target.value.toUpperCase())
                  }
                />
              </label>
              <label>
                Starting Number
                <input
                  className={
                    'field ' +
                    (selected === 'startingNumber'
                      ? 'ring-2 ring-accent/70'
                      : '')
                  }
                  readOnly={mode === 'preview'}
                  onFocus={() => select('startingNumber')}
                  type="number"
                  min={1}
                  max={999999999999}
                  step={1}
                  required
                  value={startingNumber}
                  onChange={(event) => setStartingNumber(event.target.value)}
                />
              </label>
              <label>
                Number of Digits
                <input
                  className={
                    'field ' +
                    (selected === 'digits' ? 'ring-2 ring-accent/70' : '')
                  }
                  readOnly={mode === 'preview'}
                  onFocus={() => select('digits')}
                  type="number"
                  min={1}
                  max={12}
                  step={1}
                  required
                  value={digits}
                  onChange={(event) => setDigits(event.target.value)}
                />
              </label>
            </fieldset>
            <div className="rounded-xl border border-border bg-surface-raised p-4">
              <p className="text-xs text-muted">Code Preview</p>
              <p className="mt-1 break-all font-mono text-xl font-semibold text-accent">
                {preview}
              </p>
              <p className="mt-2 text-xs text-muted">
                Digits set the minimum number width. Existing codes are skipped
                automatically.
              </p>
            </div>
            {change.error && (
              <p role="alert" className="text-sm text-rose-500">
                {message(change.error)}
              </p>
            )}
            <Button type="submit" disabled={!valid || change.isPending}>
              {change.isPending ? 'Saving…' : 'Save code settings'}
            </Button>
          </form>
        </section>
        <aside className="panel !p-0 overflow-hidden xl:sticky xl:top-4">
          <header className="flex items-center gap-3 border-b border-border px-5 py-4">
            <SlidersHorizontal size={21} className="text-accent" />
            <h2 className="text-lg font-semibold">Field properties</h2>
          </header>
          <div className="space-y-5 p-5">
            <div>
              <p className="mb-2 text-xs text-muted">Selected field</p>
              <div className="rounded-lg border border-border bg-accent/10 p-3 text-sm font-medium">
                {field.label}
              </div>
            </div>
            <dl className="space-y-4 text-sm">
              {[
                ['Field label', field.label],
                ['Input type', field.type],
                ['Requirement', field.requirement],
                ['Source', 'Company configuration'],
                ['Configuration', 'Locked'],
                ['Validation', field.validation],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] items-center gap-2"
                >
                  <dt>{label}</dt>
                  <dd className="field min-w-0 break-words text-muted">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
