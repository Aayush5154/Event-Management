/**
 * An error with an HTTP status code.
 * Services and route handlers throw this to send predictable client errors:
 * throw new AppError('Event not found', 404)
 */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

module.exports = AppError;
