// Game balance configuration for the Noodles RPG game

/**
 * Character class balance configuration
 */
const characterClasses = {
  warrior: {
    name: 'Warrior',
    description: 'A strong melee fighter with high health and attack',
    baseStats: {
      health: 120,
      mana: 80,
      strength: 15,
      dexterity: 8,
      intelligence: 6,
      vitality: 12,
      luck: 5
    },
    statGrowth: {
      health: 12,
      mana: 6,
      strength: 2.5,
      dexterity: 1.2,
      intelligence: 0.8,
      vitality: 2.0,
      luck: 0.5
    },
    skills: ['sword_mastery', 'shield_block', 'berserker_rage'],
    equipmentTypes: ['sword', 'shield', 'heavy_armor']
  },
  
  mage: {
    name: 'Mage',
    description: 'A powerful spellcaster with high mana and intelligence',
    baseStats: {
      health: 80,
      mana: 150,
      strength: 6,
      dexterity: 8,
      intelligence: 18,
      vitality: 8,
      luck: 7
    },
    statGrowth: {
      health: 8,
      mana: 15,
      strength: 0.8,
      dexterity: 1.2,
      intelligence: 3.0,
      vitality: 1.0,
      luck: 1.0
    },
    skills: ['fireball', 'ice_shard', 'lightning_bolt', 'mana_shield'],
    equipmentTypes: ['staff', 'wand', 'light_armor', 'robes']
  },
  
  archer: {
    name: 'Archer',
    description: 'A ranged fighter with high dexterity and accuracy',
    baseStats: {
      health: 100,
      mana: 100,
      strength: 8,
      dexterity: 16,
      intelligence: 10,
      vitality: 10,
      luck: 8
    },
    statGrowth: {
      health: 10,
      mana: 8,
      strength: 1.2,
      dexterity: 2.8,
      intelligence: 1.5,
      vitality: 1.5,
      luck: 1.2
    },
    skills: ['precise_shot', 'multi_shot', 'eagle_eye', 'evasion'],
    equipmentTypes: ['bow', 'crossbow', 'light_armor', 'leather']
  },
  
  rogue: {
    name: 'Rogue',
    description: 'A stealthy fighter with high dexterity and luck',
    baseStats: {
      health: 90,
      mana: 90,
      strength: 10,
      dexterity: 14,
      intelligence: 12,
      vitality: 9,
      luck: 12
    },
    statGrowth: {
      health: 9,
      mana: 9,
      strength: 1.5,
      dexterity: 2.5,
      intelligence: 2.0,
      vitality: 1.2,
      luck: 2.0
    },
    skills: ['stealth', 'backstab', 'poison_dart', 'lock_pick'],
    equipmentTypes: ['dagger', 'throwing_knife', 'light_armor', 'leather']
  }
};

/**
 * Experience and leveling configuration
 */
const levelingConfig = {
  baseExperience: 100,
  experienceMultiplier: 1.2,
  maxLevel: 100,
  
  // Experience required for each level
  getExperienceForLevel: (level) => {
    if (level <= 1) return 0;
    return Math.floor(levelingConfig.baseExperience * Math.pow(levelingConfig.experienceMultiplier, level - 2));
  },
  
  // Total experience required to reach a level
  getTotalExperienceForLevel: (level) => {
    let total = 0;
    for (let i = 1; i <= level; i++) {
      total += levelingConfig.getExperienceForLevel(i);
    }
    return total;
  }
};

/**
 * Combat balance configuration
 */
const combatConfig = {
  // Base damage calculation
  baseDamageMultiplier: 1.0,
  
  // Critical hit configuration
  criticalHit: {
    baseChance: 0.05, // 5% base chance
    luckMultiplier: 0.001, // 0.1% per luck point
    damageMultiplier: 2.0 // 2x damage on crit
  },
  
  // Defense calculation
  defense: {
    baseReduction: 0.1, // 10% base damage reduction
    armorMultiplier: 0.01, // 1% per armor point
    maxReduction: 0.8 // 80% maximum damage reduction
  },
  
  // Status effects
  statusEffects: {
    poison: {
      damagePerTurn: 5,
      duration: 3,
      stackable: false
    },
    burn: {
      damagePerTurn: 8,
      duration: 2,
      stackable: false
    },
    freeze: {
      skipTurn: true,
      duration: 1,
      stackable: false
    },
    stun: {
      skipTurn: true,
      duration: 1,
      stackable: false
    }
  }
};

