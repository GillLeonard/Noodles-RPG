const request = require('supertest');
const app = require('../index');
const Token = require('../models/Token');
const Transaction = require('../models/Transaction');
const Player = require('../models/Player');

describe('Token API', () => {
  let testPlayer;
  let testToken;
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
      },
      tokens: {
        utility: 1000,
        governance: 100,
        staked: 0
      }
    });
    await testPlayer.save();

    // Create test token
    testToken = new Token({
      tokenId: 'GAME_TOKEN',
      name: 'Game Token',
      symbol: 'GAME',
      type: 'utility',
      totalSupply: 1000000,
      circulatingSupply: 500000,
      blockchain: {
        network: 'ethereum',
        contractAddress: '0x1234567890123456789012345678901234567890',
        isMinted: true
      },
      utility: {
        canBeUsedFor: ['equipment_upgrade', 'character_enhancement', 'marketplace_fees'],
        burnRate: 0.01,
        transactionFee: 0.001
      },
      staking: {
        isStakeable: true,
        minStakeAmount: 100,
        maxStakeAmount: 10000,
        apy: 10,
        lockPeriod: 30
      }
    });
    await testToken.save();

    // Mock auth token
    authToken = 'mock-jwt-token';
  });

  afterAll(async () => {
    // Clean up test data
    await Token.deleteMany({});
    await Transaction.deleteMany({});
    await Player.deleteMany({});
  });

  describe('GET /api/tokens', () => {
    it('should get all tokens', async () => {
      const response = await request(app)
        .get('/api/tokens')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.tokens)).toBe(true);
    });

    it('should filter tokens by type', async () => {
      const response = await request(app)
        .get('/api/tokens?type=utility')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.tokens.every(token => token.type === 'utility')).toBe(true);
    });
  });

  describe('GET /api/tokens/:tokenId', () => {
    it('should get token details', async () => {
      const response = await request(app)
        .get(`/api/tokens/${testToken.tokenId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.token.tokenId).toBe(testToken.tokenId);
    });

    it('should return 404 for non-existent token', async () => {
      const response = await request(app)
        .get('/api/tokens/NONEXISTENT')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.error).toBe('Token not found');
    });
  });

  describe('GET /api/tokens/:tokenId/balance', () => {
    it('should get player token balance', async () => {
      const response = await request(app)
        .get(`/api/tokens/${testToken.tokenId}/balance`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.balance.balance).toBe(1000);
    });
  });

  describe('GET /api/tokens/balances/all', () => {
    it('should get all player balances', async () => {
      const response = await request(app)
        .get('/api/tokens/balances/all')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.balances)).toBe(true);
    });
  });

  describe('POST /api/tokens/:tokenId/transfer', () => {
    it('should transfer tokens', async () => {
      const recipient = new Player({
        username: 'recipient',
        email: 'recipient@example.com',
        password: 'password123',
        wallet: {
          address: '0x9876543210987654321098765432109876543210',
          network: 'ethereum'
        },
        tokens: {
          utility: 0,
          governance: 0,
          staked: 0
        }
      });
      await recipient.save();

      const transferData = {
        toPlayerId: recipient._id,
        amount: 100,
        description: 'Test transfer'
      };

      const response = await request(app)
        .post(`/api/tokens/${testToken.tokenId}/transfer`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(transferData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.transaction.type).toBe('transfer');

      await Player.findByIdAndDelete(recipient._id);
    });

    it('should not transfer more tokens than available', async () => {
      const transferData = {
        toPlayerId: testPlayer._id,
        amount: 10000, // More than available
        description: 'Test transfer'
      };

      const response = await request(app)
        .post(`/api/tokens/${testToken.tokenId}/transfer`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(transferData)
        .expect(500);

      expect(response.body.error).toBe('Failed to transfer tokens');
    });
  });

  describe('POST /api/tokens/:tokenId/stake', () => {
    it('should stake tokens', async () => {
      const stakingData = {
        amount: 500,
        duration: 30
      };

      const response = await request(app)
        .post(`/api/tokens/${testToken.tokenId}/stake`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(stakingData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.staking.amount).toBe(500);
    });

    it('should not stake more tokens than available', async () => {
      const stakingData = {
        amount: 10000, // More than available
        duration: 30
      };

      const response = await request(app)
        .post(`/api/tokens/${testToken.tokenId}/stake`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(stakingData)
        .expect(500);

      expect(response.body.error).toBe('Failed to stake tokens');
    });
  });

  describe('POST /api/tokens/staking/:stakingId/unstake', () => {
    it('should unstake tokens', async () => {
      const response = await request(app)
        .post('/api/tokens/staking/test_staking_id/unstake')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('GET /api/tokens/:tokenId/staking', () => {
    it('should get staking information', async () => {
      const response = await request(app)
        .get(`/api/tokens/${testToken.tokenId}/staking`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.staking.isStakeable).toBe(true);
    });
  });

  describe('GET /api/tokens/staking/history', () => {
    it('should get staking history', async () => {
      const response = await request(app)
        .get('/api/tokens/staking/history')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.history)).toBe(true);
    });
  });

  describe('GET /api/tokens/transactions/history', () => {
    it('should get transaction history', async () => {
      const response = await request(app)
        .get('/api/tokens/transactions/history')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.transactions)).toBe(true);
    });
  });

  describe('GET /api/tokens/:tokenId/stats', () => {
    it('should get token statistics', async () => {
      const response = await request(app)
        .get(`/api/tokens/${testToken.tokenId}/stats`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.stats).toBeDefined();
    });
  });

  describe('POST /api/tokens/:tokenId/burn', () => {
    it('should burn tokens', async () => {
      const burnData = {
        amount: 50,
        reason: 'Test burn'
      };

      const response = await request(app)
        .post(`/api/tokens/${testToken.tokenId}/burn`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(burnData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.transaction.type).toBe('burn');
    });

    it('should not burn more tokens than available', async () => {
      const burnData = {
        amount: 10000, // More than available
        reason: 'Test burn'
      };

      const response = await request(app)
        .post(`/api/tokens/${testToken.tokenId}/burn`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(burnData)
        .expect(500);

      expect(response.body.error).toBe('Failed to burn tokens');
    });
  });

  describe('GET /api/tokens/:tokenId/governance', () => {
    it('should get governance information', async () => {
      const response = await request(app)
        .get(`/api/tokens/${testToken.tokenId}/governance`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.governance).toBeDefined();
    });
  });

  describe('POST /api/tokens/:tokenId/proposals', () => {
    it('should create governance proposal', async () => {
      const proposalData = {
        title: 'Test Proposal',
        description: 'This is a test proposal for testing purposes',
        actions: [
          {
            type: 'update_fee',
            value: 0.002
          }
        ],
        votingPeriod: 7
      };

      const response = await request(app)
        .post(`/api/tokens/${testToken.tokenId}/proposals`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(proposalData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.proposal.title).toBe('Test Proposal');
    });
  });

  describe('POST /api/tokens/proposals/:proposalId/vote', () => {
    it('should vote on proposal', async () => {
      const voteData = {
        support: true,
        votingPower: 100
      };

      const response = await request(app)
        .post('/api/tokens/proposals/test_proposal_id/vote')
        .set('Authorization', `Bearer ${authToken}`)
        .send(voteData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.vote.support).toBe(true);
    });
  });
});
