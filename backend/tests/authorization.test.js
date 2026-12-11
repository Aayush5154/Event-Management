const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');

const User = require('../src/models/User');
const config = require('../src/config/env');
const authenticate = require('../src/middleware/authMiddleware');
const requireAdmin = require('../src/middleware/adminMiddleware');
const errorHandler = require('../src/middleware/errorHandler');
const { connect, clear, disconnect } = require('./helpers/testDb');

beforeAll(connect);
afterEach(clear);
afterAll(disconnect);

/**
 * A tiny app with two protected routes. It lets us test the middleware on its
 * own, before the event routes exist.
 */
function buildTestApp() {
  const app = express();
  app.use(express.json());

  app.get('/protected', authenticate, (req, res) => {
    res.json({ userId: req.user.id, role: req.user.role });
  });

  app.get('/admin-only', authenticate, requireAdmin, (req, res) => {
    res.json({ message: 'admin content' });
  });

  app.use(errorHandler);
  return app;
}

const testApp = buildTestApp();

async function createUser(role = 'user') {
  return User.create({
    name: 'Test User',
    email: `${role}-${Date.now()}-${Math.random()}@example.com`,
    password: 'Password123',
    role,
  });
}

function tokenFor(user) {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: '1h',
  });
}

describe('Authentication middleware', () => {
  it('rejects a request with no token', async () => {
    const response = await request(testApp).get('/protected');

    expect(response.status).toBe(401);
    expect(response.body.error.message).toMatch(/authentication required/i);
  });

  it('rejects an invalid token', async () => {
    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', 'Bearer not-a-real-token');

    expect(response.status).toBe(401);
    expect(response.body.error.message).toMatch(/invalid or expired token/i);
  });

  it('rejects a token signed with the wrong secret', async () => {
    const user = await createUser();
    const token = jwt.sign({ sub: user.id }, 'the-wrong-secret', { expiresIn: '1h' });

    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
  });

  it('rejects a malformed Authorization header', async () => {
    const user = await createUser();

    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', tokenFor(user));

    expect(response.status).toBe(401);
  });

  it('accepts a valid token and attaches the user', async () => {
    const user = await createUser();

    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${tokenFor(user)}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ userId: user.id, role: 'user' });
  });

  it('rejects a token whose user no longer exists', async () => {
    const user = await createUser();
    const token = tokenFor(user);
    await User.deleteOne({ _id: user.id });

    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
  });
});

describe('Admin middleware', () => {
  it('returns 403 when a normal user calls an admin route', async () => {
    const user = await createUser('user');

    const response = await request(testApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${tokenFor(user)}`);

    expect(response.status).toBe(403);
    expect(response.body.error.message).toMatch(/admin access required/i);
  });

  it('allows an admin user to call an admin route', async () => {
    const admin = await createUser('admin');

    const response = await request(testApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: 'admin content' });
  });

  it('uses the role stored in the database, not the role in the token', async () => {
    const user = await createUser('user');
    const forgedToken = jwt.sign({ sub: user.id, role: 'admin' }, config.jwtSecret, {
      expiresIn: '1h',
    });

    const response = await request(testApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${forgedToken}`);

    expect(response.status).toBe(403);
  });
});
