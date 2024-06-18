const request = require('supertest');
const app = require('../index');
const Battle = require('../models/Battle');
const Character = require('../models/Character');
const Player = require('../models/Player');

describe('Battle API', () => {
  let testPlayer1;
  let testPlayer2;
  let testCharacter1;
  let testCharacter2;
  let testBattle;
  let authToken;

  beforeAll(async () => {
    // Create test players
    testPlayer1 = new Player({
      username: 'testplayer1',
      email: 'test1@example.com',
      password: 'password123',
      wallet: {
        address: '0x1111111111111111111111111111111111111111',
        network: 'ethereum'
      }
    });
    await testPlayer1.save();

    testPlayer2 = new Player({
      username: 'testplayer2',
      email: 'test2@example.com',
      password: 'password123',
      wallet: {
        address: '0x2222222222222222222222222222222222222222',
        network: 'ethereum'
      }
    });
    await testPlayer2.save();

    // Create test characters
    testCharacter1 = new Character({
      name: 'TestCharacter1',
      playerId: testPlayer1._id,
      class: 'warrior'
    });
    await testCharacter1.save();

    testCharacter2 = new Character({
      name: 'TestCharacter2',
      playerId: testPlayer2._id,
      class: 'mage'
    });
    await testCharacter2.save();

    // Create test battle
    testBattle = new Battle({
      battleId: 'battle_test_123',
      battleType: 'pvp',
      participants: [
        {
          playerId: testPlayer1._id,
          characterId: testCharacter1._id,
          team: 'red'
        },
        {
          playerId: testPlayer2._id,
          characterId: testCharacter2._id,
          team: 'blue'
        }
      ],
      status: 'pending'
    });
    await testBattle.save();

    // Mock auth token
    authToken = 'mock-jwt-token';
  });

  afterAll(async () => {
    // Clean up test data
    await Battle.deleteMany({});
    await Character.deleteMany({});
    await Player.deleteMany({});
  });

  describe('POST /api/battles', () => {
    it('should create a new battle', async () => {
      const battleData = {
        battleType: 'pve',
        participants: [
          {
            playerId: testPlayer1._id,
            characterId: testCharacter1._id,
            team: 'red'
          }
        ],
        settings: {
          maxDuration: 300,
          turnTimeLimit: 30
        }
      };

      const response = await request(app)
        .post('/api/battles')
        .set('Authorization', `Bearer ${authToken}`)
        .send(battleData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.battle.battleType).toBe('pve');
    });

    it('should not create battle with invalid type', async () => {
      const battleData = {
        battleType: 'invalid_type',
        participants: []
      };

      const response = await request(app)
        .post('/api/battles')
        .set('Authorization', `Bearer ${authToken}`)
        .send(battleData)
        .expect(400);

      expect(response.body.error).toBe('Invalid battle type');
    });
  });

  describe('GET /api/battles', () => {
    it('should get player battles', async () => {
      const response = await request(app)
        .get('/api/battles')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.battles)).toBe(true);
    });

    it('should filter battles by status', async () => {
      const response = await request(app)
        .get('/api/battles?status=pending')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.battles.every(battle => battle.status === 'pending')).toBe(true);
    });
  });

  describe('GET /api/battles/:battleId', () => {
    it('should get battle details', async () => {
      const response = await request(app)
        .get(`/api/battles/${testBattle.battleId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.battle.battleId).toBe(testBattle.battleId);
    });

    it('should return 404 for non-existent battle', async () => {
      const response = await request(app)
        .get('/api/battles/nonexistent_battle')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.error).toBe('Battle not found');
    });
  });

  describe('POST /api/battles/:battleId/join', () => {
    it('should join battle', async () => {
      const joinData = {
        characterId: testCharacter1._id
      };

      const response = await request(app)
        .post(`/api/battles/${testBattle.battleId}/join`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(joinData)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('POST /api/battles/:battleId/start', () => {
    it('should start battle', async () => {
      const response = await request(app)
        .post(`/api/battles/${testBattle.battleId}/start`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.battle.status).toBe('active');
    });
  });

  describe('POST /api/battles/:battleId/action', () => {
    it('should perform battle action', async () => {
      const actionData = {
        actionType: 'attack',
        targetId: testPlayer2._id
      };

      const response = await request(app)
        .post(`/api/battles/${testBattle.battleId}/action`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(actionData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.result).toBeDefined();
    });

    it('should not perform action with invalid type', async () => {
      const actionData = {
        actionType: 'invalid_action',
        targetId: testPlayer2._id
      };

      const response = await request(app)
        .post(`/api/battles/${testBattle.battleId}/action`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(actionData)
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });
  });

  describe('POST /api/battles/:battleId/end', () => {
    it('should end battle', async () => {
      const endData = {
        winnerId: testPlayer1._id,
        isDraw: false
      };

      const response = await request(app)
        .post(`/api/battles/${testBattle.battleId}/end`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(endData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.battle.status).toBe('completed');
    });
  });

  describe('GET /api/battles/stats', () => {
    it('should get battle statistics', async () => {
      const response = await request(app)
        .get('/api/battles/stats')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.stats).toBeDefined();
    });
  });

  describe('GET /api/battles/dungeons', () => {
    it('should get available dungeons', async () => {
      const response = await request(app)
        .get('/api/battles/dungeons')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.dungeons)).toBe(true);
    });
  });

  describe('POST /api/battles/dungeons/:dungeonId/battle', () => {
    it('should create dungeon battle', async () => {
      const dungeonData = {
        characterId: testCharacter1._id
      };

      const response = await request(app)
        .post('/api/battles/dungeons/test_dungeon/battle')
        .set('Authorization', `Bearer ${authToken}`)
        .send(dungeonData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.battle.battleType).toBe('dungeon');
    });
  });
});
