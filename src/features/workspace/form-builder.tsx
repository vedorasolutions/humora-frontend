'use client';

import { useState, type ReactNode } from 'react';
import {
  CalendarDays,
  ChevronDown,
  Eye,
  LockKeyhole,
  SlidersHorizontal,
  Type,
  Check,
  type LucideIcon,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/workspace';
import { Button } from '@/components/ui/button';
import { message, useOrganizationChange } from '../organization/shared';
import type { FieldSettings, FormSettings } from '../people/form-fields';

export type BuilderField = FieldSettings & {
  type: string;
  source: string;
  validation: string;
  locked: boolean;
  generated?: boolean;
  example?: string;
  requirement?: string;
  visibilityLocked?: boolean;
};

type BuilderGroup = {
  title: string;
  keys: string[];
  icon: LucideIcon;
};

export function FormBuilder({
  initial,
  title,
  subtitle,
  previewTitle,
  groups,
  definition,
  path,
  editable,
  firstField,
  actions,
  records,
  propertyAction,
  visibilityLabel = 'Show in form',
  initialMode = 'preview',
  onModeChange,
}: {
  initial: FormSettings;
  title: string;
  subtitle: string;
  previewTitle: string;
  groups: BuilderGroup[];
  definition: (key: string) => BuilderField;
  path: string;
  editable: boolean;
  firstField: string;
  actions?: ReactNode;
  records?: ReactNode;
  propertyAction?: (key: string) => ReactNode;
  visibilityLabel?: string;
  initialMode?: 'fields' | 'preview' | 'records';
  onModeChange?: (mode: 'fields' | 'preview' | 'records') => void;
}) {
  const [mode, setMode] = useState(initialMode);
  function showMode(next: typeof mode) {
    setMode(next);
    onModeChange?.(next);
  }
  const [selected, select] = useState(firstField);
  const [draft, setDraft] = useState(initial);
  const change = useOrganizationChange();
  function fieldFor(key: string) {
    return { ...definition(key), ...draft.fields[key] };
  }
  const field = fieldFor(selected);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const valid = Object.values(draft.fields).every(
    ({ label }) => !!label.trim() && label.trim().length <= 80,
  );
  function update(values: Partial<FieldSettings>) {
    const current = fieldFor(selected);
    setDraft((previous) => ({
      fields: {
        ...previous.fields,
        [selected]: {
          label: current.label,
          required: current.required,
          visible: current.visible,
          ...values,
        },
      },
    }));
  }
  function save() {
    change.mutate({ path, method: 'PUT', body: draft });
  }
  return (
    <div>
      <PageHeader icon="people" title={title} subtitle={subtitle}>
        {actions}
        <Button
          variant="outline"
          onClick={() => showMode(mode === 'fields' ? 'preview' : 'fields')}
        >
          {mode !== 'fields' ? (
            <>
              <SlidersHorizontal size={16} /> Configure fields
            </>
          ) : (
            <>
              <Eye size={16} /> Preview form
            </>
          )}
        </Button>
        {editable && mode !== 'records' && (
          <Button
            disabled={!dirty || !valid || change.isPending}
            onClick={save}
          >
            <Check size={16} />{' '}
            {change.isPending ? 'Saving…' : 'Save configuration'}
          </Button>
        )}
      </PageHeader>
      <nav
        aria-label={title + ' views'}
        className="mb-5 flex gap-2 border-b border-border"
      >
        {(records
          ? (['fields', 'preview', 'records'] as const)
          : (['fields', 'preview'] as const)
        ).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={mode === item}
            className={
              'rounded-t-lg border-b-2 px-6 py-3 text-sm font-medium ' +
              (mode === item
                ? 'border-accent bg-accent/15 text-foreground'
                : 'border-transparent text-muted hover:text-foreground')
            }
            onClick={() => showMode(item)}
          >
            {item === 'fields'
              ? 'Field Configuration'
              : item === 'preview'
                ? 'Form Preview'
                : 'Records'}
          </button>
        ))}
      </nav>
      {change.error && (
        <p role="alert" className="mb-4 text-sm text-rose-500">
          {message(change.error)}
        </p>
      )}
      {mode === 'records' ? (
        records
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(19rem,1fr)]">
          <section className="panel !p-0 overflow-hidden">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
              <h2 className="text-lg font-semibold">
                {mode === 'preview'
                  ? previewTitle + ' (Preview)'
                  : title + ' Field Configuration'}
              </h2>
              {mode === 'preview' ? (
                <span className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-xs">
                  <LockKeyhole size={14} /> Read-only preview
                </span>
              ) : (
                <span className="text-xs text-muted">
                  {
                    groups
                      .flatMap((group) => group.keys)
                      .filter((key) => fieldFor(key).visible).length
                  }{' '}
                  visible fields
                </span>
              )}
            </header>
            <div className="space-y-5 p-5">
              {groups.map(({ keys, title: groupTitle, icon: Icon }) => {
                const visible = keys.filter(
                  (key) => mode === 'fields' || fieldFor(key).visible,
                );
                if (!visible.length) return null;
                return (
                  <section
                    key={groupTitle}
                    className="overflow-hidden rounded-xl border border-border bg-surface/60"
                  >
                    <header className="flex items-center gap-3 border-b border-border bg-accent/10 px-4 py-3">
                      <Icon className="text-accent" size={20} />
                      <h3 className="font-semibold">{groupTitle}</h3>
                    </header>
                    <div
                      className={
                        mode === 'preview'
                          ? 'grid gap-x-5 gap-y-4 p-4 sm:grid-cols-2 2xl:grid-cols-3'
                          : 'divide-y divide-border'
                      }
                    >
                      {visible.map((key) => {
                        const item = fieldFor(key);
                        const active = selected === key;
                        const indicator =
                          item.type === 'Dropdown'
                            ? ChevronDown
                            : item.type === 'Date' || item.type === 'Time'
                              ? CalendarDays
                              : item.generated
                                ? LockKeyhole
                                : null;
                        const Indicator = indicator;
                        return mode === 'preview' ? (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => select(key)}
                            className="min-w-0 text-left"
                          >
                            <span className="block text-sm font-medium">
                              {item.label}{' '}
                              {item.required ? (
                                <span className="text-rose-400">*</span>
                              ) : (
                                <span className="text-xs font-normal text-muted">
                                  {item.requirement
                                    ? '(Conditional)'
                                    : '(Optional)'}
                                </span>
                              )}
                            </span>
                            <span
                              className={
                                'mt-2 flex min-h-10 items-center justify-between gap-2 rounded-lg border bg-surface-raised px-3 py-2 text-xs text-muted ' +
                                (active
                                  ? 'border-accent ring-2 ring-accent/70'
                                  : 'border-border hover:border-accent')
                              }
                            >
                              <span className="truncate">
                                {item.example ??
                                  (item.generated
                                    ? 'Auto-generated'
                                    : item.type === 'Dropdown' ||
                                        item.type === 'Date' ||
                                        item.type === 'Time'
                                      ? 'Select ' + item.label.toLowerCase()
                                      : 'Enter ' + item.label.toLowerCase())}
                              </span>
                              {Indicator && (
                                <Indicator size={14} className="shrink-0" />
                              )}
                            </span>
                            <span className="mt-2 block text-xs text-muted">
                              {item.requirement ??
                                (item.required ? 'Required' : 'Optional')}{' '}
                              · {item.source}
                            </span>
                          </button>
                        ) : (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => select(key)}
                            className={
                              'flex w-full items-center gap-3 px-4 py-3 text-left text-sm ' +
                              (active
                                ? 'bg-accent/15'
                                : 'hover:bg-surface-raised')
                            }
                          >
                            <Type size={17} className="shrink-0 text-accent" />
                            <span className="min-w-0 flex-1 font-medium">
                              {item.label}
                            </span>
                            <span className="hidden text-xs text-muted sm:block">
                              {item.type}
                            </span>
                            <span className="rounded-md border border-border px-2 py-1 text-xs">
                              {!item.visible
                                ? 'Hidden'
                                : item.required
                                  ? 'Required'
                                  : 'Optional'}
                            </span>
                            {item.locked && (
                              <LockKeyhole
                                size={14}
                                className="shrink-0 text-muted"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </section>
          <aside className="panel !p-0 overflow-hidden xl:sticky xl:top-4">
            <header className="flex items-center gap-3 border-b border-border px-5 py-4">
              <SlidersHorizontal size={21} className="text-accent" />
              <h2 className="text-lg font-semibold">Field properties</h2>
            </header>
            <div className="space-y-5 p-5">
              <div>
                <p className="mb-2 text-xs text-muted">Selected field</p>
                <div className="flex items-center gap-3 rounded-lg border border-border bg-accent/10 p-3 text-sm font-medium">
                  <Type size={20} className="text-accent" /> {field.label}
                </div>
              </div>
              <fieldset
                disabled={!editable || change.isPending}
                className="space-y-4 text-sm"
              >
                <label className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] items-center gap-2">
                  Field label
                  <input
                    className="field min-w-0"
                    value={field.label}
                    maxLength={80}
                    onChange={(e) => update({ label: e.target.value })}
                  />
                </label>
                <Property label="Input type" value={field.type} />
                {field.requirement ? (
                  <Property label="Requirement" value={field.requirement} />
                ) : (
                  <label className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] items-center gap-2">
                    Requirement
                    <select
                      className="field min-w-0"
                      disabled={field.locked}
                      value={field.required ? 'required' : 'optional'}
                      onChange={(e) =>
                        update({
                          required: e.target.value === 'required',
                          ...(e.target.value === 'required'
                            ? { visible: true }
                            : {}),
                        })
                      }
                    >
                      <option value="required">Mandatory</option>
                      <option value="optional">Optional</option>
                    </select>
                  </label>
                )}
                <Property label="Source" value={field.source} />
                <Property
                  label="Configuration"
                  value={field.locked ? 'Locked' : 'Configurable'}
                />
                <Property label="Validation" value={field.validation} />
                <label className="flex items-center justify-between gap-2 border-t border-border pt-4">
                  {visibilityLabel}
                  <input
                    type="checkbox"
                    disabled={
                      definition(selected).required ||
                      field.required ||
                      definition(selected).visibilityLocked
                    }
                    checked={field.visible}
                    onChange={(e) => update({ visible: e.target.checked })}
                  />
                </label>
              </fieldset>
              {propertyAction?.(selected)}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function Property({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] items-center gap-2">
      <span>{label}</span>
      <span className="field min-w-0 break-words text-muted">{value}</span>
    </div>
  );
}
