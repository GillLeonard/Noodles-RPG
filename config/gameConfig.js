// Game configuration for the Noodles RPG game

const { ATTRIBUTES, CHARACTER_CLASSES, ITEM_RARITIES, DUNGEON_DIFFICULTIES } = require('../src/constants/gameConstants');

/**
 * Base game configuration
 */
const gameConfig = {
  // Game version and metadata
  version: '1.0.0',
  name: 'Noodles RPG',
  description: 'A blockchain-based RPG game with NFT assets and token economy',
  
  // Server configuration
  server: {
    port: process.env.PORT || 3000,
    environment: process.env.NODE_ENV || 'development',
    maxRequestSize: '10mb',
    requestTimeout: 30000,
    cors: {
      enabled: true,
      origins: process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : ['http://localhost:3000'],
      credentials: true
    }
  },

  // Database configuration
  database: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/noodles-rpg',
    options: {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      family: 4
    }
  },

  // Authentication configuration
  auth: {
    jwtSecret: process.env.JWT_SECRET || 'your-super-secret-jwt-key',
    jwtExpiration: process.env.JWT_EXPIRATION || '7d',
    bcryptRounds: 12,
    maxLoginAttempts: 5,
    lockoutTime: 15 * 60 * 1000, // 15 minutes
    sessionTimeout: 24 * 60 * 60 * 1000 // 24 hours
  },

  // Rate limiting configuration
  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false
  },

  // Cache configuration
  cache: {
    ttl: process.env.CACHE_TTL || 300, // 5 minutes default
    checkPeriod: 60, // Check for expired keys every 60 seconds
    maxKeys: 1000,
    useClones: false
  },

  // Logging configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: {
      enabled: true,
      filename: 'logs/app.log',
      maxSize: '20m',
      maxFiles: '14d'
    },
    console: {
      enabled: process.env.NODE_ENV !== 'production',
      colorize: true
    }
  },

  // Blockchain configuration
  blockchain: {
    providerUrl: process.env.BLOCKCHAIN_PROVIDER_URL || 'https://mainnet.infura.io/v3/your-project-id',
    chainId: parseInt(process.env.CHAIN_ID) || 1,
    gasLimit: parseInt(process.env.GAS_LIMIT) || 21000,
    gasPrice: process.env.GAS_PRICE || '20000000000', // 20 gwei
    confirmationBlocks: parseInt(process.env.CONFIRMATION_BLOCKS) || 12,
    contracts: {
      nftContract: process.env.NFT_CONTRACT_ADDRESS || '0x0000000000000000000000000000000000000000',
      tokenContract: process.env.TOKEN_CONTRACT_ADDRESS || '0x0000000000000000000000000000000000000000',
      stakingContract: process.env.STAKING_CONTRACT_ADDRESS || '0x0000000000000000000000000000000000000000',
      governanceContract: process.env.GOVERNANCE_CONTRACT_ADDRESS || '0x0000000000000000000000000000000000000000'
    }
  },

  // Game mechanics configuration
  game: {
    // Character system
    character: {
      maxLevel: 1000,
      maxCharactersPerPlayer: 10,
      startingLevel: 1,
      startingExperience: 0,
      startingGold: 100,
      startingHealth: 100,
      startingMana: 50,
      startingStats: {
        [ATTRIBUTES.STRENGTH]: 10,
        [ATTRIBUTES.DEXTERITY]: 10,
        [ATTRIBUTES.INTELLIGENCE]: 10,
        [ATTRIBUTES.VITALITY]: 10,
        [ATTRIBUTES.LUCK]: 10
      },
      statPointsPerLevel: 5,
      healthPerLevel: 20,
      manaPerLevel: 10,
      nameMinLength: 3,
      nameMaxLength: 20
    },

    // Experience and leveling
    experience: {
      baseExpFormula: 'level^2 * 100 + level * 50', // Formula for experience required per level
      expGainMultipliers: {
        battle: 1.0,
        quest: 2.0,
        exploration: 0.5,
        crafting: 0.6,
        social: 0.2
      },
      levelDifferenceModifier: {
        enabled: true,
        maxBonus: 0.5, // 50% bonus for fighting higher level content
        maxPenalty: 0.9 // 90% penalty for fighting lower level content
      }
    },

    // Combat system
    combat: {
      damageVariance: 0.2, // ±20% damage variance
      criticalHitChance: 0.05, // Base 5% crit chance
      criticalHitMultiplier: 2.0,
      baseHitChance: 0.85, // Base 85% hit chance
      defenseFormula: 'defense / (defense + 100)', // Damage reduction formula
      statusEffectDuration: {
        poison: 30000, // 30 seconds
        burn: 20000,   // 20 seconds
        freeze: 10000, // 10 seconds
        stun: 5000,    // 5 seconds
        sleep: 15000,  // 15 seconds
        regeneration: 60000, // 60 seconds
        shield: 30000, // 30 seconds
        haste: 45000,  // 45 seconds
        slow: 30000    // 30 seconds
      }
    },

    // Inventory system
    inventory: {
      maxSize: 100,
      maxStackSize: 99,
      autoSortEnabled: true,
      allowDuplicateItems: true
    },

    // Equipment system
    equipment: {
      slots: {
        head: 1,
        chest: 1,
        legs: 1,
        feet: 1,
        hands: 1,
        mainHand: 1,
        offHand: 1,
        ring: 2,
        necklace: 1,
        earring: 2
      },
      enhancementMaxLevel: 25,
      enhancementSuccessRates: {
        1: 1.00,  // 100% success for +1
        5: 0.90,  // 90% success for +5
        10: 0.75, // 75% success for +10
        15: 0.50, // 50% success for +15
        20: 0.25, // 25% success for +20
        25: 0.10  // 10% success for +25
      },
      enhancementCosts: {
        baseCost: 100,
        multiplier: 1.5
      }
    },

    // Economy system
    economy: {
      taxRate: 0.05, // 5% tax on trades
      marketplaceListingFee: 0.025, // 2.5% listing fee
      auctionHouseFee: 0.03, // 3% auction house fee
      maxListingDuration: 7 * 24 * 60 * 60 * 1000, // 7 days
      minListingPrice: 1,
      inflationControl: {
        enabled: true,
        goldSinkMultiplier: 1.1,
        repairCosts: true,
        enhancementCosts: true
      }
    },

    // Quest system
    quests: {
      maxActiveQuests: 20,
      maxDailyQuests: 10,
      maxWeeklyQuests: 5,
      questCooldown: 24 * 60 * 60 * 1000, // 24 hours for repeatable quests
      expiredQuestCleanup: 30 * 24 * 60 * 60 * 1000, // 30 days
      objectiveTypes: [
        'kill', 'collect', 'deliver', 'interact', 'explore', 'survive', 'escort', 'craft'
      ]
    },

    // Guild system
    guilds: {
      maxMembers: 100,
      maxGuildNameLength: 30,
      maxGuildTagLength: 5,
      creationCost: 10000, // Gold cost to create a guild
      maintenanceCost: 1000, // Weekly gold cost to maintain guild
      roles: ['leader', 'officer', 'member'],
      permissions: {
        leader: ['all'],
        officer: ['invite', 'kick_member', 'manage_treasury', 'set_message'],
        member: ['view', 'contribute']
      }
    },

    // Battle system
    battles: {
      maxDuration: 10 * 60 * 1000, // 10 minutes max battle time
      pvpCooldown: 5 * 60 * 1000, // 5 minutes between PvP battles
      dungeonCooldown: 60 * 60 * 1000, // 1 hour between dungeon runs
      maxPartySize: 5,
      expiration: 24 * 60 * 60 * 1000, // Battles expire after 24 hours
      rewards: {
        pvpMultiplier: 0.5, // PvP gives 50% of normal rewards
        dungeonMultiplier: 1.5, // Dungeons give 150% of normal rewards
        raidMultiplier: 2.0 // Raids give 200% of normal rewards
      }
    },

    // Dungeon system
    dungeons: {
      difficulties: Object.values(DUNGEON_DIFFICULTIES),
      maxGroupSize: 5,
      minGroupSize: 1,
      instanceTimeout: 60 * 60 * 1000, // 1 hour instance timeout
      lootRollSystem: 'round_robin', // or 'need_greed', 'dkp'
      respawnTime: 24 * 60 * 60 * 1000, // 24 hours dungeon respawn
      difficultyModifiers: {
        [DUNGEON_DIFFICULTIES.EASY]: 0.8,
        [DUNGEON_DIFFICULTIES.NORMAL]: 1.0,
        [DUNGEON_DIFFICULTIES.HARD]: 1.3,
        [DUNGEON_DIFFICULTIES.NIGHTMARE]: 1.7,
        [DUNGEON_DIFFICULTIES.INFERNAL]: 2.2
      }
    },

    // NFT system
    nft: {
      mintingCost: 0.01, // ETH cost to mint NFT
      transferFee: 0.001, // ETH fee for transfers
      royaltyPercentage: 0.025, // 2.5% royalty on secondary sales
      maxSupply: 100000, // Maximum NFTs that can be minted
      rarityDistribution: {
        [ITEM_RARITIES.COMMON]: 0.50,     // 50%
        [ITEM_RARITIES.UNCOMMON]: 0.30,   // 30%
        [ITEM_RARITIES.RARE]: 0.15,       // 15%
        [ITEM_RARITIES.EPIC]: 0.04,       // 4%
        [ITEM_RARITIES.LEGENDARY]: 0.009, // 0.9%
        [ITEM_RARITIES.MYTHIC]: 0.001     // 0.1%
      }
    },

    // Token economy
    tokens: {
      utilityToken: {
        symbol: 'NOODLE',
        decimals: 18,
        maxSupply: 1000000000, // 1 billion tokens
        mintRate: 1000000, // 1 million tokens per day
        burnRate: 0.01 // 1% of transactions burned
      },
      governanceToken: {
        symbol: 'NGOV',
        decimals: 18,
        maxSupply: 100000000, // 100 million tokens
        stakingRewards: 0.05, // 5% annual staking rewards
        votingThreshold: 10000 // Minimum tokens to create proposal
      }
    },

    // Social features
    social: {
      maxFriends: 1000,
      friendRequestExpiration: 7 * 24 * 60 * 60 * 1000, // 7 days
      chatMessageMaxLength: 500,
      chatChannels: ['global', 'guild', 'party', 'whisper'],
      profanityFilter: true,
      reportSystem: true
    },

    // Events and seasons
    events: {
      maxActiveEvents: 10,
      eventDuration: {
        short: 7 * 24 * 60 * 60 * 1000,     // 7 days
        medium: 30 * 24 * 60 * 60 * 1000,   // 30 days
        long: 90 * 24 * 60 * 60 * 1000      // 90 days
      },
      seasonDuration: 90 * 24 * 60 * 60 * 1000, // 90 days per season
      rewardMultipliers: {
        experience: 1.5,
        gold: 1.2,
        dropRate: 1.3
      }
    }
  },

  // Security configuration
  security: {
    encryption: {
      algorithm: 'aes-256-gcm',
      keyLength: 32,
      ivLength: 16
    },
    validation: {
      maxInputLength: 10000,
      allowedFileTypes: ['jpg', 'jpeg', 'png', 'gif'],
      maxFileSize: 5 * 1024 * 1024, // 5MB
      sanitizeInput: true
    },
    bruteForce: {
      enabled: true,
      maxAttempts: 5,
      lockoutDuration: 15 * 60 * 1000, // 15 minutes
      skipSuccessfulRequests: true
    }
  },

  // External services
  services: {
    ipfs: {
      enabled: process.env.IPFS_ENABLED === 'true',
      gateway: process.env.IPFS_GATEWAY || 'https://ipfs.io/ipfs/',
      pinataApiKey: process.env.PINATA_API_KEY,
      pinataSecretKey: process.env.PINATA_SECRET_KEY
    },
    email: {
      enabled: process.env.EMAIL_ENABLED === 'true',
      provider: process.env.EMAIL_PROVIDER || 'smtp',
      smtp: {
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    },
    analytics: {
      enabled: process.env.ANALYTICS_ENABLED === 'true',
      provider: process.env.ANALYTICS_PROVIDER || 'internal',
      trackingId: process.env.ANALYTICS_TRACKING_ID
    }
  },

  // Feature flags
  features: {
    pvpEnabled: process.env.PVP_ENABLED !== 'false',
    marketplaceEnabled: process.env.MARKETPLACE_ENABLED !== 'false',
    guildsEnabled: process.env.GUILDS_ENABLED !== 'false',
    achievementsEnabled: process.env.ACHIEVEMENTS_ENABLED !== 'false',
    questsEnabled: process.env.QUESTS_ENABLED !== 'false',
    eventsEnabled: process.env.EVENTS_ENABLED !== 'false',
    leaderboardsEnabled: process.env.LEADERBOARDS_ENABLED !== 'false',
    chatEnabled: process.env.CHAT_ENABLED !== 'false',
    voiceChatEnabled: process.env.VOICE_CHAT_ENABLED === 'true',
    betaFeaturesEnabled: process.env.BETA_FEATURES_ENABLED === 'true',
    maintenanceMode: process.env.MAINTENANCE_MODE === 'true'
  },

  // Maintenance configuration
  maintenance: {
    enabled: process.env.MAINTENANCE_MODE === 'true',
    message: process.env.MAINTENANCE_MESSAGE || 'The game is currently under maintenance. Please try again later.',
    allowedIPs: process.env.MAINTENANCE_ALLOWED_IPS ? process.env.MAINTENANCE_ALLOWED_IPS.split(',') : [],
    allowedRoles: ['admin', 'developer']
  }
};

