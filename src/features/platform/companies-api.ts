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
  staleTime: 30_000,
  gcTime: 5 * 60_000,
});

export function errorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : 'The request could not be completed. Try again.';
}

export interface PlatformDashboard {
  employeeCounts: { companyId: string; count: number }[];
  activeUsers: number;
  activity: {
    id: string;
    action: string;
    companyId: string | null;
    createdAt: string;
    status?: string;
  }[];
}

export const dashboardQuery = queryOptions({
  queryKey: ['platform-admin', 'dashboard'],
  queryFn: () =>
    apiRequest<PlatformDashboard>('/platform-admin/companies/dashboard'),
  staleTime: 30_000,
  gcTime: 5 * 60_000,
});

interface PlatformHealth {
  status: 'ok' | 'unavailable';
  dependencies: { postgres: 'up' | 'down'; redis: 'up' | 'down' };
}

export const healthQuery = queryOptions({
  queryKey: ['platform-admin', 'health'],
  queryFn: async () => {
    try {
      return await apiRequest<PlatformHealth>('/health/ready');
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 503 &&
        error.payload &&
        typeof error.payload === 'object' &&
        'dependencies' in error.payload
      ) {
        return error.payload as PlatformHealth;
      }
      throw error;
    }
  },
  refetchInterval: 30000,
  retry: false,
});
