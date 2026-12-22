'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ChevronRight,
  CreditCard,
  KeyRound,
  MapPin,
  ShieldCheck,
  UserRound,
  FileText,
  Info,
  Mail,
  Smartphone,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/api-client';
import { companiesQuery, errorMessage } from './companies-api';

const fieldClass =
  'block h-11 w-full rounded-lg border border-border bg-surface-raised/60 px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted/70 hover:border-muted/60 focus:border-accent focus:ring-2 focus:ring-accent/15';
const initial = {
  companyName: '',
  adminName: '',
  companyType: '',
  industryType: '',
  registrationNumber: '',
  incorporationDate: '',
  website: '',
  companyEmail: '',
  companyMobile: '',
  adminMobile: '',
  addressLine1: '',
  addressLine2: '',
  addressLine3: '',
  country: 'India',
  state: '',
  city: '',
  pincode: '',
  gstin: '',
  pan: '',
  msme: '',
  pin: '',
  tan: '',
  adminEmail: '',
};
type Field = keyof typeof initial;
type FieldConfig = {
  key: Field;
  label: string;
  type?: string;
  optional?: boolean;
  options?: string[];
  max?: number;
};
const pages: FieldConfig[][] = [
  [
    { key: 'companyName', label: 'Company name', max: 160 },
    { key: 'adminName', label: 'Owner name', max: 120 },
    {
      key: 'companyType',
      label: 'Company type',
      options: [
        'Private Limited',
        'Public Limited',
        'LLP',
        'Partnership',
        'Sole Proprietorship',
        'One Person Company',
        'Trust / NGO',
        'Other',
      ],
    },
    {
      key: 'industryType',
      label: 'Industry type',
      options: [
        'IT / Software',
        'Manufacturing',
        'Retail',
        'Healthcare',
        'Education',
        'Finance',
        'Construction',
        'Hospitality',
        'Logistics',
        'Professional Services',
        'Other',
      ],
    },
    {
      key: 'registrationNumber',
      label: 'Company registration number',
      optional: true,
    },
    { key: 'incorporationDate', label: 'Date of incorporation', type: 'date' },
    { key: 'website', label: 'Company website URL', type: 'url', max: 300 },
    { key: 'companyEmail', label: 'Company email', type: 'email' },
    {
      key: 'companyMobile',
      label: 'Company contact number',
      type: 'tel',
      max: 22,
    },
    { key: 'adminMobile', label: 'Owner contact number', type: 'tel', max: 22 },
  ],
  [
    { key: 'addressLine1', label: 'Address line 1' },
    { key: 'addressLine2', label: 'Address line 2', optional: true },
    { key: 'addressLine3', label: 'Address line 3', optional: true },
    { key: 'country', label: 'Country' },
    { key: 'state', label: 'State' },
    { key: 'city', label: 'City' },
    { key: 'pincode', label: 'Pincode' },
  ],
  [
    { key: 'gstin', label: 'GSTIN' },
    { key: 'pan', label: 'PAN' },
    { key: 'msme', label: 'MSME registration (if applicable)', optional: true },
    { key: 'pin', label: 'PIN' },
    { key: 'tan', label: 'TAN' },
  ],
  [
    { key: 'adminName', label: 'Owner name', max: 120 },
    { key: 'adminMobile', label: 'Owner mobile number', type: 'tel', max: 22 },
    { key: 'adminEmail', label: 'Owner email ID', type: 'email' },
  ],
];
const fieldGroups: { title: string; fields: Field[] }[][] = [
  [
    {
      title: 'Business profile',
      fields: [
        'companyName',
        'companyType',
        'industryType',
        'registrationNumber',
        'incorporationDate',
      ],
    },
    {
      title: 'Company contact',
      fields: ['website', 'companyEmail', 'companyMobile'],
    },
    { title: 'Owner information', fields: ['adminName', 'adminMobile'] },
  ],
  [
    {
      title: 'Street address',
      fields: ['addressLine1', 'addressLine2', 'addressLine3'],
    },
    { title: 'Location', fields: ['city', 'state', 'country', 'pincode'] },
  ],
  [
    { title: 'Tax identifiers', fields: ['gstin', 'pan', 'tan', 'pin'] },
    { title: 'Business registration', fields: ['msme'] },
  ],
  [
    {
      title: 'Administrator contact',
      fields: ['adminName', 'adminMobile', 'adminEmail'],
    },
  ],
];
const fullWidthFields: Field[] = [
  'companyName',
  'website',
  'addressLine1',
  'addressLine2',
  'addressLine3',
  'msme',
  'adminEmail',
];
const titles = [
  'Company details',
  'Company address',
  'Tax and registration details',
  'Admin account',
  'Verify username',
  'Create password',
  'Choose a plan',
];

