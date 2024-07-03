// Achievement system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Achievement types
 */
const ACHIEVEMENT_TYPES = {
  COMBAT: 'combat',
  EXPLORATION: 'exploration',
  COLLECTION: 'collection',
  SOCIAL: 'social',
  ECONOMY: 'economy',
  GUILD: 'guild',
  PVP: 'pvp',
  PVE: 'pve',
  SPECIAL: 'special'
};

/**
 * Achievement rarities
 */
const ACHIEVEMENT_RARITIES = {
  COMMON: 'common',
  UNCOMMON: 'uncommon',
  RARE: 'rare',
  EPIC: 'epic',
  LEGENDARY: 'legendary',
  MYTHIC: 'mythic'
};

/**
 * Achievement system class
 */
class AchievementSystem {
  constructor() {
    this.achievements = new Map();
    this.playerAchievements = new Map(); // playerId -> achievementId -> achievement data
    this.initializeAchievements();
  }

  /**
   * Initialize default achievements
   */
  initializeAchievements() {
    // Combat achievements
    this.addAchievement({
      achievementId: 'first_kill',
      name: 'First Blood',
      description: 'Defeat your first enemy',
      type: ACHIEVEMENT_TYPES.COMBAT,
      rarity: ACHIEVEMENT_RARITIES.COMMON,
      requirements: [
        { type: 'kill_enemy', target: 1 }
      ],
      rewards: {
        experience: 50,
        gold: 25,
        title: 'Novice Fighter'
      }
    });

    this.addAchievement({
      achievementId: 'killer_100',
      name: 'Killer',
      description: 'Defeat 100 enemies',
      type: ACHIEVEMENT_TYPES.COMBAT,
      rarity: ACHIEVEMENT_RARITIES.UNCOMMON,
      requirements: [
        { type: 'kill_enemy', target: 100 }
      ],
      rewards: {
        experience: 500,
        gold: 250,
        title: 'Killer'
      }
    });

    this.addAchievement({
      achievementId: 'dragon_slayer',
      name: 'Dragon Slayer',
      description: 'Defeat a dragon',
      type: ACHIEVEMENT_TYPES.COMBAT,
      rarity: ACHIEVEMENT_RARITIES.LEGENDARY,
      requirements: [
        { type: 'kill_boss', target: 'dragon', count: 1 }
      ],
      rewards: {
        experience: 5000,
        gold: 2500,
        tokens: 100,
        title: 'Dragon Slayer',
        items: ['dragon_slayer_sword']
      }
    });

    // Level achievements
    this.addAchievement({
      achievementId: 'level_10',
      name: 'Rising Star',
      description: 'Reach level 10',
      type: ACHIEVEMENT_TYPES.EXPLORATION,
      rarity: ACHIEVEMENT_RARITIES.COMMON,
      requirements: [
        { type: 'reach_level', target: 10 }
      ],
      rewards: {
        experience: 200,
        gold: 100,
        title: 'Rising Star'
      }
    });

    this.addAchievement({
      achievementId: 'level_50',
      name: 'Veteran',
      description: 'Reach level 50',
      type: ACHIEVEMENT_TYPES.EXPLORATION,
      rarity: ACHIEVEMENT_RARITIES.RARE,
      requirements: [
        { type: 'reach_level', target: 50 }
      ],
      rewards: {
        experience: 2000,
        gold: 1000,
        tokens: 50,
        title: 'Veteran'
      }
    });

    this.addAchievement({
      achievementId: 'level_100',
      name: 'Master',
      description: 'Reach the maximum level',
      type: ACHIEVEMENT_TYPES.EXPLORATION,
      rarity: ACHIEVEMENT_RARITIES.MYTHIC,
      requirements: [
        { type: 'reach_level', target: 100 }
      ],
      rewards: {
        experience: 10000,
        gold: 5000,
        tokens: 500,
        title: 'Master',
        items: ['master_crown']
      }
    });

    // Collection achievements
    this.addAchievement({
      achievementId: 'collector_10',
      name: 'Collector',
      description: 'Collect 10 different items',
      type: ACHIEVEMENT_TYPES.COLLECTION,
      rarity: ACHIEVEMENT_RARITIES.COMMON,
      requirements: [
        { type: 'collect_unique_items', target: 10 }
      ],
      rewards: {
        experience: 100,
        gold: 50,
        title: 'Collector'
      }
    });

    this.addAchievement({
      achievementId: 'collector_100',
      name: 'Master Collector',
      description: 'Collect 100 different items',
      type: ACHIEVEMENT_TYPES.COLLECTION,
      rarity: ACHIEVEMENT_RARITIES.EPIC,
      requirements: [
        { type: 'collect_unique_items', target: 100 }
      ],
      rewards: {
        experience: 2000,
        gold: 1000,
        tokens: 100,
        title: 'Master Collector'
      }
    });

    // Social achievements
    this.addAchievement({
      achievementId: 'first_friend',
      name: 'Social Butterfly',
      description: 'Make your first friend',
      type: ACHIEVEMENT_TYPES.SOCIAL,
      rarity: ACHIEVEMENT_RARITIES.COMMON,
      requirements: [
        { type: 'make_friend', target: 1 }
      ],
      rewards: {
        experience: 50,
        gold: 25,
        title: 'Social Butterfly'
      }
    });

    this.addAchievement({
      achievementId: 'guild_leader',
      name: 'Guild Leader',
      description: 'Create a guild',
      type: ACHIEVEMENT_TYPES.GUILD,
      rarity: ACHIEVEMENT_RARITIES.UNCOMMON,
      requirements: [
        { type: 'create_guild', target: 1 }
      ],
      rewards: {
        experience: 500,
        gold: 250,
        title: 'Guild Leader'
      }
    });

    // PvP achievements
    this.addAchievement({
      achievementId: 'first_pvp_win',
      name: 'First Victory',
      description: 'Win your first PvP battle',
      type: ACHIEVEMENT_TYPES.PVP,
      rarity: ACHIEVEMENT_RARITIES.COMMON,
      requirements: [
        { type: 'win_pvp_battle', target: 1 }
      ],
      rewards: {
        experience: 100,
        gold: 50,
        title: 'First Victory'
      }
    });

    this.addAchievement({
      achievementId: 'pvp_champion',
      name: 'PvP Champion',
      description: 'Win 100 PvP battles',
      type: ACHIEVEMENT_TYPES.PVP,
      rarity: ACHIEVEMENT_RARITIES.LEGENDARY,
      requirements: [
        { type: 'win_pvp_battle', target: 100 }
      ],
      rewards: {
        experience: 5000,
        gold: 2500,
        tokens: 200,
        title: 'PvP Champion',
        items: ['champion_armor']
      }
    });

    // Economy achievements
    this.addAchievement({
      achievementId: 'first_sale',
      name: 'Merchant',
      description: 'Sell your first item',
      type: ACHIEVEMENT_TYPES.ECONOMY,
      rarity: ACHIEVEMENT_RARITIES.COMMON,
      requirements: [
        { type: 'sell_item', target: 1 }
      ],
      rewards: {
        experience: 50,
        gold: 25,
        title: 'Merchant'
      }
    });

    this.addAchievement({
      achievementId: 'millionaire',
      name: 'Millionaire',
      description: 'Accumulate 1,000,000 gold',
      type: ACHIEVEMENT_TYPES.ECONOMY,
      rarity: ACHIEVEMENT_RARITIES.EPIC,
      requirements: [
        { type: 'accumulate_gold', target: 1000000 }
      ],
      rewards: {
        experience: 2000,
        gold: 10000,
        tokens: 100,
        title: 'Millionaire'
      }
    });

    // Special achievements
    this.addAchievement({
      achievementId: 'beta_tester',
      name: 'Beta Tester',
      description: 'Participate in the beta test',
      type: ACHIEVEMENT_TYPES.SPECIAL,
      rarity: ACHIEVEMENT_RARITIES.LEGENDARY,
      requirements: [
        { type: 'beta_participant', target: 1 }
      ],
      rewards: {
        experience: 1000,
        gold: 500,
        tokens: 50,
        title: 'Beta Tester',
        items: ['beta_tester_badge']
      }
    });

    logger.info('Achievement system initialized with default achievements');
  }

