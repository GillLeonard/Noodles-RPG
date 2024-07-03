// Quest system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Quest types
 */
const QUEST_TYPES = {
  KILL: 'kill',
  COLLECT: 'collect',
  EXPLORE: 'explore',
  CRAFT: 'craft',
  DELIVER: 'deliver',
  ESCORT: 'escort',
  BOSS: 'boss',
  DAILY: 'daily',
  WEEKLY: 'weekly',
  EVENT: 'event'
};

/**
 * Quest status
 */
const QUEST_STATUS = {
  AVAILABLE: 'available',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  FAILED: 'failed',
  EXPIRED: 'expired'
};

/**
 * Quest system class
 */
class QuestSystem {
  constructor() {
    this.quests = new Map();
    this.playerQuests = new Map(); // playerId -> questId -> quest data
    this.initializeQuests();
  }

  /**
   * Initialize default quests
   */
  initializeQuests() {
    // Tutorial quests
    this.addQuest({
      questId: 'tutorial_001',
      name: 'First Steps',
      description: 'Create your first character and learn the basics',
      type: QUEST_TYPES.EXPLORE,
      level: 1,
      rewards: {
        experience: 100,
        gold: 50,
        items: ['sword_001']
      },
      objectives: [
        { type: 'create_character', target: 1, current: 0 }
      ],
      prerequisites: [],
      timeLimit: null
    });

    this.addQuest({
      questId: 'tutorial_002',
      name: 'First Battle',
      description: 'Defeat your first enemy in battle',
      type: QUEST_TYPES.KILL,
      level: 1,
      rewards: {
        experience: 150,
        gold: 75,
        items: ['potion_001']
      },
      objectives: [
        { type: 'kill_enemy', target: 1, current: 0 }
      ],
      prerequisites: ['tutorial_001'],
      timeLimit: null
    });

    // Daily quests
    this.addQuest({
      questId: 'daily_001',
      name: 'Daily Training',
      description: 'Complete 5 battles to improve your skills',
      type: QUEST_TYPES.DAILY,
      level: 5,
      rewards: {
        experience: 500,
        gold: 200,
        tokens: 10
      },
      objectives: [
        { type: 'complete_battle', target: 5, current: 0 }
      ],
      prerequisites: [],
      timeLimit: 86400 // 24 hours
    });

    this.addQuest({
      questId: 'daily_002',
      name: 'Treasure Hunter',
      description: 'Collect 10 items from defeated enemies',
      type: QUEST_TYPES.DAILY,
      level: 3,
      rewards: {
        experience: 300,
        gold: 150,
        items: ['treasure_chest']
      },
      objectives: [
        { type: 'collect_item', target: 10, current: 0 }
      ],
      prerequisites: [],
      timeLimit: 86400
    });

    // Weekly quests
    this.addQuest({
      questId: 'weekly_001',
      name: 'Guild Champion',
      description: 'Win 10 PvP battles this week',
      type: QUEST_TYPES.WEEKLY,
      level: 10,
      rewards: {
        experience: 2000,
        gold: 1000,
        tokens: 50,
        items: ['champion_armor']
      },
      objectives: [
        { type: 'win_pvp_battle', target: 10, current: 0 }
      ],
      prerequisites: [],
      timeLimit: 604800 // 7 days
    });

    // Story quests
    this.addQuest({
      questId: 'story_001',
      name: 'The Goblin Threat',
      description: 'Clear the goblin cave and defeat the goblin chief',
      type: QUEST_TYPES.BOSS,
      level: 5,
      rewards: {
        experience: 1000,
        gold: 500,
        items: ['goblin_chief_sword']
      },
      objectives: [
        { type: 'kill_boss', target: 'goblin_chief', current: 0 }
      ],
      prerequisites: ['tutorial_002'],
      timeLimit: null
    });

    logger.info('Quest system initialized with default quests');
  }

