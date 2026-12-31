'use client';

import { useState } from 'react';
import { useAccess } from '../workspace/navigation';
import {
  AccrualRequests,
  ConversionRequests,
  EncashRequests,
  Leave,
} from './leave';
import { Tabs } from './schedule';

const inbox = 'My Approvals',
  history = 'Approval History',
  monitor = 'Approval Monitoring',
  conversions = 'Leave Conversions',
  encashments = 'Leave Encashment',
  accruals = 'Leave Accrual';

export function Approvals({
  team = false,
  initialTab,
}: {
  team?: boolean;
  initialTab?: string;
}) {
  const can = useAccess();
  const admin = !team && can('leave.manage') && can('leave.approve');
  const items = [
    inbox,
    history,
    ...(admin ? [monitor] : []),
    conversions,
    encashments,
    accruals,
  ];
  const [tab, open] = useState(
    initialTab && items.includes(initialTab) ? initialTab : inbox,
  );
  return (
    <div className="space-y-4">
      <Tabs active={tab} onChange={open} items={items} />
      {tab === conversions ? (
        <ConversionRequests employees={[]} manage={false} mode="inbox" />
      ) : tab === encashments ? (
        <EncashRequests employees={[]} manage={false} mode="inbox" />
      ) : tab === accruals ? (
        <AccrualRequests />
      ) : (
        <Leave
          key={tab}
          mode={
            tab === monitor ? 'monitor' : tab === history ? 'history' : 'inbox'
          }
          initial={tab}
        />
      )}
    </div>
  );
}
