const config = require('./config/env');
const { connectDatabase } = require('./config/db');
const app = require('./app');

/**
 * Entry point: connect to MongoDB first, then listen.
 * If the database is not reachable we exit, because the API cannot work
 * without it.
 */
async function start() {
  try {
    // Fail before connecting when a required setting is missing.
    config.assertRequiredConfig();
    await connectDatabase();
    console.log('Connected to MongoDB');

    app.listen(config.port, () => {
      console.log(`API listening on http://127.0.0.1:${config.port}`);
    });
  } catch (error) {
    console.error('Failed to start the API:', error.message);
    process.exit(1);
  }
}

start();
