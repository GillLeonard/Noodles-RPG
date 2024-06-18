const request = require('supertest');
const app = require('../index');
const NFT = require('../models/NFT');
const Item = require('../models/Item');
const Player = require('../models/Player');

describe('NFT API', () => {
  let testPlayer;
  let testItem;
  let testNFT;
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

    // Create test item
    testItem = new Item({
      itemId: 'test_sword_001',
      name: 'Test Sword',
      description: 'A test sword for testing',
      itemType: 'equipment',
      category: 'weapon',
      rarity: 'common',
      icon: 'sword_icon.png',
      isNFT: true,
      nftContract: '0x1234567890123456789012345678901234567890',
      equipment: {
        slot: 'weapon',
        level: 1,
        attributes: {
          strength: 5,
          agility: 2,
          intelligence: 0,
          vitality: 0,
          luck: 1
        },
        combatStats: {
          attack: 10,
          defense: 0,
          speed: 0,
          health: 0,
          mana: 0,
          criticalChance: 5,
          criticalDamage: 150
        }
      }
    });
    await testItem.save();

    // Create test NFT
    testNFT = new NFT({
      tokenId: '1',
      contractAddress: '0x1234567890123456789012345678901234567890',
      name: 'Test Sword NFT',
      description: 'A test sword NFT',
      image: 'sword_nft.png',
      itemType: 'equipment',
      category: 'weapon',
      rarity: 'common',
      owner: testPlayer._id,
      blockchain: {
        network: 'ethereum',
        transactionHash: '0xabcdef1234567890',
        blockNumber: 12345678,
        isMinted: true
      }
    });
    await testNFT.save();

    // Mock auth token
    authToken = 'mock-jwt-token';
  });

  afterAll(async () => {
    // Clean up test data
    await NFT.deleteMany({});
    await Item.deleteMany({});
    await Player.deleteMany({});
  });

  describe('GET /api/nfts', () => {
    it('should get player NFTs', async () => {
      const response = await request(app)
        .get('/api/nfts')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.nfts)).toBe(true);
    });

    it('should filter NFTs by item type', async () => {
      const response = await request(app)
        .get('/api/nfts?itemType=equipment')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.nfts.every(nft => nft.itemType === 'equipment')).toBe(true);
    });
  });

  describe('GET /api/nfts/:nftId', () => {
    it('should get NFT details', async () => {
      const response = await request(app)
        .get(`/api/nfts/${testNFT._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.nft.name).toBe(testNFT.name);
    });

    it('should return 404 for non-existent NFT', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const response = await request(app)
        .get(`/api/nfts/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.error).toBe('NFT not found');
    });
  });

  describe('POST /api/nfts/mint', () => {
    it('should mint new NFT', async () => {
      const mintData = {
        itemId: testItem._id,
        quantity: 1
      };

      const response = await request(app)
        .post('/api/nfts/mint')
        .set('Authorization', `Bearer ${authToken}`)
        .send(mintData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.nfts).toHaveLength(1);
    });

    it('should not mint NFT for non-NFT item', async () => {
      const nonNFTItem = new Item({
        itemId: 'test_consumable_001',
        name: 'Test Potion',
        itemType: 'consumable',
        category: 'potion',
        rarity: 'common',
        icon: 'potion_icon.png',
        isNFT: false
      });
      await nonNFTItem.save();

      const mintData = {
        itemId: nonNFTItem._id,
        quantity: 1
      };

      const response = await request(app)
        .post('/api/nfts/mint')
        .set('Authorization', `Bearer ${authToken}`)
        .send(mintData)
        .expect(400);

      expect(response.body.error).toBe('Item cannot be minted as NFT');

      await Item.findByIdAndDelete(nonNFTItem._id);
    });
  });

  describe('POST /api/nfts/:nftId/transfer', () => {
    it('should transfer NFT to another player', async () => {
      const recipient = new Player({
        username: 'recipient',
        email: 'recipient@example.com',
        password: 'password123',
        wallet: {
          address: '0x9876543210987654321098765432109876543210',
          network: 'ethereum'
        }
      });
      await recipient.save();

      const transferData = {
        toPlayerId: recipient._id,
        transactionHash: '0x1234567890abcdef'
      };

      const response = await request(app)
        .post(`/api/nfts/${testNFT._id}/transfer`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(transferData)
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify ownership changed
      const updatedNFT = await NFT.findById(testNFT._id);
      expect(updatedNFT.owner.toString()).toBe(recipient._id.toString());

      await Player.findByIdAndDelete(recipient._id);
    });
  });

  describe('POST /api/nfts/:nftId/list', () => {
    it('should list NFT on market', async () => {
      const listingData = {
        price: 1.5,
        currency: 'ETH',
        duration: 7
      };

      const response = await request(app)
        .post(`/api/nfts/${testNFT._id}/list`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(listingData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.nft.isListed).toBe(true);
      expect(response.body.nft.price).toBe(1.5);
    });

    it('should not list NFT with invalid price', async () => {
      const listingData = {
        price: -1, // Invalid price
        currency: 'ETH',
        duration: 7
      };

      const response = await request(app)
        .post(`/api/nfts/${testNFT._id}/list`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(listingData)
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });
  });

  describe('DELETE /api/nfts/:nftId/unlist', () => {
    it('should unlist NFT from market', async () => {
      const response = await request(app)
        .delete(`/api/nfts/${testNFT._id}/unlist`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.nft.isListed).toBe(false);
    });
  });

  describe('POST /api/nfts/:nftId/enhance', () => {
    it('should enhance NFT', async () => {
      const enhancementData = {
        materials: [
          { itemId: 'enhancement_stone', quantity: 5 }
        ]
      };

      const response = await request(app)
        .post(`/api/nfts/${testNFT._id}/enhance`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(enhancementData)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('POST /api/nfts/:nftId/repair', () => {
    it('should repair NFT', async () => {
      const repairData = {
        repairAmount: 50
      };

      const response = await request(app)
        .post(`/api/nfts/${testNFT._id}/repair`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(repairData)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('GET /api/nfts/market', () => {
    it('should get market listings', async () => {
      const response = await request(app)
        .get('/api/nfts/market')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.nfts)).toBe(true);
    });
  });
});
