const mongoose = require('mongoose');
const config = require('./env');

/**
 * Opens one shared Mongoose connection.
 * It throws on a missing URL or a failed connection so startup can stop early
 * instead of serving requests without a database.
 */
async function connectDatabase(uri = config.mongoUri) {
  if (!uri) {
    throw new Error('MONGODB_URI is not set');
  }

  await mongoose.connect(uri);
  return mongoose.connection;
}

async function disconnectDatabase() {
  await mongoose.connection.close();
}

module.exports = { connectDatabase, disconnectDatabase };
