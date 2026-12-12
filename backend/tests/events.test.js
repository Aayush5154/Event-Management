const request = require('supertest');

const app = require('../src/app');
const Booking = require('../src/models/Booking');
const Event = require('../src/models/Event');
const User = require('../src/models/User');
const { signToken } = require('../src/utils/jwt');
const { connect, clear, disconnect } = require('./helpers/testDb');

beforeAll(connect);
afterEach(clear);
afterAll(disconnect);

const DAY = 24 * 60 * 60 * 1000;

/** A date some days from now, so the event counts as upcoming. */
function daysFromNow(days) {
  return new Date(Date.now() + days * DAY);
}

function eventPayload(overrides = {}) {
  return {
    name: 'Rock Night',
    eventCode: 'ROCK-001',
    venue: 'Hyderabad Arena',
    category: 'concert',
    dateTime: daysFromNow(7).toISOString(),
    ticketPrice: 1500,
    seatsAvailable: 100,
    ...overrides,
  };
}

let admin;
let normalUser;
let adminToken;
let userToken;

beforeEach(async () => {
  admin = await User.create({
    name: 'Admin User',
    email: 'admin@example.com',
    password: 'Password123',
    role: 'admin',
  });
  normalUser = await User.create({
    name: 'Normal User',
    email: 'user@example.com',
    password: 'Password123',
  });
  adminToken = signToken(admin);
  userToken = signToken(normalUser);
});

function createEvent(payload = eventPayload(), token = adminToken) {
  const call = request(app).post('/api/events').send(payload);
  return token ? call.set('Authorization', `Bearer ${token}`) : call;
}

/** Seeds an event straight into the database, skipping the API. */
function seedEvent(overrides = {}) {
  return Event.create(eventPayload(overrides));
}

describe('POST /api/events', () => {
  it('lets an admin create an event', async () => {
    const response = await createEvent();

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({
      name: 'Rock Night',
      eventCode: 'ROCK-001',
      venue: 'Hyderabad Arena',
      category: 'concert',
      ticketPrice: 1500,
      seatsAvailable: 100,
    });
    expect(response.body.event.id).toBeDefined();
    expect(response.body.event.dateTime).toBeDefined();
  });

  it('rejects a normal user with 403', async () => {
    const response = await createEvent(eventPayload(), userToken);

    expect(response.status).toBe(403);
    expect(response.body.error.message).toMatch(/admin access required/i);
    await expect(Event.countDocuments()).resolves.toBe(0);
  });

  it('rejects an unauthenticated request with 401', async () => {
    const response = await createEvent(eventPayload(), null);

    expect(response.status).toBe(401);
    await expect(Event.countDocuments()).resolves.toBe(0);
  });

  it('rejects a request with missing fields', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('Validation failed');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/name/i),
        expect.stringMatching(/event code/i),
        expect.stringMatching(/venue/i),
        expect.stringMatching(/category/i),
        expect.stringMatching(/date/i),
        expect.stringMatching(/price/i),
        expect.stringMatching(/seat/i),
      ])
    );
  });

  it('rejects invalid price, seat and date values', async () => {
    const response = await createEvent(
      eventPayload({ ticketPrice: -10, seatsAvailable: 2.5, dateTime: 'not-a-date' })
    );

    expect(response.status).toBe(400);
    expect(response.body.error.details.join(' ')).toMatch(/price/i);
    expect(response.body.error.details.join(' ')).toMatch(/seat/i);
    expect(response.body.error.details.join(' ')).toMatch(/date/i);
  });

  it('rejects a duplicate event code', async () => {
    await createEvent();

    const response = await createEvent(eventPayload({ name: 'Second Show' }));

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/event code/i);
    await expect(Event.countDocuments()).resolves.toBe(1);
  });

  it('treats event codes as case-insensitive', async () => {
    await createEvent();

    const response = await createEvent(eventPayload({ eventCode: 'rock-001' }));

    expect(response.status).toBe(409);
  });
});

