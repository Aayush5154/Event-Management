const request = require('supertest');
const mongoose = require('mongoose');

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

function daysFromNow(days) {
  return new Date(Date.now() + days * DAY);
}

let eventCounter = 0;

/** Seeds an event directly, so a test can control seats, price and date. */
function seedEvent(overrides = {}) {
  eventCounter += 1;

  return Event.create({
    name: 'Rock Night',
    eventCode: `EVT-${eventCounter}`,
    venue: 'Hyderabad Arena',
    category: 'concert',
    dateTime: daysFromNow(7),
    ticketPrice: 1500,
    seatsAvailable: 50,
    ...overrides,
  });
}

async function createUser(email = 'buyer@example.com', role = 'user') {
  return User.create({ name: 'Buyer', email, password: 'Password123', role });
}

function book(eventId, body, token) {
  const call = request(app).post(`/api/events/${eventId}/book`).send(body);
  return token ? call.set('Authorization', `Bearer ${token}`) : call;
}

function myBookings(token) {
  const call = request(app).get('/api/bookings/me');
  return token ? call.set('Authorization', `Bearer ${token}`) : call;
}

function cancel(bookingId, token) {
  const call = request(app).post(`/api/bookings/${bookingId}/cancel`);
  return token ? call.set('Authorization', `Bearer ${token}`) : call;
}

let buyer;
let otherUser;
let buyerToken;
let otherToken;

beforeEach(async () => {
  buyer = await createUser('buyer@example.com');
  otherUser = await createUser('other@example.com');
  buyerToken = signToken(buyer);
  otherToken = signToken(otherUser);
});

describe('POST /api/events/:id/book', () => {
  it('lets an authenticated user book tickets', async () => {
    const event = await seedEvent();

    const response = await book(event.id, { tickets: 2 }, buyerToken);

    expect(response.status).toBe(201);
    expect(response.body.booking).toMatchObject({
      tickets: 2,
      totalPrice: 3000,
      status: 'confirmed',
    });
    expect(response.body.booking.id).toBeDefined();
    expect(new Date(response.body.booking.bookingDate).getTime()).not.toBeNaN();

    const stored = await Booking.findById(response.body.booking.id);
    expect(stored.user.toString()).toBe(buyer.id);
    expect(stored.event.toString()).toBe(event.id);
  });

  it('rejects an unauthenticated request with 401', async () => {
    const event = await seedEvent();

    const response = await book(event.id, { tickets: 1 }, null);

    expect(response.status).toBe(401);
    await expect(Booking.countDocuments()).resolves.toBe(0);
  });

  it('returns 404 when the event does not exist', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();

    const response = await book(missingId, { tickets: 1 }, buyerToken);

    expect(response.status).toBe(404);
    expect(response.body.error.message).toMatch(/event not found/i);
  });

  it('returns 400 for an invalid event id', async () => {
    const response = await book('not-a-valid-id', { tickets: 1 }, buyerToken);

    expect(response.status).toBe(400);
  });

  it('rejects a request with no ticket quantity', async () => {
    const event = await seedEvent();

    const response = await book(event.id, {}, buyerToken);

    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('Validation failed');
    expect(response.body.error.details.join(' ')).toMatch(/ticket/i);
  });

  it('rejects zero, negative and decimal ticket quantities', async () => {
    const event = await seedEvent();
    const quantities = [0, -3, 1.5, 'two', null];

    const responses = await Promise.all(
      quantities.map((tickets) => book(event.id, { tickets }, buyerToken))
    );

    responses.forEach((response) => expect(response.status).toBe(400));
    await expect(Event.findById(event.id).then((found) => found.seatsAvailable)).resolves.toBe(50);
    await expect(Booking.countDocuments()).resolves.toBe(0);
  });

  it('rejects a booking for more tickets than the seats available', async () => {
    const event = await seedEvent({ seatsAvailable: 5 });

    const response = await book(event.id, { tickets: 6 }, buyerToken);

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/seat/i);
    await expect(Event.findById(event.id).then((found) => found.seatsAvailable)).resolves.toBe(5);
  });

  it('rejects a past event', async () => {
    const event = await seedEvent({ dateTime: daysFromNow(-1) });

    const response = await book(event.id, { tickets: 1 }, buyerToken);

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/started|past/i);
    await expect(Event.findById(event.id).then((found) => found.seatsAvailable)).resolves.toBe(50);
  });

  it('rejects an event that has already started', async () => {
    const event = await seedEvent({ dateTime: new Date(Date.now() - 60 * 1000) });

    const response = await book(event.id, { tickets: 1 }, buyerToken);

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/started|past/i);
  });

  it('decreases the available seats by the number of tickets', async () => {
    const event = await seedEvent({ seatsAvailable: 20 });

    const response = await book(event.id, { tickets: 3 }, buyerToken);

    expect(response.status).toBe(201);
    await expect(Event.findById(event.id).then((found) => found.seatsAvailable)).resolves.toBe(17);
  });

  it('calculates the total price on the backend and ignores client values', async () => {
    const event = await seedEvent({ ticketPrice: 1250 });

    const response = await book(
      event.id,
      { tickets: 4, totalPrice: 1, user: otherUser.id, status: 'cancelled' },
      buyerToken
    );

    expect(response.status).toBe(201);
    expect(response.body.booking.totalPrice).toBe(5000);
    expect(response.body.booking.status).toBe('confirmed');

    const stored = await Booking.findById(response.body.booking.id);
    expect(stored.user.toString()).toBe(buyer.id);
    expect(stored.totalPrice).toBe(5000);
  });

  it('keeps the price snapshot when the event price changes later', async () => {
    const event = await seedEvent({ ticketPrice: 1500 });

    const response = await book(event.id, { tickets: 2 }, buyerToken);
    await Event.updateOne({ _id: event.id }, { $set: { ticketPrice: 9000 } });

    const stored = await Booking.findById(response.body.booking.id);
    expect(stored.totalPrice).toBe(3000);
  });

  it('does not deduct seats or create a booking when the booking fails', async () => {
    const event = await seedEvent({ seatsAvailable: 2 });

    const response = await book(event.id, { tickets: 3 }, buyerToken);

    expect(response.status).toBe(409);
    await expect(Event.findById(event.id).then((found) => found.seatsAvailable)).resolves.toBe(2);
    await expect(Booking.countDocuments()).resolves.toBe(0);
  });

  it('cannot oversell seats under concurrent requests', async () => {
    const event = await seedEvent({ seatsAvailable: 5 });

    const responses = await Promise.all(
      Array.from({ length: 10 }, () => book(event.id, { tickets: 1 }, buyerToken))
    );

    const created = responses.filter((response) => response.status === 201);
    const rejected = responses.filter((response) => response.status === 409);

    expect(created).toHaveLength(5);
    expect(rejected).toHaveLength(5);
    await expect(Event.findById(event.id).then((found) => found.seatsAvailable)).resolves.toBe(0);
    await expect(Booking.countDocuments({ status: 'confirmed' })).resolves.toBe(5);
  });
});

