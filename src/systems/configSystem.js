// Configuration management system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Configuration system class
 */
class ConfigSystem {
  constructor() {
    this.configs = new Map();
    this.playerConfigs = new Map(); // playerId -> config data
    this.systemConfigs = new Map();
    this.initializeDefaultConfigs();
  }

  /**
   * Initialize default configurations
   */
  initializeDefaultConfigs() {
    // Game balance configurations
    this.setSystemConfig('game_balance', {
      characterClasses: {
        warrior: { health: 120, mana: 80, strength: 15, dexterity: 8, intelligence: 6, vitality: 12, luck: 5 },
        mage: { health: 80, mana: 150, strength: 6, dexterity: 8, intelligence: 18, vitality: 8, luck: 7 },
        archer: { health: 100, mana: 100, strength: 8, dexterity: 16, intelligence: 10, vitality: 10, luck: 8 },
        rogue: { health: 90, mana: 90, strength: 10, dexterity: 14, intelligence: 12, vitality: 9, luck: 12 }
      },
      leveling: {
        baseExperience: 100,
        experienceMultiplier: 1.2,
        maxLevel: 100
      },
      combat: {
        baseDamageMultiplier: 1.0,
        criticalHitChance: 0.05,
        criticalHitMultiplier: 2.0,
        defenseBaseReduction: 0.1,
        defenseMaxReduction: 0.8
      },
      economy: {
        startingGold: 1000,
        startingTokens: 100,
        maxGold: 999999999,
        maxTokens: 999999999
      }
    });

    // Server configurations
    this.setSystemConfig('server', {
      maxPlayers: 10000,
      maxCharactersPerPlayer: 5,
      maxGuildMembers: 200,
      maxFriends: 500,
      maxInventorySize: 100,
      sessionTimeout: 30 * 60 * 1000, // 30 minutes
      maintenanceMode: false,
      maintenanceMessage: 'Server is under maintenance. Please try again later.'
    });

    // Battle configurations
    this.setSystemConfig('battle', {
      maxRounds: 50,
      timeout: 300000, // 5 minutes
      pvpEnabled: true,
      pveEnabled: true,
      dungeonEnabled: true,
      arenaEnabled: true,
      maxParticipants: 10,
      minLevel: 1,
      maxLevel: 100
    });

    // NFT configurations
    this.setSystemConfig('nft', {
      maxDurability: 100,
      enhancementLevels: 20,
      repairCostMultiplier: 0.1,
      enhancementSuccessRate: 0.8,
      enhancementFailureRate: 0.2,
      maxListings: 50,
      listingFee: 0.05, // 5%
      transactionFee: 0.03 // 3%
    });

    // Guild configurations
    this.setSystemConfig('guild', {
      creationCost: 1000,
      minLevel: 10,
      maxMembers: 200,
      maxGuilds: 1000,
      disbandCost: 5000,
      nameMinLength: 3,
      nameMaxLength: 20,
      tagMinLength: 2,
      tagMaxLength: 5
    });

    // Social configurations
    this.setSystemConfig('social', {
      maxFriends: 500,
      maxFriendRequests: 100,
      maxBlockedPlayers: 100,
      chatEnabled: true,
      whisperEnabled: true,
      guildChatEnabled: true,
      globalChatEnabled: true
    });

    // Market configurations
    this.setSystemConfig('market', {
      maxListings: 1000,
      maxPrice: 1000000,
      minPrice: 1,
      listingDuration: 7 * 24 * 60 * 60 * 1000, // 7 days
      auctionDuration: 24 * 60 * 60 * 1000, // 24 hours
      bidIncrement: 0.1, // 10%
      maxBids: 100
    });

    // Event configurations
    this.setSystemConfig('events', {
      maxActiveEvents: 10,
      eventCooldown: 60 * 60 * 1000, // 1 hour
      maxParticipants: 10000,
      minLevel: 1,
      maxLevel: 100,
      rewardMultiplier: 1.0
    });

    // Security configurations
    this.setSystemConfig('security', {
      maxLoginAttempts: 5,
      lockoutDuration: 15 * 60 * 1000, // 15 minutes
      passwordMinLength: 8,
      passwordMaxLength: 128,
      sessionTimeout: 24 * 60 * 60 * 1000, // 24 hours
      maxSessions: 5,
      rateLimitWindow: 15 * 60 * 1000, // 15 minutes
      rateLimitMax: 100
    });

    // Logging configurations
    this.setSystemConfig('logging', {
      level: 'info',
      enableConsole: true,
      enableFile: false,
      logDir: './logs',
      maxFileSize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5,
      enableMetrics: true,
      enableAnalytics: true
    });

    logger.info('Configuration system initialized with default configs');
  }

