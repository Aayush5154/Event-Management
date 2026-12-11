const User = require('../models/User');
const AppError = require('../utils/AppError');
const { signToken } = require('../utils/jwt');

/**
 * Creates a user with the default "user" role.
 * The email is checked first to give a clear message. The unique index still
 * protects against two requests racing at the same moment.
 */
async function registerUser({ name, email, password }) {
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new AppError('Email is already registered', 409);
  }

  const user = await User.create({ name, email, password });
  return user;
}

/**
 * Checks an email and password pair and returns the user plus a token.
 * Both failure cases throw the same error, so an attacker cannot learn which
 * emails are registered.
 */
async function loginUser({ email, password }) {
  const invalidCredentials = new AppError('Invalid email or password', 401);

  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    throw invalidCredentials;
  }

  const passwordMatches = await user.comparePassword(password);

  if (!passwordMatches) {
    throw invalidCredentials;
  }

  const token = signToken(user);

  // The hash was loaded only for the comparison. Keep it out of the response.
  user.password = undefined;

  return { user, token };
}

module.exports = { registerUser, loginUser };
