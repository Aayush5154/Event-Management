const AppError = require('../utils/AppError');

/**
 * Allows only users whose stored role is "admin".
 * It must run after authenticate, which sets req.user.
 */
function requireAdmin(req, res, next) {
  if (!req.user) {
    return next(new AppError('Authentication required', 401));
  }

  if (req.user.role !== 'admin') {
    return next(new AppError('Admin access required', 403));
  }

  return next();
}

module.exports = requireAdmin;
