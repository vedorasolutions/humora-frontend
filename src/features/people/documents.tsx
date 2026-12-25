'use client';
import { useState } from 'react';
import Link from 'next/link';
import { PageHeader, StatusBadge, useList } from '@/components/ui/workspace';
import { Button } from '@/components/ui/button';
import { useAccess } from '../workspace/navigation';
import {
  useOrganizationData,
  Loading,
  Editor,
  value,
} from '../organization/shared';
import { useSave, link, download, type Item, type Row } from './shared';
type Category = Item & { description: string; active: boolean };
type Type = Category & {
  categoryId: string;
  owner: string;
  mandatory: boolean;
  verify: boolean;
  issueRequired: boolean;
  expiryRequired: boolean;
  confidential: boolean;
};
type Version = {
  id: string;
  version: number;
  filename: string;
  mime: string;
  issue?: string;
  expiry?: string;
  status: string;
  createdAt: string;
  rejection?: string;
};
type Doc = {
  id: string;
  typeId: string;
  allBranches: boolean;
  branches: string[];
  archived: boolean;
  versions: Version[];
  manage: boolean;
  verify: boolean;
};
export type Library = {
  rows: Doc[];
  categories: Category[];
  types: Type[];
  global: boolean;
  branches: Item[];
  today: string;
};
type EditorState =
  | { kind: 'Category' | 'Type'; item?: Type | Category }
  | { kind: 'Upload'; doc?: Doc }
  | { kind: 'Reject'; doc: Doc };
