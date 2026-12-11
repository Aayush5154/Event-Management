const mongoose = require('mongoose');

function readNumber(value) {
  if (typeof value === 'number') {
    return value;
  }

  if (typeof value === 'string' && value.trim() !== '') {
    return Number(value);
  }

  return NaN;
}

/**
 * Validates the body of POST /api/events/:id/book.
 * Only the ticket count is read. A price, user id or status in the body is
 * ignored, because the backend decides those values.
 */
function validateTicketQuantity(body = {}) {
  const details = [];
  const tickets = readNumber(body.tickets);

  if (!Number.isInteger(tickets) || tickets < 1) {
    details.push('Tickets must be a whole number of at least 1');
  }

  return { details, value: { tickets } };
}

/** MongoDB ids have a fixed shape. A bad id is a client mistake, not a 404. */
function isValidId(value) {
  return typeof value === 'string' && mongoose.isValidObjectId(value);
}

module.exports = { validateTicketQuantity, isValidId };
