import type {
  BackendAuthConfig,
  BackendColumnType,
  BackendEmailLog,
  BackendHandlerType,
  BackendHttpMethod,
  ProjectBackendState,
  TableAccessPolicy,
} from '../types/backend';
import type { WebAppBackendBlueprint } from '../types/webApp';
import { getWorkspaceSessionId } from './deployClient';

async function backendFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-VF-Session': getWorkspaceSessionId(),
      ...(init?.headers || {}),
    },
  });
  const data = (await res.json()) as T & { success?: boolean; error?: string };
  if (!res.ok || data?.success === false) {
    throw new Error(data?.error || `Backend operation failed (${res.status}).`);
  }
  return data;
}

export async function fetchBackendState(projectId: string): Promise<ProjectBackendState> {
  const res = await backendFetch<{ state: ProjectBackendState }>(
    `/api/backend/state?projectId=${encodeURIComponent(projectId)}`
  );
  return res.state;
}

export async function provisionBackendBlueprint(
  projectId: string,
  blueprint: WebAppBackendBlueprint
): Promise<ProjectBackendState> {
  const res = await backendFetch<{ state: ProjectBackendState }>('/api/backend/provision', {
    method: 'POST',
    body: JSON.stringify({ projectId, blueprint }),
  });
  return res.state;
}

export async function createBackendTable(
  projectId: string,
  payload: {
    name: string;
    description?: string;
    accessPolicy?: TableAccessPolicy;
    columns?: Array<{ name: string; type: BackendColumnType; required?: boolean; unique?: boolean }>;
  }
): Promise<ProjectBackendState> {
  const res = await backendFetch<{ state: ProjectBackendState }>('/api/backend/tables', {
    method: 'POST',
    body: JSON.stringify({ projectId, ...payload }),
  });
  return res.state;
}

export async function updateBackendTable(
  projectId: string,
  payload: {
    tableId: string;
    name?: string;
    accessPolicy?: TableAccessPolicy;
    addColumn?: { name: string; type: BackendColumnType; required?: boolean };
    updateColumn?: { columnId: string; name?: string; type?: BackendColumnType; required?: boolean };
    deleteColumnId?: string;
  }
): Promise<ProjectBackendState> {
  const res = await backendFetch<{ state: ProjectBackendState }>('/api/backend/tables', {
    method: 'PATCH',
    body: JSON.stringify({ projectId, ...payload }),
  });
  return res.state;
}

export async function deleteBackendTable(
  projectId: string,
  tableId: string
): Promise<ProjectBackendState> {
  const res = await backendFetch<{ state: ProjectBackendState }>('/api/backend/tables', {
    method: 'DELETE',
    body: JSON.stringify({ projectId, tableId }),
  });
  return res.state;
}

export async function insertBackendRecord(
  projectId: string,
  tableId: string,
  data: Record<string, unknown>
): Promise<ProjectBackendState> {
  const res = await backendFetch<{ state: ProjectBackendState }>('/api/backend/records', {
    method: 'POST',
    body: JSON.stringify({ projectId, tableId, data }),
  });
  return res.state;
}

export async function updateBackendRecord(
  projectId: string,
  tableId: string,
  recordId: string,
  data: Record<string, unknown>
): Promise<ProjectBackendState> {
  const res = await backendFetch<{ state: ProjectBackendState }>('/api/backend/records', {
    method: 'PUT',
    body: JSON.stringify({ projectId, tableId, recordId, data }),
  });
  return res.state;
}

export async function deleteBackendRecord(
  projectId: string,
  tableId: string,
  recordId: string
): Promise<ProjectBackendState> {
  const res = await backendFetch<{ state: ProjectBackendState }>('/api/backend/records', {
    method: 'DELETE',
    body: JSON.stringify({ projectId, tableId, recordId }),
  });
  return res.state;
}

export async function registerBackendUser(
  projectId: string,
  payload: { email: string; password: string; fullName?: string; role?: 'admin' | 'editor' | 'user' }
) {
  return await backendFetch<{ state: ProjectBackendState; user: any; token: string }>(
    '/api/backend/auth/register',
    {
      method: 'POST',
      body: JSON.stringify({ projectId, ...payload }),
    }
  );
}

export async function loginBackendUser(
  projectId: string,
  payload: { email: string; password: string }
) {
  return await backendFetch<{ state: ProjectBackendState; user: any; token: string }>(
    '/api/backend/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ projectId, ...payload }),
    }
  );
}

