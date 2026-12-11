const request = require('supertest');

const app = require('../src/app');

describe('GET /api/health', () => {
  it('returns 200 with the service status', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ok',
      service: 'event-ticket-booking-api',
    });
  });
});

describe('Unknown route', () => {
  it('returns 404 with a JSON error body', async () => {
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body.error).toBeDefined();
    expect(typeof response.body.error.message).toBe('string');
  });
});

describe('Request body', () => {
  it('returns 400 for malformed JSON instead of a server error', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');

    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/valid JSON/i);
  });
});
