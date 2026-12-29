'use client';

import { PageHeader } from '@/components/ui/workspace';
import { References } from './references';
import type { ReferenceKind } from './reference-fields';

export function ReferenceMaster({
  kind,
  title,
}: {
  kind: ReferenceKind;
  title: string;
}) {
  return (
    <div>
      <PageHeader
        icon="people"
        title={title}
        subtitle="Manage master records."
      />
      <References kind={kind} title={title} />
    </div>
  );
}
