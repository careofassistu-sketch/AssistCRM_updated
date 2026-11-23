// src/lib/api.js
// Thin wrapper around fetch() for talking to the PHP backend in
// ../../app-api/. All endpoints return { success: true/false, ...}.
// credentials: 'include' is required so the PHP session cookie
// (marketplace_session) is sent/stored — that's how login state
// persists between requests, no token juggling needed.
//
// API_BASE is resolved at runtime, NOT hardcoded to the domain root.
// That hardcoding (`/app-api`) was wrong for any deployment under a
// subfolder (e.g. https://yourdomain.com/assistcrm/...), because the
// backend actually lives at /assistcrm/app-api, not /app-api.
//
// Resolution order:
//   1. A <meta name="api-base" content="..."> tag in index.html, if
//      present. This lets you fix the path on the live server by
//      editing one line of index.html, with no rebuild needed.
//   2. Otherwise, assume the standard layout this project ships with:
//      app-api/ as a SIBLING folder one level above wherever this
//      app's index.html is deployed (e.g. .../assistcrm/app-api and
//      .../assistcrm/app). Resolved relative to the page URL, so it
//      keeps working under any subfolder depth.
function resolveApiBase() {
  const meta = document.querySelector('meta[name="api-base"]');
  if (meta && meta.content) return meta.content.replace(/\/$/, '');
  return new URL('../app-api', document.baseURI).pathname.replace(/\/$/, '');
}

const API_BASE = resolveApiBase();

async function apiCall(endpoint, options = {}) {
  const res = await fetch(`${API_BASE}/${endpoint}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({ success: false, error: 'Unexpected server response.' }));
  return data;
}

export const api = {
  signup: (name, email) =>
    apiCall('signup.php', { method: 'POST', body: JSON.stringify({ name, email }) }),

  requestLoginOtp: (email) =>
    apiCall('request_login_otp.php', { method: 'POST', body: JSON.stringify({ email }) }),

  verifyOtp: (email, code, purpose) =>
    apiCall('verify_otp.php', { method: 'POST', body: JSON.stringify({ email, code, purpose }) }),

  logout: () => apiCall('logout.php', { method: 'POST' }),

  search: (params) => {
    const qs = new URLSearchParams(params).toString();
    return apiCall(`search.php?${qs}`);
  },

  packageDetail: (packageId, startDate, templateId) => {
    const qs = new URLSearchParams({ package_id: packageId, start_date: startDate, ...(templateId ? { template_id: templateId } : {}) }).toString();
    return apiCall(`package_detail.php?${qs}`);
  },

  bookRequest: (payload) =>
    apiCall('book_request.php', { method: 'POST', body: JSON.stringify(payload) }),

  myRequests: () => apiCall('my_requests.php'),
};
