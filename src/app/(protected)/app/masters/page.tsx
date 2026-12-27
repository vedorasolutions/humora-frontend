import { EmployeeMaster } from '@/features/people/employee-master';
import { Employees } from '@/features/people/employees';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    id?: string;
    edit?: string;
    create?: string;
    failed?: string;
    records?: string;
  }>;
}) {
  const params = await searchParams;
  return params.id || params.create ? (
    <Employees {...params} />
  ) : (
    <EmployeeMaster />
  );
}