  /**
   * Add a new quest
   */
  addQuest(questData) {
    const quest = {
      questId: questData.questId,
      name: questData.name,
      description: questData.description,
      type: questData.type,
      level: questData.level,
      rewards: questData.rewards,
      objectives: questData.objectives,
      prerequisites: questData.prerequisites || [],
      timeLimit: questData.timeLimit,
      createdAt: Date.now()
    };

    this.quests.set(quest.questId, quest);
    logger.info('Quest added', { questId: quest.questId, name: quest.name });
  }

  /**
   * Get available quests for player
   */
  getAvailableQuests(playerId, playerLevel) {
    const availableQuests = [];
    
    for (const quest of this.quests.values()) {
      if (this.isQuestAvailable(playerId, quest, playerLevel)) {
        availableQuests.push(quest);
      }
    }
    
    return availableQuests;
  }

  /**
   * Check if quest is available for player
   */
  isQuestAvailable(playerId, quest, playerLevel) {
    // Check level requirement
    if (playerLevel < quest.level) {
      return false;
    }
    
    // Check prerequisites
    for (const prereqId of quest.prerequisites) {
      if (!this.isQuestCompleted(playerId, prereqId)) {
        return false;
      }
    }
    
    // Check if already active or completed
    const playerQuest = this.getPlayerQuest(playerId, quest.questId);
    if (playerQuest && (playerQuest.status === QUEST_STATUS.ACTIVE || playerQuest.status === QUEST_STATUS.COMPLETED)) {
      return false;
    }
    
    // Check time limit for daily/weekly quests
    if (quest.timeLimit) {
      const lastReset = this.getLastResetTime(quest.type);
      if (Date.now() - lastReset > quest.timeLimit) {
        return false;
      }
    }
    
    return true;
  }

  /**
   * Start a quest for player
   */
  startQuest(playerId, questId) {
    const quest = this.quests.get(questId);
    if (!quest) {
      throw new Error('Quest not found');
    }
    
    if (!this.isQuestAvailable(playerId, quest, 1)) { // Level check done elsewhere
      throw new Error('Quest not available');
    }
    
    const playerQuest = {
      questId: quest.questId,
      name: quest.name,
      description: quest.description,
      type: quest.type,
      level: quest.level,
      rewards: quest.rewards,
      objectives: quest.objectives.map(obj => ({ ...obj, current: 0 })),
      status: QUEST_STATUS.ACTIVE,
      startedAt: Date.now(),
      timeLimit: quest.timeLimit
    };
    
    if (!this.playerQuests.has(playerId)) {
      this.playerQuests.set(playerId, new Map());
    }
    
    this.playerQuests.get(playerId).set(questId, playerQuest);
    
    // Emit quest started event
    eventManager.emit('quest.started', {
      playerId,
      questId,
      quest: playerQuest
    });
    
    logger.info('Quest started', { playerId, questId, questName: quest.name });
    
    return playerQuest;
  }

  /**
   * Update quest progress
   */
  updateQuestProgress(playerId, questId, objectiveType, amount = 1) {
    const playerQuest = this.getPlayerQuest(playerId, questId);
    if (!playerQuest || playerQuest.status !== QUEST_STATUS.ACTIVE) {
      return false;
    }
    
    let updated = false;
    
    for (const objective of playerQuest.objectives) {
      if (objective.type === objectiveType) {
        objective.current = Math.min(objective.current + amount, objective.target);
        updated = true;
      }
    }
    
    if (updated) {
      // Check if quest is completed
      if (this.isQuestCompleted(playerId, questId)) {
        this.completeQuest(playerId, questId);
      }
      
      // Emit progress update event
      eventManager.emit('quest.progress_updated', {
        playerId,
        questId,
        objectives: playerQuest.objectives
      });
    }
    
    return updated;
  }

  /**
   * Check if quest is completed
   */
  isQuestCompleted(playerId, questId) {
    const playerQuest = this.getPlayerQuest(playerId, questId);
    if (!playerQuest || playerQuest.status !== QUEST_STATUS.ACTIVE) {
      return false;
    }
    
    return playerQuest.objectives.every(obj => obj.current >= obj.target);
  }

