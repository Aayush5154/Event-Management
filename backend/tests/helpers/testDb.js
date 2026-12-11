const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let memoryServer;

/**
 * Starts a throwaway MongoDB in memory and connects Mongoose to it.
 * Tests never touch the real Atlas database, so test data cannot leak.
 */
async function connect() {
  memoryServer = await MongoMemoryServer.create();
  await mongoose.connect(memoryServer.getUri(), {
    // Workaround for a driver 7.6+ bug: it loads "os" with a dynamic import,
    // which Jest blocks, so the handshake would fail. Test-only option.
    runtimeAdapters: { os: require('os') },
  });
}

async function clear() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

async function disconnect() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await memoryServer.stop();
}

module.exports = { connect, clear, disconnect };
