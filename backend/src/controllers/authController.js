const AppError = require('../utils/AppError');
const { validateRegister, validateLogin } = require('../validators/authValidator');
const { registerUser, loginUser } = require('../services/authService');

/** Stops the request with a 400 when the validator found problems. */
function ensureValid(details) {
  if (details.length > 0) {
    throw new AppError('Validation failed', 400, details);
  }
}

/**
 * POST /api/auth/register
 */
async function register(req, res) {
  const { details, value } = validateRegister(req.body);
  ensureValid(details);

  const user = await registerUser(value);

  res.status(201).json({ user });
}

/**
 * POST /api/auth/login
 */
async function login(req, res) {
  const { details, value } = validateLogin(req.body);
  ensureValid(details);

  const { user, token } = await loginUser(value);

  res.status(200).json({ user, token });
}

module.exports = { register, login };
