import { Attendance } from '@/features/attendance/attendance';
export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  return <Attendance section={(await searchParams).section} />;
}
