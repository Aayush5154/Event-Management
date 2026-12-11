const Booking = require('../models/Booking');
const Event = require('../models/Event');
const AppError = require('../utils/AppError');
const withTransaction = require('../utils/withTransaction');

// Only these event fields are useful to a booking response.
const EVENT_FIELDS = 'name eventCode venue category dateTime ticketPrice';

const ALREADY_CANCELLED_MESSAGE = 'This booking is already cancelled';
const EVENT_STARTED_MESSAGE = 'The event has already started, so this booking cannot be cancelled';

/** Rounds money to two decimals, so 0.1 * 3 does not store 0.30000000000000004. */
function calculateTotalPrice(ticketPrice, tickets) {
  return Math.round(ticketPrice * tickets * 100) / 100;
}

/**
 * Books tickets for one user.
 *
 * The seat check and the seat deduction are ONE database operation:
 *   findOneAndUpdate({ seats..., dateTime future... }, { $inc: { seats: -n } })
 * MongoDB applies it atomically, so two requests can never both take the last
 * seat. The booking is created in the same transaction, so a failed booking
 * puts the seats back.
 */
async function bookTickets({ eventId, userId, tickets }) {
  return withTransaction(async (session) => {
    const now = new Date();

    const event = await Event.findOneAndUpdate(
      {
        _id: eventId,
        dateTime: { $gt: now },
        seatsAvailable: { $gte: tickets },
      },
      { $inc: { seatsAvailable: -tickets } },
      { returnDocument: 'after', session }
    );

    // No event matched. Read it once to say exactly why.
    if (!event) {
      const existing = await Event.findById(eventId).session(session);

      if (!existing) {
        throw new AppError('Event not found', 404);
      }

      if (existing.dateTime <= now) {
        throw new AppError('This event has already started', 409);
      }

      throw new AppError('Not enough seats available for this booking', 409);
    }

    const [booking] = await Booking.create(
      [
        {
          user: userId,
          event: event._id,
          tickets,
          totalPrice: calculateTotalPrice(event.ticketPrice, tickets),
        },
      ],
      { session }
    );

    return booking.populate({ path: 'event', select: EVENT_FIELDS });
  });
}

/** Returns only this user's bookings, newest first. */
async function listMyBookings(userId) {
  return Booking.find({ user: userId })
    .sort({ createdAt: -1 })
    .populate({ path: 'event', select: EVENT_FIELDS });
}

/**
 * Cancels one booking and returns its tickets to the event.
 *
 * The booking must still be "confirmed" at the moment of the update. That
 * condition is checked by the database, so two cancel requests cannot both
 * succeed and give the seats back twice.
 */
async function cancelBooking({ bookingId, userId }) {
  return withTransaction(async (session) => {
    const booking = await Booking.findById(bookingId)
      .populate({ path: 'event', select: EVENT_FIELDS })
      .session(session);

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    if (booking.user.toString() !== userId.toString()) {
      throw new AppError('You can only cancel your own bookings', 403);
    }

    if (booking.status !== 'confirmed') {
      throw new AppError(ALREADY_CANCELLED_MESSAGE, 409);
    }

    if (!booking.event || booking.event.dateTime <= new Date()) {
      throw new AppError(EVENT_STARTED_MESSAGE, 409);
    }

    const update = await Booking.updateOne(
      { _id: booking._id, user: userId, status: 'confirmed' },
      { $set: { status: 'cancelled' } },
      { session }
    );

    // Another request cancelled it first between the read and this update.
    if (update.modifiedCount !== 1) {
      throw new AppError(ALREADY_CANCELLED_MESSAGE, 409);
    }

    await Event.updateOne(
      { _id: booking.event._id },
      { $inc: { seatsAvailable: booking.tickets } },
      { session }
    );

    booking.status = 'cancelled';
    return booking;
  });
}

module.exports = { bookTickets, listMyBookings, cancelBooking };
