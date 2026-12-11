const AppError = require('../utils/AppError');
const { validateEvent, validateEventQuery, validateSeatQuantity } = require('../validators/eventValidator');
const eventService = require('../services/eventService');

/** Stops the request with a 400 when the validator found problems. */
function ensureValid(details) {
  if (details.length > 0) {
    throw new AppError('Validation failed', 400, details);
  }
}

/**
 * POST /api/events (admin only)
 */
async function createEvent(req, res) {
  const { details, value } = validateEvent(req.body);
  ensureValid(details);

  const event = await eventService.createEvent(value);

  res.status(201).json({ event });
}

/**
 * GET /api/events
 */
async function listEvents(req, res) {
  const { details, value } = validateEventQuery(req.query);
  ensureValid(details);

  const result = await eventService.listUpcomingEvents(value);

  res.status(200).json(result);
}

/**
 * GET /api/events/search
 */
async function searchEvents(req, res) {
  const { details, value } = validateEventQuery(req.query);
  ensureValid(details);

  const result = await eventService.searchEvents(value);

  res.status(200).json(result);
}

/**
 * GET /api/events/:id
 */
async function getEvent(req, res) {
  const event = await eventService.getEvent(req.params.id);

  res.status(200).json({ event });
}

/**
 * PUT /api/events/:id (admin only)
 */
async function updateEvent(req, res) {
  const { details, value } = validateEvent(req.body, { partial: true });
  ensureValid(details);

  const event = await eventService.updateEvent(req.params.id, value);

  res.status(200).json({ event });
}

/**
 * DELETE /api/events/:id (admin only)
 */
async function deleteEvent(req, res) {
  const event = await eventService.deleteEvent(req.params.id);

  res.status(200).json({ message: 'Event deleted', eventId: event.id });
}

/**
 * POST /api/events/:id/add-seats (admin only)
 */
async function addSeats(req, res) {
  const { details, value } = validateSeatQuantity(req.body);
  ensureValid(details);

  const event = await eventService.addSeats(req.params.id, value.seats);

  res.status(200).json({ event });
}

module.exports = {
  createEvent,
  listEvents,
  searchEvents,
  getEvent,
  updateEvent,
  deleteEvent,
  addSeats,
};
