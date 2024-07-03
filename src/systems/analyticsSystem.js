// Analytics system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Analytics system class
 */
class AnalyticsSystem {
  constructor() {
    this.metrics = new Map();
    this.playerAnalytics = new Map(); // playerId -> analytics data
    this.gameAnalytics = {
      totalPlayers: 0,
      activePlayers: 0,
      totalCharacters: 0,
      totalBattles: 0,
      totalNFTs: 0,
      totalGuilds: 0,
      totalTransactions: 0,
      totalVolume: 0,
      averageSessionTime: 0,
      retentionRate: 0,
      churnRate: 0
    };
    this.setupEventHandlers();
  }

  /**
   * Setup event handlers
   */
  setupEventHandlers() {
    // Player events
    eventManager.registerHandler(EVENT_TYPES.PLAYER_CONNECTED, this.handlePlayerConnected.bind(this));
    eventManager.registerHandler(EVENT_TYPES.PLAYER_DISCONNECTED, this.handlePlayerDisconnected.bind(this));
    
    // Character events
    eventManager.registerHandler(EVENT_TYPES.CHARACTER_CREATED, this.handleCharacterCreated.bind(this));
    eventManager.registerHandler(EVENT_TYPES.CHARACTER_LEVEL_UP, this.handleCharacterLevelUp.bind(this));
    
    // Battle events
    eventManager.registerHandler(EVENT_TYPES.BATTLE_STARTED, this.handleBattleStarted.bind(this));
    eventManager.registerHandler(EVENT_TYPES.BATTLE_ENDED, this.handleBattleEnded.bind(this));
    
    // NFT events
    eventManager.registerHandler(EVENT_TYPES.NFT_MINTED, this.handleNFTMinted.bind(this));
    eventManager.registerHandler(EVENT_TYPES.NFT_SOLD, this.handleNFTSold.bind(this));
    
    // Token events
    eventManager.registerHandler(EVENT_TYPES.TOKEN_TRANSFERRED, this.handleTokenTransferred.bind(this));
    
    // Guild events
    eventManager.registerHandler(EVENT_TYPES.GUILD_CREATED, this.handleGuildCreated.bind(this));
  }

  /**
   * Track a metric
   */
  trackMetric(metricName, value, metadata = {}) {
    const timestamp = Date.now();
    const metric = {
      name: metricName,
      value,
      metadata,
      timestamp
    };

    if (!this.metrics.has(metricName)) {
      this.metrics.set(metricName, []);
    }

    this.metrics.get(metricName).push(metric);

    // Keep only last 1000 metrics per type
    const metrics = this.metrics.get(metricName);
    if (metrics.length > 1000) {
      metrics.splice(0, metrics.length - 1000);
    }

    logger.debug('Metric tracked', { metricName, value, metadata });
  }

  /**
   * Track player action
   */
  trackPlayerAction(playerId, action, metadata = {}) {
    if (!this.playerAnalytics.has(playerId)) {
      this.playerAnalytics.set(playerId, {
        playerId,
        firstSeen: Date.now(),
        lastSeen: Date.now(),
        actions: [],
        sessions: [],
        totalPlayTime: 0,
        level: 0,
        experience: 0,
        gold: 0,
        tokens: 0,
        battles: 0,
        wins: 0,
        losses: 0,
        nfts: 0,
        guilds: 0
      });
    }

    const playerData = this.playerAnalytics.get(playerId);
    playerData.lastSeen = Date.now();
    playerData.actions.push({
      action,
      metadata,
      timestamp: Date.now()
    });

    // Keep only last 100 actions per player
    if (playerData.actions.length > 100) {
      playerData.actions.splice(0, playerData.actions.length - 100);
    }

    // Track metric
    this.trackMetric(`player.${action}`, 1, { playerId, ...metadata });
  }