const stepIcons = [
  Building2,
  MapPin,
  FileText,
  UserRound,
  ShieldCheck,
  KeyRound,
  CreditCard,
];
const descriptions = [
  'Enter the legal name, business profile and contact information.',
  'Provide the registered business address.',
  'Add the statutory identifiers for your company.',
  'Confirm the details of the primary administrator.',
  'Choose how to verify the administrator’s contact details.',
  'Set a secure password for the administrator account.',
  'Select the subscription for your new company.',
];
const placeholders: Partial<Record<Field, string>> = {
  companyName: 'e.g. Acme Technologies Pvt. Ltd.',
  adminName: 'Full name',
  registrationNumber: 'Registration number',
  website: 'https://example.com',
  companyEmail: 'contact@example.com',
  adminEmail: 'owner@example.com',
  companyMobile: '+91 98765 43210',
  adminMobile: '+91 98765 43210',
  addressLine1: 'Building, street or locality',
  addressLine2: 'Apartment, floor or suite',
  addressLine3: 'Additional address details',
  pincode: 'Postal code',
  city: 'City or town',
  state: 'State or union territory',
  gstin: '15-character GSTIN',
  pan: '10-character PAN',
  tan: '10-character TAN',
  pin: 'Enter PIN',
  msme: 'MSME registration number',
};