const flags = {
  mandatory: 'Mandatory',
  verify: 'Verification required',
  issueRequired: 'Issue date required',
  expiryRequired: 'Expiry date required',
  confidential: 'Confidential',
};
function expiryLabel(today: string, expiry?: string) {
  if (!expiry) return '';
  const days = (Date.parse(expiry) - Date.parse(today)) / 86400000;
  return days < 0 ? 'Expired' : days <= 30 ? 'Expiring within 30 days' : '';
}
export function DocumentsPage({
  initialTab,
  employeeId,
}: { initialTab?: string; employeeId?: string } = {}) {
  const can = useAccess();
  const [owner, set] = useState(employeeId ?? '');
  if (!can('documents.read')) return <p>Document access required.</p>;
  return (
    <main>
      <PageHeader
        icon="documents"
        title="Documents"
        subtitle="Company files, employee records and verification"
      >
        {can('employees.read') && <OwnerSelect owner={owner} set={set} />}
      </PageHeader>
      <Documents
        key={owner + initialTab}
        employeeId={owner || undefined}
        initialTab={initialTab}
      />
    </main>
  );
}
function OwnerSelect({
  owner,
  set,
}: {
  owner: string;
  set: (v: string) => void;
}) {
  const q = useOrganizationData<Row[]>('/employees');
  return (
    <select
      className="field"
      aria-label="Document owner"
      value={owner}
      onChange={(e) => set(e.target.value)}
    >
      <option value="">Organization</option>
      {q.data?.map((e) => (
        <option key={e.id} value={e.id}>
          {e.code} · {e.firstName} {e.lastName}
        </option>
      ))}
    </select>
  );
}
export function Documents({
  employeeId,
  portal,
  initialTab,
}: {
  employeeId?: string;
  initialTab?: string;
  portal?: 'mine' | 'company' | { report: string };
}) {
  const path =
    typeof portal === 'object'
      ? '/self-service/team/' + portal.report + '/documents'
      : portal
        ? '/self-service/documents/' + portal
        : '/documents';
  const query = useOrganizationData<Library>(
    path + (!portal && employeeId ? '?employeeId=' + employeeId : ''),
  );
  if (!query.data || query.error)
    return <Loading error={query.error} retry={query.refetch} />;
  return (
    <LibraryView
      key={path + initialTab}
      initialTab={initialTab}
      data={query.data}
      employeeId={employeeId}
      path={path}
      mode={typeof portal === 'object' ? 'report' : portal}
    />
  );
}
function LibraryView({
  data,
  employeeId,
  path,
  mode,
  initialTab,
}: {
  data: Library;
  employeeId?: string;
  path: string;
  mode?: 'report' | 'mine' | 'company';
  initialTab?: string;
}) {
  const can = useAccess(),
    save = useSave();
  const [tab, set] = useState(
      !mode &&
        can('documents.configure') &&
        data.global &&
        ['Categories', 'Types'].includes(initialTab ?? '')
        ? initialTab!
        : 'Current',
    ),
    [editor, open] = useState<EditorState>(),
    [typeId, choose] = useState('');
  const owner =
    employeeId || mode === 'mine' || mode === 'report'
      ? 'Employee'
      : 'Organization';
  const configure = !mode && can('documents.configure') && data.global;
  const types = data.types.filter(
    (t) =>
      t.owner === owner &&
      t.active &&
      data.categories.some((c) => c.active && c.id === t.categoryId),
  );
  const selected = types.find((t) => t.id === typeId);
  const missing = types.filter(
    (t) =>
      t.mandatory &&
      !data.rows.some(
        (r) =>
          !r.archived &&
          r.typeId === t.id &&
          r.versions[0].status !== 'Rejected',
      ),
  );
  const rows = data.rows.filter((r) => r.archived === (tab === 'Archived'));
  const name = (d: Doc) => data.types.find((t) => t.id === d.typeId)?.name;
  const list = useList(
    rows,
    (d) =>
      [
        name(d),
        d.versions[0].status,
        expiryLabel(data.today, d.versions[0].expiry),
        ...d.versions.map((v) => v.filename),
      ].join(' '),
    'Search files, types or status',
  );
  function edit(state: EditorState) {
    save.reset();
    choose(state.kind === 'Upload' ? state.doc?.typeId || '' : '');
    open(state);
  }
  const done = { onSuccess: () => open(undefined) };
  function decide(d: Doc, action: string, rejection?: string) {
    save.mutate(
      {
        path: '/documents/' + d.id + '/decision',
        body: { versionId: d.versions[0].id, action, rejection },
      },
      done,
    );
  }
  function submit(f: FormData) {
    if (!editor) return;
    if (editor.kind === 'Reject')
      return decide(editor.doc, 'Reject', value(f, 'rejection'));
    if (editor.kind === 'Upload') {
      if (employeeId) f.set('employeeId', employeeId);
      if (editor.doc) f.set('documentId', editor.doc.id);
      const ids = f.getAll('branches');
      if (ids.length) f.set('branches', ids.join(','));
      save.mutate({ path, body: f }, done);
      return;
    }
    const type = editor.kind === 'Type';
    const body = {
      id: editor.item?.id,
      name: value(f, 'name'),
      description: value(f, 'description'),
      active: f.has('active'),
      ...(type
        ? {
            categoryId: value(f, 'categoryId'),
            owner: value(f, 'owner'),
            ...Object.fromEntries(Object.keys(flags).map((k) => [k, f.has(k)])),
          }
        : {}),
    };
    save.mutate(
      { path: type ? '/documents/types' : '/documents/categories', body },
      done,
    );
  }
  function file(d: Doc, v: Version) {
    const filePath = path + '/' + d.id + '/versions/' + v.id;
    const exp = expiryLabel(data.today, v.expiry);
    return (
      <div key={v.id} className="space-y-1 py-2">
        <p className="break-all">
          {v.filename} · v{v.version}
        </p>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
          <span>Uploaded {v.createdAt.slice(0, 10)}</span>
          {v.issue && <span>Issued {v.issue.slice(0, 10)}</span>}
          {v.expiry && <span>Expires {v.expiry.slice(0, 10)}</span>}
          {exp && (
            <span className="text-amber-700 dark:text-amber-300">{exp}</span>
          )}
          <StatusBadge
            status={v.status === 'Verified' ? 'VERIFIED' : v.status}
          />
          <button
            className={link}
            onClick={() => download(filePath, v.filename)}
          >
            Download
          </button>
          {(v.mime === 'application/pdf' || v.mime.startsWith('image/')) && (
            <button
              className={link}
              onClick={() => download(filePath, v.filename, true)}
            >
              Preview
            </button>
          )}
        </div>
        {v.rejection && (
          <p className="text-rose-700 dark:text-rose-300">{v.rejection}</p>
        )}
      </div>
    );
  }
  const config = tab === 'Categories' || tab === 'Types',
    kind = tab === 'Types' ? 'Type' : 'Category';
  const item =
    editor && (editor.kind === 'Category' || editor.kind === 'Type')
      ? editor.item
      : undefined;
  const type = item && 'owner' in item ? (item as Type) : undefined;
  return (
    <section className="panel space-y-4 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto">{owner} documents</h2>
        {[
          'Current',
          ...(!mode ? ['Archived'] : []),
          ...(configure ? ['Categories', 'Types'] : []),
        ].map((t) => (
          <button
            key={t}
            className="workspace-tab"
            aria-pressed={tab === t}
            onClick={() => set(t)}
          >
            {t}
          </button>
        ))}
        {config ? (
          <Button
            disabled={kind === 'Type' && !data.categories.length}
            onClick={() => edit({ kind })}
          >
            Add {kind.toLowerCase()}
          </Button>
        ) : (
          (mode ? mode === 'mine' : can('documents.manage')) && (
            <Button
              disabled={!types.length}
              onClick={() => edit({ kind: 'Upload' })}
            >
              Upload
            </Button>
          )
        )}
      </div>
      {config ? (
        <div className="divide-y divide-border">
          {(kind === 'Type' ? data.types : data.categories).map((c) => (
            <div key={c.id} className="flex flex-wrap items-center gap-4 py-3">
              <div className="mr-auto">
                <strong>{c.name}</strong>
                <p className="text-muted">{c.description}</p>
                {'owner' in c && (
                  <p>
                    {String(c.owner)} ·{' '}
                    {
                      data.categories.find(
                        (cat) => cat.id === (c as Type).categoryId,
                      )?.name
                    }
                  </p>
                )}
              </div>
              <StatusBadge status={c.active ? 'ACTIVE' : 'INACTIVE'} />
              <Button variant="outline" onClick={() => edit({ kind, item: c })}>
                Edit
              </Button>
            </div>
          ))}
          {!(kind === 'Type' ? data.types : data.categories).length && (
            <p>No records. Create a category first, then add document types.</p>
          )}
        </div>
      ) : (
        <>
          {tab === 'Current' && (!mode || mode === 'mine') && (
            <div className="rounded-lg border border-border p-3">
              {!types.length ? (
                'No active types. ' +
                (configure
                  ? 'Configure categories and types to enable uploads.'
                  : 'Contact your administrator.')
              ) : missing.length ? (
                <>
                  <strong>Missing mandatory documents</strong>
                  <ul>
                    {missing.map((t) => (
                      <li
                        className="mt-1 text-amber-700 dark:text-amber-300"
                        key={t.id}
                      >
                        {t.name}
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                'No mandatory documents missing.'
              )}
            </div>
          )}
          {list.controls}
          {!rows.length && (
            <p className="py-6 text-center text-muted">
              No {tab.toLowerCase()} documents.
            </p>
          )}
          <div className="divide-y divide-border">
            {list.rows.map((d) => (
              <article key={d.id} className="py-4">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="mr-auto font-medium">{name(d)}</h3>
                  {d.verify && (
                    <>
                      <Button
                        disabled={save.isPending}
                        onClick={() => decide(d, 'Verify')}
                      >
                        Verify
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => edit({ kind: 'Reject', doc: d })}
                      >
                        Reject
                      </Button>
                    </>
                  )}
                  {d.manage && (
                    <>
                      {!d.archived && types.some((t) => t.id === d.typeId) && (
                        <Button
                          variant="outline"
                          onClick={() => edit({ kind: 'Upload', doc: d })}
                        >
                          Replace
                        </Button>
                      )}
                      {!mode && (
                        <Button
                          disabled={save.isPending}
                          variant="outline"
                          onClick={() =>
                            decide(d, d.archived ? 'Restore' : 'Archive')
                          }
                        >
                          {d.archived ? 'Restore' : 'Archive'}
                        </Button>
                      )}
                    </>
                  )}
                </div>
                {!mode && !employeeId && (
                  <p className="text-xs text-muted">
                    {d.allBranches
                      ? 'All branches'
                      : data.branches
                          .filter((b) => d.branches.includes(b.id))
                          .map((b) => b.name)
                          .join(', ')}
                  </p>
                )}
                {file(d, d.versions[0])}
                {d.versions.length > 1 && (
                  <details>
                    <summary className={link}>
                      Previous versions ({d.versions.length - 1})
                    </summary>
                    {d.versions.slice(1).map((v) => file(d, v))}
                  </details>
                )}
              </article>
            ))}
          </div>
        </>
      )}
      {editor && (
        <Editor
          title={
            editor.kind === 'Upload' && editor.doc
              ? 'Replace document'
              : editor.kind
          }
          pending={save.isPending}
          error={save.error}
          onSave={submit}
          onClose={() => open(undefined)}
        >
          {editor.kind === 'Reject' ? (
            <label className="col-span-full">
              Rejection reason
              <textarea required name="rejection" className="field" />
            </label>
          ) : editor.kind === 'Upload' ? (
            <>
              {!editor.doc && (
                <label className="col-span-full">
                  Type
                  <select
                    className="field"
                    required
                    name="typeId"
                    value={typeId}
                    onChange={(e) => choose(e.target.value)}
                  >
                    <option value="">Select</option>
                    {types.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                        {t.confidential ? ' · Confidential' : ''}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="col-span-full">
                File · 10 MiB maximum
                <input
                  type="file"
                  name="file"
                  required
                  accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx"
                  className="field"
                />
              </label>
              <label>
                Issue date {selected?.issueRequired && '*'}
                <input
                  type="date"
                  name="issue"
                  className="field"
                  required={selected?.issueRequired}
                />
              </label>
              <label>
                Expiry date {selected?.expiryRequired && '*'}
                <input
                  type="date"
                  name="expiry"
                  className="field"
                  required={selected?.expiryRequired}
                />
              </label>
              {!mode && !employeeId && !editor.doc && (
                <>
                  <p className="col-span-full">
                    Visible branches{' '}
                    {data.global
                      ? '· Leave blank for all branches'
                      : '· Select one or more'}
                  </p>
                  {data.branches.map((b) => (
                    <label key={b.id}>
                      <input type="checkbox" name="branches" value={b.id} />{' '}
                      {b.name}
                    </label>
                  ))}
                </>
              )}
            </>
          ) : (
            <>
              <label>
                Name
                <input
                  className="field"
                  name="name"
                  required
                  defaultValue={item?.name}
                />
              </label>
              <label>
                Description
                <input
                  className="field"
                  name="description"
                  defaultValue={item?.description}
                />
              </label>
              {editor.kind === 'Type' && (
                <>
                  <label>
                    Category
                    <select
                      className="field"
                      name="categoryId"
                      required
                      defaultValue={type?.categoryId}
                    >
                      {data.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Owner
                    <select
                      className="field"
                      name="owner"
                      defaultValue={type?.owner || owner}
                    >
                      <option>Employee</option>
                      <option>Organization</option>
                    </select>
                  </label>
                  {(Object.keys(flags) as (keyof typeof flags)[]).map((k) => (
                    <label key={k}>
                      <input
                        type="checkbox"
                        name={k}
                        defaultChecked={type?.[k]}
                      />{' '}
                      {flags[k]}
                    </label>
                  ))}
                </>
              )}
              <label>
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={item?.active ?? true}
                />{' '}
                Active
              </label>
            </>
          )}
        </Editor>
      )}
      {employeeId && (
        <Link className={link} href={'/app/employees?id=' + employeeId}>
          Employee overview
        </Link>
      )}
    </section>
  );
}
