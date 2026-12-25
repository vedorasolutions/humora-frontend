'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getSession } from '@/lib/auth-api';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/workspace';
import { Editor, Loading, value } from '../organization/shared';
import { useAccess } from '../workspace/navigation';
import { Leave, Table, post } from './leave';
import { Tabs } from './schedule';
import { useSave, link, type Item } from './shared';

const inbox = 'My Approvals',
  history = 'Approval History',
  monitor = 'Approval Monitoring',
  config = 'Workflow Configuration';
export function Approvals({
  team = false,
  initialTab,
}: {
  team?: boolean;
  initialTab?: string;
}) {
  const can = useAccess();
  const admin = !team && can('leave.manage') && can('leave.approve');
  const [tab, open] = useState(
    initialTab === config &&
      admin &&
      (can('members.read_all') || can('branches.manage'))
      ? config
      : inbox,
  );
  return (
    <div className="space-y-4">
      <Tabs
        active={tab}
        onChange={open}
        items={[
          inbox,
          history,
          ...(admin ? [monitor] : []),
          ...(admin && (can('members.read_all') || can('branches.manage'))
            ? [config]
            : []),
        ]}
      />
      {tab === config ? (
        <Configuration />
      ) : (
        <Leave
          key={tab}
          mode={
            tab === monitor ? 'monitor' : tab === history ? 'history' : 'inbox'
          }
          initial={tab}
        />
      )}
    </div>
  );
}

type Stage = { primary: string; fallback: string };
type Workflow = {
  id?: string;
  name: string;
  description: string;
  kind: string;
  active: boolean;
  isDefault: boolean;
  stages: Stage[];
};
const blank = { primary: 'Reporting manager', fallback: '' };
function Configuration() {
  const session = useQuery({
    queryKey: ['auth', 'session'],
    queryFn: getSession,
  });
  const q = useQuery({
    queryKey: ['organization', session.data?.session.id, 'workflows'],
    enabled: !!session.data,
    queryFn: () => post<{ rows: Workflow[]; options: Item[] }>('workflows', {}),
    retry: false,
  });
  const save = useSave();
  const [draft, edit] = useState<Workflow | null>(null);
  const [view, viewOnly] = useState(false);
  if (q.error || !q.data) return <Loading error={q.error} retry={q.refetch} />;
  const { rows, options } = q.data;
  function open(w: Workflow, readonly = false) {
    save.reset();
    viewOnly(readonly);
    edit(w);
  }
  return (
    <section className="panel text-sm">
      <div className="flex flex-wrap justify-between gap-2">
        <h2>{config}</h2>
        <Button
          onClick={() =>
            open({
              name: '',
              description: '',
              kind: 'Application',
              active: true,
              isDefault: true,
              stages: [blank],
            })
          }
        >
          New workflow
        </Button>
      </div>
      <p className="my-3 text-muted">
        Only the active default runs for new requests. Without a default,
        applications go to the manager first and cancellations to HR first.
        Existing requests retain their stages.
      </p>
      <Table
        headers={['Name', 'Request', 'Stages', 'Status', 'Action']}
        rows={rows.map((w) => ({
          key: w.id!,
          filter: w.kind,
          search: w.name + ' ' + w.description,
          cells: [
            w.name,
            'Leave ' + w.kind,
            w.stages.length,
            <span key="status">
              <StatusBadge status={w.active ? 'Active' : 'Inactive'} />{' '}
              {w.isDefault ? 'Default' : ''}
            </span>,
            <div key="actions" className="flex gap-3">
              <button className={link} onClick={() => open(w, true)}>
                View
              </button>
              <button className={link} onClick={() => open(w)}>
                Edit
              </button>
            </div>,
          ],
        }))}
      />
      {draft && (
        <Editor
          title={
            view ? 'View workflow' : draft.id ? 'Edit workflow' : 'New workflow'
          }
          readOnly={view}
          pending={save.isPending}
          error={save.error}
          onClose={() => edit(null)}
          onSave={(f) => {
            if (
              draft.isDefault &&
              rows.some(
                (w) =>
                  w.id !== draft.id && w.kind === draft.kind && w.isDefault,
              ) &&
              !window.confirm(
                'Replace the current default for this request type?',
              )
            )
              return;
            save.mutate(
              {
                path: '/leave/workflows/save',
                body: {
                  ...draft,
                  name: value(f, 'name'),
                  description: value(f, 'description'),
                },
              },
              { onSuccess: () => edit(null) },
            );
          }}
        >
          <label>
            Workflow name
            <input
              className="field"
              required
              maxLength={120}
              name="name"
              defaultValue={draft.name}
            />
          </label>
          <label>
            Request type
            <select
              className="field"
              value={draft.kind}
              onChange={(e) => edit({ ...draft, kind: e.target.value })}
            >
              <option value="Application">Leave application</option>
              <option value="Cancellation">Leave cancellation</option>
            </select>
          </label>
          <label className="sm:col-span-2">
            Description
            <textarea
              className="field"
              maxLength={1000}
              name="description"
              defaultValue={draft.description}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(e) =>
                edit({
                  ...draft,
                  active: e.target.checked,
                  isDefault: e.target.checked && draft.isDefault,
                })
              }
            />{' '}
            Active
          </label>
          <label>
            <input
              type="checkbox"
              disabled={!draft.active}
              checked={draft.isDefault}
              onChange={(e) => edit({ ...draft, isDefault: e.target.checked })}
            />{' '}
            Default workflow
          </label>
          {draft.stages.map((stage, i) => (
            <div
              key={i}
              className="space-y-2 border-t border-border pt-3 sm:col-span-2"
            >
              <div className="flex justify-between">
                <strong>Stage {i + 1}</strong>
                {!view && draft.stages.length > 1 && (
                  <button
                    type="button"
                    className={link}
                    onClick={() =>
                      edit({
                        ...draft,
                        stages: draft.stages.filter((_, j) => j !== i),
                      })
                    }
                  >
                    Remove
                  </button>
                )}
              </div>
              {(['primary', 'fallback'] as const).map((field) => (
                <label key={field} className="block">
                  {field === 'primary' ? 'Approver' : 'Fallback'}
                  <select
                    className="field"
                    value={stage[field]}
                    onChange={(e) =>
                      edit({
                        ...draft,
                        stages: draft.stages.map((v, j) =>
                          j === i ? { ...stage, [field]: e.target.value } : v,
                        ),
                      })
                    }
                  >
                    {field === 'fallback' && (
                      <option value="">No additional fallback</option>
                    )}
                    {stage[field] &&
                      !options.some((o) => o.id === stage[field]) && (
                        <option value={stage[field]}>Unavailable</option>
                      )}
                    {options.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          ))}
          {!view && draft.stages.length < 5 && (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                edit({ ...draft, stages: [...draft.stages, blank] })
              }
            >
              Add stage
            </Button>
          )}
        </Editor>
      )}
    </section>
  );
}
