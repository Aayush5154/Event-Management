const mongoose = require('mongoose');

const User = require('../models/User');
const AppError = require('../utils/AppError');
const { verifyToken } = require('../utils/jwt');

/**
 * Reads "Authorization: Bearer <token>", verifies it and loads the user.
 * The user is read from the database, so a deleted user or a changed role takes
 * effect at once, even if an old token still exists.
 */
async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  const token = match?.[1]?.trim();

  if (!token) {
    return next(new AppError('Authentication required', 401));
  }

  let payload;

  try {
    payload = verifyToken(token);
  } catch (error) {
    return next(new AppError('Invalid or expired token', 401));
  }

  if (!payload?.sub || !mongoose.isValidObjectId(payload.sub)) {
    return next(new AppError('Invalid or expired token', 401));
  }

  const user = await User.findById(payload.sub);

  if (!user) {
    return next(new AppError('Invalid or expired token', 401));
  }

  req.user = user;
  return next();
}

module.exports = authenticate;
