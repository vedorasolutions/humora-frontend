'use client';

import { useContext, useEffect, useState } from 'react';
import { ContactRound } from 'lucide-react';
import { WorkspaceContext } from '../workspace/navigation';
import { binary } from './shared';

export function EmployeeIdPreview({
  employeeId,
  hasPhoto,
  photo,
  name,
  code,
  designation,
}: {
  employeeId?: string;
  hasPhoto?: boolean;
  photo?: File;
  name: string;
  code: string;
  designation: string;
}) {
  const { companyName } = useContext(WorkspaceContext);
  const [image, setImage] = useState<{
    source: File | string;
    url: string;
  }>();
  const source = photo ?? (hasPhoto && employeeId ? employeeId : undefined);
  useEffect(() => {
    if (!source) return;
    let cancelled = false;
    let url = '';
    const imageData =
      typeof source === 'string'
        ? binary('/employees/' + source + '/photo')
        : Promise.resolve(source);
    void imageData
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setImage({ source, url });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [source]);
  const imageUrl = image?.source === source ? image?.url : undefined;
  const displayName = name.trim() || 'Employee Name';
  const nameParts = displayName.split(/\s+/);
  const initials = [nameParts[0], nameParts.length > 1 ? nameParts.at(-1) : '']
    .map((part) => Array.from(part ?? '')[0] ?? '')
    .join('')
    .toLocaleUpperCase();

  return (
    <aside className="panel min-w-0 xl:sticky xl:top-40">
      <h2 className="mb-4 flex items-center gap-2 text-base font-semibold">
        <ContactRound size={20} className="text-accent" />
        Employee ID Card Preview
      </h2>
      <div className="mx-auto max-w-72 overflow-hidden rounded-2xl border border-border bg-surface-raised text-center shadow-lg">
        <div className="bg-accent/15 px-4 py-5">
          <span className="mx-auto mb-2 block h-1.5 w-10 rounded-full bg-accent/50" />
          <p className="break-words text-lg font-bold text-accent">
            {companyName || 'HUMORA'}
          </p>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">
            Employee ID
          </p>
        </div>
        <div className="space-y-2 px-4 py-5">
          <div
            role="img"
            aria-label={
              imageUrl ? displayName + ' photo' : displayName + ' avatar'
            }
            className="mx-auto grid size-28 place-items-center overflow-hidden rounded-full border-2 border-accent/35 bg-linear-to-br from-accent/30 via-secondary/20 to-accent/10 bg-cover bg-center text-4xl font-semibold tracking-tight text-accent ring-4 ring-accent/10"
            style={
              imageUrl
                ? { backgroundImage: 'url("' + imageUrl + '")' }
                : undefined
            }
          >
            {!imageUrl && initials}
          </div>
          <p className="break-words pt-2 text-lg font-semibold">
            {displayName}
          </p>
          <p className="break-words text-sm text-muted">
            {designation || 'Designation'}
          </p>
          <p className="rounded-lg bg-accent/10 px-2 py-2 text-sm font-semibold text-accent">
            Employee ID · {code || 'Auto-generated on save'}
          </p>
        </div>
        <div className="bg-accent/15 px-3 py-2 text-xs font-semibold text-accent">
          PREVIEW
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted">
        {employeeId
          ? 'Updates as you edit employee details.'
          : 'Final employee code is assigned on save.'}
      </p>
    </aside>
  );
}
