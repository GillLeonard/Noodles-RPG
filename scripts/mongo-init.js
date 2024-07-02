// MongoDB initialization script for Noodles RPG

// Switch to the noodles-rpg database
db = db.getSiblingDB('noodles-rpg');

// Create collections with validation
db.createCollection('characters', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['characterId', 'playerId', 'name', 'class'],
      properties: {
        characterId: { bsonType: 'string' },
        playerId: { bsonType: 'string' },
        name: { bsonType: 'string' },
        class: { bsonType: 'string', enum: ['warrior', 'mage', 'archer', 'rogue'] },
        level: { bsonType: 'int', minimum: 1, maximum: 100 },
        experience: { bsonType: 'int', minimum: 0 }
      }
    }
  }
});

db.createCollection('players', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['playerId', 'username', 'email'],
      properties: {
        playerId: { bsonType: 'string' },
        username: { bsonType: 'string' },
        email: { bsonType: 'string' },
        blockchainAddress: { bsonType: 'string' }
      }
    }
  }
});

db.createCollection('nfts', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['nftId', 'itemId', 'ownerId', 'assetType'],
      properties: {
        nftId: { bsonType: 'string' },
        itemId: { bsonType: 'string' },
        ownerId: { bsonType: 'string' },
        assetType: { bsonType: 'string', enum: ['weapon', 'armor', 'accessory', 'pet', 'land'] },
        tokenId: { bsonType: 'int', minimum: 0 },
        currentDurability: { bsonType: 'int', minimum: 0, maximum: 100 },
        maxDurability: { bsonType: 'int', minimum: 1, maximum: 100 },
        enhancementLevel: { bsonType: 'int', minimum: 0, maximum: 20 }
      }
    }
  }
});

db.createCollection('battles', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['battleId', 'type', 'status'],
      properties: {
        battleId: { bsonType: 'string' },
        type: { bsonType: 'string', enum: ['pvp', 'pve', 'dungeon'] },
        status: { bsonType: 'string', enum: ['active', 'completed', 'cancelled'] },
        participants: { bsonType: 'array' }
      }
    }
  }
});

db.createCollection('guilds', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['guildId', 'name', 'leaderId'],
      properties: {
        guildId: { bsonType: 'string' },
        name: { bsonType: 'string' },
        leaderId: { bsonType: 'string' },
        members: { bsonType: 'array' }
      }
    }
  }
});

// Create indexes for better performance
db.characters.createIndex({ characterId: 1 }, { unique: true });
db.characters.createIndex({ playerId: 1 });
db.characters.createIndex({ blockchainAddress: 1 });

db.players.createIndex({ playerId: 1 }, { unique: true });
db.players.createIndex({ username: 1 }, { unique: true });
db.players.createIndex({ email: 1 }, { unique: true });
db.players.createIndex({ blockchainAddress: 1 });

db.nfts.createIndex({ nftId: 1 }, { unique: true });
db.nfts.createIndex({ ownerId: 1 });
db.nfts.createIndex({ assetType: 1 });
db.nfts.createIndex({ isListed: 1 });
db.nfts.createIndex({ tokenId: 1 });

db.battles.createIndex({ battleId: 1 }, { unique: true });
db.battles.createIndex({ status: 1 });
db.battles.createIndex({ participants: 1 });
db.battles.createIndex({ startTime: 1 });

db.guilds.createIndex({ guildId: 1 }, { unique: true });
db.guilds.createIndex({ name: 1 }, { unique: true });
db.guilds.createIndex({ leaderId: 1 });
db.guilds.createIndex({ members: 1 });

// Insert initial game data
db.items.insertMany([
  {
    itemId: 'sword_001',
    name: 'Iron Sword',
    description: 'A basic iron sword',
    itemType: 'weapon',
    rarity: 'common',
    baseStats: { attack: 10, durability: 100 },
    requiredLevel: 1,
    imageURI: 'ipfs://QmSword001',
    isConsumable: false,
    maxStackSize: 1
  },
  {
    itemId: 'armor_001',
    name: 'Leather Armor',
    description: 'Basic leather armor',
    itemType: 'armor',
    rarity: 'common',
    baseStats: { defense: 5, durability: 80 },
    requiredLevel: 1,
    imageURI: 'ipfs://QmArmor001',
    isConsumable: false,
    maxStackSize: 1
  },
  {
    itemId: 'potion_001',
    name: 'Health Potion',
    description: 'Restores 50 health points',
    itemType: 'consumable',
    rarity: 'common',
    baseStats: { healthRestore: 50 },
    requiredLevel: 1,
    imageURI: 'ipfs://QmPotion001',
    isConsumable: true,
    maxStackSize: 99
  }
]);

db.dungeons.insertMany([
  {
    dungeonId: 'dungeon_001',
    name: 'Goblin Cave',
    description: 'A dark cave filled with goblins',
    difficulty: 'easy',
    requiredLevel: 1,
    enemies: [
      { name: 'Goblin', level: 1, health: 50, attack: 5 },
      { name: 'Goblin Warrior', level: 2, health: 80, attack: 8 }
    ],
    rewards: {
      experience: 100,
      gold: 50,
      items: ['sword_001', 'potion_001']
    }
  },
  {
    dungeonId: 'dungeon_002',
    name: 'Dragon Lair',
    description: 'A dangerous lair with a dragon',
    difficulty: 'hard',
    requiredLevel: 10,
    enemies: [
      { name: 'Dragon', level: 15, health: 500, attack: 25 }
    ],
    rewards: {
      experience: 1000,
      gold: 500,
      items: ['dragon_sword', 'dragon_armor']
    }
  }
]);

db.tokens.insertMany([
  {
    tokenId: 'token_001',
    name: 'Noodles Token',
    symbol: 'NOODLES',
    type: 'utility',
    totalSupply: 1000000000,
    circulatingSupply: 0,
    contractAddress: '0x0000000000000000000000000000000000000000'
  },
  {
    tokenId: 'token_002',
    name: 'Noodles Governance Token',
    symbol: 'NOODLE',
    type: 'governance',
    totalSupply: 100000000,
    circulatingSupply: 0,
    contractAddress: '0x0000000000000000000000000000000000000000'
  }
]);

print('Database initialization completed successfully');