export async function manageBackendUser(
  projectId: string,
  payload: {
    userId: string;
    action: 'verify_email' | 'reset_password' | 'set_role' | 'toggle_status' | 'delete';
    role?: 'admin' | 'editor' | 'user';
    newPassword?: string;
  }
): Promise<ProjectBackendState> {
  const res = await backendFetch<{ state: ProjectBackendState }>('/api/backend/auth/users', {
    method: 'POST',
    body: JSON.stringify({ projectId, ...payload }),
  });
  return res.state;
}

export async function updateBackendAuthConfig(
  projectId: string,
  authConfig: Partial<BackendAuthConfig>
): Promise<ProjectBackendState> {
  const res = await backendFetch<{ state: ProjectBackendState }>('/api/backend/auth/config', {
    method: 'PATCH',
    body: JSON.stringify({ projectId, authConfig }),
  });
  return res.state;
}

export async function uploadBackendStorageFile(
  projectId: string,
  payload: {
    filename: string;
    mimeType?: string;
    base64Content: string;
    bucketName?: string;
    isPublic?: boolean;
  }
): Promise<ProjectBackendState> {
  const res = await backendFetch<{ state: ProjectBackendState }>('/api/backend/storage/upload', {
    method: 'POST',
    body: JSON.stringify({ projectId, ...payload }),
  });
  return res.state;
}

export async function manageBackendStorageFile(
  projectId: string,
  fileId: string,
  action: 'toggle_public' | 'delete'
): Promise<ProjectBackendState> {
  const res = await backendFetch<{ state: ProjectBackendState }>('/api/backend/storage/manage', {
    method: 'POST',
    body: JSON.stringify({ projectId, fileId, action }),
  });
  return res.state;
}

export async function upsertBackendEndpoint(
  projectId: string,
  payload: {
    id?: string;
    method: BackendHttpMethod;
    path: string;
    description: string;
    handlerType: BackendHandlerType;
    tableId?: string;
    requireAuth?: boolean;
    responseTemplateJson?: string;
  }
): Promise<ProjectBackendState> {
  const res = await backendFetch<{ state: ProjectBackendState }>('/api/backend/endpoints', {
    method: 'POST',
    body: JSON.stringify({ projectId, ...payload }),
  });
  return res.state;
}

export async function deleteBackendEndpoint(
  projectId: string,
  endpointId: string
): Promise<ProjectBackendState> {
  const res = await backendFetch<{ state: ProjectBackendState }>('/api/backend/endpoints', {
    method: 'DELETE',
    body: JSON.stringify({ projectId, endpointId }),
  });
  return res.state;
}

export async function sendBackendEmailLog(
  projectId: string,
  payload: { to: string; subject: string; bodyPreview: string; templateType?: BackendEmailLog['templateType'] }
): Promise<ProjectBackendState> {
  const res = await backendFetch<{ state: ProjectBackendState }>('/api/backend/email/send', {
    method: 'POST',
    body: JSON.stringify({ projectId, ...payload }),
  });
  return res.state;
}

export async function upsertBackendEnvVar(
  projectId: string,
  payload: { key: string; value?: string; scope?: 'server' | 'client_public'; deleteKey?: boolean }
): Promise<ProjectBackendState> {
  const res = await backendFetch<{ state: ProjectBackendState }>('/api/backend/env', {
    method: 'POST',
    body: JSON.stringify({ projectId, ...payload }),
  });
  return res.state;
}

export async function testBackendEndpoint(
  projectId: string,
  method: BackendHttpMethod,
  endpointPath: string,
  body?: Record<string, unknown>,
  bearerToken?: string
): Promise<{ status: number; data: unknown; durationMs: number }> {
  const started = performance.now();
  const cleanPath = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-VF-Session': getWorkspaceSessionId(),
  };
  if (bearerToken) headers.Authorization = `Bearer ${bearerToken}`;
  const res = await fetch(`/api/backend/invoke/${encodeURIComponent(projectId)}${cleanPath}`, {
    method,
    headers,
    body: method === 'GET' || method === 'DELETE' ? undefined : JSON.stringify(body || {}),
  });
  const data = await res.json();
  return { status: res.status, data, durationMs: Math.round(performance.now() - started) };
}
