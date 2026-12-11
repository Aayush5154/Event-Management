/**
 * An error with an HTTP status code and optional details.
 * Services and route handlers throw this to send predictable client errors:
 * throw new AppError('Event not found', 404)
 */
class AppError extends Error {
  constructor(message, statusCode = 500, details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}

module.exports = AppError;
