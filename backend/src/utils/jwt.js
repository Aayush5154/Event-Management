const jwt = require('jsonwebtoken');
const config = require('../config/env');

/**
 * Signs a short-lived token for a user.
 * The token carries the user id and role, but the API still reads the role from
 * the database on each request, so a token cannot grant rights by itself.
 */
function signToken(user) {
  if (!config.jwtSecret) {
    throw new Error('JWT_SECRET is not set');
  }

  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

function verifyToken(token) {
  if (!config.jwtSecret) {
    throw new Error('JWT_SECRET is not set');
  }

  // Pin the algorithm, so a forged token cannot choose a weaker one.
  return jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
}

module.exports = { signToken, verifyToken };
