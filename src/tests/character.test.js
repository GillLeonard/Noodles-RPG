const request = require('supertest');
const app = require('../index');
const Character = require('../models/Character');
const Player = require('../models/Player');

describe('Character API', () => {
  let testPlayer;
  let testCharacter;
  let authToken;

  beforeAll(async () => {
    // Create test player
    testPlayer = new Player({
      username: 'testplayer',
      email: 'test@example.com',
      password: 'password123',
      wallet: {
        address: '0x1234567890123456789012345678901234567890',
        network: 'ethereum'
      }
    });
    await testPlayer.save();

    // Create test character
    testCharacter = new Character({
      name: 'TestCharacter',
      playerId: testPlayer._id,
      class: 'warrior'
    });
    await testCharacter.save();

    // Mock auth token (in real tests, you'd generate a proper JWT)
    authToken = 'mock-jwt-token';
  });

  afterAll(async () => {
    // Clean up test data
    await Character.deleteMany({});
    await Player.deleteMany({});
  });

  describe('POST /api/characters', () => {
    it('should create a new character', async () => {
      const characterData = {
        name: 'NewCharacter',
        class: 'mage'
      };

      const response = await request(app)
        .post('/api/characters')
        .set('Authorization', `Bearer ${authToken}`)
        .send(characterData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.character.name).toBe(characterData.name);
      expect(response.body.character.class).toBe(characterData.class);
    });

    it('should not create character with duplicate name', async () => {
      const characterData = {
        name: 'TestCharacter', // Same as existing
        class: 'archer'
      };

      const response = await request(app)
        .post('/api/characters')
        .set('Authorization', `Bearer ${authToken}`)
        .send(characterData)
        .expect(400);

      expect(response.body.error).toBe('Character name already taken');
    });

    it('should not create character without required fields', async () => {
      const characterData = {
        // Missing name and class
      };

      const response = await request(app)
        .post('/api/characters')
        .set('Authorization', `Bearer ${authToken}`)
        .send(characterData)
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });
  });

  describe('GET /api/characters', () => {
    it('should get player characters', async () => {
      const response = await request(app)
        .get('/api/characters')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.characters)).toBe(true);
    });
  });

  describe('GET /api/characters/:characterId', () => {
    it('should get character details', async () => {
      const response = await request(app)
        .get(`/api/characters/${testCharacter._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.character.name).toBe(testCharacter.name);
    });

    it('should return 404 for non-existent character', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const response = await request(app)
        .get(`/api/characters/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.error).toBe('Character not found');
    });
  });

  describe('PUT /api/characters/:characterId/attributes', () => {
    it('should update character attributes', async () => {
      const attributes = {
        strength: 15,
        agility: 12,
        intelligence: 10,
        vitality: 13,
        luck: 11
      };

      const response = await request(app)
        .put(`/api/characters/${testCharacter._id}/attributes`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ attributes })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.character.attributes.strength).toBe(15);
    });

    it('should not update attributes with invalid values', async () => {
      const attributes = {
        strength: 150, // Too high
        agility: -5,   // Too low
        intelligence: 10,
        vitality: 13,
        luck: 11
      };

      const response = await request(app)
        .put(`/api/characters/${testCharacter._id}/attributes`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ attributes })
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });
  });

  describe('POST /api/characters/:characterId/experience', () => {
    it('should add experience to character', async () => {
      const experienceData = {
        amount: 100
      };

      const response = await request(app)
        .post(`/api/characters/${testCharacter._id}/experience`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(experienceData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.character.experience).toBeGreaterThan(testCharacter.experience);
    });

    it('should not add negative experience', async () => {
      const experienceData = {
        amount: -50
      };

      const response = await request(app)
        .post(`/api/characters/${testCharacter._id}/experience`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(experienceData)
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });
  });

  describe('DELETE /api/characters/:characterId', () => {
    it('should delete character', async () => {
      const newCharacter = new Character({
        name: 'ToDelete',
        playerId: testPlayer._id,
        class: 'priest'
      });
      await newCharacter.save();

      const response = await request(app)
        .delete(`/api/characters/${newCharacter._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify character is soft deleted
      const deletedCharacter = await Character.findById(newCharacter._id);
      expect(deletedCharacter.status).toBe('deleted');
    });
  });
});
