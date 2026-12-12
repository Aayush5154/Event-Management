import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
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

import AdminDashboard from '../pages/AdminDashboard.jsx';
import { eventsApi } from '../services/api.js';
import {
  TEST_ADMIN,
  apiError,
  clearSession,
  makeEvent,
  renderWithProviders,
  signInAs,
} from './utils.jsx';

function listWith(events) {
  return { events, pagination: { page: 1, limit: 100, total: events.length, totalPages: 1 } };
}

async function fillCreateForm(user, overrides = {}) {
  const values = {
    name: 'New Show',
    eventCode: 'new-001',
    venue: 'Delhi Arena',
    dateTime: '2027-02-10T19:00',
    ticketPrice: '1200',
    seatsAvailable: '50',
    ...overrides,
  };

  await user.type(screen.getByLabelText('Name'), values.name);
  await user.type(screen.getByLabelText('Event code'), values.eventCode);
  await user.type(screen.getByLabelText('Venue'), values.venue);
  fireEvent.change(screen.getByLabelText('Date and time'), { target: { value: values.dateTime } });
  await user.type(screen.getByLabelText('Ticket price'), values.ticketPrice);
  await user.type(screen.getByLabelText('Seats available'), values.seatsAvailable);
}

beforeEach(() => {
  clearSession();
  vi.clearAllMocks();
  signInAs(TEST_ADMIN);
  eventsApi.list.mockResolvedValue(listWith([]));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Admin dashboard', () => {
  it('validates the create form before calling the API', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminDashboard />);

    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Event code is required')).toBeInTheDocument();
    expect(screen.getByText('Venue is required')).toBeInTheDocument();
    expect(eventsApi.create).not.toHaveBeenCalled();
  });

  it('creates an event with clean values', async () => {
    const user = userEvent.setup();
    eventsApi.create.mockResolvedValue(makeEvent({ name: 'New Show' }));

    renderWithProviders(<AdminDashboard />);
    await screen.findByText('No events to manage');

    await fillCreateForm(user);
    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => expect(eventsApi.create).toHaveBeenCalledTimes(1));

    expect(eventsApi.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'New Show',
        eventCode: 'NEW-001',
        venue: 'Delhi Arena',
        category: 'concert',
        ticketPrice: 1200,
        seatsAvailable: 50,
      })
    );
    expect(await screen.findByText('Event created.')).toBeInTheDocument();
    expect(eventsApi.list).toHaveBeenCalledTimes(2);
  });

  it('shows the backend error when creating fails', async () => {
    const user = userEvent.setup();
    eventsApi.create.mockRejectedValue(
      apiError('An event with this event code already exists', 409)
    );

    renderWithProviders(<AdminDashboard />);
    await screen.findByText('No events to manage');

    await fillCreateForm(user);
    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An event with this event code already exists'
    );
  });

  it('edits an event from the modal', async () => {
    const user = userEvent.setup();
    eventsApi.list.mockResolvedValue(listWith([makeEvent()]));
    eventsApi.update.mockResolvedValue(makeEvent({ ticketPrice: 1800 }));

    renderWithProviders(<AdminDashboard />);

    await user.click(await screen.findByRole('button', { name: /^edit$/i }));

    const dialog = screen.getByRole('dialog', { name: /edit event/i });
    const price = within(dialog).getByLabelText('Ticket price');
    await user.clear(price);
    await user.type(price, '1800');
    await user.click(within(dialog).getByRole('button', { name: /save changes/i }));

    await waitFor(() =>
      expect(eventsApi.update).toHaveBeenCalledWith(
        'event-1',
        expect.objectContaining({ ticketPrice: 1800, name: 'Rock Night' })
      )
    );
    expect(await screen.findByText('Event updated.')).toBeInTheDocument();
  });

  it('asks before deleting an event and removes it when confirmed', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    eventsApi.list.mockResolvedValue(listWith([makeEvent()]));
    eventsApi.remove.mockResolvedValue({ message: 'Event deleted' });

    renderWithProviders(<AdminDashboard />);

    await user.click(await screen.findByRole('button', { name: /^delete$/i }));

    expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining('Rock Night'));
    await waitFor(() => expect(eventsApi.remove).toHaveBeenCalledWith('event-1'));
    expect(await screen.findByText('Event deleted.')).toBeInTheDocument();
  });

  it('does not delete when the confirmation is dismissed', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    eventsApi.list.mockResolvedValue(listWith([makeEvent()]));

    renderWithProviders(<AdminDashboard />);

    await user.click(await screen.findByRole('button', { name: /^delete$/i }));

    expect(eventsApi.remove).not.toHaveBeenCalled();
  });

  it('adds seats to an event', async () => {
    const user = userEvent.setup();
    eventsApi.list.mockResolvedValue(listWith([makeEvent({ seatsAvailable: 5 })]));
    eventsApi.addSeats.mockResolvedValue(makeEvent({ seatsAvailable: 30 }));

    renderWithProviders(<AdminDashboard />);

    await user.click(await screen.findByRole('button', { name: /add seats/i }));

    const dialog = screen.getByRole('dialog', { name: /add seats/i });
    const input = within(dialog).getByLabelText('Seats to add');
    await user.clear(input);
    await user.type(input, '25');
    await user.click(within(dialog).getByRole('button', { name: /^add seats$/i }));

    await waitFor(() => expect(eventsApi.addSeats).toHaveBeenCalledWith('event-1', 25));
    expect(await screen.findByText(/Added 25 seats to Rock Night/)).toBeInTheDocument();
  });

  it('rejects an invalid seat quantity', async () => {
    const user = userEvent.setup();
    eventsApi.list.mockResolvedValue(listWith([makeEvent()]));

    renderWithProviders(<AdminDashboard />);

    await user.click(await screen.findByRole('button', { name: /add seats/i }));

    const dialog = screen.getByRole('dialog', { name: /add seats/i });
    const input = within(dialog).getByLabelText('Seats to add');
    await user.clear(input);
    await user.type(input, '0');
    await user.click(within(dialog).getByRole('button', { name: /^add seats$/i }));

    expect(await screen.findByText('Enter a whole number of at least 1.')).toBeInTheDocument();
    expect(eventsApi.addSeats).not.toHaveBeenCalled();
  });

  it('shows the backend error inside the add seats modal when adding seats fails', async () => {
    const user = userEvent.setup();
    eventsApi.list.mockResolvedValue(listWith([makeEvent()]));
    eventsApi.addSeats.mockRejectedValue(apiError('Event not found', 404));

    renderWithProviders(<AdminDashboard />);

    await user.click(await screen.findByRole('button', { name: /add seats/i }));

    const dialog = screen.getByRole('dialog', { name: /add seats/i });
    await user.click(within(dialog).getByRole('button', { name: /^add seats$/i }));

    expect(await within(dialog).findByText('Event not found')).toBeInTheDocument();
  });
});
