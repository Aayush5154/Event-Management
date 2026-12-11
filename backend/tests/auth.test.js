const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = require('../src/app');
const User = require('../src/models/User');
const config = require('../src/config/env');
const { connect, clear, disconnect } = require('./helpers/testDb');

beforeAll(connect);
afterEach(clear);
afterAll(disconnect);

const validUser = {
  name: 'Aayush Sharma',
  email: 'aayush@example.com',
  password: 'Password123',
};

function register(body = validUser) {
  return request(app).post('/api/auth/register').send(body);
}

function login(body) {
  return request(app).post('/api/auth/login').send(body);
}

describe('POST /api/auth/register', () => {
  it('registers a new user and returns only public fields', async () => {
    const response = await register();

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: validUser.name,
      email: validUser.email,
      role: 'user',
    });
    expect(response.body.user.id).toBeDefined();
    expect(JSON.stringify(response.body)).not.toMatch(/password/i);
  });

  it('rejects a request with missing fields', async () => {
    const response = await register({});

    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('Validation failed');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/name/i),
        expect.stringMatching(/email/i),
        expect.stringMatching(/password/i),
      ])
    );
  });

  it('rejects an invalid email address', async () => {
    const response = await register({ ...validUser, email: 'not-an-email' });

    expect(response.status).toBe(400);
    expect(response.body.error.details.join(' ')).toMatch(/valid email/i);
  });

  it('rejects a weak password', async () => {
    const response = await register({ ...validUser, password: 'short' });

    expect(response.status).toBe(400);
    expect(response.body.error.details.join(' ')).toMatch(/8 characters/i);
  });

  it('rejects a duplicate email, regardless of letter case', async () => {
    await register();

    const response = await register({ ...validUser, email: 'AAYUSH@example.com' });

    expect(response.status).toBe(409);
    expect(response.body.error.message).toBe('Email is already registered');
  });

  it('stores a bcrypt hash and never the plain password', async () => {
    await register();

    const stored = await User.findOne({ email: validUser.email }).select('+password');

    expect(stored.password).not.toBe(validUser.password);
    expect(stored.password).toMatch(/^\$2[aby]\$/);
    await expect(bcrypt.compare(validUser.password, stored.password)).resolves.toBe(true);
  });

  it('ignores an admin role sent by the client', async () => {
    const response = await register({ ...validUser, role: 'admin' });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('user');

    const stored = await User.findOne({ email: validUser.email });
    expect(stored.role).toBe('user');
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => register());

  it('logs in with valid credentials and returns a signed token', async () => {
    const response = await login({ email: validUser.email, password: validUser.password });

    expect(response.status).toBe(200);
    expect(typeof response.body.token).toBe('string');
    expect(response.body.user).toMatchObject({ email: validUser.email, role: 'user' });
    expect(JSON.stringify(response.body)).not.toMatch(/password/i);

    const payload = jwt.verify(response.body.token, config.jwtSecret);
    expect(payload.sub).toBe(response.body.user.id);
  });

  it('rejects a wrong password without saying which field was wrong', async () => {
    const response = await login({ email: validUser.email, password: 'WrongPass123' });

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Invalid email or password');
  });

  it('rejects an unknown email with the same message', async () => {
    const response = await login({ email: 'nobody@example.com', password: 'Password123' });

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Invalid email or password');
  });

  it('rejects a login request with missing fields', async () => {
    const response = await login({ email: validUser.email });

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.stringMatching(/password/i)])
    );
  });
});
