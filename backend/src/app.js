const express = require('express');
const cors = require('cors');

const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const notFoundHandler = require('./middleware/notFoundHandler');
const errorHandler = require('./middleware/errorHandler');

/**
 * Builds the Express app without opening a connection or a port.
 * Tests import this factory, so they stay fast and independent of the database.
 */
function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);

  // Unknown routes and all errors use the same JSON error shape.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = createApp();
