// Integration tests for API endpoints

const request = require('supertest');
const app = require('../../index');
const { connectDB, disconnectDB } = require('../../utils/database');

describe('API Integration Tests', () => {
  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    await disconnectDB();
  });

  describe('Health Check', () => {
    test('GET /health should return 200', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body.status).toBe('success');
    });

    test('GET /api/health should return system status', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.body).toHaveProperty('uptime');
      expect(response.body).toHaveProperty('memory');
    });
  });

  describe('Authentication', () => {
    test('POST /api/auth/register should create new user', async () => {
      const userData = {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body.status).toBe('success');
      expect(response.body.data.player).toHaveProperty('playerId');
    });

    test('POST /api/auth/login should authenticate user', async () => {
      const credentials = {
        username: 'testuser',
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(credentials)
        .expect(200);

      expect(response.body.status).toBe('success');
      expect(response.body.data).toHaveProperty('token');
    });
  });

  describe('Character System', () => {
    let authToken;

    beforeAll(async () => {
      // Login to get auth token
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'testuser',
          password: 'password123'
        });

      authToken = loginResponse.body.data.token;
    });

    test('POST /api/characters should create character', async () => {
      const characterData = {
        name: 'TestWarrior',
        class: 'warrior'
      };

      const response = await request(app)
        .post('/api/characters')
        .set('Authorization', `Bearer ${authToken}`)
        .send(characterData)
        .expect(201);

      expect(response.body.status).toBe('success');
      expect(response.body.data.character.name).toBe('TestWarrior');
    });

    test('GET /api/characters should list characters', async () => {
      const response = await request(app)
        .get('/api/characters')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.status).toBe('success');
      expect(Array.isArray(response.body.data.characters)).toBe(true);
    });
  });

  describe('Error Handling', () => {
    test('GET /api/nonexistent should return 404', async () => {
      const response = await request(app)
        .get('/api/nonexistent')
        .expect(404);

      expect(response.body.status).toBe('error');
    });

    test('POST /api/characters without auth should return 401', async () => {
      const response = await request(app)
        .post('/api/characters')
        .send({})
        .expect(401);

      expect(response.body.status).toBe('error');
    });
  });

  describe('Rate Limiting', () => {
    test('Should handle rate limiting', async () => {
      // Make multiple requests quickly
      const promises = Array(10).fill().map(() =>
        request(app).get('/health')
      );

      const responses = await Promise.all(promises);
      
      // All should succeed under normal rate limits
      responses.forEach(response => {
        expect([200, 429]).toContain(response.status);
      });
    });
  });
});
