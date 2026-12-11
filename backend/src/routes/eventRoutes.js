const express = require('express');

const authenticate = require('../middleware/authMiddleware');
const requireAdmin = require('../middleware/adminMiddleware');
const {
  createEvent,
  listEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
} = require('../controllers/eventController');

const router = express.Router();

// Reading events is public: the frontend shows the list before a user logs in.
router.get('/', listEvents);
// "/search" is declared before the "/:id" routes, so it is never read as an id.
router.get('/search', searchEvents);

// Every write needs a valid token and the admin role.
router.post('/', authenticate, requireAdmin, createEvent);
router.put('/:id', authenticate, requireAdmin, updateEvent);
router.delete('/:id', authenticate, requireAdmin, deleteEvent);
router.post('/:id/add-seats', authenticate, requireAdmin, addSeats);

module.exports = router;
