import { SalarySetup } from '@/features/salary/setup';
export default async function SalarySetupPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  return <SalarySetup section={(await searchParams).section} />;
}
