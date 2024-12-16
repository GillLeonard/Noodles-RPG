// Seed data for the Noodles RPG game database

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Player = require('../models/Player');
const Character = require('../models/Character');
const Item = require('../models/Item');
const Quest = require('../models/Quest');
const Dungeon = require('../models/Dungeon');
const Token = require('../models/Token');
const Guild = require('../models/Guild');
const { 
  CHARACTER_CLASSES, 
  ITEM_RARITIES, 
  ITEM_TYPES, 
  QUEST_TYPES, 
  QUEST_STATUS,
  DUNGEON_DIFFICULTIES,
  TOKEN_TYPES,
  ATTRIBUTES 
} = require('../constants/gameConstants');
const logger = require('../utils/logger');

/**
 * Seed players
 */
const seedPlayers = async () => {
  try {
    // Check if players already exist
    const existingPlayers = await Player.countDocuments();
    if (existingPlayers > 0) {
      logger.info('Players already exist, skipping player seeding');
      return;
    }

    const players = [
      {
        playerId: 'player_admin_001',
        username: 'admin',
        email: 'admin@noodlesrpg.com',
        password: await bcrypt.hash('admin123!', 12),
        blockchainAddress: '0x742F35cC2D00b6C8e0Da9b1FaB6A1dE7d6b0e8A9',
        roles: ['admin', 'moderator'],
        verified: true,
        createdAt: new Date('2024-01-01T00:00:00Z')
      },
      {
        playerId: 'player_test_001',
        username: 'testuser1',
        email: 'test1@noodlesrpg.com',
        password: await bcrypt.hash('password123', 12),
        blockchainAddress: '0x1234567890123456789012345678901234567890',
        verified: true,
        createdAt: new Date('2024-02-01T00:00:00Z')
      },
      {
        playerId: 'player_test_002',
        username: 'testuser2',
        email: 'test2@noodlesrpg.com',
        password: await bcrypt.hash('password123', 12),
        blockchainAddress: '0x0987654321098765432109876543210987654321',
        verified: true,
        createdAt: new Date('2024-02-15T00:00:00Z')
      },
      {
        playerId: 'player_demo_001',
        username: 'demowarrior',
        email: 'demo1@noodlesrpg.com',
        password: await bcrypt.hash('demo123', 12),
        blockchainAddress: '0xAABBCCDDEEFF00112233445566778899AABBCCDD',
        verified: true,
        createdAt: new Date('2024-03-01T00:00:00Z')
      },
      {
        playerId: 'player_demo_002',
        username: 'demomage',
        email: 'demo2@noodlesrpg.com',
        password: await bcrypt.hash('demo123', 12),
        blockchainAddress: '0xFFEEDDCCBBAA99887766554433221100FFEEDDCC',
        verified: true,
        createdAt: new Date('2024-03-15T00:00:00Z')
      }
    ];

    await Player.insertMany(players);
    logger.info(`Seeded ${players.length} players`);
  } catch (error) {
    logger.error('Error seeding players:', error);
    throw error;
  }
};

/**
 * Seed characters
 */
