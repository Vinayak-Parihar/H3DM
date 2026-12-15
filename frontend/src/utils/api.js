// Backend wraps everything as { statusCode, data, message, success }
export const getErrorMessage = (err, fallback = 'Something went wrong') =>
  err.response?.data?.message || fallback;

export const homePathForRole = (role) => (role === 'admin' ? '/admin/owners' : '/owner/hotels');

// Count a view once per browser tab session; failures are ignored (stats must never break the menu)
export const trackViewOnce = (url) => {
  const key = `viewed:${url}`;
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, '1');
  fetch(url, { method: 'POST', keepalive: true }).catch(() => {});
};
