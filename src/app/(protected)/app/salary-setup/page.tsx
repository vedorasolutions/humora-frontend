import { SalarySetup } from '@/features/salary/setup';
export default async function SalarySetupPage({
  searchParams,
}: {
  searchParams: Promise<{
    section?: string;
    employeeId?: string;
    assignmentId?: string;
  }>;
}) {
  const params = await searchParams;
  return (
    <SalarySetup
      key={params.employeeId + ':' + params.assignmentId}
      {...params}
    />
  );
}