const seedCharacters = async () => {
  try {
    // Check if characters already exist
    const existingCharacters = await Character.countDocuments();
    if (existingCharacters > 0) {
      logger.info('Characters already exist, skipping character seeding');
      return;
    }

    const characters = [
      {
        characterId: 'char_admin_warrior_001',
        playerId: 'player_admin_001',
        name: 'AdminWarrior',
        class: CHARACTER_CLASSES.WARRIOR,
        level: 50,
        experience: 125000,
        health: 500,
        mana: 200,
        [ATTRIBUTES.STRENGTH]: 75,
        [ATTRIBUTES.DEXTERITY]: 45,
        [ATTRIBUTES.INTELLIGENCE]: 25,
        [ATTRIBUTES.VITALITY]: 65,
        [ATTRIBUTES.LUCK]: 35,
        gold: 10000,
        inventory: [],
        equipment: {},
        skills: {},
        statusEffects: [],
        blockchainAddress: '0x742F35cC2D00b6C8e0Da9b1FaB6A1dE7d6b0e8A9',
        tokenId: null
      },
      {
        characterId: 'char_test_warrior_001',
        playerId: 'player_test_001',
        name: 'TestWarrior',
        class: CHARACTER_CLASSES.WARRIOR,
        level: 10,
        experience: 4500,
        health: 150,
        mana: 75,
        [ATTRIBUTES.STRENGTH]: 25,
        [ATTRIBUTES.DEXTERITY]: 15,
        [ATTRIBUTES.INTELLIGENCE]: 10,
        [ATTRIBUTES.VITALITY]: 20,
        [ATTRIBUTES.LUCK]: 12,
        gold: 500,
        inventory: [],
        equipment: {},
        skills: {},
        statusEffects: []
      },
      {
        characterId: 'char_test_mage_001',
        playerId: 'player_test_001',
        name: 'TestMage',
        class: CHARACTER_CLASSES.MAGE,
        level: 8,
        experience: 2800,
        health: 100,
        mana: 140,
        [ATTRIBUTES.STRENGTH]: 12,
        [ATTRIBUTES.DEXTERITY]: 14,
        [ATTRIBUTES.INTELLIGENCE]: 28,
        [ATTRIBUTES.VITALITY]: 16,
        [ATTRIBUTES.LUCK]: 13,
        gold: 300,
        inventory: [],
        equipment: {},
        skills: {},
        statusEffects: []
      },
      {
        characterId: 'char_demo_archer_001',
        playerId: 'player_demo_001',
        name: 'DemoArcher',
        class: CHARACTER_CLASSES.ARCHER,
        level: 15,
        experience: 11250,
        health: 180,
        mana: 100,
        [ATTRIBUTES.STRENGTH]: 22,
        [ATTRIBUTES.DEXTERITY]: 35,
        [ATTRIBUTES.INTELLIGENCE]: 18,
        [ATTRIBUTES.VITALITY]: 25,
        [ATTRIBUTES.LUCK]: 20,
        gold: 750,
        inventory: [],
        equipment: {},
        skills: {},
        statusEffects: []
      }
    ];

    await Character.insertMany(characters);
    logger.info(`Seeded ${characters.length} characters`);
  } catch (error) {
    logger.error('Error seeding characters:', error);
    throw error;
  }
};

/**
 * Seed items
 */
