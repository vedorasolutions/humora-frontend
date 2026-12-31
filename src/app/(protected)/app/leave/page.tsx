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
          configuration && tab === 'Leave Types'
            ? 'Leave Types Master'
            : configuration && tab === 'Leave Policies'
              ? 'Leave Policy Master'
              : configuration
                ? 'Leave Assignments'
                : admin
              ? 'Leave Management'
              : 'My Leaves'
        }
        subtitle={
          configuration
            ? tab === 'Leave Types'
              ? 'Configure the leave types available to employees.'
              : tab === 'Leave Policies'
                ? 'Manage leave entitlements, accrual, carry-forward and encashment.'
                : 'Assign leave policies to employees.'
            : undefined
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
