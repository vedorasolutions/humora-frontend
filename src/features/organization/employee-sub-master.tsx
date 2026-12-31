'use client';

import { useAccess } from '../workspace/navigation';
import { availableSubMasters, selectedSubMaster } from './sub-master-sections';
import { ReferenceMaster } from './reference-master';
import { EmployeeCodeSetup } from './employee-code-setup';
import { EmployeeStatusMaster } from './employee-status-master';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/workspace';
import { References } from './references';

const addressLocations = [
  { kind: 'countries', title: 'Countries' },
  { kind: 'states', title: 'States / provinces' },
  { kind: 'cities', title: 'Cities' },
] as const;

function AddressMaster({ section }: { section?: string }) {
  const location =
    addressLocations.find((item) => item.kind === section) ??
    addressLocations[0];
  return (
    <section>
      <PageHeader
        title={location.title + ' Master'}
        icon="people"
        subtitle={'Manage ' + location.title.toLowerCase() + ' records used in employee addresses.'}
      />
      <nav
        className="workspace-tabs mb-4"
        aria-label="Address master locations"
      >
        {addressLocations.map((item) => (
          <Link
            key={item.kind}
            href={'/app/sub-master?section=' + item.kind}
            aria-current={item.kind === location.kind ? 'page' : undefined}
            className="workspace-tab"
          >
            {item.title}
          </Link>
        ))}
      </nav>
      <References
        key={location.kind}
        kind={location.kind}
        title={location.title}
      />
    </section>
  );
}

export function EmployeeSubMaster({ section }: { section?: string }) {
  const can = useAccess();
  const available = availableSubMasters(can);
  const active = selectedSubMaster(available, section);

  return (
    <div>
      <nav
        aria-label="Employee and organization sub masters"
        className="workspace-tabs"
      >
        {available.map((item) => (
          <Link
            key={item.kind}
            href={'/app/sub-master?section=' + item.kind}
            aria-current={active?.kind === item.kind ? 'page' : undefined}
            className="workspace-tab"
          >
            {item.title}
          </Link>
        ))}
      </nav>
      {active?.kind === 'employee-code' ? (
        <EmployeeCodeSetup />
      ) : active?.kind === 'employee-status' ? (
        <EmployeeStatusMaster />
      ) : active?.kind === 'address' ? (
        <AddressMaster section={section} />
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