  /**
   * Track player session
   */
  trackPlayerSession(playerId, sessionData) {
    if (!this.playerAnalytics.has(playerId)) {
      this.playerAnalytics.set(playerId, {
        playerId,
        firstSeen: Date.now(),
        lastSeen: Date.now(),
        actions: [],
        sessions: [],
        totalPlayTime: 0,
        level: 0,
        experience: 0,
        gold: 0,
        tokens: 0,
        battles: 0,
        wins: 0,
        losses: 0,
        nfts: 0,
        guilds: 0
      });
    }

    const playerData = this.playerAnalytics.get(playerId);
    playerData.sessions.push({
      ...sessionData,
      timestamp: Date.now()
    });

    // Update total play time
    if (sessionData.duration) {
      playerData.totalPlayTime += sessionData.duration;
    }

    // Keep only last 50 sessions per player
    if (playerData.sessions.length > 50) {
      playerData.sessions.splice(0, playerData.sessions.length - 50);
    }
  }

  /**
   * Get player analytics
   */
  getPlayerAnalytics(playerId) {
    return this.playerAnalytics.get(playerId);
  }

  /**
   * Get game analytics
   */
  getGameAnalytics() {
    return { ...this.gameAnalytics };
  }

  /**
   * Get metric data
   */
  getMetricData(metricName, timeRange = null) {
    const metrics = this.metrics.get(metricName) || [];
    
    if (timeRange) {
      const cutoff = Date.now() - timeRange;
      return metrics.filter(metric => metric.timestamp >= cutoff);
    }
    
    return metrics;
  }

  /**
   * Get metric statistics
   */
  getMetricStatistics(metricName, timeRange = null) {
    const metrics = this.getMetricData(metricName, timeRange);
    
    if (metrics.length === 0) {
      return {
        count: 0,
        sum: 0,
        average: 0,
        min: 0,
        max: 0
      };
    }

    const values = metrics.map(m => m.value);
    const sum = values.reduce((a, b) => a + b, 0);
    
    return {
      count: metrics.length,
      sum,
      average: sum / metrics.length,
      min: Math.min(...values),
      max: Math.max(...values)
    };
  }

  /**
   * Get player retention data
   */
  getPlayerRetentionData() {
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;
    const sevenDays = 7 * oneDay;
    const thirtyDays = 30 * oneDay;

    const retention = {
      day1: 0,
      day7: 0,
      day30: 0,
      totalPlayers: this.playerAnalytics.size
    };

    for (const playerData of this.playerAnalytics.values()) {
      const timeSinceFirstSeen = now - playerData.firstSeen;
      const timeSinceLastSeen = now - playerData.lastSeen;

      if (timeSinceFirstSeen >= oneDay && timeSinceLastSeen <= oneDay) {
        retention.day1++;
      }
      if (timeSinceFirstSeen >= sevenDays && timeSinceLastSeen <= sevenDays) {
        retention.day7++;
      }
      if (timeSinceFirstSeen >= thirtyDays && timeSinceLastSeen <= thirtyDays) {
        retention.day30++;
      }
    }

    return retention;
  }

  /**
   * Get player engagement data
   */
  getPlayerEngagementData() {
    const engagement = {
      highlyEngaged: 0,
      moderatelyEngaged: 0,
      lowEngaged: 0,
      totalPlayers: this.playerAnalytics.size
    };

    for (const playerData of this.playerAnalytics.values()) {
      const sessionCount = playerData.sessions.length;
      const totalPlayTime = playerData.totalPlayTime;
      const actionCount = playerData.actions.length;

      // Simple engagement scoring
      const engagementScore = (sessionCount * 0.3) + (totalPlayTime / 3600000 * 0.4) + (actionCount * 0.3);

      if (engagementScore >= 50) {
        engagement.highlyEngaged++;
      } else if (engagementScore >= 20) {
        engagement.moderatelyEngaged++;
      } else {
        engagement.lowEngaged++;
      }
    }

    return engagement;
  }

