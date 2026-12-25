import { PageHeader } from '@/components/ui/workspace';
import { Approvals } from '@/features/people/approvals';
import {
  WorkflowLinks,
  InboxTasks,
} from '@/features/workspace/functional-areas';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  return (
    <main className="space-y-4">
      <PageHeader
        title="Inbox"
        icon="inbox"
        subtitle="Review assigned decisions across employee, time and payroll workflows."
      />
      <InboxTasks />
      <WorkflowLinks
        actions={[
          {
            title: 'Document verification',
            href: '/app/documents',
            permission: 'documents.verify',
          },
          {
            title: 'Formula review',
            href: '/app/formulas',
            permission: 'formulas.approve',
          },
          {
            title: 'Salary approvals',
            href: '/app/salary-setup?section=approvals',
            permission: 'salary.approve',
          },
          {
            title: 'Attendance regularization',
            href: '/app/attendance?section=regularization',
            permission: 'attendance.approve',
          },
          {
            title: 'Attendance review and lock',
            href: '/app/attendance?section=review',
            permission: 'attendance.read',
          },
          {
            title: 'Payroll review and finalization',
            href: '/app/payroll#payroll-review',
            permission: 'payroll.read',
          },
          {
            title: 'Payslip review and publication',
            href: '/app/payroll-outputs?section=payslips',
            permission: 'payroll.read',
          },
        ]}
      />
      <h2>Leave approvals</h2>
      <Approvals key={tab} initialTab={tab} />
    </main>
  );
}
