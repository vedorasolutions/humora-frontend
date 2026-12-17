import { queryOptions } from '@tanstack/react-query';
import { ApiError, apiRequest } from '@/lib/api-client';

interface Company {
  id: string;
  slug: string;
  name: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'PROVISIONING' | 'CLOSED';
  createdAt: string;
  adminEmail: string | null;
  adminName: string | null;
  adminMembershipStatus: 'INVITED' | 'ACTIVE' | 'SUSPENDED' | 'REVOKED' | null;
  pendingInvitationId: string | null;
  pendingInvitationExpiresAt: string | null;
}

export const companiesQuery = queryOptions({
  queryKey: ['platform-admin', 'companies'],
  queryFn: () => apiRequest<Company[]>('/platform-admin/companies'),
});

export function errorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : 'The request could not be completed. Try again.';
}
