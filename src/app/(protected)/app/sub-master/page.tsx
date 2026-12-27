import { EmployeeSubMaster } from '@/features/organization/employee-sub-master';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  return <EmployeeSubMaster section={(await searchParams).section} />;
}