  /**
   * Get battle analytics
   */
  getBattleAnalytics() {
    const battleMetrics = this.getMetricData('battle.started');
    const winMetrics = this.getMetricData('battle.won');
    const lossMetrics = this.getMetricData('battle.lost');

    return {
      totalBattles: battleMetrics.length,
      totalWins: winMetrics.length,
      totalLosses: lossMetrics.length,
      winRate: battleMetrics.length > 0 ? winMetrics.length / battleMetrics.length : 0,
      averageBattlesPerPlayer: this.playerAnalytics.size > 0 ? 
        battleMetrics.length / this.playerAnalytics.size : 0
    };
  }

  /**
   * Get economy analytics
   */
  getEconomyAnalytics() {
    const goldMetrics = this.getMetricData('economy.gold_earned');
    const tokenMetrics = this.getMetricData('economy.tokens_earned');
    const nftMetrics = this.getMetricData('nft.minted');

    return {
      totalGoldEarned: goldMetrics.reduce((sum, m) => sum + m.value, 0),
      totalTokensEarned: tokenMetrics.reduce((sum, m) => sum + m.value, 0),
      totalNFTsMinted: nftMetrics.length,
      averageGoldPerPlayer: this.playerAnalytics.size > 0 ? 
        goldMetrics.reduce((sum, m) => sum + m.value, 0) / this.playerAnalytics.size : 0,
      averageTokensPerPlayer: this.playerAnalytics.size > 0 ? 
        tokenMetrics.reduce((sum, m) => sum + m.value, 0) / this.playerAnalytics.size : 0
    };
  }

  /**
   * Get guild analytics
   */
  getGuildAnalytics() {
    const guildMetrics = this.getMetricData('guild.created');
    const joinMetrics = this.getMetricData('guild.joined');

    return {
      totalGuilds: guildMetrics.length,
      totalGuildJoins: joinMetrics.length,
      averageMembersPerGuild: guildMetrics.length > 0 ? 
        joinMetrics.length / guildMetrics.length : 0,
      guildCreationRate: this.getMetricStatistics('guild.created', 24 * 60 * 60 * 1000).average
    };
  }

  /**
   * Generate analytics report
   */
  generateAnalyticsReport() {
    const report = {
      timestamp: new Date(),
      gameAnalytics: this.getGameAnalytics(),
      playerRetention: this.getPlayerRetentionData(),
      playerEngagement: this.getPlayerEngagementData(),
      battleAnalytics: this.getBattleAnalytics(),
      economyAnalytics: this.getEconomyAnalytics(),
      guildAnalytics: this.getGuildAnalytics(),
      topMetrics: this.getTopMetrics()
    };

    return report;
  }

