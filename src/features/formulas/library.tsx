'use client';

import { Loader } from '@/components/ui/loader';
import { PageHeader } from '@/components/ui/workspace';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { selected } from '@/lib/company';
import { apiRequest } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { useAccess } from '@/features/workspace/navigation';
type Template = {
  code: string;
  name: string;
  statutory: boolean;
  rule: Record<string, unknown>;
};
type Version = {
  id: string;
  code: string;
  version: number;
  status: string;
  effectiveFrom: string;
  rule: Record<string, unknown>;
};
export function FormulaLibrary({
  initialCode = '',
  initialVersionId = '',
}: { initialCode?: string; initialVersionId?: string } = {}) {
  const access = useAccess();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['formula-library', selected?.company],
    queryFn: () =>
      apiRequest<{ templates: Template[]; versions: Version[] }>('/formulas'),
    enabled: access('formulas.read'),
  });
  const [search, setSearch] = useState('');
  const [code, setCode] = useState(initialCode);
  const [editedDefinition, setDefinition] = useState<string>();
  const [effective, setEffective] = useState('');
  const [versionId, setVersionId] = useState(initialVersionId);
  const [editedInputs, setInputs] = useState<string>();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const template = query.data?.templates.find((t) => t.code === code);
  const versions = query.data?.versions.filter((v) => v.code === code) ?? [];
  const version = versions.find((v) => v.id === versionId);
  const definition =
    editedDefinition ??
    JSON.stringify(version?.rule ?? template?.rule ?? {}, null, 2);
  const inputs =
    editedInputs ??
    JSON.stringify(
      (template?.rule.tests as { inputs: unknown }[] | undefined)?.[0]
        ?.inputs ?? {},
      null,
      2,
    );
  async function action(path: string, body?: unknown) {
    setBusy(true);
    setMessage('');
    try {
      const output = await apiRequest<{ id?: string; result?: string }>(path, {
        method: 'POST',
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (output.id) setVersionId(output.id);
      setMessage(
        output.result === undefined
          ? 'Saved successfully.'
          : 'Result: ' + output.result,
      );
      await client.invalidateQueries({
        queryKey: ['formula-library', selected?.company],
      });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }
  function parseAction(path: string, raw: string, create = false) {
    try {
      const parsed = JSON.parse(raw);
      void action(
        path,
        create ? { rule: parsed, effectiveFrom: effective } : parsed,
      );
    } catch {
      setMessage('Enter valid JSON.');
    }
  }
  if (!access('formulas.read'))
    return <p>Access requires formula library permission.</p>;
  return (
    <div className="space-y-5">
      <PageHeader
        title="Formula Library"
        icon="formulas"
        subtitle="Configure, simulate and approve tenant calculation rules."
      />
      {query.isError && <p role="alert">{query.error.message}</p>}
      {query.isLoading && <Loader label="Loading formulas" />}
      <div className="grid gap-5 lg:grid-cols-[minmax(230px,1fr)_2fr]">
        <section className="workspace-form space-y-3">
          <input
            className="workspace-input w-full"
            placeholder="Search formulas"
            aria-label="Search formulas"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="max-h-[65vh] overflow-auto space-y-1">
            {query.data?.templates
              .filter((t) =>
                (t.code + ' ' + t.name)
                  .toLowerCase()
                  .includes(search.toLowerCase()),
              )
              .map((t) => (
                <button
                  key={t.code}
                  className={
                    'block w-full rounded p-3 text-left hover:bg-surface-raised ' +
                    (code === t.code ? 'bg-surface-raised' : '')
                  }
                  onClick={() => {
                    setCode(t.code);
                    setDefinition(JSON.stringify(t.rule, null, 2));
                    setVersionId('');
                    setInputs(
                      JSON.stringify(
                        (t.rule.tests as { inputs: unknown }[] | undefined)?.[0]
                          ?.inputs ?? {},
                        null,
                        2,
                      ),
                    );
                    setMessage('');
                  }}
                >
                  <strong className="text-xs">{t.code}</strong>
                  <div>{t.name}</div>
                  {t.statutory && <small>Statutory · unverified</small>}
                </button>
              ))}
          </div>
        </section>
        <section className="workspace-form space-y-4">
          {template ? (
            <>
              <h2 className="text-xl font-semibold">{template.name}</h2>
              {template.statutory && (
                <p className="text-amber-700">
                  Activation blocked pending statutory verification.
                </p>
              )}
              <label className="block">
                Version
                <select
                  className="workspace-input block w-full"
                  value={versionId}
                  onChange={(e) => {
                    setVersionId(e.target.value);
                    const selected = versions.find(
                      (v) => v.id === e.target.value,
                    );
                    setDefinition(
                      JSON.stringify(selected?.rule ?? template.rule, null, 2),
                    );
                  }}
                >
                  <option value="">Catalogue template</option>
                  {versions.map((v) => (
                    <option key={v.id} value={v.id}>
                      v{v.version} · {v.status} · {v.effectiveFrom.slice(0, 10)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                Rule definition
                <textarea
                  className="workspace-input block w-full font-mono"
                  rows={15}
                  value={definition}
                  onChange={(e) => setDefinition(e.target.value)}
                  readOnly={!access('formulas.manage')}
                />
              </label>
              {access('formulas.manage') && (
                <div className="flex flex-wrap items-end gap-2">
                  <label>
                    Effective date
                    <input
                      type="date"
                      className="workspace-input block"
                      value={effective}
                      onChange={(e) => setEffective(e.target.value)}
                    />
                  </label>
                  <Button
                    disabled={busy || !effective}
                    onClick={() =>
                      parseAction(
                        '/formulas/' + code + '/versions',
                        definition,
                        true,
                      )
                    }
                  >
                    Create draft version
                  </Button>
                </div>
              )}
              {template && (
                <>
                  <label className="block">
                    Simulation inputs (decimal strings)
                    <textarea
                      className="workspace-input block w-full font-mono"
                      rows={5}
                      value={inputs}
                      onChange={(e) => setInputs(e.target.value)}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      disabled={busy}
                      onClick={() =>
                        parseAction(
                          version
                            ? '/formulas/versions/' + version.id + '/simulate'
                            : '/formulas/' + code + '/simulate',
                          inputs,
                        )
                      }
                    >
                      {version ? 'Simulate saved version' : 'Simulate template'}
                    </Button>
                    {version?.status === 'DRAFT' &&
                      access('formulas.manage') && (
                        <Button
                          disabled={busy}
                          onClick={() =>
                            action('/formulas/versions/' + version.id + '/test')
                          }
                        >
                          Run tests
                        </Button>
                      )}
                    {version?.status === 'TESTED' &&
                      access('formulas.approve') && (
                        <Button
                          disabled={busy}
                          onClick={() =>
                            action(
                              '/formulas/versions/' + version.id + '/approve',
                            )
                          }
                        >
                          Approve
                        </Button>
                      )}
                    {version?.status === 'APPROVED' &&
                      !template.statutory &&
                      access('formulas.approve') && (
                        <Button
                          disabled={busy}
                          onClick={() =>
                            action(
                              '/formulas/versions/' + version.id + '/activate',
                            )
                          }
                        >
                          Activate
                        </Button>
                      )}
                  </div>
                </>
              )}
            </>
          ) : (
            <p>Select a formula to view its definition and versions.</p>
          )}
          {message && (
            <p role="status" className="rounded bg-surface-raised p-3">
              {message}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
