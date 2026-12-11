import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000';

export const TOKEN_KEY = 'eventhub.token';
export const USER_KEY = 'eventhub.user';

const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

// Every request carries the token when the user is signed in.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

let unauthorizedHandler = null;

/** The auth context registers a logout function here. */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

// An expired or invalid token ends the session, so the UI does not stay stuck.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.includes('/api/auth/login');

    if (error.response?.status === 401 && !isLoginRequest && unauthorizedHandler) {
      unauthorizedHandler();
    }

    return Promise.reject(error);
  }
);

/**
 * Turns any API failure into one readable sentence.
 * Backend errors look like { error: { message, details } }.
 */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const body = error?.response?.data?.error;

  if (body?.details?.length) {
    return body.details.join('. ');
  }

  if (body?.message) {
    return body.message;
  }

  if (error?.code === 'ERR_NETWORK') {
    return 'Cannot reach the server. Check that the backend is running.';
  }

  return fallback;
}

export const authApi = {
  register: (payload) => api.post('/api/auth/register', payload).then((response) => response.data),
  login: (payload) => api.post('/api/auth/login', payload).then((response) => response.data),
};

export const eventsApi = {
  list: (params) => api.get('/api/events', { params }).then((response) => response.data),
  search: (params) => api.get('/api/events/search', { params }).then((response) => response.data),
  get: (id) => api.get(`/api/events/${id}`).then((response) => response.data.event),
  create: (payload) => api.post('/api/events', payload).then((response) => response.data.event),
  update: (id, payload) =>
    api.put(`/api/events/${id}`, payload).then((response) => response.data.event),
  remove: (id) => api.delete(`/api/events/${id}`).then((response) => response.data),
  addSeats: (id, seats) =>
    api.post(`/api/events/${id}/add-seats`, { seats }).then((response) => response.data.event),
};

export const bookingsApi = {
  mine: () => api.get('/api/bookings/me').then((response) => response.data.bookings),
  book: (eventId, tickets) =>
    api.post(`/api/events/${eventId}/book`, { tickets }).then((response) => response.data.booking),
  cancel: (bookingId) =>
    api.post(`/api/bookings/${bookingId}/cancel`).then((response) => response.data.booking),
};

export default api;
