/**
 * API Helpers
 * All fetch calls go through here — never use fetch/axios directly in components.
 *
 * Vite proxy in dev routes:
 *   /api/auth/*  → Laravel :8000
 *   /api/*       → C# :5000
 *   /jsonapi/*   → Drupal :9000
 */

let _authContext = null;

/**
 * Call this from AuthContext to register itself so the 401 handler can clear auth.
 */
export function registerAuthContext(ctx) {
  _authContext = ctx;
}

async function apiFetch(url, { token, ...opts } = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...opts.headers,
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(url, { ...opts, headers });

  if (res.status === 401) {
    // Clear auth state and redirect to login
    if (_authContext) {
      _authContext.logout();
    }
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `HTTP ${res.status}`);
  }

  // Handle empty responses (204 No Content)
  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return res.json();
  }
  return null;
}

// ── Auth API (Laravel) ──────────────────────────────────────
export const authApi = (path, opts = {}) =>
  apiFetch(`/api/${path}`, opts);

// ── Commerce API (C# ASP.NET Core) ─────────────────────────
export const commerceApi = (path, opts = {}) =>
  apiFetch(`/api/${path}`, opts);

// ── CMS API (Drupal JSON:API) ───────────────────────────────
export const cmsApi = (path) =>
  fetch(`/jsonapi${path}`).then(r => r.json());

// ── Convenience wrappers ─────────────────────────────────────

export function apiGet(url, token) {
  return apiFetch(url, { method: 'GET', token });
}

export function apiPost(url, body, token) {
  return apiFetch(url, {
    method: 'POST',
    body: JSON.stringify(body),
    token,
  });
}

export function apiPatch(url, body, token) {
  return apiFetch(url, {
    method: 'PATCH',
    body: JSON.stringify(body),
    token,
  });
}

export function apiPut(url, body, token) {
  return apiFetch(url, {
    method: 'PUT',
    body: JSON.stringify(body),
    token,
  });
}

export function apiDelete(url, token) {
  return apiFetch(url, { method: 'DELETE', token });
}
