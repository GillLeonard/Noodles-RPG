// Analytics service for the Noodles RPG game

const Player = require('../models/Player');
const Character = require('../models/Character');
const Battle = require('../models/Battle');
const Transaction = require('../models/Transaction');
const Guild = require('../models/Guild');
const Quest = require('../models/Quest');
const logger = require('../utils/logger');
const cache = require('../utils/cache');

/**
 * Player Analytics Service
 */
class PlayerAnalyticsService {
  /**
   * Get player registration statistics
   */
  static async getPlayerRegistrationStats(period = 'daily') {
    try {
      const cacheKey = `player_registration_stats_${period}`;
      const cached = cache.get(cacheKey);
      if (cached) return cached;

      let groupBy;
      let matchFilter = {};

      // Set date range based on period
      const now = new Date();
      switch (period) {
        case 'daily':
          const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          matchFilter.createdAt = { $gte: startOfToday };
          groupBy = {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          };
          break;
        case 'weekly':
          const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          matchFilter.createdAt = { $gte: oneWeekAgo };
          groupBy = {
            year: { $year: '$createdAt' },
            week: { $week: '$createdAt' }
          };
          break;
        case 'monthly':
          const oneMonthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
          matchFilter.createdAt = { $gte: oneMonthAgo };
          groupBy = {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          };
          break;
        default:
          groupBy = {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          };
      }

      const stats = await Player.aggregate([
        { $match: matchFilter },
        {
          $group: {
            _id: groupBy,
            count: { $sum: 1 },
            verifiedCount: {
              $sum: { $cond: [{ $eq: ['$verified', true] }, 1, 0] }
            }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
      ]);

      cache.set(cacheKey, stats, 300); // Cache for 5 minutes
      return stats;
    } catch (error) {
      logger.error('Error getting player registration stats:', error);
      throw error;
    }
  }

  /**
   * Get player retention statistics
   */
  static async getPlayerRetentionStats() {
    try {
      const cacheKey = 'player_retention_stats';
      const cached = cache.get(cacheKey);
      if (cached) return cached;

      const now = new Date();
      const oneDay = 24 * 60 * 60 * 1000;
      const oneWeek = 7 * oneDay;
      const oneMonth = 30 * oneDay;

      const stats = await Player.aggregate([
        {
          $group: {
            _id: null,
            totalPlayers: { $sum: 1 },
            activeToday: {
              $sum: {
                $cond: [
                  { $gte: ['$lastLogin', new Date(now.getTime() - oneDay)] },
                  1,
                  0
                ]
              }
            },
            activeThisWeek: {
              $sum: {
                $cond: [
                  { $gte: ['$lastLogin', new Date(now.getTime() - oneWeek)] },
                  1,
                  0
                ]
              }
            },
            activeThisMonth: {
              $sum: {
                $cond: [
                  { $gte: ['$lastLogin', new Date(now.getTime() - oneMonth)] },
                  1,
                  0
                ]
              }
            }
          }
        }
      ]);

      const result = stats[0] || {
        totalPlayers: 0,
        activeToday: 0,
        activeThisWeek: 0,
        activeThisMonth: 0
      };

      // Calculate retention percentages
      result.dailyRetention = result.totalPlayers > 0 ? 
        (result.activeToday / result.totalPlayers * 100).toFixed(2) : 0;
      result.weeklyRetention = result.totalPlayers > 0 ? 
        (result.activeThisWeek / result.totalPlayers * 100).toFixed(2) : 0;
      result.monthlyRetention = result.totalPlayers > 0 ? 
        (result.activeThisMonth / result.totalPlayers * 100).toFixed(2) : 0;

      cache.set(cacheKey, result, 600); // Cache for 10 minutes
      return result;
    } catch (error) {
      logger.error('Error getting player retention stats:', error);
      throw error;
    }
  }

  /**
   * Get player level distribution
   */
  static async getPlayerLevelDistribution() {
    try {
      const cacheKey = 'player_level_distribution';
      const cached = cache.get(cacheKey);
      if (cached) return cached;

      const distribution = await Character.aggregate([
        {
          $bucket: {
            groupBy: '$level',
            boundaries: [1, 10, 20, 30, 40, 50, 75, 100, 1000],
            default: 'other',
            output: {
              count: { $sum: 1 },
              averageLevel: { $avg: '$level' }
            }
          }
        }
      ]);

      cache.set(cacheKey, distribution, 1800); // Cache for 30 minutes
      return distribution;
    } catch (error) {
      logger.error('Error getting player level distribution:', error);
      throw error;
    }
  }
}

/**
 * Economy Analytics Service
 */
class EconomyAnalyticsService {
  /**
   * Get transaction volume statistics
   */
  static async getTransactionVolumeStats(period = 'daily') {
    try {
      const cacheKey = `transaction_volume_stats_${period}`;
      const cached = cache.get(cacheKey);
      if (cached) return cached;

      let groupBy;
      let matchFilter = {};

      const now = new Date();
      switch (period) {
        case 'daily':
          const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          matchFilter.timestamp = { $gte: startOfToday };
          groupBy = {
            year: { $year: '$timestamp' },
            month: { $month: '$timestamp' },
            day: { $dayOfMonth: '$timestamp' }
          };
          break;
        case 'weekly':
          const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          matchFilter.timestamp = { $gte: oneWeekAgo };
          groupBy = {
            year: { $year: '$timestamp' },
            week: { $week: '$timestamp' }
          };
          break;
        case 'monthly':
          const oneMonthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
          matchFilter.timestamp = { $gte: oneMonthAgo };
          groupBy = {
            year: { $year: '$timestamp' },
            month: { $month: '$timestamp' }
          };
          break;
      }

      const stats = await Transaction.aggregate([
        { $match: matchFilter },
        {
          $group: {
            _id: groupBy,
            totalVolume: { $sum: '$amount' },
            transactionCount: { $sum: 1 },
            averageAmount: { $avg: '$amount' },
            byType: {
              $push: {
                type: '$type',
                amount: '$amount'
              }
            }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
      ]);

      cache.set(cacheKey, stats, 300); // Cache for 5 minutes
      return stats;
    } catch (error) {
      logger.error('Error getting transaction volume stats:', error);
      throw error;
    }
  }

  /**
   * Get token distribution statistics
   */
  static async getTokenDistribution() {
    try {
      const cacheKey = 'token_distribution';
      const cached = cache.get(cacheKey);
      if (cached) return cached;

      // This would typically analyze token balances across players
      // For now, return mock data structure
      const distribution = {
        totalHolders: 0,
        averageBalance: 0,
        medianBalance: 0,
        topHolders: [],
        distributionBrackets: []
      };

      cache.set(cacheKey, distribution, 1800); // Cache for 30 minutes
      return distribution;
    } catch (error) {
      logger.error('Error getting token distribution:', error);
      throw error;
    }
  }
}

/**
 * Game Analytics Service
 */
class GameAnalyticsService {
  /**
   * Get battle statistics
   */
  static async getBattleStats(period = 'daily') {
    try {
      const cacheKey = `battle_stats_${period}`;
      const cached = cache.get(cacheKey);
      if (cached) return cached;

      let matchFilter = {};
      const now = new Date();

      switch (period) {
        case 'daily':
          const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          matchFilter.startTime = { $gte: startOfToday };
          break;
        case 'weekly':
          const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          matchFilter.startTime = { $gte: oneWeekAgo };
          break;
        case 'monthly':
          const oneMonthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
          matchFilter.startTime = { $gte: oneMonthAgo };
          break;
      }

      const stats = await Battle.aggregate([
        { $match: matchFilter },
        {
          $group: {
            _id: null,
            totalBattles: { $sum: 1 },
            completedBattles: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
            },
            pvpBattles: {
              $sum: { $cond: [{ $eq: ['$type', 'pvp'] }, 1, 0] }
            },
            pveBattles: {
              $sum: { $cond: [{ $eq: ['$type', 'pve'] }, 1, 0] }
            },
            dungeonBattles: {
              $sum: { $cond: [{ $eq: ['$type', 'dungeon'] }, 1, 0] }
            },
            averageDuration: {
              $avg: {
                $subtract: ['$endTime', '$startTime']
              }
            }
          }
        }
      ]);

      const result = stats[0] || {
        totalBattles: 0,
        completedBattles: 0,
        pvpBattles: 0,
        pveBattles: 0,
        dungeonBattles: 0,
        averageDuration: 0
      };

      cache.set(cacheKey, result, 300); // Cache for 5 minutes
      return result;
    } catch (error) {
      logger.error('Error getting battle stats:', error);
      throw error;
    }
  }

  /**
   * Get quest completion statistics
   */
  static async getQuestStats() {
    try {
      const cacheKey = 'quest_stats';
      const cached = cache.get(cacheKey);
      if (cached) return cached;

      const stats = await Quest.aggregate([
        {
          $group: {
            _id: '$type',
            totalQuests: { $sum: 1 },
            completionRate: { $avg: '$successRate' },
            averageCompletionTime: { $avg: '$averageCompletionTime' }
          }
        }
      ]);

      const totalStats = await Quest.aggregate([
        {
          $group: {
            _id: null,
            totalQuests: { $sum: 1 },
            totalCompletions: { $sum: '$completionCount' },
            averageCompletionRate: { $avg: '$successRate' }
          }
        }
      ]);

      const result = {
        byType: stats,
        overall: totalStats[0] || {
          totalQuests: 0,
          totalCompletions: 0,
          averageCompletionRate: 0
        }
      };

      cache.set(cacheKey, result, 600); // Cache for 10 minutes
      return result;
    } catch (error) {
      logger.error('Error getting quest stats:', error);
      throw error;
    }
  }

  /**
   * Get character class popularity
   */
  static async getClassPopularity() {
    try {
      const cacheKey = 'class_popularity';
      const cached = cache.get(cacheKey);
      if (cached) return cached;

      const popularity = await Character.aggregate([
        {
          $group: {
            _id: '$class',
            count: { $sum: 1 },
            averageLevel: { $avg: '$level' },
            totalExperience: { $sum: '$experience' }
          }
        },
        { $sort: { count: -1 } }
      ]);

      cache.set(cacheKey, popularity, 1800); // Cache for 30 minutes
      return popularity;
    } catch (error) {
      logger.error('Error getting class popularity:', error);
      throw error;
    }
  }
}

/**
 * Guild Analytics Service
 */
class GuildAnalyticsService {
  /**
   * Get guild statistics
   */
  static async getGuildStats() {
    try {
      const cacheKey = 'guild_stats';
      const cached = cache.get(cacheKey);
      if (cached) return cached;

      const stats = await Guild.aggregate([
        {
          $group: {
            _id: null,
            totalGuilds: { $sum: 1 },
            totalMembers: { $sum: { $size: '$members' } },
            averageGuildSize: { $avg: { $size: '$members' } },
            activeGuilds: {
              $sum: {
                $cond: [
                  { $gte: [{ $size: '$members' }, 2] },
                  1,
                  0
                ]
              }
            }
          }
        }
      ]);

      const guildSizeDistribution = await Guild.aggregate([
        {
          $project: {
            memberCount: { $size: '$members' }
          }
        },
        {
          $bucket: {
            groupBy: '$memberCount',
            boundaries: [1, 5, 10, 20, 50, 100],
            default: 'large',
            output: {
              count: { $sum: 1 }
            }
          }
        }
      ]);

      const result = {
        overall: stats[0] || {
          totalGuilds: 0,
          totalMembers: 0,
          averageGuildSize: 0,
          activeGuilds: 0
        },
        sizeDistribution: guildSizeDistribution
      };

      cache.set(cacheKey, result, 600); // Cache for 10 minutes
      return result;
    } catch (error) {
      logger.error('Error getting guild stats:', error);
      throw error;
    }
  }
}

/**
 * Performance Analytics Service
 */
class PerformanceAnalyticsService {
  /**
   * Get system performance metrics
   */
  static async getSystemMetrics() {
    try {
      const metrics = {
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage(),
        cpuUsage: process.cpuUsage(),
        timestamp: new Date()
      };

      // Calculate memory usage percentages
      metrics.memoryUsage.heapUsedMB = Math.round(metrics.memoryUsage.heapUsed / 1024 / 1024 * 100) / 100;
      metrics.memoryUsage.heapTotalMB = Math.round(metrics.memoryUsage.heapTotal / 1024 / 1024 * 100) / 100;
      metrics.memoryUsage.externalMB = Math.round(metrics.memoryUsage.external / 1024 / 1024 * 100) / 100;

      return metrics;
    } catch (error) {
      logger.error('Error getting system metrics:', error);
      throw error;
    }
  }

  /**
   * Get database performance metrics
   */
  static async getDatabaseMetrics() {
    try {
      const collections = [
        { name: 'players', model: Player },
        { name: 'characters', model: Character },
        { name: 'battles', model: Battle },
        { name: 'transactions', model: Transaction },
        { name: 'guilds', model: Guild },
        { name: 'quests', model: Quest }
      ];

      const metrics = {};

      for (const collection of collections) {
        try {
          const count = await collection.model.countDocuments();
          metrics[collection.name] = {
            documentCount: count,
            avgDocSize: 0 // This would require more complex calculation
          };
        } catch (error) {
          logger.warn(`Error getting metrics for ${collection.name}:`, error);
          metrics[collection.name] = { documentCount: 0, avgDocSize: 0 };
        }
      }

      return {
        collections: metrics,
        timestamp: new Date()
      };
    } catch (error) {
      logger.error('Error getting database metrics:', error);
      throw error;
    }
  }
}

/**
 * Comprehensive Analytics Service
 */
class AnalyticsService {
  /**
   * Get comprehensive dashboard data
   */
  static async getDashboardData(period = 'daily') {
    try {
      const [
        playerStats,
        economyStats,
        gameStats,
        guildStats,
        systemMetrics,
        dbMetrics
      ] = await Promise.all([
        PlayerAnalyticsService.getPlayerRetentionStats(),
        EconomyAnalyticsService.getTransactionVolumeStats(period),
        GameAnalyticsService.getBattleStats(period),
        GuildAnalyticsService.getGuildStats(),
        PerformanceAnalyticsService.getSystemMetrics(),
        PerformanceAnalyticsService.getDatabaseMetrics()
      ]);

      return {
        player: playerStats,
        economy: economyStats,
        game: gameStats,
        guilds: guildStats,
        system: systemMetrics,
        database: dbMetrics,
        timestamp: new Date()
      };
    } catch (error) {
      logger.error('Error getting dashboard data:', error);
      throw error;
    }
  }

  /**
   * Get real-time metrics
   */
  static async getRealTimeMetrics() {
    try {
      const now = new Date();
      const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);

      const recentActivity = {
        newPlayers: await Player.countDocuments({
          createdAt: { $gte: fiveMinutesAgo }
        }),
        activeBattles: await Battle.countDocuments({
          status: 'in_progress'
        }),
        recentTransactions: await Transaction.countDocuments({
          timestamp: { $gte: fiveMinutesAgo }
        })
      };

      return {
        ...recentActivity,
        timestamp: now
      };
    } catch (error) {
      logger.error('Error getting real-time metrics:', error);
      throw error;
    }
  }
}

module.exports = {
  AnalyticsService,
  PlayerAnalyticsService,
  EconomyAnalyticsService,
  GameAnalyticsService,
  GuildAnalyticsService,
  PerformanceAnalyticsService
};
