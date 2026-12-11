import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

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

import MyBookings from '../pages/MyBookings.jsx';
import { bookingsApi } from '../services/api.js';
import {
  TEST_USER,
  apiError,
  clearSession,
  makeBooking,
  makeEvent,
  pastDate,
  renderWithProviders,
  signInAs,
} from './utils.jsx';

beforeEach(() => {
  clearSession();
  vi.clearAllMocks();
  signInAs(TEST_USER);
});

describe('My bookings page', () => {
  it('shows the booking, its event, tickets, total and status', async () => {
    bookingsApi.mine.mockResolvedValue([makeBooking()]);

    renderWithProviders(<MyBookings />);

    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText('2 tickets')).toBeInTheDocument();
    expect(screen.getByText(/3,000/)).toBeInTheDocument();
    expect(screen.getByText('confirmed')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel booking/i })).toBeEnabled();
  });

  it('shows a loading state', () => {
    bookingsApi.mine.mockReturnValue(new Promise(() => {}));

    renderWithProviders(<MyBookings />);

    expect(screen.getByText('Loading your bookings…')).toBeInTheDocument();
  });

  it('shows an empty state when there are no bookings', async () => {
    bookingsApi.mine.mockResolvedValue([]);

    renderWithProviders(<MyBookings />);

    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
  });

  it('shows an error state when the request fails', async () => {
    bookingsApi.mine.mockRejectedValue(apiError('Could not load your bookings', 500));

    renderWithProviders(<MyBookings />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load your bookings');
  });

  it('cancels a booking and reloads the list', async () => {
    const user = userEvent.setup();
    bookingsApi.mine
      .mockResolvedValueOnce([makeBooking()])
      .mockResolvedValueOnce([makeBooking({ status: 'cancelled' })]);
    bookingsApi.cancel.mockResolvedValue({ id: 'booking-1', status: 'cancelled' });

    renderWithProviders(<MyBookings />);

    await user.click(await screen.findByRole('button', { name: /cancel booking/i }));

    await waitFor(() => expect(bookingsApi.cancel).toHaveBeenCalledWith('booking-1'));
    expect(
      await screen.findByText(/your booking is cancelled/i)
    ).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /^cancelled$/i })).toBeDisabled();
    expect(bookingsApi.mine).toHaveBeenCalledTimes(2);
  });

  it('does not allow cancelling a booking whose event has started', async () => {
    bookingsApi.mine.mockResolvedValue([
      makeBooking({ event: makeEvent({ dateTime: pastDate(1) }) }),
    ]);

    renderWithProviders(<MyBookings />);

    const button = await screen.findByRole('button', { name: /cancel booking/i });
    expect(button).toBeDisabled();
    expect(screen.getByText('Event has started')).toBeInTheDocument();
  });

  it('shows the backend error when a cancellation fails', async () => {
    const user = userEvent.setup();
    bookingsApi.mine.mockResolvedValue([makeBooking()]);
    bookingsApi.cancel.mockRejectedValue(
      apiError('This booking is already cancelled', 409)
    );

    renderWithProviders(<MyBookings />);

    await user.click(await screen.findByRole('button', { name: /cancel booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This booking is already cancelled');
  });
});
