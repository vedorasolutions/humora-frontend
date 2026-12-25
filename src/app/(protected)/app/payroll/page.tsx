import { PayrollConfiguration } from '@/features/payroll/review';
import { Payroll } from '@/features/payroll/payroll';
export default async function PayrollPage({
  searchParams,
}: {
  searchParams: Promise<{
    period?: string;
    reviewId?: string;
    section?: string;
  }>;
}) {
  const { period, reviewId, section } = await searchParams;
  if (section === 'configuration') return <PayrollConfiguration />;
  return (
    <Payroll
      key={period + ':' + reviewId}
      initialPeriod={period}
      reviewId={reviewId}
    />
  );
}
