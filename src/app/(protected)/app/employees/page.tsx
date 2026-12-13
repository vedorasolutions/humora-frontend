import { Employees } from '@/features/people/employees';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    id?: string;
    edit?: string;
    create?: string;
    failed?: string;
  }>;
}) {
  return <Employees {...await searchParams} />;
}
