const express = require('express');

const router = express.Router();

/**
 * Liveness check. It does not touch the database, so it answers fast and
 * can be used by a host to confirm the process is running.
 */
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'event-ticket-booking-api',
  });
});

module.exports = router;
