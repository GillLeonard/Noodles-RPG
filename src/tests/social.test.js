const request = require('supertest');
const app = require('../index');
const Guild = require('../models/Guild');
const Friend = require('../models/Friend');
const Player = require('../models/Player');

describe('Social API', () => {
  let testPlayer1;
  let testPlayer2;
  let testGuild;
  let testFriendship;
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

    // Create test guild
    testGuild = new Guild({
      guildId: 'guild_test_123',
      name: 'Test Guild',
      tag: 'TEST',
      description: 'A test guild for testing',
      leader: testPlayer1._id,
      members: [
        {
          playerId: testPlayer1._id,
          role: 'member',
          joinedAt: new Date(),
          contribution: 100
        }
      ]
    });
    await testGuild.save();

    // Create test friendship
    testFriendship = new Friend({
      requester: testPlayer1._id,
      recipient: testPlayer2._id,
      status: 'pending',
      metadata: {
        message: 'Test friend request',
        source: 'direct'
      }
    });
    await testFriendship.save();

    // Mock auth token
    authToken = 'mock-jwt-token';
  });

  afterAll(async () => {
    // Clean up test data
    await Guild.deleteMany({});
    await Friend.deleteMany({});
    await Player.deleteMany({});
  });

  describe('Guild Management', () => {
    describe('POST /api/social/guilds', () => {
      it('should create a new guild', async () => {
        const guildData = {
          name: 'New Test Guild',
          tag: 'NEW',
          description: 'A new test guild',
          settings: {
            maxMembers: 50,
            minLevel: 5,
            isPublic: true
          }
        };

        const response = await request(app)
          .post('/api/social/guilds')
          .set('Authorization', `Bearer ${authToken}`)
          .send(guildData)
          .expect(201);

        expect(response.body.success).toBe(true);
        expect(response.body.guild.name).toBe(guildData.name);
      });

      it('should not create guild with duplicate name', async () => {
        const guildData = {
          name: 'Test Guild', // Same as existing
          tag: 'DUP',
          description: 'Duplicate guild'
        };

        const response = await request(app)
          .post('/api/social/guilds')
          .set('Authorization', `Bearer ${authToken}`)
          .send(guildData)
          .expect(500);

        expect(response.body.error).toBe('Failed to create guild');
      });

      it('should not create guild with invalid data', async () => {
        const guildData = {
          name: 'A', // Too short
          tag: 'X', // Too short
          description: 'Invalid guild'
        };

        const response = await request(app)
          .post('/api/social/guilds')
          .set('Authorization', `Bearer ${authToken}`)
          .send(guildData)
          .expect(400);

        expect(response.body.error).toBe('Validation failed');
      });
    });

    describe('GET /api/social/guilds', () => {
      it('should get guilds list', async () => {
        const response = await request(app)
          .get('/api/social/guilds')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.guilds)).toBe(true);
      });

      it('should filter guilds by search query', async () => {
        const response = await request(app)
          .get('/api/social/guilds?search=Test')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.guilds.every(guild => guild.name.includes('Test'))).toBe(true);
      });
    });

    describe('GET /api/social/guilds/:guildId', () => {
      it('should get guild details', async () => {
        const response = await request(app)
          .get(`/api/social/guilds/${testGuild.guildId}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.guild.guildId).toBe(testGuild.guildId);
      });

      it('should return 404 for non-existent guild', async () => {
        const response = await request(app)
          .get('/api/social/guilds/nonexistent_guild')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(404);

        expect(response.body.error).toBe('Guild not found');
      });
    });

    describe('POST /api/social/guilds/:guildId/join', () => {
      it('should join guild', async () => {
        const response = await request(app)
          .post(`/api/social/guilds/${testGuild.guildId}/join`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
      });
    });

    describe('POST /api/social/guilds/:guildId/leave', () => {
      it('should leave guild', async () => {
        const response = await request(app)
          .post(`/api/social/guilds/${testGuild.guildId}/leave`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
      });
    });

    describe('POST /api/social/guilds/:guildId/invite', () => {
      it('should invite player to guild', async () => {
        const inviteData = {
          playerId: testPlayer2._id
        };

        const response = await request(app)
          .post(`/api/social/guilds/${testGuild.guildId}/invite`)
          .set('Authorization', `Bearer ${authToken}`)
          .send(inviteData)
          .expect(200);

        expect(response.body.success).toBe(true);
      });
    });

    describe('POST /api/social/guilds/:guildId/kick/:playerId', () => {
      it('should kick member from guild', async () => {
        const response = await request(app)
          .post(`/api/social/guilds/${testGuild.guildId}/kick/${testPlayer2._id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
      });
    });

    describe('PUT /api/social/guilds/:guildId/settings', () => {
      it('should update guild settings', async () => {
        const settingsData = {
          settings: {
            maxMembers: 100,
            minLevel: 10,
            isPublic: false
          }
        };

        const response = await request(app)
          .put(`/api/social/guilds/${testGuild.guildId}/settings`)
          .set('Authorization', `Bearer ${authToken}`)
          .send(settingsData)
          .expect(200);

        expect(response.body.success).toBe(true);
      });
    });
  });

  describe('Friend Management', () => {
    describe('POST /api/social/friends/request', () => {
      it('should send friend request', async () => {
        const friendData = {
          playerId: testPlayer2._id,
          message: 'Hello, let\'s be friends!'
        };

        const response = await request(app)
          .post('/api/social/friends/request')
          .set('Authorization', `Bearer ${authToken}`)
          .send(friendData)
          .expect(201);

        expect(response.body.success).toBe(true);
        expect(response.body.friendship.status).toBe('pending');
      });

      it('should not send friend request to yourself', async () => {
        const friendData = {
          playerId: testPlayer1._id, // Same as requester
          message: 'Hello!'
        };

        const response = await request(app)
          .post('/api/social/friends/request')
          .set('Authorization', `Bearer ${authToken}`)
          .send(friendData)
          .expect(500);

        expect(response.body.error).toBe('Failed to send friend request');
      });
    });

    describe('POST /api/social/friends/:friendshipId/accept', () => {
      it('should accept friend request', async () => {
        const response = await request(app)
          .post(`/api/social/friends/${testFriendship._id}/accept`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.friendship.status).toBe('accepted');
      });
    });

    describe('POST /api/social/friends/:friendshipId/decline', () => {
      it('should decline friend request', async () => {
        const newFriendship = new Friend({
          requester: testPlayer2._id,
          recipient: testPlayer1._id,
          status: 'pending'
        });
        await newFriendship.save();

        const response = await request(app)
          .post(`/api/social/friends/${newFriendship._id}/decline`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
      });
    });

    describe('DELETE /api/social/friends/:playerId', () => {
      it('should remove friend', async () => {
        const response = await request(app)
          .delete(`/api/social/friends/${testPlayer2._id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
      });
    });

    describe('POST /api/social/friends/:playerId/block', () => {
      it('should block user', async () => {
        const response = await request(app)
          .post(`/api/social/friends/${testPlayer2._id}/block`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
      });
    });

    describe('POST /api/social/friends/:playerId/unblock', () => {
      it('should unblock user', async () => {
        const response = await request(app)
          .post(`/api/social/friends/${testPlayer2._id}/unblock`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
      });
    });

    describe('GET /api/social/friends', () => {
      it('should get friends list', async () => {
        const response = await request(app)
          .get('/api/social/friends')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.friends)).toBe(true);
      });
    });

    describe('GET /api/social/friends/requests', () => {
      it('should get pending friend requests', async () => {
        const response = await request(app)
          .get('/api/social/friends/requests')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.requests)).toBe(true);
      });
    });

    describe('GET /api/social/friends/blocked', () => {
      it('should get blocked users', async () => {
        const response = await request(app)
          .get('/api/social/friends/blocked')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.blocked)).toBe(true);
      });
    });
  });

  describe('Player Search', () => {
    describe('GET /api/social/players/search', () => {
      it('should search players', async () => {
        const response = await request(app)
          .get('/api/social/players/search?query=test')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.players)).toBe(true);
      });

      it('should not search with query too short', async () => {
        const response = await request(app)
          .get('/api/social/players/search?query=a')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(400);

        expect(response.body.error).toBe('Validation failed');
      });
    });

    describe('GET /api/social/players/recommendations', () => {
      it('should get friend recommendations', async () => {
        const response = await request(app)
          .get('/api/social/players/recommendations')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.recommendations)).toBe(true);
      });
    });
  });
});