  /**
   * Set system configuration
   */
  setSystemConfig(configName, configData) {
    this.systemConfigs.set(configName, {
      ...configData,
      lastUpdated: Date.now()
    });

    // Emit config updated event
    eventManager.emit('config.updated', {
      type: 'system',
      name: configName,
      data: configData
    });

    logger.info('System config updated', { configName });
  }

  /**
   * Get system configuration
   */
  getSystemConfig(configName) {
    return this.systemConfigs.get(configName);
  }

  /**
   * Set player configuration
   */
  setPlayerConfig(playerId, configName, configData) {
    if (!this.playerConfigs.has(playerId)) {
      this.playerConfigs.set(playerId, new Map());
    }

    this.playerConfigs.get(playerId).set(configName, {
      ...configData,
      lastUpdated: Date.now()
    });

    // Emit config updated event
    eventManager.emit('config.updated', {
      type: 'player',
      playerId,
      name: configName,
      data: configData
    });

    logger.info('Player config updated', { playerId, configName });
  }

  /**
   * Get player configuration
   */
  getPlayerConfig(playerId, configName) {
    const playerConfigs = this.playerConfigs.get(playerId);
    return playerConfigs ? playerConfigs.get(configName) : null;
  }

  /**
   * Get all player configurations
   */
  getPlayerConfigs(playerId) {
    const playerConfigs = this.playerConfigs.get(playerId);
    return playerConfigs ? Object.fromEntries(playerConfigs) : {};
  }

  /**
   * Set game configuration
   */
  setGameConfig(configName, configData) {
    this.configs.set(configName, {
      ...configData,
      lastUpdated: Date.now()
    });

    // Emit config updated event
    eventManager.emit('config.updated', {
      type: 'game',
      name: configName,
      data: configData
    });

    logger.info('Game config updated', { configName });
  }

  /**
   * Get game configuration
   */
  getGameConfig(configName) {
    return this.configs.get(configName);
  }

  /**
   * Get all configurations
   */
  getAllConfigs() {
    return {
      system: Object.fromEntries(this.systemConfigs),
      game: Object.fromEntries(this.configs),
      players: Object.fromEntries(this.playerConfigs)
    };
  }

  /**
   * Reset configuration to default
   */
  resetConfig(type, name, playerId = null) {
    switch (type) {
      case 'system':
        if (this.systemConfigs.has(name)) {
          this.systemConfigs.delete(name);
          logger.info('System config reset', { name });
        }
        break;
      case 'game':
        if (this.configs.has(name)) {
          this.configs.delete(name);
          logger.info('Game config reset', { name });
        }
        break;
      case 'player':
        if (playerId && this.playerConfigs.has(playerId)) {
          this.playerConfigs.get(playerId).delete(name);
          logger.info('Player config reset', { playerId, name });
        }
        break;
    }
  }

  /**
   * Get configuration statistics
   */
  getConfigStatistics() {
    return {
      systemConfigs: this.systemConfigs.size,
      gameConfigs: this.configs.size,
      playerConfigs: this.playerConfigs.size,
      totalConfigs: this.systemConfigs.size + this.configs.size + this.playerConfigs.size
    };
  }

  /**
   * Validate configuration
   */
  validateConfig(type, name, data) {
    const validators = {
      system: this.validateSystemConfig.bind(this),
      game: this.validateGameConfig.bind(this),
      player: this.validatePlayerConfig.bind(this)
    };

    const validator = validators[type];
    if (!validator) {
      throw new Error(`Unknown config type: ${type}`);
    }

    return validator(name, data);
  }

