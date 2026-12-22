import { ApiError, apiRequest } from '@/lib/api-client';

export interface LiveResponse {
  status: 'ok';
}

export interface ReadinessResponse {
  status: 'ok' | 'unavailable';
  dependencies: {
    postgres: 'up' | 'down';
    redis: 'up' | 'down' | 'disabled';
  };
}

export function getLiveness(): Promise<LiveResponse> {
  return apiRequest<LiveResponse>('/health/live');
}

export async function getReadiness(): Promise<ReadinessResponse> {
  try {
    return await apiRequest<ReadinessResponse>('/health/ready');
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 503 &&
      isReadinessResponse(error.payload)
    ) {
      return error.payload;
    }
    throw error;
  }
}

function isReadinessResponse(value: unknown): value is ReadinessResponse {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('dependencies' in value)
  ) {
    return false;
  }

  const dependencies = value.dependencies;
  return (
    'status' in value &&
    (value.status === 'ok' || value.status === 'unavailable') &&
    typeof dependencies === 'object' &&
    dependencies !== null &&
    'postgres' in dependencies &&
    'redis' in dependencies &&
    (dependencies.postgres === 'up' || dependencies.postgres === 'down') &&
    (dependencies.redis === 'up' ||
      dependencies.redis === 'down' ||
      dependencies.redis === 'disabled')
  );
}