/**
 * Item rarity configuration
 */
const itemRarity = {
  common: {
    name: 'Common',
    color: '#9CA3AF',
    dropRate: 0.6,
    enhancementSuccessRate: 0.8,
    enhancementFailureRate: 0.2,
    statMultiplier: 1.0
  },
  
  uncommon: {
    name: 'Uncommon',
    color: '#10B981',
    dropRate: 0.25,
    enhancementSuccessRate: 0.7,
    enhancementFailureRate: 0.3,
    statMultiplier: 1.2
  },
  
  rare: {
    name: 'Rare',
    color: '#3B82F6',
    dropRate: 0.1,
    enhancementSuccessRate: 0.6,
    enhancementFailureRate: 0.4,
    statMultiplier: 1.5
  },
  
  epic: {
    name: 'Epic',
    color: '#8B5CF6',
    dropRate: 0.04,
    enhancementSuccessRate: 0.5,
    enhancementFailureRate: 0.5,
    statMultiplier: 2.0
  },
  
  legendary: {
    name: 'Legendary',
    color: '#F59E0B',
    dropRate: 0.009,
    enhancementSuccessRate: 0.4,
    enhancementFailureRate: 0.6,
    statMultiplier: 3.0
  },
  
  mythic: {
    name: 'Mythic',
    color: '#EF4444',
    dropRate: 0.001,
    enhancementSuccessRate: 0.3,
    enhancementFailureRate: 0.7,
    statMultiplier: 5.0
  }
};

/**
 * Economy balance configuration
 */
const economyConfig = {
  // Starting resources
  startingGold: 1000,
  startingTokens: 100,
  
  // Gold sources
  goldSources: {
    battle: {
      baseAmount: 10,
      levelMultiplier: 2,
      difficultyMultiplier: 1.5
    },
    quest: {
      baseAmount: 50,
      levelMultiplier: 5,
      rarityMultiplier: 2.0
    },
    dungeon: {
      baseAmount: 100,
      levelMultiplier: 10,
      difficultyMultiplier: 2.0
    }
  },
  
  // Token sources
  tokenSources: {
    battle: {
      baseAmount: 1,
      levelMultiplier: 0.5,
      difficultyMultiplier: 1.2
    },
    quest: {
      baseAmount: 5,
      levelMultiplier: 1,
      rarityMultiplier: 1.5
    },
    staking: {
      baseRate: 0.01, // 1% per day
      bonusRate: 0.005 // 0.5% bonus for long-term staking
    }
  },
  
  // Marketplace fees
  marketplace: {
    listingFee: 0.05, // 5% of listing price
    transactionFee: 0.03, // 3% of sale price
    minimumListingPrice: 1,
    maximumListingPrice: 1000000
  }
};

/**
 * Guild balance configuration
 */
const guildConfig = {
  // Guild creation
  creation: {
    minimumLevel: 10,
    cost: 1000, // Gold cost
    minimumMembers: 1,
    maximumMembers: 200
  },
  
  // Guild benefits
  benefits: {
    experienceBonus: 0.1, // 10% bonus experience
    goldBonus: 0.05, // 5% bonus gold
    tokenBonus: 0.02, // 2% bonus tokens
    sharedStorage: true,
    guildQuests: true
  },
  
  // Guild activities
  activities: {
    guildWars: {
      enabled: true,
      minimumParticipants: 10,
      rewardMultiplier: 2.0
    },
    guildRaids: {
      enabled: true,
      minimumLevel: 20,
      maximumParticipants: 50
    },
    guildEvents: {
      enabled: true,
      frequency: 'weekly'
    }
  }
};

/**
 * PvP balance configuration
 */
const pvpConfig = {
  // Matchmaking
  matchmaking: {
    levelRange: 5, // ±5 levels
    powerRange: 0.2, // ±20% power difference
    maxWaitTime: 300 // 5 minutes
  },
  
  // Rewards
  rewards: {
    win: {
      experience: 50,
      gold: 25,
      tokens: 2
    },
    loss: {
      experience: 10,
      gold: 5,
      tokens: 0
    }
  },
  
  // Seasons
  seasons: {
    duration: 30, // 30 days
    resetRewards: true,
    rankingRewards: {
      top1: { tokens: 1000, gold: 10000 },
      top10: { tokens: 500, gold: 5000 },
      top100: { tokens: 100, gold: 1000 }
    }
  }
};

