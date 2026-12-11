const config = require('../config/env');

/**
 * Central error handler. Every error passes through here, so responses keep
 * one shape: { error: { message, details? } }.
 * A 4-argument handler is how Express recognises error middleware.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  // Mongoose validation errors are client mistakes, not server faults.
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((item) => item.message);
  }

  // A duplicate key means a unique field (for example an email) is taken.
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    const label = field === 'email' ? 'Email' : `A record with this ${field}`;
    message = `${label} already exists`;
  }

  // An invalid ObjectId is a malformed request.
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  }

  // express.json reports malformed or oversized bodies with a "type" marker.
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body must be valid JSON';
  }

  if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large';
  }

  // Unknown failures may contain database or stack details. Keep the public
  // message generic; the full error is still logged below.
  if (statusCode >= 500 && !err.isOperational) {
    message = 'Internal server error';
  }

  if (statusCode >= 500 && config.nodeEnv !== 'test') {
    console.error(err);
  }

  const body = { error: { message } };
  if (details) {
    body.error.details = details;
  }

  res.status(statusCode).json(body);
}

module.exports = errorHandler;