/**
 * Environment-specific overrides
 */
const environmentConfigs = {
  development: {
    logging: {
      level: 'debug'
    },
    cache: {
      ttl: 60 // 1 minute cache in development
    },
    game: {
      character: {
        startingGold: 10000, // More gold in development
        startingLevel: 5     // Start at level 5 in development
      },
      experience: {
        expGainMultipliers: {
          battle: 5.0,    // 5x exp in development
          quest: 10.0,    // 10x exp in development
          exploration: 2.5,
          crafting: 3.0,
          social: 1.0
        }
      }
    }
  },

  testing: {
    database: {
      uri: process.env.TEST_MONGODB_URI || 'mongodb://localhost:27017/noodles-rpg-test'
    },
    logging: {
      level: 'error'
    },
    cache: {
      ttl: 1 // Very short cache in testing
    }
  },

  production: {
    logging: {
      level: 'warn',
      console: {
        enabled: false
      }
    },
    security: {
      bruteForce: {
        maxAttempts: 3,
        lockoutDuration: 60 * 60 * 1000 // 1 hour lockout in production
      }
    }
  }
};

/**
 * Merge environment-specific configuration
 */
function getConfig() {
  const env = process.env.NODE_ENV || 'development';
  const envConfig = environmentConfigs[env] || {};
  
  // Deep merge configuration
  function deepMerge(target, source) {
    const result = { ...target };
    
    for (const key in source) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = deepMerge(target[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }
    
    return result;
  }
  
  return deepMerge(gameConfig, envConfig);
}

module.exports = getConfig();
