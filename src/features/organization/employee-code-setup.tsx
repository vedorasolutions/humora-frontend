'use client';

import { useState } from 'react';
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
      />
      <section className="panel">
        <h2>Employee Code Format</h2>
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
                className="field uppercase"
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
                className="field uppercase"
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
                className="field"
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
                className="field"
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
    </div>
  );
}