  /**
   * Validate system configuration
   */
  validateSystemConfig(name, data) {
    const validations = {
      game_balance: (data) => {
        if (!data.characterClasses || !data.leveling || !data.combat || !data.economy) {
          return { valid: false, error: 'Missing required sections' };
        }
        return { valid: true };
      },
      server: (data) => {
        if (typeof data.maxPlayers !== 'number' || data.maxPlayers <= 0) {
          return { valid: false, error: 'maxPlayers must be a positive number' };
        }
        return { valid: true };
      },
      battle: (data) => {
        if (typeof data.maxRounds !== 'number' || data.maxRounds <= 0) {
          return { valid: false, error: 'maxRounds must be a positive number' };
        }
        return { valid: true };
      }
    };

    const validator = validations[name];
    if (!validator) {
      return { valid: true }; // No specific validation
    }

    return validator(data);
  }

  /**
   * Validate game configuration
   */
  validateGameConfig(name, data) {
    // Add game-specific validations
    return { valid: true };
  }

  /**
   * Validate player configuration
   */
  validatePlayerConfig(name, data) {
    // Add player-specific validations
    return { valid: true };
  }

  /**
   * Export configuration
   */
  exportConfig(type, name, playerId = null) {
    let config = null;

    switch (type) {
      case 'system':
        config = this.systemConfigs.get(name);
        break;
      case 'game':
        config = this.configs.get(name);
        break;
      case 'player':
        if (playerId) {
          config = this.playerConfigs.get(playerId)?.get(name);
        }
        break;
    }

    if (!config) {
      throw new Error('Configuration not found');
    }

    return {
      type,
      name,
      playerId,
      data: config,
      exportedAt: Date.now()
    };
  }

  /**
   * Import configuration
   */
  importConfig(configData) {
    const { type, name, playerId, data } = configData;

    // Validate configuration
    const validation = this.validateConfig(type, name, data);
    if (!validation.valid) {
      throw new Error(`Invalid configuration: ${validation.error}`);
    }

    // Set configuration
    switch (type) {
      case 'system':
        this.setSystemConfig(name, data);
        break;
      case 'game':
        this.setGameConfig(name, data);
        break;
      case 'player':
        if (playerId) {
          this.setPlayerConfig(playerId, name, data);
        }
        break;
    }

    logger.info('Configuration imported', { type, name, playerId });
  }

  /**
   * Get configuration history
   */
  getConfigHistory(type, name, playerId = null) {
    // This would typically be stored in a database
    // For now, return empty array
    return [];
  }

  /**
   * Backup all configurations
   */
  backupConfigurations() {
    const backup = {
      timestamp: Date.now(),
      system: Object.fromEntries(this.systemConfigs),
      game: Object.fromEntries(this.configs),
      players: Object.fromEntries(this.playerConfigs)
    };

    logger.info('Configuration backup created', { timestamp: backup.timestamp });
    return backup;
  }

  /**
   * Restore configurations from backup
   */
  restoreConfigurations(backup) {
    if (!backup.timestamp) {
      throw new Error('Invalid backup data');
    }

    // Restore system configs
    if (backup.system) {
      for (const [name, data] of Object.entries(backup.system)) {
        this.systemConfigs.set(name, data);
      }
    }

    // Restore game configs
    if (backup.game) {
      for (const [name, data] of Object.entries(backup.game)) {
        this.configs.set(name, data);
      }
    }

    // Restore player configs
    if (backup.players) {
      for (const [playerId, configs] of Object.entries(backup.players)) {
        this.playerConfigs.set(playerId, new Map(Object.entries(configs)));
      }
    }

    logger.info('Configurations restored from backup', { timestamp: backup.timestamp });
  }
}

/**
 * Create configuration system instance
 */
const configSystem = new ConfigSystem();

module.exports = {
  ConfigSystem,
  configSystem
};