export function CreateCompanyPage() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [step, setStep] = useState(0);
  const [channel, setChannel] = useState<'email' | 'mobile'>('email');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [plan, setPlan] = useState('FREE');
  const [error, setError] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const createCompany = useMutation({
    mutationFn: () =>
      apiRequest('/platform-admin/companies', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          verificationChannel: channel,
          otp,
          password,
          plan,
        }),
      }),
    onSuccess: async () => {
      toast.success('Company and admin account created.');
      await queryClient.invalidateQueries({
        queryKey: companiesQuery.queryKey,
      });
      router.push('/platform/companies');
    },
    onError: (err) => setError(errorMessage(err)),
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (step === 4 && otp !== '123456') {
      setError('Enter the correct verification code.');
      return;
    }
    if (step === 5 && password !== confirm) {
      setError('Passwords must match.');
      return;
    }
    if (step === 6) {
      if (plan !== 'FREE') {
        setError('Payment gateway setup is pending for this plan.');
        return;
      }
      createCompany.mutate();
      return;
    }
    setStep(step + 1);
  }
  return (
    <main className="mx-auto max-w-6xl space-y-6 pb-8">
      <header className="space-y-3">
        <Link
          href="/platform/companies"
          className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-accent"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Companies
        </Link>
        <div className="flex items-center gap-4">
          <div className="grid size-12 shrink-0 place-items-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
            <Building2 className="size-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Create company
            </h1>
            <p className="mt-1 text-sm text-muted">
              Set up a company workspace and its administrator account.
            </p>
          </div>
        </div>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="rounded-2xl border border-border bg-surface p-4 lg:sticky lg:top-4">
          <div className="flex items-center justify-between gap-3 text-sm font-medium">
            <span>Setup progress</span>
            <span className="text-accent">
              {step + 1} of {titles.length}
            </span>
          </div>
          <div
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-raised"
            role="progressbar"
            aria-label="Setup progress"
            aria-valuemin={1}
            aria-valuemax={titles.length}
            aria-valuenow={step + 1}
          >
            <div
              className="h-full rounded-full bg-accent transition-all duration-300"
              style={{ width: `${((step + 1) / titles.length) * 100}%` }}
            />
          </div>
          <ol className="mt-5 hidden space-y-1 lg:block">
            {titles.map((title, index) => {
              const Icon = stepIcons[index];
              return (
                <li
                  key={title}
                  aria-current={step === index ? 'step' : undefined}
                  className={`flex items-center gap-3 rounded-xl px-2.5 py-3 text-sm ${step === index ? 'bg-accent/10 font-semibold text-accent' : 'text-muted'}`}
                >
                  <span
                    className={`grid size-9 shrink-0 place-items-center rounded-lg border ${index <= step ? 'border-accent/20 bg-accent/10 text-accent' : 'border-border bg-surface-raised'}`}
                  >
                    {index < step ? (
                      <Check className="size-4" aria-hidden="true" />
                    ) : (
                      <Icon className="size-4" aria-hidden="true" />
                    )}
                  </span>
                  <span className="flex-1">{title}</span>
                  {step === index && (
                    <ChevronRight
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-sm font-medium lg:hidden">{titles[step]}</p>
        </aside>
        <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          <div className="border-b border-border px-5 py-5 sm:px-8 sm:py-7">
            <h2 className="text-xl font-semibold tracking-tight">
              {titles[step]}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              {descriptions[step]}
            </p>
          </div>
          <form key={step} onSubmit={submit} className="space-y-6 p-5 sm:p-8">
            {fieldGroups[step]?.map((group) => (
              <fieldset
                key={group.title}
                className="min-w-0 rounded-xl border border-border px-4 pb-5 sm:px-5"
              >
                <legend className="px-2 text-sm font-semibold text-foreground">
                  {group.title}
                </legend>
                <div className="mt-2 grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2">
                  {group.fields.map((field) => {
                    const { key, label, type, optional, options, max } = pages[
                      step
                    ].find((config) => config.key === field)!;
                    return (
                      <label
                        key={key}
                        className={`block min-w-0 space-y-2 text-sm font-medium ${fullWidthFields.includes(key) ? 'md:col-span-2' : ''}`}
                      >
                        <span className="block">
                          {label}
                          {optional && (
                            <span className="ml-2 text-xs font-normal text-muted">
                              Optional
                            </span>
                          )}
                          {!optional && (
                            <span
                              className="ml-1 text-accent"
                              aria-hidden="true"
                            >
                              *
                            </span>
                          )}
                        </span>
                        {options ? (
                          <select
                            className={fieldClass}
                            required
                            value={form[key]}
                            onChange={(e) =>
                              setForm({ ...form, [key]: e.target.value })
                            }
                          >
                            <option value="">
                              Select {label.toLowerCase()}
                            </option>
                            {options.map((option) => (
                              <option key={option}>{option}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            className={fieldClass}
                            type={type ?? 'text'}
                            placeholder={placeholders[key]}
                            required={!optional}
                            maxLength={max ?? 160}
                            minLength={
                              key === 'companyName' || key === 'adminName'
                                ? 2
                                : undefined
                            }
                            pattern={
                              type === 'tel'
                                ? '[+0-9 \\(\\)\\-]{7,22}'
                                : undefined
                            }
                            value={form[key]}
                            onChange={(e) =>
                              setForm({ ...form, [key]: e.target.value })
                            }
                          />
                        )}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
            {step === 4 && (
              <div className="space-y-5 max-w-lg">
                <fieldset className="space-y-3">
                  <legend className="mb-3 text-sm font-semibold">
                    Verification method
                  </legend>
                  {(['email', 'mobile'] as const).map((method) => {
                    const Icon = method === 'email' ? Mail : Smartphone;
                    return (
                      <label
                        key={method}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors ${channel === method ? 'border-accent bg-accent/5' : 'border-border bg-surface-raised/40 hover:border-accent/50'}`}
                      >
                        <Icon
                          className="size-5 shrink-0 text-accent"
                          aria-hidden="true"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold">
                            {method === 'email'
                              ? 'Email address'
                              : 'Mobile number'}
                          </span>
                          <span className="mt-1 block break-all text-sm text-muted">
                            {method === 'email'
                              ? form.adminEmail
                              : form.adminMobile}
                          </span>
                        </span>
                        <input
                          type="radio"
                          name="verificationChannel"
                          checked={channel === method}
                          onChange={() => {
                            setChannel(method);
                            setOtp('');
                            setError('');
                          }}
                        />
                      </label>
                    );
                  })}
                </fieldset>
                <p className="flex items-center gap-2 rounded-lg border border-accent/20 bg-accent/5 p-3 text-sm text-muted">
                  <Info
                    className="size-4 shrink-0 text-accent"
                    aria-hidden="true"
                  />{' '}
                  Temporary verification code: 123456
                </p>
                <label className="block space-y-2 text-sm font-medium">
                  One-time code
                  <input
                    className={
                      fieldClass +
                      ' max-w-60 text-center font-mono text-xl tracking-[0.35em]'
                    }
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    placeholder="000000"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                  />
                </label>
              </div>
            )}
            {step === 5 && (
              <div className="space-y-5 max-w-lg">
                <label className="block space-y-2 text-sm font-medium">
                  Create password
                  <input
                    className={fieldClass}
                    type={showPasswords ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </label>
                <label className="block space-y-2 text-sm font-medium">
                  Confirm password
                  <input
                    className={fieldClass}
                    type={showPasswords ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </label>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setShowPasswords(!showPasswords)}
                    aria-pressed={showPasswords}
                    className="inline-flex items-center gap-2 text-sm font-medium text-accent"
                  >
                    {showPasswords ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                    {showPasswords ? 'Hide passwords' : 'Show passwords'}
                  </button>
                </div>
                <div className="space-y-2 rounded-xl border border-border bg-surface-raised/40 p-4 text-sm text-muted">
                  <p className="font-medium text-foreground">
                    Password requirements
                  </p>
                  <p className="flex items-center gap-2">
                    <Check
                      className={`size-4 ${password.length >= 8 ? 'text-accent' : 'text-muted/50'}`}
                    />{' '}
                    At least 8 characters
                  </p>
                  <p className="flex items-center gap-2">
                    <Check
                      className={`size-4 ${confirm && password === confirm ? 'text-accent' : 'text-muted/50'}`}
                    />{' '}
                    Both passwords match
                  </p>
                </div>
              </div>
            )}
            {step === 6 && (
              <fieldset className="grid gap-3">
                <legend className="sr-only">Subscription plan</legend>
                {['FREE', 'STANDARD', 'PREMIUM'].map((option) => (
                  <label
                    key={option}
                    className={`flex cursor-pointer items-center gap-4 rounded-xl border p-5 transition-colors hover:border-accent/60 ${plan === option ? 'border-accent bg-accent/5 ring-1 ring-accent' : 'border-border bg-background/40'}`}
                  >
                    <input
                      type="radio"
                      name="plan"
                      checked={plan === option}
                      onChange={() => {
                        setPlan(option);
                        setError('');
                      }}
                    />
                    <span className="flex-1">
                      <span className="block text-base font-semibold">
                        {option[0] + option.slice(1).toLowerCase()}
                      </span>
                      <span className="block text-sm text-muted">
                        {option === 'FREE'
                          ? 'Get started for free'
                          : 'Payment setup pending'}
                      </span>
                    </span>
                    <CreditCard
                      className="size-5 shrink-0 text-muted"
                      aria-hidden="true"
                    />
                  </label>
                ))}
              </fieldset>
            )}
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              >
                {error}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
              <Link
                href="/platform/companies"
                className="rounded-md px-2 py-2 text-sm font-medium text-muted hover:text-foreground"
              >
                Cancel
              </Link>
              <div className="flex flex-wrap items-center gap-2">
                {step > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={createCompany.isPending}
                    onClick={() => {
                      setStep(step - 1);
                      setError('');
                    }}
                  >
                    <ArrowLeft className="size-4" aria-hidden="true" /> Back
                  </Button>
                )}
                <Button disabled={createCompany.isPending} type="submit">
                  {createCompany.isPending
                    ? 'Creating…'
                    : step === 4
                      ? 'Verify OTP'
                      : step === 6
                        ? plan === 'FREE'
                          ? 'Create company'
                          : 'Proceed to payment'
                        : 'Continue'}
                  {step < 6 && (
                    <ArrowRight className="size-4" aria-hidden="true" />
                  )}
                </Button>
              </div>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
