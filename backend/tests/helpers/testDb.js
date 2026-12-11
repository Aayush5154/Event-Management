const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

let memoryServer;

/**
 * Starts a throwaway MongoDB in memory and connects Mongoose to it.
 *
 * A replica set (one member is enough) is required because bookings and
 * cancellations use transactions, and MongoDB only allows transactions on a
 * replica set. Tests never touch the real Atlas database.
 */
async function connect() {
  memoryServer = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });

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
