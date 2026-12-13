import { apiRequest } from '@/lib/api-client';

export interface AuthSession {
  session: {
    id: string;
    scope: 'TENANT' | 'PLATFORM';
    tenantId: string | null;
    membershipId: string | null;
    expiresAt: string;
    absoluteExpiresAt: string;
  };
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export async function getSession(): Promise<AuthSession | null> {
  return apiRequest<AuthSession | null>('/auth/get-session');
}

export async function requestEmailOtp(
  email: string,
  tenantSlug: string,
  invitationToken?: string,
): Promise<void> {
  await apiRequest('/auth/email-otp/send-verification-otp', {
    method: 'POST',
    headers: {
      'x-humora-tenant': tenantSlug,
      ...(invitationToken ? { 'x-humora-invitation': invitationToken } : {}),
    },
    body: JSON.stringify({ email, type: 'sign-in' }),
  });
}

export async function requestPlatformEmailOtp(email: string): Promise<void> {
  await apiRequest('/auth/email-otp/send-verification-otp', {
    method: 'POST',
    headers: { 'x-humora-auth-scope': 'platform' },
    body: JSON.stringify({ email, type: 'sign-in' }),
  });
}

export async function signInWithEmailOtp(
  email: string,
  otp: string,
  tenantSlug: string,
  invitationToken?: string,
): Promise<void> {
  await apiRequest('/auth/sign-in/email-otp', {
    method: 'POST',
    body: JSON.stringify({
      email,
      otp,
      tenantSlug,
      ...(invitationToken ? { invitationToken } : {}),
    }),
  });
}

export async function signInWithPlatformEmailOtp(
  email: string,
  otp: string,
): Promise<void> {
  await apiRequest('/auth/sign-in/email-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp, authScope: 'platform' }),
  });
}

export async function signOut(): Promise<void> {
  await apiRequest('/auth/sign-out', { method: 'POST' });
}