const seedItems = async () => {
  try {
    // Check if items already exist
    const existingItems = await Item.countDocuments();
    if (existingItems > 0) {
      logger.info('Items already exist, skipping item seeding');
      return;
    }

    const items = [
      {
        itemId: 'item_sword_001',
        name: 'Iron Sword',
        description: 'A sturdy iron sword for warriors',
        itemType: ITEM_TYPES.WEAPON,
        rarity: ITEM_RARITIES.COMMON,
        baseStats: { [ATTRIBUTES.STRENGTH]: 10 },
        effects: [],
        requiredLevel: 1,
        imageURI: 'https://example.com/items/iron_sword.png',
        isConsumable: false,
        maxStackSize: 1
      },
      {
        itemId: 'item_staff_001',
        name: 'Wooden Staff',
        description: 'A basic wooden staff for spellcasters',
        itemType: ITEM_TYPES.WEAPON,
        rarity: ITEM_RARITIES.COMMON,
        baseStats: { [ATTRIBUTES.INTELLIGENCE]: 8 },
        effects: [],
        requiredLevel: 1,
        imageURI: 'https://example.com/items/wooden_staff.png',
        isConsumable: false,
        maxStackSize: 1
      },
      {
        itemId: 'item_bow_001',
        name: 'Hunter Bow',
        description: 'A reliable bow for archers',
        itemType: ITEM_TYPES.WEAPON,
        rarity: ITEM_RARITIES.UNCOMMON,
        baseStats: { [ATTRIBUTES.DEXTERITY]: 12 },
        effects: [],
        requiredLevel: 5,
        imageURI: 'https://example.com/items/hunter_bow.png',
        isConsumable: false,
        maxStackSize: 1
      },
      {
        itemId: 'item_armor_001',
        name: 'Leather Armor',
        description: 'Basic protection for adventurers',
        itemType: ITEM_TYPES.ARMOR,
        rarity: ITEM_RARITIES.COMMON,
        baseStats: { [ATTRIBUTES.VITALITY]: 5 },
        effects: [],
        requiredLevel: 1,
        imageURI: 'https://example.com/items/leather_armor.png',
        isConsumable: false,
        maxStackSize: 1
      },
      {
        itemId: 'item_potion_001',
        name: 'Health Potion',
        description: 'Restores 50 health points',
        itemType: ITEM_TYPES.CONSUMABLE,
        rarity: ITEM_RARITIES.COMMON,
        baseStats: {},
        effects: [{ type: 'heal', value: 50 }],
        requiredLevel: 1,
        imageURI: 'https://example.com/items/health_potion.png',
        isConsumable: true,
        maxStackSize: 99
      },
      {
        itemId: 'item_potion_002',
        name: 'Mana Potion',
        description: 'Restores 30 mana points',
        itemType: ITEM_TYPES.CONSUMABLE,
        rarity: ITEM_RARITIES.COMMON,
        baseStats: {},
        effects: [{ type: 'mana', value: 30 }],
        requiredLevel: 1,
        imageURI: 'https://example.com/items/mana_potion.png',
        isConsumable: true,
        maxStackSize: 99
      }
    ];

    await Item.insertMany(items);
    logger.info(`Seeded ${items.length} items`);
  } catch (error) {
    logger.error('Error seeding items:', error);
    throw error;
  }
};

/**
 * Seed quests
 */
const seedQuests = async () => {
  try {
    // Check if quests already exist
    const existingQuests = await Quest.countDocuments();
    if (existingQuests > 0) {
      logger.info('Quests already exist, skipping quest seeding');
      return;
    }

    const quests = [
      {
        questId: 'quest_tutorial_001',
        name: 'Welcome to Noodles RPG',
        description: 'Learn the basics of the game by defeating 5 slimes',
        shortDescription: 'Defeat 5 slimes to learn combat',
        type: QUEST_TYPES.MAIN,
        status: QUEST_STATUS.AVAILABLE,
        difficulty: DUNGEON_DIFFICULTIES.EASY,
        requiredLevel: 1,
        objectives: [
          {
            type: 'kill',
            target: 'slime',
            quantity: 5,
            description: 'Defeat 5 slimes'
          }
        ],
        rewards: {
          experience: 100,
          gold: 50,
          items: [
            {
              itemId: 'item_sword_001',
              name: 'Iron Sword',
              quantity: 1,
              rarity: ITEM_RARITIES.COMMON
            }
          ]
        },
        isRepeatable: false,
        canAbandon: false,
        category: 'tutorial',
        flags: {
          isTutorial: true
        }
      },
      {
        questId: 'quest_daily_001',
        name: 'Daily Monster Hunt',
        description: 'Defeat 10 monsters of any type for daily rewards',
        shortDescription: 'Kill 10 monsters',
        type: QUEST_TYPES.DAILY,
        status: QUEST_STATUS.AVAILABLE,
        difficulty: DUNGEON_DIFFICULTIES.NORMAL,
        requiredLevel: 5,
        objectives: [
          {
            type: 'kill',
            target: 'any_monster',
            quantity: 10,
            description: 'Defeat 10 monsters'
          }
        ],
        rewards: {
          experience: 500,
          gold: 200,
          items: []
        },
        isRepeatable: true,
        isDaily: true,
        category: 'combat'
      },
      {
        questId: 'quest_explore_001',
        name: 'Explore the Ancient Forest',
        description: 'Discover 3 hidden locations in the Ancient Forest',
        shortDescription: 'Explore the Ancient Forest',
        type: QUEST_TYPES.SIDE,
        status: QUEST_STATUS.AVAILABLE,
        difficulty: DUNGEON_DIFFICULTIES.NORMAL,
        requiredLevel: 10,
        objectives: [
          {
            type: 'explore',
            target: 'ancient_forest_secret_1',
            quantity: 1,
            description: 'Find the Hidden Grove'
          },
          {
            type: 'explore',
            target: 'ancient_forest_secret_2',
            quantity: 1,
            description: 'Discover the Old Shrine'
          },
          {
            type: 'explore',
            target: 'ancient_forest_secret_3',
            quantity: 1,
            description: 'Locate the Crystal Cave'
          }
        ],
        rewards: {
          experience: 750,
          gold: 300,
          items: [
            {
              itemId: 'item_bow_001',
              name: 'Hunter Bow',
              quantity: 1,
              rarity: ITEM_RARITIES.UNCOMMON
            }
          ]
        },
        category: 'exploration'
      }
    ];

    await Quest.insertMany(quests);
    logger.info(`Seeded ${quests.length} quests`);
  } catch (error) {
    logger.error('Error seeding quests:', error);
    throw error;
  }
};