  /**
   * Complete a quest
   */
  completeQuest(playerId, questId) {
    const playerQuest = this.getPlayerQuest(playerId, questId);
    if (!playerQuest) {
      throw new Error('Quest not found');
    }
    
    playerQuest.status = QUEST_STATUS.COMPLETED;
    playerQuest.completedAt = Date.now();
    
    // Emit quest completed event
    eventManager.emit('quest.completed', {
      playerId,
      questId,
      quest: playerQuest,
      rewards: playerQuest.rewards
    });
    
    logger.info('Quest completed', { 
      playerId, 
      questId, 
      questName: playerQuest.name,
      rewards: playerQuest.rewards
    });
    
    return playerQuest;
  }

  /**
   * Get player quest
   */
  getPlayerQuest(playerId, questId) {
    const playerQuests = this.playerQuests.get(playerId);
    return playerQuests ? playerQuests.get(questId) : null;
  }

  /**
   * Get all player quests
   */
  getPlayerQuests(playerId) {
    const playerQuests = this.playerQuests.get(playerId);
    return playerQuests ? Array.from(playerQuests.values()) : [];
  }

  /**
   * Get active player quests
   */
  getActivePlayerQuests(playerId) {
    const playerQuests = this.getPlayerQuests(playerId);
    return playerQuests.filter(quest => quest.status === QUEST_STATUS.ACTIVE);
  }

  /**
   * Get completed player quests
   */
  getCompletedPlayerQuests(playerId) {
    const playerQuests = this.getPlayerQuests(playerId);
    return playerQuests.filter(quest => quest.status === QUEST_STATUS.COMPLETED);
  }

  /**
   * Fail a quest
   */
  failQuest(playerId, questId, reason = 'Failed') {
    const playerQuest = this.getPlayerQuest(playerId, questId);
    if (!playerQuest) {
      throw new Error('Quest not found');
    }
    
    playerQuest.status = QUEST_STATUS.FAILED;
    playerQuest.failedAt = Date.now();
    playerQuest.failureReason = reason;
    
    // Emit quest failed event
    eventManager.emit('quest.failed', {
      playerId,
      questId,
      quest: playerQuest,
      reason
    });
    
    logger.info('Quest failed', { playerId, questId, reason });
    
    return playerQuest;
  }

  /**
   * Reset daily/weekly quests
   */
  resetQuests(questType) {
    const resetTime = Date.now();
    
    for (const [playerId, playerQuests] of this.playerQuests) {
      for (const [questId, quest] of playerQuests) {
        if (quest.type === questType && quest.status === QUEST_STATUS.COMPLETED) {
          // Remove completed daily/weekly quests
          playerQuests.delete(questId);
        }
      }
    }
    
    // Update last reset time
    this.setLastResetTime(questType, resetTime);
    
    logger.info('Quests reset', { questType, resetTime });
  }

  /**
   * Get last reset time for quest type
   */
  getLastResetTime(questType) {
    const key = `lastReset_${questType}`;
    return global.questResetTimes?.[key] || 0;
  }

  /**
   * Set last reset time for quest type
   */
  setLastResetTime(questType, resetTime) {
    if (!global.questResetTimes) {
      global.questResetTimes = {};
    }
    global.questResetTimes[`lastReset_${questType}`] = resetTime;
  }

  /**
   * Get quest statistics
   */
  getQuestStatistics() {
    const stats = {
      totalQuests: this.quests.size,
      questTypes: {},
      playerQuests: 0,
      activeQuests: 0,
      completedQuests: 0
    };
    
    // Count quest types
    for (const quest of this.quests.values()) {
      stats.questTypes[quest.type] = (stats.questTypes[quest.type] || 0) + 1;
    }
    
    // Count player quests
    for (const playerQuests of this.playerQuests.values()) {
      stats.playerQuests += playerQuests.size;
      
      for (const quest of playerQuests.values()) {
        if (quest.status === QUEST_STATUS.ACTIVE) {
          stats.activeQuests++;
        } else if (quest.status === QUEST_STATUS.COMPLETED) {
          stats.completedQuests++;
        }
      }
    }
    
    return stats;
  }
}

/**
 * Create quest system instance
 */
const questSystem = new QuestSystem();

module.exports = {
  QuestSystem,
  questSystem,
  QUEST_TYPES,
  QUEST_STATUS
};
