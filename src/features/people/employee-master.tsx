'use client';

import { Employees } from './employees';

export function EmployeeMaster({
  saved,
  failed,
}: {
  saved?: string;
  failed?: string;
}) {
  return <Employees saved={saved} failed={failed} />;
}
