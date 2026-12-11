const AppError = require('../utils/AppError');
const { validateTicketQuantity, isValidId } = require('../validators/bookingValidator');
const bookingService = require('../services/bookingService');

function ensureValid(details) {
  if (details.length > 0) {
    throw new AppError('Validation failed', 400, details);
  }
}

/**
 * POST /api/events/:id/book
 */
async function bookTickets(req, res) {
  if (!isValidId(req.params.id)) {
    throw new AppError('Validation failed', 400, ['Event id is not valid']);
  }

  const { details, value } = validateTicketQuantity(req.body);
  ensureValid(details);

  const booking = await bookingService.bookTickets({
    eventId: req.params.id,
    // The owner always comes from the verified token, never from the body.
    userId: req.user.id,
    tickets: value.tickets,
  });

  res.status(201).json({ booking });
}

/**
 * GET /api/bookings/me
 */
async function listMyBookings(req, res) {
  const bookings = await bookingService.listMyBookings(req.user.id);

  res.status(200).json({ bookings });
}

/**
 * POST /api/bookings/:id/cancel
 */
async function cancelBooking(req, res) {
  if (!isValidId(req.params.id)) {
    throw new AppError('Validation failed', 400, ['Booking id is not valid']);
  }

  const booking = await bookingService.cancelBooking({
    bookingId: req.params.id,
    userId: req.user.id,
  });

  res.status(200).json({ booking });
}

module.exports = { bookTickets, listMyBookings, cancelBooking };
