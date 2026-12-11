const mongoose = require('mongoose');
const AppError = require('./AppError');

const CONFLICT_MESSAGE = 'Another request changed this data. Please try again.';

/**
 * MongoDB reports a temporary clash between two transactions with these markers.
 * Mongoose retries those on its own, but a clash can also reach us, so we turn it
 * into a normal 409 error instead of a 500.
 */
function isWriteConflict(error) {
  return (
    error.code === 112 ||
    error.codeName === 'WriteConflict' ||
    (typeof error.hasErrorLabel === 'function' &&
      error.hasErrorLabel('TransientTransactionError'))
  );
}

/**
 * Runs a piece of work inside a MongoDB transaction.
 *
 * The callback receives the session and must pass it to every query. When the
 * callback throws, the transaction is aborted, so nothing it did is saved.
 * The session is always ended, even on failure, so no connection is leaked.
 *
 * Database details are never sent to the client. Known mistakes stay as they
 * are, and everything else becomes a safe message.
 */
async function withTransaction(work) {
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      result = await work(session);
    });

    return result;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (isWriteConflict(error)) {
      throw new AppError(CONFLICT_MESSAGE, 409);
    }

    if (mongoose.connection.readyState !== 1) {
      throw new AppError('Database is not available', 503);
    }

    console.error(error);
    throw new AppError('Could not complete the transaction. Please try again.', 500);
  } finally {
    await session.endSession();
  }
}

module.exports = withTransaction;
