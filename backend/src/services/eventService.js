const Booking = require('../models/Booking');
const Event = require('../models/Event');
const AppError = require('../utils/AppError');

const DUPLICATE_CODE_MESSAGE = 'An event with this event code already exists';

/** Turns any input into a safe literal pattern, so a "." matches only a dot. */
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Checks the event code before a save, to give a clear message.
 * The unique index still protects against two requests that race.
 */
async function ensureCodeIsFree(eventCode, excludeId) {
  const filter = { eventCode };

  if (excludeId) {
    filter._id = { $ne: excludeId };
  }

  const existing = await Event.findOne(filter);

  if (existing) {
    throw new AppError(DUPLICATE_CODE_MESSAGE, 409);
  }
}

/** Converts a MongoDB duplicate-key error into one clear 409 error. */
function rethrowDuplicateCode(error) {
  if (error.code === 11000) {
    throw new AppError(DUPLICATE_CODE_MESSAGE, 409);
  }

  throw error;
}

function buildPagination(page, limit, total) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

/** Runs one filter with a stable order and the requested page. */
async function findPage(filter, page, limit) {
  const skip = (page - 1) * limit;

  const [events, total] = await Promise.all([
    Event.find(filter).sort({ dateTime: 1 }).skip(skip).limit(limit),
    Event.countDocuments(filter),
  ]);

  return { events, pagination: buildPagination(page, limit, total) };
}

/** Creates an event. The code must be new. */
async function createEvent(values) {
  await ensureCodeIsFree(values.eventCode);

  try {
    return await Event.create(values);
  } catch (error) {
    return rethrowDuplicateCode(error);
  }
}

/**
 * Lists events that have not started yet.
 * Old events stay in the database for their bookings, but they are hidden here.
 */
async function listUpcomingEvents({ page, limit }) {
  const filter = { dateTime: { $gt: new Date() } };

  return findPage(filter, page, limit);
}

/**
 * Searches upcoming events. Every filter that is present is added to the same
 * query, so MongoDB combines them with AND.
 */
async function searchEvents({ name, venue, category, startDate, endDate, minPrice, maxPrice, page, limit }) {
  const filter = {};

  // "No past events" applies to search too.
  const startsAfter = startDate && startDate > new Date() ? startDate : new Date();
  filter.dateTime = { $gt: startsAfter };
  if (endDate) {
    filter.dateTime.$lte = endDate;
  }

  if (name) {
    filter.name = { $regex: escapeRegExp(name), $options: 'i' };
  }

  if (venue) {
    filter.venue = { $regex: escapeRegExp(venue), $options: 'i' };
  }

  if (category) {
    filter.category = category;
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.ticketPrice = {};
    if (minPrice !== undefined) {
      filter.ticketPrice.$gte = minPrice;
    }
    if (maxPrice !== undefined) {
      filter.ticketPrice.$lte = maxPrice;
    }
  }

  return findPage(filter, page, limit);
}

async function findEventOrFail(id) {
  const event = await Event.findById(id);

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  return event;
}

/** Returns one event, whatever its date. The details page refreshes with this. */
async function getEvent(id) {
  return findEventOrFail(id);
}

/** Updates only the fields that were sent. */
async function updateEvent(id, values) {
  const event = await findEventOrFail(id);

  if (values.eventCode && values.eventCode !== event.eventCode) {
    await ensureCodeIsFree(values.eventCode, event.id);
  }

  Object.assign(event, values);

  try {
    return await event.save();
  } catch (error) {
    return rethrowDuplicateCode(error);
  }
}

/**
 * Deletes an event.
 * An event with confirmed bookings is kept, because deleting it would leave
 * those bookings without the event they belong to.
 */
async function deleteEvent(id) {
  const event = await Event.findById(id);

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  const confirmedBookings = await Booking.countDocuments({ event: event.id, status: 'confirmed' });

  if (confirmedBookings > 0) {
    throw new AppError('This event has confirmed bookings and cannot be deleted', 409);
  }

  await event.deleteOne();
  return event;
}

/** Adds seats in one atomic update, so two admins cannot overwrite each other. */
async function addSeats(id, seats) {
  const event = await Event.findByIdAndUpdate(
    id,
    { $inc: { seatsAvailable: seats } },
    { returnDocument: 'after', runValidators: true }
  );

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  return event;
}

module.exports = {
  createEvent,
  listUpcomingEvents,
  searchEvents,
  getEvent,
  updateEvent,
  deleteEvent,
  addSeats,
};
