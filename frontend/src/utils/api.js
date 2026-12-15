// Backend wraps everything as { statusCode, data, message, success }
export const getErrorMessage = (err, fallback = 'Something went wrong') =>
  err.response?.data?.message || fallback;

export const homePathForRole = (role) => (role === 'admin' ? '/admin/owners' : '/owner/hotels');
