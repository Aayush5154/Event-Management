const express = require('express');
const cors = require('cors');

const config = require('./config/env');
const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const notFoundHandler = require('./middleware/notFoundHandler');
const errorHandler = require('./middleware/errorHandler');

/**
 * Builds the Express app without opening a connection or a port.
 * Tests import this factory, so they stay fast and independent of the database.
 */
function createApp() {
  const app = express();

  // Do not advertise the framework in response headers.
  app.disable('x-powered-by');

  // Only the listed frontend origins may call this API from a browser.
  // Requests without an Origin header (curl, server-to-server) still work.
  app.use(cors({ origin: config.corsOrigins }));

  // A small body limit is enough for this API and limits abuse.
  app.use(express.json({ limit: '10kb' }));

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/bookings', bookingRoutes);

  // Unknown routes and all errors use the same JSON error shape.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = createApp();
