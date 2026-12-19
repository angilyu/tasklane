export interface SessionUser {
  gid: string;
  name: string;
  email: string;
  role: 'owner' | 'member';
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(data.error ?? `Request failed (${res.status})`, res.status);
  return data;
}

export const api = {
  session: () => request<{ user: SessionUser | null; setupRequired: boolean; workspaceName: string }>('GET', '/api/session'),
  login: (email: string, password: string) => request<{ user: SessionUser }>('POST', '/api/login', { email, password }),
  signup: (input: { name: string; email: string; password: string; invite?: string }) =>
    request<{ user: SessionUser }>('POST', '/api/signup', input),
  logout: () => request<{ ok: true }>('POST', '/api/logout', {}),
  invite: (email: string) => request<{ url: string; expiresAt: string }>('POST', '/api/invites', { email }),
  checkInvite: (token: string) => request<{ valid: boolean; email: string | null }>('GET', `/api/invites/${encodeURIComponent(token)}`),
};
