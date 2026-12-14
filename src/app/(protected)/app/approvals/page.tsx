'use client';
import { PageHeader } from '@/components/ui/workspace';
import { Approvals } from '@/features/people/approvals';
export default function Page() {
  return (
    <main>
      <PageHeader title="Approvals" />
      <Approvals />
    </main>
  );
}
