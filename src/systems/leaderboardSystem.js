// Leaderboard system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Leaderboard types
 */
const LEADERBOARD_TYPES = {
  LEVEL: 'level',
  EXPERIENCE: 'experience',
  GOLD: 'gold',
  TOKENS: 'tokens',
  PVP_WINS: 'pvp_wins',
  PVE_WINS: 'pve_wins',
  ACHIEVEMENTS: 'achievements',
  GUILD_POWER: 'guild_power',
  NFT_VALUE: 'nft_value',
  BATTLE_RATING: 'battle_rating'
};

/**
 * Leaderboard periods
 */
const LEADERBOARD_PERIODS = {
  ALL_TIME: 'all_time',
  MONTHLY: 'monthly',
  WEEKLY: 'weekly',
  DAILY: 'daily'
};

/**
 * Leaderboard system class
 */
class LeaderboardSystem {
  constructor() {
    this.leaderboards = new Map();
    this.playerStats = new Map(); // playerId -> stats
    this.guildStats = new Map(); // guildId -> stats
    this.initializeLeaderboards();
    this.setupEventHandlers();
  }

  /**
   * Initialize leaderboards
   */
  initializeLeaderboards() {
    // Character leaderboards
    this.createLeaderboard(LEADERBOARD_TYPES.LEVEL, 'Character Level', 'Highest character level');
    this.createLeaderboard(LEADERBOARD_TYPES.EXPERIENCE, 'Experience Points', 'Total experience earned');
    this.createLeaderboard(LEADERBOARD_TYPES.GOLD, 'Gold Wealth', 'Total gold accumulated');
    this.createLeaderboard(LEADERBOARD_TYPES.TOKENS, 'Token Holdings', 'Total tokens owned');
    
    // Battle leaderboards
    this.createLeaderboard(LEADERBOARD_TYPES.PVP_WINS, 'PvP Victories', 'Total PvP battle wins');
    this.createLeaderboard(LEADERBOARD_TYPES.PVE_WINS, 'PvE Victories', 'Total PvE battle wins');
    this.createLeaderboard(LEADERBOARD_TYPES.BATTLE_RATING, 'Battle Rating', 'Overall battle rating');
    
    // Achievement leaderboards
    this.createLeaderboard(LEADERBOARD_TYPES.ACHIEVEMENTS, 'Achievements', 'Total achievements earned');
    
    // Guild leaderboards
    this.createLeaderboard(LEADERBOARD_TYPES.GUILD_POWER, 'Guild Power', 'Total guild power level');
    
    // NFT leaderboards
    this.createLeaderboard(LEADERBOARD_TYPES.NFT_VALUE, 'NFT Value', 'Total NFT collection value');
    
    logger.info('Leaderboard system initialized');
  }

  /**
   * Create a new leaderboard
   */
  createLeaderboard(type, name, description) {
    const leaderboard = {
      type,
      name,
      description,
      entries: [],
      lastUpdated: 0,
      periods: {
        [LEADERBOARD_PERIODS.ALL_TIME]: [],
        [LEADERBOARD_PERIODS.MONTHLY]: [],
        [LEADERBOARD_PERIODS.WEEKLY]: [],
        [LEADERBOARD_PERIODS.DAILY]: []
      }
    };
    
    this.leaderboards.set(type, leaderboard);
    logger.info('Leaderboard created', { type, name });
  }

  /**
   * Setup event handlers
   */
  setupEventHandlers() {
    // Character events
    eventManager.registerHandler(EVENT_TYPES.CHARACTER_LEVEL_UP, this.handleCharacterLevelUp.bind(this));
    
    // Battle events
    eventManager.registerHandler(EVENT_TYPES.BATTLE_ENDED, this.handleBattleEnded.bind(this));
    
    // Token events
    eventManager.registerHandler(EVENT_TYPES.TOKEN_TRANSFERRED, this.handleTokenTransferred.bind(this));
    
    // Guild events
    eventManager.registerHandler(EVENT_TYPES.GUILD_CREATED, this.handleGuildCreated.bind(this));
    eventManager.registerHandler(EVENT_TYPES.GUILD_JOINED, this.handleGuildJoined.bind(this));
    
    // Achievement events
    eventManager.registerHandler('achievement.earned', this.handleAchievementEarned.bind(this));
  }