/**
 * Dungeon balance configuration
 */
const dungeonConfig = {
  // Difficulty scaling
  difficulty: {
    easy: {
      enemyHealthMultiplier: 1.0,
      enemyDamageMultiplier: 1.0,
      experienceMultiplier: 1.0,
      goldMultiplier: 1.0,
      dropRateMultiplier: 1.0
    },
    normal: {
      enemyHealthMultiplier: 1.5,
      enemyDamageMultiplier: 1.3,
      experienceMultiplier: 1.5,
      goldMultiplier: 1.3,
      dropRateMultiplier: 1.2
    },
    hard: {
      enemyHealthMultiplier: 2.0,
      enemyDamageMultiplier: 1.8,
      experienceMultiplier: 2.0,
      goldMultiplier: 1.8,
      dropRateMultiplier: 1.5
    },
    nightmare: {
      enemyHealthMultiplier: 3.0,
      enemyDamageMultiplier: 2.5,
      experienceMultiplier: 3.0,
      goldMultiplier: 2.5,
      dropRateMultiplier: 2.0
    }
  },
  
  // Dungeon types
  types: {
    story: {
      maxAttempts: 3,
      cooldown: 0,
      rewards: 'standard'
    },
    daily: {
      maxAttempts: 1,
      cooldown: 86400, // 24 hours
      rewards: 'enhanced'
    },
    weekly: {
      maxAttempts: 1,
      cooldown: 604800, // 7 days
      rewards: 'premium'
    },
    event: {
      maxAttempts: 5,
      cooldown: 0,
      rewards: 'event'
    }
  }
};

/**
 * Game balance utilities
 */
const balanceUtils = {
  /**
   * Calculate character power level
   */
  calculatePowerLevel: (character) => {
    const stats = character.attributes || character;
    const level = character.level || 1;
    
    const power = (
      stats.strength * 2 +
      stats.dexterity * 1.5 +
      stats.intelligence * 1.8 +
      stats.vitality * 1.2 +
      stats.luck * 1.0
    ) * level;
    
    return Math.floor(power);
  },
  
  /**
   * Calculate damage dealt
   */
  calculateDamage: (attacker, defender, skill = null) => {
    const baseDamage = attacker.attributes.strength * 2;
    const skillMultiplier = skill ? skill.damageMultiplier : 1.0;
    const criticalChance = combatConfig.criticalHit.baseChance + 
                          (attacker.attributes.luck * combatConfig.criticalHit.luckMultiplier);
    
    let damage = baseDamage * skillMultiplier;
    
    // Check for critical hit
    if (Math.random() < criticalChance) {
      damage *= combatConfig.criticalHit.damageMultiplier;
    }
    
    // Apply defense
    const defense = defender.attributes.vitality * 0.5;
    const damageReduction = Math.min(
      combatConfig.defense.baseReduction + (defense * combatConfig.defense.armorMultiplier),
      combatConfig.defense.maxReduction
    );
    
    damage *= (1 - damageReduction);
    
    return Math.max(1, Math.floor(damage));
  },
  
  /**
   * Calculate experience gained
   */
  calculateExperienceGain: (character, enemy, difficulty = 'normal') => {
    const baseExp = levelingConfig.baseExperience;
    const levelDiff = enemy.level - character.level;
    const difficultyMultiplier = dungeonConfig.difficulty[difficulty].experienceMultiplier;
    
    let experience = baseExp * difficultyMultiplier;
    
    // Level difference bonus/penalty
    if (levelDiff > 0) {
      experience *= (1 + levelDiff * 0.1); // 10% bonus per level above
    } else if (levelDiff < 0) {
      experience *= (1 + levelDiff * 0.05); // 5% penalty per level below
    }
    
    return Math.max(1, Math.floor(experience));
  },
  
  /**
   * Calculate item enhancement success rate
   */
  calculateEnhancementSuccessRate: (item, currentLevel) => {
    const rarity = itemRarity[item.rarity];
    const baseRate = rarity.enhancementSuccessRate;
    const levelPenalty = currentLevel * 0.05; // 5% penalty per level
    
    return Math.max(0.1, baseRate - levelPenalty); // Minimum 10% success rate
  }
};

module.exports = {
  characterClasses,
  levelingConfig,
  combatConfig,
  itemRarity,
  economyConfig,
  guildConfig,
  pvpConfig,
  dungeonConfig,
  balanceUtils
};
