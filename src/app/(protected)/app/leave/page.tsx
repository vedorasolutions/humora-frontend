'use client';
import { PageHeader } from '@/components/ui/workspace';
import { Leave } from '@/features/people/leave';
import { useAccess } from '@/features/workspace/navigation';
export default function LeavePage() {
  const can = useAccess();
  const admin = can('leave.manage') || can('leave.approve');
  return (
    <main>
      <PageHeader title={admin ? 'Leave Management' : 'My Leaves'} />
      <Leave mode={admin ? 'admin' : 'self'} />
    </main>
  );
}
