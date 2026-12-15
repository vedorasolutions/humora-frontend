import { apiRequest } from '@/lib/api-client';

export interface AuthSession {
  session: {
    id: string;
    scope: 'TENANT' | 'PLATFORM' | 'TENANT_SELECTION';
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

export interface TenantSelectionOption {
  id: string;
  slug: string;
  name: string;
}

export async function getSession(): Promise<AuthSession | null> {
  return apiRequest<AuthSession | null>('/auth/get-session');
}

export async function requestEmailOtp(
  email: string,
  tenantSlug?: string,
  invitationToken?: string,
): Promise<void> {
  const headers: Record<string, string> = {};
  if (tenantSlug) {
    headers['x-humora-tenant'] = tenantSlug;
  }
  if (invitationToken) {
    headers['x-humora-invitation'] = invitationToken;
  }
  await apiRequest('/auth/email-otp/send-verification-otp', {
    method: 'POST',
    headers,
    body: JSON.stringify({ email, type: 'sign-in' }),
  });
}

export async function signInWithEmailOtp(
  email: string,
  otp: string,
  tenantSlug?: string,
  invitationToken?: string,
): Promise<void> {
  const body: Record<string, string> = { email, otp };
  if (tenantSlug) {
    body.tenantSlug = tenantSlug;
  }
  if (invitationToken) {
    body.invitationToken = invitationToken;
  }
  await apiRequest('/auth/sign-in/email-otp', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function getTenantSelectionOptions(): Promise<
  TenantSelectionOption[]
> {
  return apiRequest<TenantSelectionOption[]>('/auth/tenant-selection/options');
}

export async function selectTenantForSession(tenantId: string): Promise<void> {
  await apiRequest('/auth/tenant-selection', {
    method: 'POST',
    body: JSON.stringify({ tenantId }),
  });
}

export async function signOut(): Promise<void> {
  await apiRequest('/auth/sign-out', { method: 'POST' });
}