  /**
   * Get top metrics
   */
  getTopMetrics(limit = 10) {
    const topMetrics = [];
    
    for (const [metricName, metrics] of this.metrics) {
      const stats = this.getMetricStatistics(metricName);
      topMetrics.push({
        name: metricName,
        count: stats.count,
        average: stats.average
      });
    }

    return topMetrics
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  /**
   * Handle player connected event
   */
  handlePlayerConnected(eventData) {
    const { playerId } = eventData.data;
    
    this.trackPlayerAction(playerId, 'connected');
    this.trackMetric('player.connected', 1, { playerId });
    
    this.gameAnalytics.activePlayers++;
  }

  /**
   * Handle player disconnected event
   */
  handlePlayerDisconnected(eventData) {
    const { playerId, sessionDuration } = eventData.data;
    
    this.trackPlayerAction(playerId, 'disconnected', { sessionDuration });
    this.trackMetric('player.disconnected', 1, { playerId });
    
    this.gameAnalytics.activePlayers = Math.max(0, this.gameAnalytics.activePlayers - 1);
  }

  /**
   * Handle character created event
   */
  handleCharacterCreated(eventData) {
    const { playerId, characterId } = eventData.data;
    
    this.trackPlayerAction(playerId, 'character_created', { characterId });
    this.trackMetric('character.created', 1, { playerId, characterId });
    
    this.gameAnalytics.totalCharacters++;
  }

  /**
   * Handle character level up event
   */
  handleCharacterLevelUp(eventData) {
    const { playerId, newLevel, oldLevel } = eventData.data;
    
    this.trackPlayerAction(playerId, 'level_up', { newLevel, oldLevel });
    this.trackMetric('character.level_up', 1, { playerId, newLevel });
    
    // Update player analytics
    const playerData = this.playerAnalytics.get(playerId);
    if (playerData) {
      playerData.level = newLevel;
    }
  }

  /**
   * Handle battle started event
   */
  handleBattleStarted(eventData) {
    const { battleId, type, participants } = eventData.data;
    
    this.trackMetric('battle.started', 1, { battleId, type, participantCount: participants.length });
    
    participants.forEach(playerId => {
      this.trackPlayerAction(playerId, 'battle_started', { battleId, type });
    });
    
    this.gameAnalytics.totalBattles++;
  }

  /**
   * Handle battle ended event
   */
  handleBattleEnded(eventData) {
    const { battleId, winner, participants, type } = eventData.data;
    
    this.trackMetric('battle.ended', 1, { battleId, winner, type });
    
    participants.forEach(playerId => {
      const isWinner = playerId === winner;
      this.trackPlayerAction(playerId, isWinner ? 'battle_won' : 'battle_lost', { battleId, type });
      
      // Update player analytics
      const playerData = this.playerAnalytics.get(playerId);
      if (playerData) {
        playerData.battles++;
        if (isWinner) {
          playerData.wins++;
        } else {
          playerData.losses++;
        }
      }
    });
  }

  /**
   * Handle NFT minted event
   */
  handleNFTMinted(eventData) {
    const { nftId, ownerId, assetType } = eventData.data;
    
    this.trackPlayerAction(ownerId, 'nft_minted', { nftId, assetType });
    this.trackMetric('nft.minted', 1, { nftId, ownerId, assetType });
    
    this.gameAnalytics.totalNFTs++;
    
    // Update player analytics
    const playerData = this.playerAnalytics.get(ownerId);
    if (playerData) {
      playerData.nfts++;
    }
  }

  /**
   * Handle NFT sold event
   */
  handleNFTSold(eventData) {
    const { nftId, sellerId, buyerId, price } = eventData.data;
    
    this.trackPlayerAction(sellerId, 'nft_sold', { nftId, price });
    this.trackPlayerAction(buyerId, 'nft_bought', { nftId, price });
    this.trackMetric('nft.sold', 1, { nftId, price });
    
    this.gameAnalytics.totalVolume += price;
  }

  /**
   * Handle token transferred event
   */
  handleTokenTransferred(eventData) {
    const { fromPlayerId, toPlayerId, amount, tokenId } = eventData.data;
    
    this.trackPlayerAction(fromPlayerId, 'tokens_sent', { amount, toPlayerId });
    this.trackPlayerAction(toPlayerId, 'tokens_received', { amount, fromPlayerId });
    this.trackMetric('tokens.transferred', amount, { fromPlayerId, toPlayerId, tokenId });
    
    this.gameAnalytics.totalTransactions++;
  }

  /**
   * Handle guild created event
   */
  handleGuildCreated(eventData) {
    const { guildId, leaderId, guildName } = eventData.data;
    
    this.trackPlayerAction(leaderId, 'guild_created', { guildId, guildName });
    this.trackMetric('guild.created', 1, { guildId, leaderId });
    
    this.gameAnalytics.totalGuilds++;
    
    // Update player analytics
    const playerData = this.playerAnalytics.get(leaderId);
    if (playerData) {
      playerData.guilds++;
    }
  }
}

/**
 * Create analytics system instance
 */
const analyticsSystem = new AnalyticsSystem();

module.exports = {
  AnalyticsSystem,
  analyticsSystem
};
