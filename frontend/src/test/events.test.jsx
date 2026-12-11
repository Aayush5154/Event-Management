import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';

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

import Events from '../pages/Events.jsx';
import EventDetails from '../pages/EventDetails.jsx';
import { bookingsApi, eventsApi } from '../services/api.js';
import {
  TEST_USER,
  apiError,
  clearSession,
  makeEvent,
  pastDate,
  renderWithProviders,
  signInAs,
} from './utils.jsx';

beforeEach(() => {
  clearSession();
  vi.clearAllMocks();
  eventsApi.get.mockResolvedValue(makeEvent());
});

function emptyPage() {
  return { events: [], pagination: { page: 1, limit: 9, total: 0, totalPages: 0 } };
}

describe('Upcoming events page', () => {
  it('shows events from the API', async () => {
    eventsApi.list.mockResolvedValue({
      events: [makeEvent(), makeEvent({ id: 'event-2', name: 'Tech Summit', venue: 'Bengaluru' })],
      pagination: { page: 1, limit: 9, total: 2, totalPages: 1 },
    });

    renderWithProviders(<Events />);

    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText('Hyderabad Arena')).toBeInTheDocument();
    expect(screen.getByText('Tech Summit')).toBeInTheDocument();
    expect(eventsApi.list).toHaveBeenCalledWith({ page: 1, limit: 9 });
  });

  it('shows an enabled Book button for an available event', async () => {
    eventsApi.list.mockResolvedValue({
      events: [makeEvent()],
      pagination: { page: 1, limit: 9, total: 1, totalPages: 1 },
    });

    renderWithProviders(<Events />);

    expect(await screen.findByRole('button', { name: 'Book' })).toBeEnabled();
  });

  it('disables the Book button when the event is sold out', async () => {
    eventsApi.list.mockResolvedValue({
      events: [makeEvent({ seatsAvailable: 0 })],
      pagination: { page: 1, limit: 9, total: 1, totalPages: 1 },
    });

    renderWithProviders(<Events />);

    expect(await screen.findByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it('disables the Book button when the event has already started', async () => {
    eventsApi.list.mockResolvedValue({
      events: [makeEvent({ dateTime: pastDate(1) })],
      pagination: { page: 1, limit: 9, total: 1, totalPages: 1 },
    });

    renderWithProviders(<Events />);

    expect(await screen.findByRole('button', { name: 'Started' })).toBeDisabled();
  });

  it('shows a loading state while the request runs', () => {
    eventsApi.list.mockReturnValue(new Promise(() => {}));

    renderWithProviders(<Events />);

    expect(screen.getByText('Loading events…')).toBeInTheDocument();
  });

  it('shows an empty state when no event is available', async () => {
    eventsApi.list.mockResolvedValue(emptyPage());

    renderWithProviders(<Events />);

    expect(await screen.findByText('No upcoming events yet')).toBeInTheDocument();
  });

  it('shows an error state when the request fails', async () => {
    eventsApi.list.mockRejectedValue(apiError('Could not load events', 500));

    renderWithProviders(<Events />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load events');
  });

  it('sends the search filters to the search endpoint', async () => {
    const user = userEvent.setup();
    eventsApi.list.mockResolvedValue(emptyPage());
    eventsApi.search.mockResolvedValue({
      events: [makeEvent({ name: 'Mumbai Sports Final', category: 'sports' })],
      pagination: { page: 1, limit: 9, total: 1, totalPages: 1 },
    });

    renderWithProviders(<Events />);
    await screen.findByText('No upcoming events yet');

    await user.type(screen.getByLabelText('Search by name'), 'final');
    await user.type(screen.getByLabelText('Venue'), 'mumbai');
    await user.selectOptions(screen.getByLabelText('Category'), 'sports');
    await user.click(screen.getByRole('button', { name: /search events/i }));

    await waitFor(() =>
      expect(eventsApi.search).toHaveBeenCalledWith({
        page: 1,
        limit: 9,
        name: 'final',
        venue: 'mumbai',
        category: 'sports',
      })
    );
    expect(await screen.findByText('Mumbai Sports Final')).toBeInTheDocument();
  });
});

describe('Event details and booking', () => {
  function renderDetails() {
    return renderWithProviders(
      <Routes>
        <Route path="/events/:id" element={<EventDetails />} />
      </Routes>,
      { route: '/events/event-1' }
    );
  }

  it('shows the event and an estimated total for the chosen quantity', async () => {
    const user = userEvent.setup();
    signInAs(TEST_USER);
    renderDetails();

    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByLabelText('Number of tickets')).toBeInTheDocument();

    const quantity = screen.getByLabelText('Number of tickets');
    await user.clear(quantity);
    await user.type(quantity, '2');

    expect(screen.getByText(/3,000/)).toBeInTheDocument();
  });

  it('blocks a quantity that is not a positive whole number within the seats left', async () => {
    const user = userEvent.setup();
    signInAs(TEST_USER);
    eventsApi.get.mockResolvedValue(makeEvent({ seatsAvailable: 2 }));
    renderDetails();

    const quantity = await screen.findByLabelText('Number of tickets');

    await user.clear(quantity);
    await user.type(quantity, '5');

    const submit = screen.getByRole('button', { name: /confirm booking/i });
    expect(submit).toBeDisabled();

    await user.click(submit);
    expect(bookingsApi.book).not.toHaveBeenCalled();
  });

  it('books the tickets, shows a confirmation and refreshes the event', async () => {
    const user = userEvent.setup();
    signInAs(TEST_USER);
    bookingsApi.book.mockResolvedValue({
      id: 'booking-1',
      tickets: 2,
      totalPrice: 3000,
      status: 'confirmed',
    });

    renderDetails();
    await screen.findByRole('heading', { name: 'Rock Night' });

    const quantity = screen.getByLabelText('Number of tickets');
    await user.clear(quantity);
    await user.type(quantity, '2');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => expect(bookingsApi.book).toHaveBeenCalledWith('event-1', 2));
    expect(await screen.findByText(/Booked 2 ticket\(s\)/)).toBeInTheDocument();
    await waitFor(() => expect(eventsApi.get).toHaveBeenCalledTimes(2));
  });

  it('shows the backend message when the booking fails', async () => {
    const user = userEvent.setup();
    signInAs(TEST_USER);
    bookingsApi.book.mockRejectedValue(
      apiError('Not enough seats available for this booking', 409)
    );

    renderDetails();
    await screen.findByRole('heading', { name: 'Rock Night' });

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Not enough seats available for this booking'
    );
  });

  it('asks a guest to sign in instead of showing the form', async () => {
    renderDetails();

    await screen.findByRole('heading', { name: 'Rock Night' });

    expect(screen.queryByLabelText('Number of tickets')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sign in to book/i })).toBeInTheDocument();
  });

  it('disables booking when the event has already started', async () => {
    signInAs(TEST_USER);
    eventsApi.get.mockResolvedValue(makeEvent({ dateTime: pastDate(1) }));

    renderDetails();

    expect(
      await screen.findByText(/this event has already started/i)
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Number of tickets')).not.toBeInTheDocument();
  });
});
