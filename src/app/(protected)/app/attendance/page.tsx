import { Attendance } from '@/features/attendance/attendance';
export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{
    section?: string;
    employeeId?: string;
    correctionId?: string;
    month?: string;
    reviewId?: string;
  }>;
}) {
  const params = await searchParams;
  return (
    <Attendance
      key={
        params.employeeId + ':' + params.correctionId + ':' + params.reviewId
      }
      {...params}
    />
  );
}
