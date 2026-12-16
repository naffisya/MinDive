const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api').replace(/\/$/, '');
const REQUEST_BASE_URL = '/api-proxy';
const SESSION_KEY = 'mindive.auth.session';

export type ApiError = {
  error?: { code?: string; message?: string; details?: unknown };
};

export type ApiSession = {
  access_token: string;
  refresh_token: string;
  user: {
    id: string;
    display_name: string;
    email: string;
    role: string;
    avatar_character?: string;
    onboarding_completed: boolean;
  };
};

type RefreshedTokens = Pick<ApiSession, 'access_token' | 'refresh_token'>;

export function readApiSession(): ApiSession | null {
  if (typeof window === 'undefined') return null;
  const stored = window.sessionStorage.getItem(SESSION_KEY);
  if (!stored) return null;

  try {
    return JSON.parse(stored) as ApiSession;
  } catch {
    window.sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function saveApiSession(session: ApiSession) {
  window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearApiSession() {
  if (typeof window !== 'undefined') window.sessionStorage.removeItem(SESSION_KEY);
}

let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const session = readApiSession();
  if (!session?.refresh_token) return null;

  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refresh_token }),
      cache: 'no-store',
    })
      .then(async (response) => {
        if (!response.ok) {
          clearApiSession();
          return null;
        }

        const tokens = (await response.json()) as RefreshedTokens;
        saveApiSession({ ...session, ...tokens });
        return tokens.access_token;
      })
      .catch(() => {
        clearApiSession();
        return null;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }

  return refreshInFlight;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const token = accessToken ?? readApiSession()?.access_token;
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${REQUEST_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
      ...options,
      headers,
      cache: 'no-store',
    });
  } catch {
    throw new Error(`Tidak dapat menghubungi API (${API_BASE_URL}). Pastikan backend sedang berjalan.`);
  }

  if (response.status === 401 && token && !path.includes('/auth/refresh')) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) {
      headers.set('Authorization', `Bearer ${refreshedToken}`);
      try {
        response = await fetch(`${REQUEST_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
          ...options,
          headers,
          cache: 'no-store',
        });
      } catch {
        throw new Error(`Tidak dapat menghubungi API (${API_BASE_URL}). Pastikan backend sedang berjalan.`);
      }
    }
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as ApiError | null;
    const message = payload?.error?.message || `Permintaan API gagal (${response.status}).`;
    if (response.status === 401) clearApiSession();
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const apiBaseUrl = API_BASE_URL;
