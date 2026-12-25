import { PayrollOutputs } from '@/features/payroll-outputs/outputs';
export default async function PayrollOutputsPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string; period?: string }>;
}) {
  const { section, period } = await searchParams;
  return (
    <PayrollOutputs
      key={section + ':' + period}
      initialSection={section}
      initialPeriod={period}
    />
  );
}