  /**
   * Update player stats
   */
  updatePlayerStats(playerId, stats) {
    if (!this.playerStats.has(playerId)) {
      this.playerStats.set(playerId, {
        playerId,
        level: 0,
        experience: 0,
        gold: 0,
        tokens: 0,
        pvpWins: 0,
        pveWins: 0,
        battleRating: 1000,
        achievements: 0,
        nftValue: 0,
        lastUpdated: Date.now()
      });
    }
    
    const playerStats = this.playerStats.get(playerId);
    Object.assign(playerStats, stats, { lastUpdated: Date.now() });
    
    // Update relevant leaderboards
    this.updateLeaderboard(LEADERBOARD_TYPES.LEVEL, playerId, playerStats.level);
    this.updateLeaderboard(LEADERBOARD_TYPES.EXPERIENCE, playerId, playerStats.experience);
    this.updateLeaderboard(LEADERBOARD_TYPES.GOLD, playerId, playerStats.gold);
    this.updateLeaderboard(LEADERBOARD_TYPES.TOKENS, playerId, playerStats.tokens);
    this.updateLeaderboard(LEADERBOARD_TYPES.PVP_WINS, playerId, playerStats.pvpWins);
    this.updateLeaderboard(LEADERBOARD_TYPES.PVE_WINS, playerId, playerStats.pveWins);
    this.updateLeaderboard(LEADERBOARD_TYPES.BATTLE_RATING, playerId, playerStats.battleRating);
    this.updateLeaderboard(LEADERBOARD_TYPES.ACHIEVEMENTS, playerId, playerStats.achievements);
    this.updateLeaderboard(LEADERBOARD_TYPES.NFT_VALUE, playerId, playerStats.nftValue);
  }

  /**
   * Update guild stats
   */
  updateGuildStats(guildId, stats) {
    if (!this.guildStats.has(guildId)) {
      this.guildStats.set(guildId, {
        guildId,
        name: '',
        power: 0,
        memberCount: 0,
        totalLevel: 0,
        totalExperience: 0,
        lastUpdated: Date.now()
      });
    }
    
    const guildStats = this.guildStats.get(guildId);
    Object.assign(guildStats, stats, { lastUpdated: Date.now() });
    
    // Update guild leaderboard
    this.updateLeaderboard(LEADERBOARD_TYPES.GUILD_POWER, guildId, guildStats.power);
  }

  /**
   * Update leaderboard entry
   */
  updateLeaderboard(type, entityId, value) {
    const leaderboard = this.leaderboards.get(type);
    if (!leaderboard) {
      return;
    }
    
    // Find existing entry
    let entry = leaderboard.entries.find(e => e.entityId === entityId);
    
    if (entry) {
      entry.value = value;
      entry.lastUpdated = Date.now();
    } else {
      entry = {
        entityId,
        value,
        rank: 0,
        lastUpdated: Date.now()
      };
      leaderboard.entries.push(entry);
    }
    
    // Sort entries by value (descending)
    leaderboard.entries.sort((a, b) => b.value - a.value);
    
    // Update ranks
    leaderboard.entries.forEach((entry, index) => {
      entry.rank = index + 1;
    });
    
    leaderboard.lastUpdated = Date.now();
    
    // Emit leaderboard update event
    eventManager.emit('leaderboard.updated', {
      type,
      entityId,
      value,
      rank: entry.rank
    });
  }

  /**
   * Get leaderboard
   */
  getLeaderboard(type, period = LEADERBOARD_PERIODS.ALL_TIME, limit = 100) {
    const leaderboard = this.leaderboards.get(type);
    if (!leaderboard) {
      return null;
    }
    
    const entries = leaderboard.periods[period] || leaderboard.entries;
    return {
      type,
      name: leaderboard.name,
      description: leaderboard.description,
      period,
      entries: entries.slice(0, limit),
      lastUpdated: leaderboard.lastUpdated,
      totalEntries: entries.length
    };
  }

  /**
   * Get player rank
   */
  getPlayerRank(playerId, type, period = LEADERBOARD_PERIODS.ALL_TIME) {
    const leaderboard = this.leaderboards.get(type);
    if (!leaderboard) {
      return null;
    }
    
    const entries = leaderboard.periods[period] || leaderboard.entries;
    const entry = entries.find(e => e.entityId === playerId);
    
    return entry ? {
      rank: entry.rank,
      value: entry.value,
      totalEntries: entries.length
    } : null;
  }

  /**
   * Get top players
   */
  getTopPlayers(type, limit = 10) {
    const leaderboard = this.getLeaderboard(type, LEADERBOARD_PERIODS.ALL_TIME, limit);
    if (!leaderboard) {
      return [];
    }
    
    return leaderboard.entries.map(entry => ({
      rank: entry.rank,
      playerId: entry.entityId,
      value: entry.value,
      lastUpdated: entry.lastUpdated
    }));
  }

  /**
   * Get player statistics
   */
  getPlayerStatistics(playerId) {
    const stats = this.playerStats.get(playerId);
    if (!stats) {
      return null;
    }
    
    const ranks = {};
    for (const type of Object.values(LEADERBOARD_TYPES)) {
      const rank = this.getPlayerRank(playerId, type);
      if (rank) {
        ranks[type] = rank;
      }
    }
    
    return {
      ...stats,
      ranks
    };
  }