describe('GET /api/bookings/me', () => {
  it('returns only the bookings of the authenticated user', async () => {
    const event = await seedEvent({ seatsAvailable: 30 });
    await book(event.id, { tickets: 1 }, buyerToken);
    await book(event.id, { tickets: 2 }, buyerToken);
    await book(event.id, { tickets: 3 }, otherToken);

    const response = await myBookings(buyerToken);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(2);
    response.body.bookings.forEach((booking) => {
      expect(booking.tickets).not.toBe(3);
    });
  });

  it('rejects an unauthenticated request with 401', async () => {
    const response = await myBookings(null);

    expect(response.status).toBe(401);
  });

  it('includes the event details in each booking', async () => {
    const event = await seedEvent({ name: 'Jazz Evening', venue: 'Mumbai Hall' });
    await book(event.id, { tickets: 1 }, buyerToken);

    const response = await myBookings(buyerToken);
    const booking = response.body.bookings[0];

    expect(booking.event).toMatchObject({
      name: 'Jazz Evening',
      venue: 'Mumbai Hall',
      ticketPrice: 1500,
    });
    expect(booking.status).toBe('confirmed');
    expect(booking.totalPrice).toBe(1500);
    expect(booking.bookingDate).toBeDefined();
  });

  it('returns the newest booking first', async () => {
    const event = await seedEvent({ seatsAvailable: 30 });
    const first = await book(event.id, { tickets: 1 }, buyerToken);
    const second = await book(event.id, { tickets: 2 }, buyerToken);
    const third = await book(event.id, { tickets: 3 }, buyerToken);

    const response = await myBookings(buyerToken);

    expect(response.body.bookings.map((booking) => booking.id)).toEqual([
      third.body.booking.id,
      second.body.booking.id,
      first.body.booking.id,
    ]);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('lets the booking owner cancel a booking', async () => {
    const event = await seedEvent({ seatsAvailable: 10 });
    const created = await book(event.id, { tickets: 3 }, buyerToken);

    const response = await cancel(created.body.booking.id, buyerToken);

    expect(response.status).toBe(200);
    expect(response.body.booking.status).toBe('cancelled');
    await expect(Event.findById(event.id).then((found) => found.seatsAvailable)).resolves.toBe(10);
  });

  it('rejects an unauthenticated request with 401', async () => {
    const event = await seedEvent({ seatsAvailable: 10 });
    const created = await book(event.id, { tickets: 2 }, buyerToken);

    const response = await cancel(created.body.booking.id, null);

    expect(response.status).toBe(401);
  });

  it('rejects a different user with 403 and restores no seats', async () => {
    const event = await seedEvent({ seatsAvailable: 10 });
    const created = await book(event.id, { tickets: 2 }, buyerToken);

    const response = await cancel(created.body.booking.id, otherToken);

    expect(response.status).toBe(403);
    const stored = await Booking.findById(created.body.booking.id);
    expect(stored.status).toBe('confirmed');
    await expect(Event.findById(event.id).then((found) => found.seatsAvailable)).resolves.toBe(8);
  });

  it('returns 404 for a missing booking and 400 for an invalid id', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();

    const missing = await cancel(missingId, buyerToken);
    const badId = await cancel('not-a-valid-id', buyerToken);

    expect(missing.status).toBe(404);
    expect(missing.body.error.message).toMatch(/booking not found/i);
    expect(badId.status).toBe(400);
  });

  it('rejects a second cancellation without restoring seats twice', async () => {
    const event = await seedEvent({ seatsAvailable: 10 });
    const created = await book(event.id, { tickets: 3 }, buyerToken);

    const first = await cancel(created.body.booking.id, buyerToken);
    const second = await cancel(created.body.booking.id, buyerToken);

    expect(first.status).toBe(200);
    expect(second.status).toBe(409);
    expect(second.body.error.message).toMatch(/already cancelled/i);
    await expect(Event.findById(event.id).then((found) => found.seatsAvailable)).resolves.toBe(10);
  });

  it('rejects a cancellation after the event has started', async () => {
    const event = await seedEvent({ seatsAvailable: 10, dateTime: daysFromNow(1) });
    const created = await book(event.id, { tickets: 2 }, buyerToken);

    await Event.updateOne({ _id: event.id }, { $set: { dateTime: new Date(Date.now() - 1000) } });

    const response = await cancel(created.body.booking.id, buyerToken);

    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/started/i);

    const stored = await Booking.findById(created.body.booking.id);
    expect(stored.status).toBe('confirmed');
    await expect(Event.findById(event.id).then((found) => found.seatsAvailable)).resolves.toBe(8);
  });

  it('restores exactly the booked number of seats', async () => {
    const event = await seedEvent({ seatsAvailable: 25 });
    await book(event.id, { tickets: 5 }, buyerToken);
    const second = await book(event.id, { tickets: 4 }, buyerToken);

    await cancel(second.body.booking.id, buyerToken);

    await expect(Event.findById(event.id).then((found) => found.seatsAvailable)).resolves.toBe(20);
  });

  it('does not restore seats when the cancellation fails', async () => {
    const event = await seedEvent({ seatsAvailable: 12 });
    const created = await book(event.id, { tickets: 2 }, buyerToken);
    await Event.updateOne({ _id: event.id }, { $set: { dateTime: new Date(Date.now() - 1000) } });

    const response = await cancel(created.body.booking.id, buyerToken);

    expect(response.status).toBe(409);
    await expect(Event.findById(event.id).then((found) => found.seatsAvailable)).resolves.toBe(10);
  });

  it('cannot restore seats twice under concurrent cancellations', async () => {
    const event = await seedEvent({ seatsAvailable: 10 });
    const created = await book(event.id, { tickets: 4 }, buyerToken);

    const responses = await Promise.all([
      cancel(created.body.booking.id, buyerToken),
      cancel(created.body.booking.id, buyerToken),
    ]);

    const succeeded = responses.filter((response) => response.status === 200);
    const rejected = responses.filter((response) => response.status === 409);

    expect(succeeded).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    await expect(Event.findById(event.id).then((found) => found.seatsAvailable)).resolves.toBe(10);
    await expect(Booking.findById(created.body.booking.id).then((found) => found.status)).resolves.toBe(
      'cancelled'
    );
  });
});
