import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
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

import Home from '../pages/Home.jsx';
import CategoryEvents from '../pages/CategoryEvents.jsx';
import { eventsApi } from '../services/api.js';
import { clearSession, makeEvent, renderWithProviders } from './utils.jsx';

const EVENTS_BY_CATEGORY = {
  concert: [makeEvent({ id: 'concert-1', name: 'Rock Night', category: 'concert' })],
  conference: [
    makeEvent({
      id: 'conference-1',
      name: 'Cloud Summit',
      category: 'conference',
      eventCode: 'CLOUD-1',
    }),
  ],
  sports: [makeEvent({ id: 'sports-1', name: 'Cricket Final', category: 'sports' })],
  theatre: [makeEvent({ id: 'theatre-1', name: 'Hamlet', category: 'theatre' })],
};

function page(events, limit = 6) {
  return {
    events,
    pagination: { page: 1, limit, total: events.length, totalPages: 1 },
  };
}

beforeEach(() => {
  clearSession();
  vi.clearAllMocks();

  eventsApi.search.mockImplementation(({ category, limit }) =>
    Promise.resolve(page(EVENTS_BY_CATEGORY[category] || [], limit))
  );
});

describe('Home page', () => {
  it('shows a category section with its events for every category', async () => {
    renderWithProviders(<Home />);

    expect(
      await screen.findByRole('heading', { name: 'Concerts programme' })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Conferences programme' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sport programme' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Theatre programme' })).toBeInTheDocument();

    expect(screen.getByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText('Cloud Summit')).toBeInTheDocument();
    expect(screen.getByText('Cricket Final')).toBeInTheDocument();
    expect(screen.getByText('Hamlet')).toBeInTheDocument();

    expect(eventsApi.search).toHaveBeenCalledWith({ category: 'concert', page: 1, limit: 6 });
    expect(eventsApi.search).toHaveBeenCalledTimes(4);
  });

  it('links each section and carousel slide to its category page', async () => {
    renderWithProviders(<Home />);

    const link = await screen.findByRole('link', { name: /view all concerts/i });
    expect(link).toHaveAttribute('href', '/categories/concert');

    expect(screen.getByRole('link', { name: /view all conferences/i })).toHaveAttribute(
      'href',
      '/categories/conference'
    );
    expect(screen.getByRole('link', { name: /explore concerts/i })).toHaveAttribute(
      'href',
      '/categories/concert'
    );
  });

  it('moves the category carousel with its controls', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Home />);

    const tabs = await screen.findAllByRole('tab');
    expect(tabs).toHaveLength(4);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');

    await user.click(screen.getByRole('button', { name: 'Next category' }));

    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('link', { name: /explore conferences/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Previous category' }));

    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
  });

  it('uses the photograph that belongs to each category', async () => {
    renderWithProviders(<Home />);

    await screen.findByRole('heading', { name: 'Concerts programme' });

    expect(document.querySelector('img[src="/images/concert.jpg"]')).toBeInTheDocument();
    expect(document.querySelector('img[src="/images/conference.jpg"]')).toBeInTheDocument();
    expect(document.querySelector('img[src="/images/sports.jpg"]')).toBeInTheDocument();
    expect(document.querySelector('img[src="/images/theatre.jpg"]')).toBeInTheDocument();
  });
});

describe('Category page', () => {
  function renderCategory(route = '/categories/concert') {
    return renderWithProviders(
      <Routes>
        <Route path="/categories/:category" element={<CategoryEvents />} />
      </Routes>,
      { route }
    );
  }

  it('lists the events of one category', async () => {
    renderCategory();

    expect(await screen.findByRole('heading', { name: 'Concerts' })).toBeInTheDocument();
    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(eventsApi.search).toHaveBeenCalledWith({ category: 'concert', page: 1, limit: 9 });
  });

  it('shows a not-found state for an unknown category', async () => {
    renderCategory('/categories/unknown');

    expect(
      await screen.findByRole('heading', { name: 'Category not found' })
    ).toBeInTheDocument();
    expect(eventsApi.search).not.toHaveBeenCalled();
  });
});