describe('GET /api/events', () => {
  it('returns only upcoming events, sorted by date', async () => {
    await seedEvent({ eventCode: 'FAR-001', name: 'Far Event', dateTime: daysFromNow(30) });
    await seedEvent({ eventCode: 'NEAR-001', name: 'Near Event', dateTime: daysFromNow(2) });
    await seedEvent({ eventCode: 'PAST-001', name: 'Past Event', dateTime: daysFromNow(-2) });

    const response = await request(app).get('/api/events');

    expect(response.status).toBe(200);
    expect(response.body.events.map((event) => event.eventCode)).toEqual(['NEAR-001', 'FAR-001']);
    expect(response.body.pagination).toMatchObject({ page: 1, total: 2 });
  });

  it('paginates results', async () => {
    for (let index = 1; index <= 5; index += 1) {
      await seedEvent({
        eventCode: `EVT-00${index}`,
        name: `Event ${index}`,
        dateTime: daysFromNow(index),
      });
    }

    const response = await request(app).get('/api/events?page=2&limit=2');

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(2);
    expect(response.body.events.map((event) => event.name)).toEqual(['Event 3', 'Event 4']);
    expect(response.body.pagination).toMatchObject({ page: 2, limit: 2, total: 5, totalPages: 3 });
  });
});

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await seedEvent({
      eventCode: 'ROCK-001',
      name: 'Sunburn Rock Night',
      venue: 'Hyderabad Arena',
      category: 'concert',
      dateTime: daysFromNow(5),
      ticketPrice: 1500,
    });
    await seedEvent({
      eventCode: 'CONF-001',
      name: 'Tech Conference 2026',
      venue: 'Bengaluru Convention Centre',
      category: 'conference',
      dateTime: daysFromNow(20),
      ticketPrice: 4000,
    });
    await seedEvent({
      eventCode: 'SPRT-001',
      name: 'City Cricket Final',
      venue: 'Hyderabad Stadium',
      category: 'sports',
      dateTime: daysFromNow(45),
      ticketPrice: 800,
    });
    // A past event that must never appear in search results.
    await seedEvent({
      eventCode: 'OLD-001',
      name: 'Old Rock Show',
      venue: 'Hyderabad Arena',
      category: 'concert',
      dateTime: daysFromNow(-10),
      ticketPrice: 1000,
    });
  });

  function search(query) {
    return request(app).get(`/api/events/search${query}`);
  }

  it('finds events by partial, case-insensitive name', async () => {
    const response = await search('?name=rock');

    expect(response.status).toBe(200);
    expect(response.body.events.map((event) => event.eventCode)).toEqual(['ROCK-001']);
  });

  it('finds events by venue', async () => {
    const response = await search('?venue=hyderabad');

    expect(response.status).toBe(200);
    expect(response.body.events.map((event) => event.eventCode)).toEqual([
      'ROCK-001',
      'SPRT-001',
    ]);
  });

  it('filters by category', async () => {
    const response = await search('?category=conference');

    expect(response.status).toBe(200);
    expect(response.body.events.map((event) => event.eventCode)).toEqual(['CONF-001']);
  });

  it('filters by date range', async () => {
    const start = daysFromNow(10).toISOString();
    const end = daysFromNow(30).toISOString();

    const response = await search(`?startDate=${start}&endDate=${end}`);

    expect(response.status).toBe(200);
    expect(response.body.events.map((event) => event.eventCode)).toEqual(['CONF-001']);
  });

  it('includes events on the selected day when endDate is a YYYY-MM-DD date string', async () => {
    const targetDay = new Date(Date.now() + 25 * 24 * 60 * 60 * 1000);
    targetDay.setUTCHours(19, 30, 0, 0);
    await seedEvent({
      eventCode: 'EVENING-01',
      name: 'Evening Gala',
      dateTime: targetDay,
    });

    const dateOnly = targetDay.toISOString().slice(0, 10);
    const response = await search(`?startDate=${dateOnly}&endDate=${dateOnly}`);

    expect(response.status).toBe(200);
    expect(response.body.events.map((event) => event.eventCode)).toContain('EVENING-01');
  });

  it('filters by ticket price range', async () => {
    const response = await search('?minPrice=900&maxPrice=2000');

    expect(response.status).toBe(200);
    expect(response.body.events.map((event) => event.eventCode)).toEqual(['ROCK-001']);
  });

  it('combines several filters', async () => {
    const response = await search('?venue=hyderabad&category=sports&maxPrice=1000');

    expect(response.status).toBe(200);
    expect(response.body.events.map((event) => event.eventCode)).toEqual(['SPRT-001']);
  });

  it('never returns past events', async () => {
    const response = await search('?name=rock');

    expect(response.body.events.map((event) => event.eventCode)).not.toContain('OLD-001');
  });

  it('treats regular-expression characters in the name as plain text', async () => {
    const response = await search('?name=%5E%28.%2A%29%24');

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([]);
  });

  it('rejects invalid query values with 400', async () => {
    const responses = await Promise.all([
      search('?minPrice=abc'),
      search('?startDate=not-a-date'),
      search('?category=karaoke'),
      search('?minPrice=5000&maxPrice=100'),
      search('?startDate=2026-12-20&endDate=2026-12-10'),
    ]);

    responses.forEach((response) => {
      expect(response.status).toBe(400);
      expect(response.body.error.message).toBe('Validation failed');
    });
  });
});

