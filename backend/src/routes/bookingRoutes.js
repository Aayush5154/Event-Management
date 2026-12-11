const express = require('express');

const authenticate = require('../middleware/authMiddleware');
const { listMyBookings, cancelBooking } = require('../controllers/bookingController');

const router = express.Router();

// Every booking route needs a logged-in user.
router.get('/me', authenticate, listMyBookings);
router.post('/:id/cancel', authenticate, cancelBooking);

module.exports = router;
