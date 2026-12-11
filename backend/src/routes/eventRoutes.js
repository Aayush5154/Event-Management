const express = require('express');

const authenticate = require('../middleware/authMiddleware');
const requireAdmin = require('../middleware/adminMiddleware');
const { bookTickets } = require('../controllers/bookingController');
const {
  createEvent,
  listEvents,
  searchEvents,
  getEvent,
  updateEvent,
  deleteEvent,
  addSeats,
} = require('../controllers/eventController');

const router = express.Router();

// Reading events is public: the frontend shows the list before a user logs in.
router.get('/', listEvents);
// "/search" is declared before the "/:id" routes, so it is never read as an id.
router.get('/search', searchEvents);
// One event by id. It works for past events too, so a details page can open.
router.get('/:id', getEvent);

// Every write needs a valid token and the admin role.
router.post('/', authenticate, requireAdmin, createEvent);
router.put('/:id', authenticate, requireAdmin, updateEvent);
router.delete('/:id', authenticate, requireAdmin, deleteEvent);
router.post('/:id/add-seats', authenticate, requireAdmin, addSeats);

// Any logged-in user can book seats. The owner comes from the token.
router.post('/:id/book', authenticate, bookTickets);

module.exports = router;