describe('GET /api/events/:id', () => {
  it('returns one event by id', async () => {
    const event = await seedEvent({ name: 'Jazz Evening' });

    const response = await request(app).get(`/api/events/${event.id}`);

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({ id: event.id, name: 'Jazz Evening' });
  });

  it('returns 404 for a missing event and 400 for a bad id', async () => {
    const missing = await request(app).get(`/api/events/${new Event().id}`);
    const badId = await request(app).get('/api/events/not-a-valid-id');

    expect(missing.status).toBe(404);
    expect(badId.status).toBe(400);
  });
});

describe('PUT /api/events/:id', () => {
  it('lets an admin update an event', async () => {
    const event = await seedEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 2000, seatsAvailable: 250 });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({ ticketPrice: 2000, seatsAvailable: 250 });
    expect(response.body.event.name).toBe('Rock Night');
  });

  it('rejects a normal user', async () => {
    const event = await seedEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ ticketPrice: 2000 });

    expect(response.status).toBe(403);
  });

  it('rejects a duplicate event code during update', async () => {
    await seedEvent({ eventCode: 'ROCK-001', name: 'First' });
    const second = await seedEvent({ eventCode: 'JAZZ-001', name: 'Second' });

    const response = await request(app)
      .put(`/api/events/${second.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'ROCK-001' });

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/event code/i);
  });

  it('returns 404 for an event that does not exist', async () => {
    const missingId = new Event().id;

    const response = await request(app)
      .put(`/api/events/${missingId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 2000 });

    expect(response.status).toBe(404);
    expect(response.body.error.message).toMatch(/event not found/i);
  });

  it('rejects invalid values and invalid ids', async () => {
    const event = await seedEvent();

    const badValues = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seatsAvailable: -5 });

    const badId = await request(app)
      .put('/api/events/not-a-valid-id')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 2000 });

    expect(badValues.status).toBe(400);
    expect(badId.status).toBe(400);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event', async () => {
    const event = await seedEvent();

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(await Event.findById(event.id)).toBeNull();
  });

  it('rejects a normal user', async () => {
    const event = await seedEvent();

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(403);
    await expect(Event.countDocuments()).resolves.toBe(1);
  });

  it('refuses to delete an event that still has a confirmed booking', async () => {
    const event = await seedEvent();
    await Booking.create({
      user: normalUser.id,
      event: event.id,
      tickets: 1,
      totalPrice: event.ticketPrice,
    });

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/confirmed bookings/i);
    expect(await Event.findById(event.id)).not.toBeNull();
  });

  it('returns 404 for a missing event and 400 for a bad id', async () => {
    const missingId = new Event().id;

    const missing = await request(app)
      .delete(`/api/events/${missingId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    const badId = await request(app)
      .delete('/api/events/not-a-valid-id')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(missing.status).toBe(404);
    expect(badId.status).toBe(400);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats to an event', async () => {
    const event = await seedEvent({ seatsAvailable: 10 });

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(60);

    const stored = await Event.findById(event.id);
    expect(stored.seatsAvailable).toBe(60);
  });

  it('rejects a normal user', async () => {
    const event = await seedEvent({ seatsAvailable: 10 });

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 50 });

    expect(response.status).toBe(403);
    await expect(Event.findById(event.id).then((found) => found.seatsAvailable)).resolves.toBe(10);
  });

  it('rejects zero, negative, decimal and invalid seat quantities', async () => {
    const event = await seedEvent({ seatsAvailable: 10 });
    const quantities = [0, -5, 2.5, 'ten', null, undefined];

    const responses = await Promise.all(
      quantities.map((seats) =>
        request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats })
      )
    );

    responses.forEach((response) => expect(response.status).toBe(400));
    await expect(Event.findById(event.id).then((found) => found.seatsAvailable)).resolves.toBe(10);
  });

  it('returns 404 for a missing event and 400 for a bad id', async () => {
    const missingId = new Event().id;

    const missing = await request(app)
      .post(`/api/events/${missingId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 5 });

    const badId = await request(app)
      .post('/api/events/not-a-valid-id/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 5 });

    expect(missing.status).toBe(404);
    expect(badId.status).toBe(400);
  });
});
