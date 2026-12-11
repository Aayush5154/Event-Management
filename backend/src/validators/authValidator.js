const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

function readString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Validates a registration body and returns clean values.
 * The role is never read from the body, so a client cannot ask for admin.
 */
function validateRegister(body = {}) {
  const details = [];

  const name = readString(body.name);
  const email = readString(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name) {
    details.push('Name is required');
  }

  if (!email) {
    details.push('Email is required');
  } else if (!EMAIL_PATTERN.test(email)) {
    details.push('Email must be a valid email address');
  }

  if (!password) {
    details.push('Password is required');
  } else {
    if (password.length < MIN_PASSWORD_LENGTH) {
      details.push(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long`);
    }
    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      details.push('Password must contain at least one letter and one number');
    }
  }

  return { details, value: { name, email, password } };
}

/**
 * Validates a login body. Weak-password rules do not apply here, because the
 * password is only compared, not stored.
 */
function validateLogin(body = {}) {
  const details = [];

  const email = readString(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email) {
    details.push('Email is required');
  } else if (!EMAIL_PATTERN.test(email)) {
    details.push('Email must be a valid email address');
  }

  if (!password) {
    details.push('Password is required');
  }

  return { details, value: { email, password } };
}

module.exports = { validateRegister, validateLogin };
