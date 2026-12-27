'use client';

import { useState } from 'react';
import { ListChecks } from 'lucide-react';
import { FormBuilder } from '../workspace/form-builder';
import type { FormSettings } from '../people/form-fields';
import { Loading, useOrganizationData } from './shared';
import { References } from './references';
import {
  referenceDefinition,
  referenceFormPath,
  referenceKeys,
  type ReferenceKind,
} from './reference-fields';

export function ReferenceMaster({
  kind,
  title,
}: {
  kind: ReferenceKind;
  title: string;
}) {
  const [mode, setMode] = useState<'fields' | 'preview' | 'records'>('records');
  const path = referenceFormPath(kind);
  const query = useOrganizationData<FormSettings>(path);
  if (!query.data || query.error)
    return <Loading error={query.error} retry={query.refetch} />;
  return (
    <FormBuilder
      key={JSON.stringify(query.data)}
      initial={query.data}
      title={title}
      subtitle="Configure, preview and manage this master."
      previewTitle={title + ' Form'}
      groups={[
        {
          title: title + ' Details',
          keys: referenceKeys(kind),
          icon: ListChecks,
        },
      ]}
      definition={(key) => referenceDefinition(kind, key)}
      path={path}
      editable
      initialMode={mode}
      onModeChange={setMode}
      firstField="name"
      records={<References kind={kind} title={title} />}
    />
  );
}
