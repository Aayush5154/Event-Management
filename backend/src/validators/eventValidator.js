const { CATEGORIES } = require('../models/Event');

// Event codes stay simple, so they are easy to read and to type.
const EVENT_CODE_PATTERN = /^[A-Za-z0-9_-]{3,20}$/;

function readString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Reads a number from JSON or from a query string.
 * Returns NaN for anything that is not a usable number, and the caller reports
 * the problem in one clear message.
 */
function readNumber(value) {
  if (typeof value === 'number') {
    return value;
  }

  if (typeof value === 'string' && value.trim() !== '') {
    return Number(value);
  }

  return NaN;
}

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Parses a date from a Date object or an ISO string. Returns null when invalid. */
function readDate(value, { endOfDay = false } = {}) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === 'string' && value.trim() !== '') {
    const trimmed = value.trim();
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
      return null;
    }

    // A date-only "To date" (like 2027-01-20 from <input type="date">) should
    // cover the whole selected day instead of stopping at midnight.
    if (endOfDay && DATE_ONLY_PATTERN.test(trimmed)) {
      parsed.setUTCHours(23, 59, 59, 999);
    }

    return parsed;
  }

  return null;
}

/**
 * Validates event data.
 *
 * With partial = false (create), every field is required.
 * With partial = true (update), only the fields that are sent are checked, so a
 * client can change one value without resending the whole event.
 */
function validateEvent(body = {}, { partial = false } = {}) {
  const details = [];
  const value = {};
  const has = (field) => Object.prototype.hasOwnProperty.call(body, field);

  if (!partial || has('name')) {
    const name = readString(body.name);
    if (!name) {
      details.push('Name is required');
    } else {
      value.name = name;
    }
  }

  if (!partial || has('eventCode')) {
    const eventCode = readString(body.eventCode).toUpperCase();
    if (!eventCode) {
      details.push('Event code is required');
    } else if (!EVENT_CODE_PATTERN.test(eventCode)) {
      details.push('Event code must be 3-20 letters, numbers, hyphens or underscores');
    } else {
      value.eventCode = eventCode;
    }
  }

  if (!partial || has('venue')) {
    const venue = readString(body.venue);
    if (!venue) {
      details.push('Venue is required');
    } else {
      value.venue = venue;
    }
  }

  if (!partial || has('category')) {
    const category = readString(body.category).toLowerCase();
    if (!category) {
      details.push('Category is required');
    } else if (!CATEGORIES.includes(category)) {
      details.push(`Category must be one of: ${CATEGORIES.join(', ')}`);
    } else {
      value.category = category;
    }
  }

  if (!partial || has('dateTime')) {
    const dateTime = readDate(body.dateTime);
    if (!dateTime) {
      details.push('Date and time must be a valid date');
    } else {
      value.dateTime = dateTime;
    }
  }

  if (!partial || has('ticketPrice')) {
    const ticketPrice = readNumber(body.ticketPrice);
    if (!Number.isFinite(ticketPrice) || ticketPrice < 0) {
      details.push('Ticket price must be a non-negative number');
    } else {
      value.ticketPrice = ticketPrice;
    }
  }

  if (!partial || has('seatsAvailable')) {
    const seatsAvailable = readNumber(body.seatsAvailable);
    if (!Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
      details.push('Seats available must be a non-negative whole number');
    } else {
      value.seatsAvailable = seatsAvailable;
    }
  }

  if (partial && Object.keys(value).length === 0 && details.length === 0) {
    details.push('Provide at least one field to update');
  }

  return { details, value };
}

/** Validates the query string of GET /api/events/search. */
function validateEventQuery(query = {}) {
  const details = [];
  const value = {};

  const name = readString(query.name);
  if (name) {
    value.name = name;
  }

  const venue = readString(query.venue);
  if (venue) {
    value.venue = venue;
  }

  if (query.category !== undefined) {
    const category = readString(query.category).toLowerCase();
    if (!CATEGORIES.includes(category)) {
      details.push(`Category must be one of: ${CATEGORIES.join(', ')}`);
    } else {
      value.category = category;
    }
  }

  if (query.startDate !== undefined) {
    const startDate = readDate(query.startDate);
    if (!startDate) {
      details.push('startDate must be a valid date');
    } else {
      value.startDate = startDate;
    }
  }

  if (query.endDate !== undefined) {
    const endDate = readDate(query.endDate, { endOfDay: true });
    if (!endDate) {
      details.push('endDate must be a valid date');
    } else {
      value.endDate = endDate;
    }
  }

  if (value.startDate && value.endDate && value.startDate > value.endDate) {
    details.push('startDate must be before endDate');
  }

  if (query.minPrice !== undefined) {
    const minPrice = readNumber(query.minPrice);
    if (!Number.isFinite(minPrice) || minPrice < 0) {
      details.push('minPrice must be a non-negative number');
    } else {
      value.minPrice = minPrice;
    }
  }

  if (query.maxPrice !== undefined) {
    const maxPrice = readNumber(query.maxPrice);
    if (!Number.isFinite(maxPrice) || maxPrice < 0) {
      details.push('maxPrice must be a non-negative number');
    } else {
      value.maxPrice = maxPrice;
    }
  }

  if (value.minPrice !== undefined && value.maxPrice !== undefined && value.minPrice > value.maxPrice) {
    details.push('minPrice must not be greater than maxPrice');
  }

  const page = query.page === undefined ? 1 : readNumber(query.page);
  if (!Number.isInteger(page) || page < 1) {
    details.push('page must be a positive whole number');
  } else {
    value.page = page;
  }

  const limit = query.limit === undefined ? 10 : readNumber(query.limit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    details.push('limit must be a whole number between 1 and 100');
  } else {
    value.limit = limit;
  }

  return { details, value };
}

/** Validates the body of POST /api/events/:id/add-seats. */
function validateSeatQuantity(body = {}) {
  const details = [];
  const seats = readNumber(body.seats);

  if (!Number.isInteger(seats) || seats < 1) {
    details.push('Seats must be a whole number of at least 1');
  }

  return { details, value: { seats } };
}

module.exports = { validateEvent, validateEventQuery, validateSeatQuantity };
