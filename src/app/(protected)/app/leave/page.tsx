'use client';

import { Loader } from '@/components/ui/loader';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { PageHeader } from '@/components/ui/workspace';
import { Leave } from '@/features/people/leave';
import { useAccess } from '@/features/workspace/navigation';
function LeaveContent() {
  const params = useSearchParams();
  const tab = params.get('tab');
  const employeeId = params.get('employeeId') ?? undefined;
  const can = useAccess();
  const admin = can('leave.manage') || can('leave.approve');
  const configuration =
    can('leave.manage') &&
    ['Leave Types', 'Leave Policies', 'Policy Assignments'].includes(tab ?? '');
  return (
    <main>
      <PageHeader
        icon="leave"
        title={
          configuration
            ? 'Leave configuration'
            : admin
              ? 'Leave Management'
              : 'My Leaves'
        }
      />
      <Leave
        key={tab + ':' + employeeId}
        employeeId={employeeId}
        configurationOnly={configuration}
        mode={admin ? 'admin' : 'self'}
        initial={configuration ? tab! : undefined}
      />
    </main>
  );
}

export default function LeavePage() {
  return (
    <Suspense fallback={<Loader label="Loading leave" />}>
      <LeaveContent />
    </Suspense>
  );
}
