import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Editor,
  Loading,
  useOrganizationChange,
  useOrganizationData,
  value,
  workModes,
} from './shared';

interface Company {
  name: string;
  slug: string;
  profile: null | {
    legalName: string | null;
    contactEmail: string | null;
    contactNumber: string | null;
    address: string | null;
    website: string | null;
    locale: string;
    timeZone: string;
  };
}
const path = '/organization/profile';
export function CompanyProfile() {
  const [editing, setEditing] = useState(false);
  const query = useOrganizationData<Company>(path);
  const change = useOrganizationChange();
  if (!query.data || query.error)
    return <Loading error={query.error} retry={query.refetch} />;
  const { name, slug, profile: p } = query.data;
  const timezone = p?.timeZone ?? 'UTC';
  const locale = p?.locale ?? 'en';
  function save(form: FormData) {
    const body = {
      name: value(form, 'name'),
      legalName: value(form, 'legalName') || null,
      contactEmail: value(form, 'contactEmail') || null,
      contactNumber: value(form, 'contactNumber') || null,
      website: value(form, 'website') || null,
      address: value(form, 'address') || null,
      timeZone: value(form, 'timeZone'),
      locale: value(form, 'locale'),
    };
    change.mutate(
      { method: 'PUT', path, body },
      { onSuccess: () => setEditing(false) },
    );
  }
  return (
    <section className="panel">
      <div className="flex items-center justify-between gap-3">
        <h2>Company Profile</h2>
        <Button
          onClick={() => {
            change.reset();
            setEditing(true);
          }}
        >
          Edit profile
        </Button>
      </div>
      <dl className="mt-4 grid gap-5 border-y border-border py-5 text-sm sm:grid-cols-2 xl:grid-cols-3">
        {[
          ['Company name', name],
          ['Company code (slug)', slug],
          ['Legal name', p?.legalName],
          ['Contact email', p?.contactEmail],
          ['Contact number', p?.contactNumber],
          ['Website', p?.website],
          ['Timezone', timezone],
          ['Locale', locale],
          ['Address', p?.address],
        ].map(([term, info]) => (
          <div key={term}>
            <dt className="mb-1 text-xs text-muted">{term}</dt>
            <dd className="whitespace-pre-line">{info || '—'}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm text-muted">
        Work modes{' '}
        <span className="ml-2 text-foreground">{workModes.join(' · ')}</span>
      </p>
      {editing && (
        <Editor
          title="Edit company profile"
          onClose={() => setEditing(false)}
          onSave={save}
          pending={change.isPending}
          error={change.error}
        >
          <label>
            Company name
            <input
              className="field"
              name="name"
              required
              maxLength={160}
              defaultValue={name}
            />
          </label>
          <label>
            Legal name
            <input
              className="field"
              name="legalName"
              maxLength={200}
              defaultValue={p?.legalName ?? ''}
            />
          </label>
          <label>
            Contact email
            <input
              type="email"
              className="field"
              name="contactEmail"
              maxLength={320}
              defaultValue={p?.contactEmail ?? ''}
            />
          </label>
          <label>
            Contact number
            <input
              type="tel"
              className="field"
              name="contactNumber"
              maxLength={32}
              defaultValue={p?.contactNumber ?? ''}
            />
          </label>
          <label className="sm:col-span-2">
            Website
            <input
              type="url"
              placeholder="https://example.com"
              className="field"
              name="website"
              maxLength={300}
              defaultValue={p?.website ?? ''}
            />
          </label>
          <label>
            Timezone
            <input
              className="field"
              name="timeZone"
              list="zones"
              required
              defaultValue={timezone}
            />
            <datalist id="zones">
              {['UTC', ...Intl.supportedValuesOf('timeZone')].map((zone) => (
                <option key={zone} value={zone} />
              ))}
            </datalist>
          </label>
          <label>
            Locale
            <input
              className="field"
              name="locale"
              placeholder="en-IN"
              maxLength={16}
              required
              defaultValue={locale}
            />
          </label>
          <label className="sm:col-span-2">
            Address
            <textarea
              className="field"
              name="address"
              maxLength={500}
              defaultValue={p?.address ?? ''}
            />
          </label>
        </Editor>
      )}
    </section>
  );
}
