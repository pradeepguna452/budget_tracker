const API_URL = import.meta.env.VITE_API_URL || '';

function getToken() {
  return localStorage.getItem('token');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Request failed: ${response.status}`);
  }

  return data;
}

export const api = {
  auth: {
    login: (accessToken) =>
      request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ accessToken }),
      }),
    register: (accessToken) =>
      request('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ accessToken }),
      }),
  },
  budget: {
    get: (year, month) => request(`/api/budget/${year}/${month}`),
    update: (year, month, income) =>
      request(`/api/budget/${year}/${month}`, {
        method: 'PUT',
        body: JSON.stringify({ income }),
      }),
    delete: (year, month) =>
      request(`/api/budget/${year}/${month}`, { method: 'DELETE' }),
  },
  categories: {
    list: () => request('/api/categories'),
    create: (name, icon) =>
      request('/api/categories', {
        method: 'POST',
        body: JSON.stringify({ name, icon }),
      }),
    update: (id, data) =>
      request(`/api/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    delete: (id) => request(`/api/categories/${id}`, { method: 'DELETE' }),
  },
  entries: {
    update: (id, data) =>
      request(`/api/entries/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    create: (data) =>
      request('/api/entries', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },
  rates: {
    getAedInr: () => request('/api/rates/aed-inr'),
  },
};