  /**
   * Handle character level up event
   */
  handleCharacterLevelUp(eventData) {
    const { playerId, newLevel, experience } = eventData.data;
    
    this.updatePlayerStats(playerId, {
      level: newLevel,
      experience: experience || 0
    });
  }

  /**
   * Handle battle ended event
   */
  handleBattleEnded(eventData) {
    const { participants, winner, type } = eventData.data;
    
    participants.forEach(playerId => {
      const isWinner = playerId === winner;
      const stats = this.playerStats.get(playerId) || {};
      
      if (type === 'pvp') {
        this.updatePlayerStats(playerId, {
          pvpWins: (stats.pvpWins || 0) + (isWinner ? 1 : 0)
        });
      } else if (type === 'pve') {
        this.updatePlayerStats(playerId, {
          pveWins: (stats.pveWins || 0) + (isWinner ? 1 : 0)
        });
      }
      
      // Update battle rating (simplified ELO system)
      if (isWinner) {
        const currentRating = stats.battleRating || 1000;
        const newRating = Math.min(currentRating + 25, 2000);
        this.updatePlayerStats(playerId, { battleRating: newRating });
      } else {
        const currentRating = stats.battleRating || 1000;
        const newRating = Math.max(currentRating - 15, 0);
        this.updatePlayerStats(playerId, { battleRating: newRating });
      }
    });
  }

  /**
   * Handle token transferred event
   */
  handleTokenTransferred(eventData) {
    const { fromPlayerId, toPlayerId, amount } = eventData.data;
    
    // Update sender's token count
    const senderStats = this.playerStats.get(fromPlayerId);
    if (senderStats) {
      this.updatePlayerStats(fromPlayerId, {
        tokens: Math.max((senderStats.tokens || 0) - amount, 0)
      });
    }
    
    // Update receiver's token count
    const receiverStats = this.playerStats.get(toPlayerId);
    if (receiverStats) {
      this.updatePlayerStats(toPlayerId, {
        tokens: (receiverStats.tokens || 0) + amount
      });
    }
  }

  /**
   * Handle guild created event
   */
  handleGuildCreated(eventData) {
    const { guildId, guildName, leaderId } = eventData.data;
    
    this.updateGuildStats(guildId, {
      name: guildName,
      power: 0,
      memberCount: 1,
      totalLevel: 0,
      totalExperience: 0
    });
  }

  /**
   * Handle guild joined event
   */
  handleGuildJoined(eventData) {
    const { guildId, playerId } = eventData.data;
    
    const guildStats = this.guildStats.get(guildId);
    if (guildStats) {
      this.updateGuildStats(guildId, {
        memberCount: guildStats.memberCount + 1
      });
    }
  }

  /**
   * Handle achievement earned event
   */
  handleAchievementEarned(eventData) {
    const { playerId } = eventData.data;
    
    const stats = this.playerStats.get(playerId);
    if (stats) {
      this.updatePlayerStats(playerId, {
        achievements: (stats.achievements || 0) + 1
      });
    }
  }

  /**
   * Reset leaderboard for period
   */
  resetLeaderboard(type, period) {
    const leaderboard = this.leaderboards.get(type);
    if (!leaderboard) {
      return;
    }
    
    leaderboard.periods[period] = [];
    leaderboard.lastUpdated = Date.now();
    
    logger.info('Leaderboard reset', { type, period });
  }

  /**
   * Get leaderboard statistics
   */
  getLeaderboardStatistics() {
    const stats = {
      totalLeaderboards: this.leaderboards.size,
      totalPlayers: this.playerStats.size,
      totalGuilds: this.guildStats.size,
      leaderboardTypes: {},
      lastUpdated: 0
    };
    
    for (const [type, leaderboard] of this.leaderboards) {
      stats.leaderboardTypes[type] = {
        name: leaderboard.name,
        totalEntries: leaderboard.entries.length,
        lastUpdated: leaderboard.lastUpdated
      };
      
      if (leaderboard.lastUpdated > stats.lastUpdated) {
        stats.lastUpdated = leaderboard.lastUpdated;
      }
    }
    
    return stats;
  }

  /**
   * Generate leaderboard report
   */
  generateLeaderboardReport() {
    const report = {
      timestamp: new Date(),
      leaderboards: {}
    };
    
    for (const type of Object.values(LEADERBOARD_TYPES)) {
      const leaderboard = this.getLeaderboard(type, LEADERBOARD_PERIODS.ALL_TIME, 10);
      if (leaderboard) {
        report.leaderboards[type] = {
          name: leaderboard.name,
          topEntries: leaderboard.entries.slice(0, 10)
        };
      }
    }
    
    return report;
  }
}

/**
 * Create leaderboard system instance
 */
const leaderboardSystem = new LeaderboardSystem();

module.exports = {
  LeaderboardSystem,
  leaderboardSystem,
  LEADERBOARD_TYPES,
  LEADERBOARD_PERIODS
};
