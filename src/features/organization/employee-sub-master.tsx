'use client';

import { useAccess } from '../workspace/navigation';
import { availableSubMasters, selectedSubMaster } from './sub-master-sections';
import { ReferenceMaster } from './reference-master';
import { EmployeeCodeSetup } from './employee-code-setup';
import { EmployeeStatusMaster } from './employee-status-master';

export function EmployeeSubMaster({ section }: { section?: string }) {
  const can = useAccess();
  const available = availableSubMasters(can);
  const active = selectedSubMaster(available, section);

  return (
    <div>
      {active?.kind === 'employee-code' ? (
        <EmployeeCodeSetup />
      ) : active?.kind === 'employee-status' ? (
        <EmployeeStatusMaster />
      ) : active ? (
        <ReferenceMaster
          key={active.kind}
          kind={active.kind}
          title={active.title}
        />
      ) : (
        <p role="alert">Sub master access required.</p>
      )}
    </div>
  );
}
