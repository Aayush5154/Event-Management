/**
 * Creates the first admin user from environment variables.
 * Registration always creates normal users, so this script is the safe way to
 * make an admin without trusting a request body.
 *
 * Usage: node src/scripts/createAdmin.js
 * Requires ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in the environment.
 */
const { connectDatabase, disconnectDatabase } = require('../config/db');
const User = require('../models/User');

async function createAdmin() {
  const name = process.env.ADMIN_NAME;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD first');
  }

  await connectDatabase();

  const existingUser = await User.findOne({ email: email.toLowerCase() });

  if (existingUser) {
    // A direct update avoids re-validating the hidden password field.
    await User.updateOne({ _id: existingUser._id }, { $set: { role: 'admin' } });
    console.log('Existing user promoted to admin');
    return;
  }

  await User.create({ name, email, password, role: 'admin' });
  console.log('Admin user created');
}

createAdmin()
  .catch((error) => {
    console.error('Could not create the admin user:', error.message);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