/**
 * Seed dungeons
 */
const seedDungeons = async () => {
  try {
    // Check if dungeons already exist
    const existingDungeons = await Dungeon.countDocuments();
    if (existingDungeons > 0) {
      logger.info('Dungeons already exist, skipping dungeon seeding');
      return;
    }

    const dungeons = [
      {
        dungeonId: 'dungeon_goblin_cave_001',
        name: 'Goblin Cave',
        description: 'A dark cave infested with goblins',
        difficulty: DUNGEON_DIFFICULTIES.EASY,
        requiredLevel: 5,
        maxLevel: 15,
        layout: {
          rooms: 5,
          width: 20,
          height: 20
        },
        enemies: [
          { type: 'goblin', level: 5, count: 3 },
          { type: 'goblin_warrior', level: 7, count: 2 },
          { type: 'goblin_chief', level: 10, count: 1 }
        ],
        rewards: {
          experience: 300,
          gold: 150,
          items: ['item_sword_001', 'item_armor_001']
        }
      },
      {
        dungeonId: 'dungeon_crystal_mines_001',
        name: 'Crystal Mines',
        description: 'Ancient mines filled with magical crystals and dangerous creatures',
        difficulty: DUNGEON_DIFFICULTIES.NORMAL,
        requiredLevel: 15,
        maxLevel: 25,
        layout: {
          rooms: 8,
          width: 30,
          height: 30
        },
        enemies: [
          { type: 'crystal_spider', level: 16, count: 4 },
          { type: 'earth_elemental', level: 18, count: 3 },
          { type: 'crystal_golem', level: 22, count: 1 }
        ],
        rewards: {
          experience: 800,
          gold: 400,
          items: ['item_staff_001', 'crystal_gem']
        }
      }
    ];

    await Dungeon.insertMany(dungeons);
    logger.info(`Seeded ${dungeons.length} dungeons`);
  } catch (error) {
    logger.error('Error seeding dungeons:', error);
    throw error;
  }
};

/**
 * Seed tokens
 */
const seedTokens = async () => {
  try {
    // Check if tokens already exist
    const existingTokens = await Token.countDocuments();
    if (existingTokens > 0) {
      logger.info('Tokens already exist, skipping token seeding');
      return;
    }

    const tokens = [
      {
        tokenId: 'token_noodle_001',
        name: 'Noodle Token',
        symbol: 'NOODLE',
        type: TOKEN_TYPES.UTILITY,
        totalSupply: 1000000000,
        circulatingSupply: 100000000,
        contractAddress: '0x1234567890123456789012345678901234567890',
        stakingPool: {
          totalStaked: 10000000,
          rewardRate: 0.05,
          lockPeriod: 30 * 24 * 60 * 60 // 30 days
        },
        governanceProposals: []
      },
      {
        tokenId: 'token_governance_001',
        name: 'Noodles Governance Token',
        symbol: 'NGOV',
        type: TOKEN_TYPES.GOVERNANCE,
        totalSupply: 100000000,
        circulatingSupply: 25000000,
        contractAddress: '0x0987654321098765432109876543210987654321',
        stakingPool: {
          totalStaked: 5000000,
          rewardRate: 0.08,
          lockPeriod: 90 * 24 * 60 * 60 // 90 days
        },
        governanceProposals: []
      }
    ];

    await Token.insertMany(tokens);
    logger.info(`Seeded ${tokens.length} tokens`);
  } catch (error) {
    logger.error('Error seeding tokens:', error);
    throw error;
  }
};

