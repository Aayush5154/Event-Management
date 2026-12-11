import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { AuthProvider } from '../context/AuthContext.jsx';
import { TOKEN_KEY, USER_KEY } from '../services/api.js';

export const TEST_USER = {
  id: 'user-1',
  name: 'Test Buyer',
  email: 'buyer@example.com',
  role: 'user',
};

export const TEST_ADMIN = {
  id: 'admin-1',
  name: 'Test Admin',
  email: 'admin@example.com',
  role: 'admin',
};

/** Puts a session in localStorage, which is where the auth context reads it. */
export function signInAs(user = TEST_USER) {
  localStorage.setItem(TOKEN_KEY, 'test-token');
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.clear();
}

/** Renders a page with a router and the real auth context. */
export function renderWithProviders(ui, { route = '/' } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>{ui}</AuthProvider>
    </MemoryRouter>
  );
}

export function futureDate(days = 7) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

export function pastDate(days = 1) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

export function makeEvent(overrides = {}) {
  return {
    id: 'event-1',
    name: 'Rock Night',
    eventCode: 'ROCK-001',
    venue: 'Hyderabad Arena',
    category: 'concert',
    dateTime: futureDate(7),
    ticketPrice: 1500,
    seatsAvailable: 20,
    ...overrides,
  };
}

export function makeBooking(overrides = {}) {
  return {
    id: 'booking-1',
    tickets: 2,
    totalPrice: 3000,
    bookingDate: new Date().toISOString(),
    status: 'confirmed',
    event: makeEvent(),
    ...overrides,
  };
}

export function apiError(message, status = 400) {
  return Object.assign(new Error(message), {
    response: { status, data: { error: { message } } },
  });
}
