'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  BriefcaseBusiness,
  GraduationCap,
  UserRound,
  Wallet,
  ListChecks,
  Plus,
} from 'lucide-react';
import { useAccess } from '../workspace/navigation';
import { FormBuilder } from '../workspace/form-builder';
import { Loading, useOrganizationData } from '../organization/shared';
import { masterGroups, masterSections } from './shared';
import { fieldDefinition, formPath, type FormSettings } from './form-fields';
import { Employees } from './employees';

const icons = [UserRound, BriefcaseBusiness, Wallet, GraduationCap];
const builderGroups = masterGroups.map((keys, index) => ({
  title: masterSections[index],
  keys,
  icon: icons[index],
}));

export function EmployeeMaster() {
  const [mode, setMode] = useState<'fields' | 'preview' | 'records'>('records');
  const can = useAccess();
  const query = useOrganizationData<FormSettings>(formPath);
  const code = useOrganizationData<{ preview: string }>(
    '/employees/code-preview',
    can('employees.manage'),
  );
  if (!query.data || query.error)
    return <Loading error={query.error} retry={query.refetch} />;
  return (
    <FormBuilder
      key={JSON.stringify(query.data)}
      initial={{
        fields: Object.fromEntries(
          Object.entries(query.data.fields)
            .filter(([key]) => masterGroups.flat().includes(key))
            .map(([key, value]) => {
              const d = fieldDefinition(key);
              return [
                key,
                {
                  ...value,
                  ...(d.locked ? { required: d.required } : {}),
                  ...(d.visibilityLocked ? { visible: true } : {}),
                },
              ];
            }),
        ),
      }}
      title="Employee Master"
      subtitle="Configure the onboarding form and manage employee records."
      previewTitle="Employee Onboarding Form"
      groups={builderGroups}
      definition={(key) => ({
        ...fieldDefinition(key),
        ...(key === 'code'
          ? { example: code.data?.preview ?? 'Auto-generated' }
          : {}),
      })}
      path={formPath}
      editable={can('organization.manage')}
      firstField="code"
      visibilityLabel="Show in onboarding form"
      initialMode={mode}
      onModeChange={setMode}
      records={<Employees embedded />}
      actions={
        can('employees.manage') && (
          <Link
            href="/app/masters?create=1"
            className="inline-flex items-center gap-2 rounded-lg neon-button px-4 py-2.5 text-sm font-medium"
          >
            <Plus size={16} /> Add Employee
          </Link>
        )
      }
      propertyAction={(key) =>
        key === 'code' ? (
          <Link
            href="/app/sub-master?section=employee-code"
            className="flex items-center gap-2 rounded-lg border border-border p-3 text-sm text-accent hover:bg-surface-raised"
          >
            <ListChecks size={16} /> Configure employee code format
          </Link>
        ) : null
      }
    />
  );
}