/**
 * Seed guilds
 */
const seedGuilds = async () => {
  try {
    // Check if guilds already exist
    const existingGuilds = await Guild.countDocuments();
    if (existingGuilds > 0) {
      logger.info('Guilds already exist, skipping guild seeding');
      return;
    }

    const guilds = [
      {
        guildId: 'guild_noodle_knights_001',
        name: 'Noodle Knights',
        tag: 'NK',
        description: 'Elite warriors dedicated to protecting the realm',
        leaderId: 'player_admin_001',
        members: [
          {
            playerId: 'player_admin_001',
            role: 'leader',
            joinedAt: new Date('2024-01-01T00:00:00Z'),
            contributionPoints: 1000
          }
        ],
        settings: {
          isRecruiting: true,
          requiresApproval: true,
          minLevel: 10,
          maxMembers: 50
        },
        treasury: {
          gold: 10000,
          tokens: []
        },
        assets: []
      },
      {
        guildId: 'guild_magic_scholars_001',
        name: 'Magic Scholars',
        tag: 'MS',
        description: 'Seekers of arcane knowledge and magical mastery',
        leaderId: 'player_demo_002',
        members: [
          {
            playerId: 'player_demo_002',
            role: 'leader',
            joinedAt: new Date('2024-03-15T00:00:00Z'),
            contributionPoints: 500
          }
        ],
        settings: {
          isRecruiting: true,
          requiresApproval: false,
          minLevel: 5,
          maxMembers: 30
        },
        treasury: {
          gold: 5000,
          tokens: []
        },
        assets: []
      }
    ];

    await Guild.insertMany(guilds);
    logger.info(`Seeded ${guilds.length} guilds`);
  } catch (error) {
    logger.error('Error seeding guilds:', error);
    throw error;
  }
};

/**
 * Main seed function
 */
const seedDatabase = async () => {
  try {
    logger.info('Starting database seeding...');

    // Seed in order (some entities depend on others)
    await seedPlayers();
    await seedCharacters();
    await seedItems();
    await seedQuests();
    await seedDungeons();
    await seedTokens();
    await seedGuilds();

    logger.info('Database seeding completed successfully');
  } catch (error) {
    logger.error('Error during database seeding:', error);
    throw error;
  }
};

/**
 * Clear all seed data
 */
const clearSeedData = async () => {
  try {
    logger.info('Clearing seed data...');

    await Guild.deleteMany({});
    await Token.deleteMany({});
    await Dungeon.deleteMany({});
    await Quest.deleteMany({});
    await Item.deleteMany({});
    await Character.deleteMany({});
    await Player.deleteMany({});

    logger.info('Seed data cleared successfully');
  } catch (error) {
    logger.error('Error clearing seed data:', error);
    throw error;
  }
};

/**
 * Reset database with fresh seed data
 */
const resetDatabase = async () => {
  try {
    logger.info('Resetting database...');
    
    await clearSeedData();
    await seedDatabase();
    
    logger.info('Database reset completed');
  } catch (error) {
    logger.error('Error resetting database:', error);
    throw error;
  }
};

module.exports = {
  seedDatabase,
  clearSeedData,
  resetDatabase,
  seedPlayers,
  seedCharacters,
  seedItems,
  seedQuests,
  seedDungeons,
  seedTokens,
  seedGuilds
};
