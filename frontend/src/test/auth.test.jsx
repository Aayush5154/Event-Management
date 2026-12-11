import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    authApi: { login: vi.fn(), register: vi.fn() },
    eventsApi: {
      list: vi.fn(),
      search: vi.fn(),
      get: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
      addSeats: vi.fn(),
    },
    bookingsApi: { mine: vi.fn(), book: vi.fn(), cancel: vi.fn() },
  };
});

import App from '../App.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { authApi, bookingsApi, eventsApi } from '../services/api.js';
import { TEST_ADMIN, TEST_USER, clearSession, renderWithProviders, signInAs } from './utils.jsx';

function renderApp(route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  clearSession();
  vi.clearAllMocks();
  eventsApi.list.mockResolvedValue({
    events: [],
    pagination: { page: 1, limit: 9, total: 0, totalPages: 0 },
  });
  bookingsApi.mine.mockResolvedValue([]);
});

describe('Login form', () => {
  it('shows validation messages and does not call the API for an empty form', async () => {
    const user = userEvent.setup();
    renderApp('/login');

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it('signs in, stores the session and opens the events page', async () => {
    const user = userEvent.setup();
    authApi.login.mockResolvedValue({ user: TEST_USER, token: 'test-token' });

    renderApp('/login');

    await user.type(screen.getByLabelText('Email'), 'buyer@example.com');
    await user.type(screen.getByLabelText('Password'), 'Password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /upcoming events/i })).toBeInTheDocument()
    );
    expect(authApi.login).toHaveBeenCalledWith({
      email: 'buyer@example.com',
      password: 'Password123',
    });
    expect(localStorage.getItem('eventhub.token')).toBe('test-token');
  });

  it('shows the backend error when the credentials are wrong', async () => {
    const user = userEvent.setup();
    authApi.login.mockRejectedValue({
      response: { status: 401, data: { error: { message: 'Invalid email or password' } } },
    });

    renderApp('/login');

    await user.type(screen.getByLabelText('Email'), 'buyer@example.com');
    await user.type(screen.getByLabelText('Password'), 'WrongPass1');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(localStorage.getItem('eventhub.token')).toBeNull();
  });
});

describe('Registration form', () => {
  it('validates the fields before sending anything', async () => {
    const user = userEvent.setup();
    renderApp('/register');

    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(screen.getByText('Confirm your password')).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('rejects a short password and a password mismatch', async () => {
    const user = userEvent.setup();
    renderApp('/register');

    await user.type(screen.getByLabelText('Name'), 'Aayush');
    await user.type(screen.getByLabelText('Email'), 'aayush@example.com');
    await user.type(screen.getByLabelText('Password'), 'short');
    await user.type(screen.getByLabelText('Confirm password'), 'different1');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Use at least 8 characters')).toBeInTheDocument();
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('registers, logs in and never sends a role', async () => {
    const user = userEvent.setup();
    authApi.register.mockResolvedValue({ user: TEST_USER });
    authApi.login.mockResolvedValue({ user: TEST_USER, token: 'test-token' });

    renderApp('/register');

    await user.type(screen.getByLabelText('Name'), 'Aayush Sharma');
    await user.type(screen.getByLabelText('Email'), 'aayush@example.com');
    await user.type(screen.getByLabelText('Password'), 'Password123');
    await user.type(screen.getByLabelText('Confirm password'), 'Password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => expect(authApi.register).toHaveBeenCalledTimes(1));

    const payload = authApi.register.mock.calls[0][0];
    expect(payload).toEqual({
      name: 'Aayush Sharma',
      email: 'aayush@example.com',
      password: 'Password123',
    });
    expect(payload).not.toHaveProperty('role');

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /upcoming events/i })).toBeInTheDocument()
    );
  });
});

describe('Authentication context', () => {
  function Probe() {
    const { isAuthenticated, isAdmin, user, login, logout } = useAuth();

    return (
      <div>
        <p>authenticated: {String(isAuthenticated)}</p>
        <p>admin: {String(isAdmin)}</p>
        <p>user: {user ? user.name : 'none'}</p>
        <button type="button" onClick={() => login({ email: 'admin@example.com', password: 'Password123' })}>
          do-login
        </button>
        <button type="button" onClick={logout}>
          do-logout
        </button>
      </div>
    );
  }

  it('stores the session on login and clears it on logout', async () => {
    const user = userEvent.setup();
    authApi.login.mockResolvedValue({ user: TEST_ADMIN, token: 'admin-token' });

    renderWithProviders(<Probe />);

    expect(screen.getByText('authenticated: false')).toBeInTheDocument();
    expect(screen.getByText('admin: false')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'do-login' }));

    expect(await screen.findByText('authenticated: true')).toBeInTheDocument();
    expect(screen.getByText('admin: true')).toBeInTheDocument();
    expect(screen.getByText('user: Test Admin')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'do-logout' }));

    expect(await screen.findByText('authenticated: false')).toBeInTheDocument();
    expect(screen.getByText('user: none')).toBeInTheDocument();
    expect(localStorage.getItem('eventhub.token')).toBeNull();
  });
});

describe('Route guards', () => {
  it('sends a guest from /bookings to the login page', async () => {
    renderApp('/bookings');

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(bookingsApi.mine).not.toHaveBeenCalled();
  });

  it('keeps a normal user out of the admin page', async () => {
    signInAs(TEST_USER);
    renderApp('/admin');

    expect(await screen.findByRole('heading', { name: /upcoming events/i })).toBeInTheDocument();
  });

  it('lets an admin open the admin page', async () => {
    signInAs(TEST_ADMIN);
    renderApp('/admin');

    expect(await screen.findByRole('heading', { name: /admin dashboard/i })).toBeInTheDocument();
  });
});
