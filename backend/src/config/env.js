const path = require('path');

require('dotenv').config({
  path: path.resolve(__dirname, '../../.env'),
  quiet: true,
});

const DEFAULT_CORS_ORIGINS = 'http://127.0.0.1:5173,http://localhost:5173';

/**
 * Reads configuration from the environment once, so the rest of the app
 * never touches process.env directly. Values are not logged.
 */
const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  // Comma-separated list of browser origins allowed to call this API.
  // The default is the local Vite dev server.
  corsOrigins: (process.env.CORS_ORIGIN || DEFAULT_CORS_ORIGINS)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};

/**
 * Stops the process at startup when a setting without a safe default is
 * missing. This is better than failing later on the first request.
 */
function assertRequiredConfig() {
  const missing = [];

  if (!config.mongoUri) {
    missing.push('MONGODB_URI');
  }

  if (!config.jwtSecret) {
    missing.push('JWT_SECRET');
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

module.exports = config;
module.exports.assertRequiredConfig = assertRequiredConfig;
