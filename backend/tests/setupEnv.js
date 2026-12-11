// Runs before every test file, so tests never depend on a real .env file.
process.env.NODE_ENV = 'test';

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test-only-secret';
}