  /**
   * Add a new achievement
   */
  addAchievement(achievementData) {
    const achievement = {
      achievementId: achievementData.achievementId,
      name: achievementData.name,
      description: achievementData.description,
      type: achievementData.type,
      rarity: achievementData.rarity,
      requirements: achievementData.requirements,
      rewards: achievementData.rewards,
      createdAt: Date.now()
    };

    this.achievements.set(achievement.achievementId, achievement);
    logger.info('Achievement added', { achievementId: achievement.achievementId, name: achievement.name });
  }

  /**
   * Check and update achievement progress
   */
  checkAchievementProgress(playerId, eventType, eventData) {
    const playerAchievements = this.playerAchievements.get(playerId) || new Map();
    
    for (const [achievementId, achievement] of this.achievements) {
      // Skip if already completed
      if (playerAchievements.has(achievementId)) {
        continue;
      }
      
      // Check if achievement requirements are met
      if (this.checkAchievementRequirements(playerId, achievement, eventType, eventData)) {
        this.grantAchievement(playerId, achievementId);
      }
    }
  }

  /**
   * Check if achievement requirements are met
   */
  checkAchievementRequirements(playerId, achievement, eventType, eventData) {
    for (const requirement of achievement.requirements) {
      if (!this.checkRequirement(playerId, requirement, eventType, eventData)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Check individual requirement
   */
  checkRequirement(playerId, requirement, eventType, eventData) {
    switch (requirement.type) {
      case 'kill_enemy':
        return eventType === 'battle.ended' && eventData.winner === playerId;
      
      case 'kill_boss':
        return eventType === 'battle.ended' && 
               eventData.winner === playerId && 
               eventData.enemyType === requirement.target;
      
      case 'reach_level':
        return eventType === 'character.levelUp' && 
               eventData.newLevel >= requirement.target;
      
      case 'collect_unique_items':
        // This would need to be tracked separately
        return false;
      
      case 'make_friend':
        return eventType === 'friend.requestAccepted';
      
      case 'create_guild':
        return eventType === 'guild.created' && eventData.leaderId === playerId;
      
      case 'win_pvp_battle':
        return eventType === 'battle.ended' && 
               eventData.winner === playerId && 
               eventData.type === 'pvp';
      
      case 'sell_item':
        return eventType === 'nft.sold' && eventData.sellerId === playerId;
      
      case 'accumulate_gold':
        // This would need to be tracked separately
        return false;
      
      case 'beta_participant':
        return eventData.isBetaParticipant === true;
      
      default:
        return false;
    }
  }

  /**
   * Grant achievement to player
   */
  grantAchievement(playerId, achievementId) {
    const achievement = this.achievements.get(achievementId);
    if (!achievement) {
      throw new Error('Achievement not found');
    }

    if (!this.playerAchievements.has(playerId)) {
      this.playerAchievements.set(playerId, new Map());
    }

    const playerAchievement = {
      achievementId: achievement.achievementId,
      name: achievement.name,
      description: achievement.description,
      type: achievement.type,
      rarity: achievement.rarity,
      rewards: achievement.rewards,
      earnedAt: Date.now()
    };

    this.playerAchievements.get(playerId).set(achievementId, playerAchievement);

    // Emit achievement earned event
    eventManager.emit('achievement.earned', {
      playerId,
      achievementId,
      achievement: playerAchievement
    });

    logger.info('Achievement earned', { 
      playerId, 
      achievementId, 
      name: achievement.name,
      rarity: achievement.rarity
    });

    return playerAchievement;
  }

  /**
   * Get player achievements
   */
  getPlayerAchievements(playerId) {
    const playerAchievements = this.playerAchievements.get(playerId);
    return playerAchievements ? Array.from(playerAchievements.values()) : [];
  }

  /**
   * Get achievement by ID
   */
  getAchievement(achievementId) {
    return this.achievements.get(achievementId);
  }

  /**
   * Get all achievements
   */
  getAllAchievements() {
    return Array.from(this.achievements.values());
  }

  /**
   * Get achievements by type
   */
  getAchievementsByType(type) {
    return Array.from(this.achievements.values()).filter(achievement => achievement.type === type);
  }

  /**
   * Get achievements by rarity
   */
  getAchievementsByRarity(rarity) {
    return Array.from(this.achievements.values()).filter(achievement => achievement.rarity === rarity);
  }

  /**
   * Check if player has achievement
   */
  hasAchievement(playerId, achievementId) {
    const playerAchievements = this.playerAchievements.get(playerId);
    return playerAchievements ? playerAchievements.has(achievementId) : false;
  }

  /**
   * Get achievement progress for player
   */
  getAchievementProgress(playerId, achievementId) {
    const achievement = this.achievements.get(achievementId);
    if (!achievement) {
      return null;
    }

    const playerAchievement = this.playerAchievements.get(playerId)?.get(achievementId);
    if (playerAchievement) {
      return {
        completed: true,
        earnedAt: playerAchievement.earnedAt
      };
    }

    // Calculate progress for incomplete achievements
    const progress = this.calculateAchievementProgress(playerId, achievement);
    return {
      completed: false,
      progress: progress
    };
  }

  /**
   * Calculate achievement progress
   */
  calculateAchievementProgress(playerId, achievement) {
    // This would need to be implemented based on the specific achievement requirements
    // For now, return a placeholder
    return {
      current: 0,
      target: 1,
      percentage: 0
    };
  }

  /**
   * Get achievement statistics
   */
  getAchievementStatistics() {
    const stats = {
      totalAchievements: this.achievements.size,
      achievementTypes: {},
      achievementRarities: {},
      totalEarned: 0,
      playersWithAchievements: 0
    };

    // Count achievement types and rarities
    for (const achievement of this.achievements.values()) {
      stats.achievementTypes[achievement.type] = (stats.achievementTypes[achievement.type] || 0) + 1;
      stats.achievementRarities[achievement.rarity] = (stats.achievementRarities[achievement.rarity] || 0) + 1;
    }

    // Count earned achievements
    for (const playerAchievements of this.playerAchievements.values()) {
      stats.totalEarned += playerAchievements.size;
      if (playerAchievements.size > 0) {
        stats.playersWithAchievements++;
      }
    }

    return stats;
  }

  /**
   * Get leaderboard for achievements
   */
  getAchievementLeaderboard(limit = 10) {
    const leaderboard = [];
    
    for (const [playerId, playerAchievements] of this.playerAchievements) {
      const achievementCount = playerAchievements.size;
      const rareAchievements = Array.from(playerAchievements.values())
        .filter(achievement => achievement.rarity === ACHIEVEMENT_RARITIES.RARE || 
                              achievement.rarity === ACHIEVEMENT_RARITIES.EPIC ||
                              achievement.rarity === ACHIEVEMENT_RARITIES.LEGENDARY ||
                              achievement.rarity === ACHIEVEMENT_RARITIES.MYTHIC).length;
      
      leaderboard.push({
        playerId,
        achievementCount,
        rareAchievements,
        score: achievementCount + (rareAchievements * 2) // Rare achievements worth more points
      });
    }
    
    return leaderboard
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }
}

/**
 * Create achievement system instance
 */
const achievementSystem = new AchievementSystem();

module.exports = {
  AchievementSystem,
  achievementSystem,
  ACHIEVEMENT_TYPES,
  ACHIEVEMENT_RARITIES
};
