// Quest service for the Noodles RPG game

const Quest = require('../models/Quest');
const Character = require('../models/Character');
const Player = require('../models/Player');
const { 
  QUEST_STATUS, 
  QUEST_TYPES, 
  GAME_EVENTS, 
  RESPONSE_CODES 
} = require('../constants/gameConstants');
const { 
  GameError, 
  NotFoundError, 
  ValidationError,
  ConflictError 
} = require('../middleware/errorMiddleware');
const gameEvents = require('../events/gameEvents');
const logger = require('../utils/logger');
const cache = require('../utils/cache');

/**
 * Quest Management Service
 */
class QuestManagementService {
  /**
   * Create a new quest
   */
  static async createQuest(questData, creatorId = 'system') {
    try {
      // Validate quest data
      this.validateQuestData(questData);

      // Generate unique quest ID
      const questId = this.generateQuestId();

      const quest = new Quest({
        ...questData,
        questId,
        createdBy: creatorId,
        status: QUEST_STATUS.AVAILABLE,
        createdAt: new Date()
      });

      await quest.save();

      logger.info(`Quest created: ${questId}`, {
        questId,
        name: quest.name,
        type: quest.type,
        createdBy: creatorId
      });

      // Clear cache
      cache.del('available_quests');
      cache.del(`quests_by_type_${quest.type}`);

      return quest;
    } catch (error) {
      logger.error('Error creating quest:', error);
      throw error;
    }
  }

  /**
   * Update quest
   */
  static async updateQuest(questId, updateData, updaterId) {
    try {
      const quest = await Quest.findOne({ questId });
      
      if (!quest) {
        throw new NotFoundError('Quest not found');
      }

      // Update quest
      Object.assign(quest, updateData, { 
        lastUpdated: new Date(),
        updatedBy: updaterId 
      });

      // Add to changelog
      if (!quest.changelog) quest.changelog = [];
      quest.changelog.push({
        version: quest.version + 1,
        changes: 'Quest updated',
        updatedAt: new Date(),
        updatedBy: updaterId
      });

      quest.version += 1;
      await quest.save();

      logger.info(`Quest updated: ${questId}`, {
        questId,
        updatedBy: updaterId,
        version: quest.version
      });

      // Clear cache
      this.clearQuestCache(quest);

      return quest;
    } catch (error) {
      logger.error('Error updating quest:', error);
      throw error;
    }
  }

  /**
   * Delete quest
   */
  static async deleteQuest(questId, deleterId) {
    try {
      const quest = await Quest.findOne({ questId });
      
      if (!quest) {
        throw new NotFoundError('Quest not found');
      }

      // Check if quest can be deleted (no active instances)
      const activeCharacters = await Character.find({
        'activeQuests.questId': questId
      });

      if (activeCharacters.length > 0) {
        throw new ConflictError('Cannot delete quest with active instances');
      }

      await Quest.deleteOne({ questId });

      logger.info(`Quest deleted: ${questId}`, {
        questId,
        deletedBy: deleterId
      });

      // Clear cache
      this.clearQuestCache(quest);

      return true;
    } catch (error) {
      logger.error('Error deleting quest:', error);
      throw error;
    }
  }

  /**
   * Get quest by ID
   */
  static async getQuestById(questId) {
    try {
      const cacheKey = `quest_${questId}`;
      let quest = cache.get(cacheKey);

      if (!quest) {
        quest = await Quest.findOne({ questId });
        if (quest) {
          cache.set(cacheKey, quest, 1800); // Cache for 30 minutes
        }
      }

      return quest;
    } catch (error) {
      logger.error('Error getting quest by ID:', error);
      throw error;
    }
  }

  /**
   * Get available quests for character
   */
  static async getAvailableQuests(character, filters = {}) {
    try {
      const cacheKey = `available_quests_${character.characterId}_${JSON.stringify(filters)}`;
      let quests = cache.get(cacheKey);

      if (!quests) {
        const query = {
          status: QUEST_STATUS.AVAILABLE,
          requiredLevel: { $lte: character.level },
          hidden: false
        };

        // Apply filters
        if (filters.type) {
          query.type = filters.type;
        }

        if (filters.category) {
          query.category = filters.category;
        }

        if (filters.difficulty) {
          query.difficulty = filters.difficulty;
        }

        // Date filters
        const now = new Date();
        query.$and = [
          {
            $or: [
              { availableFrom: { $exists: false } },
              { availableFrom: { $lte: now } }
            ]
          },
          {
            $or: [
              { availableUntil: { $exists: false } },
              { availableUntil: { $gte: now } }
            ]
          }
        ];

        quests = await Quest.find(query).sort({ priority: -1, createdAt: -1 });

        // Filter quests that character can actually start
        quests = quests.filter(quest => quest.canBeStartedBy(character));

        cache.set(cacheKey, quests, 300); // Cache for 5 minutes
      }

      return quests;
    } catch (error) {
      logger.error('Error getting available quests:', error);
      throw error;
    }
  }

  /**
   * Generate unique quest ID
   */
  static generateQuestId() {
    return `quest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Validate quest data
   */
  static validateQuestData(questData) {
    if (!questData.name || questData.name.trim().length === 0) {
      throw new ValidationError('Quest name is required');
    }

    if (!questData.description || questData.description.trim().length === 0) {
      throw new ValidationError('Quest description is required');
    }

    if (!questData.objectives || !Array.isArray(questData.objectives) || questData.objectives.length === 0) {
      throw new ValidationError('Quest must have at least one objective');
    }

    if (!questData.type || !Object.values(QUEST_TYPES).includes(questData.type)) {
      throw new ValidationError('Invalid quest type');
    }

    if (questData.requiredLevel && (questData.requiredLevel < 1 || questData.requiredLevel > 1000)) {
      throw new ValidationError('Invalid required level');
    }

    // Validate objectives
    questData.objectives.forEach((objective, index) => {
      if (!objective.type || !objective.target || !objective.quantity || !objective.description) {
        throw new ValidationError(`Objective ${index + 1} is missing required fields`);
      }

      if (objective.quantity < 1) {
        throw new ValidationError(`Objective ${index + 1} quantity must be positive`);
      }
    });
  }

  /**
   * Clear quest-related cache
   */
  static clearQuestCache(quest) {
    cache.del(`quest_${quest.questId}`);
    cache.del('available_quests');
    cache.del(`quests_by_type_${quest.type}`);
    cache.del(`quests_by_category_${quest.category}`);
    
    if (quest.isDaily) cache.del('daily_quests');
    if (quest.isWeekly) cache.del('weekly_quests');
    if (quest.isEvent) cache.del('event_quests');
  }
}

/**
 * Quest Progress Service
 */
class QuestProgressService {
  /**
   * Start quest for character
   */
  static async startQuest(character, questId) {
    try {
      const quest = await Quest.findOne({ questId });
      
      if (!quest) {
        throw new NotFoundError('Quest not found');
      }

      // Check if character can start this quest
      if (!quest.canBeStartedBy(character)) {
        throw new GameError('Cannot start this quest');
      }

      // Initialize progress object
      const progress = {};
      quest.objectives.forEach((objective, index) => {
        progress[index] = 0;
      });

      // Add to character's active quests
      if (!character.activeQuests) {
        character.activeQuests = [];
      }

      const activeQuest = {
        questId: quest.questId,
        startedAt: new Date(),
        progress: progress,
        status: QUEST_STATUS.IN_PROGRESS
      };

      character.activeQuests.push(activeQuest);
      await character.save();

      // Emit event
      gameEvents.emit(GAME_EVENTS.QUEST_STARTED, {
        characterId: character.characterId,
        questId: quest.questId,
        questName: quest.name,
        startedAt: new Date()
      });

      logger.info(`Quest started: ${questId}`, {
        characterId: character.characterId,
        questId,
        questName: quest.name
      });

      return {
        quest,
        progress,
        message: `Quest "${quest.name}" started!`
      };
    } catch (error) {
      logger.error('Error starting quest:', error);
      throw error;
    }
  }

  /**
   * Update quest progress
   */
  static async updateProgress(character, questId, objectiveIndex, amount = 1) {
    try {
      const activeQuest = character.activeQuests?.find(q => q.questId === questId);
      
      if (!activeQuest) {
        throw new GameError('Quest is not active');
      }

      const quest = await Quest.findOne({ questId });
      
      if (!quest) {
        throw new NotFoundError('Quest not found');
      }

      const objective = quest.objectives[objectiveIndex];
      
      if (!objective) {
        throw new ValidationError('Invalid objective index');
      }

      // Update progress
      const currentProgress = activeQuest.progress[objectiveIndex] || 0;
      const newProgress = Math.min(currentProgress + amount, objective.quantity);
      
      activeQuest.progress[objectiveIndex] = newProgress;
      activeQuest.lastUpdated = new Date();

      // Check if objective is completed
      const objectiveCompleted = newProgress >= objective.quantity;
      
      // Check if quest is completed
      const questCompleted = this.isQuestCompleted(quest, activeQuest.progress);

      await character.save();

      logger.info(`Quest progress updated: ${questId}`, {
        characterId: character.characterId,
        questId,
        objectiveIndex,
        newProgress,
        objectiveCompleted,
        questCompleted
      });

      return {
        progress: activeQuest.progress,
        objectiveCompleted,
        questCompleted,
        message: objectiveCompleted ? 
          `Objective completed: ${objective.description}` : 
          `Progress: ${newProgress}/${objective.quantity}`
      };
    } catch (error) {
      logger.error('Error updating quest progress:', error);
      throw error;
    }
  }

  /**
   * Complete quest
   */
  static async completeQuest(character, questId) {
    try {
      const activeQuestIndex = character.activeQuests?.findIndex(q => q.questId === questId);
      
      if (activeQuestIndex === -1) {
        throw new GameError('Quest is not active');
      }

      const quest = await Quest.findOne({ questId });
      
      if (!quest) {
        throw new NotFoundError('Quest not found');
      }

      const activeQuest = character.activeQuests[activeQuestIndex];

      // Verify quest is actually completed
      if (!this.isQuestCompleted(quest, activeQuest.progress)) {
        throw new GameError('Quest is not completed');
      }

      // Calculate rewards
      const rewards = quest.calculateRewards(character);

      // Award rewards
      await this.awardRewards(character, rewards);

      // Move quest to completed
      if (!character.completedQuests) {
        character.completedQuests = [];
      }
      
      character.completedQuests.push(questId);
      character.activeQuests.splice(activeQuestIndex, 1);

      // Update quest statistics
      quest.completionCount += 1;
      await quest.save();

      await character.save();

      // Emit event
      gameEvents.emit(GAME_EVENTS.QUEST_COMPLETED, {
        characterId: character.characterId,
        questId: quest.questId,
        questName: quest.name,
        rewards,
        completedAt: new Date()
      });

      logger.info(`Quest completed: ${questId}`, {
        characterId: character.characterId,
        questId,
        questName: quest.name,
        rewards
      });

      return {
        quest,
        rewards,
        message: `Quest "${quest.name}" completed!`
      };
    } catch (error) {
      logger.error('Error completing quest:', error);
      throw error;
    }
  }

  /**
   * Abandon quest
   */
  static async abandonQuest(character, questId) {
    try {
      const activeQuestIndex = character.activeQuests?.findIndex(q => q.questId === questId);
      
      if (activeQuestIndex === -1) {
        throw new GameError('Quest is not active');
      }

      const quest = await Quest.findOne({ questId });
      
      if (!quest) {
        throw new NotFoundError('Quest not found');
      }

      if (quest.canAbandon === false) {
        throw new GameError('This quest cannot be abandoned');
      }

      // Remove from active quests
      character.activeQuests.splice(activeQuestIndex, 1);
      await character.save();

      logger.info(`Quest abandoned: ${questId}`, {
        characterId: character.characterId,
        questId,
        questName: quest.name
      });

      return {
        quest,
        message: `Quest "${quest.name}" abandoned.`
      };
    } catch (error) {
      logger.error('Error abandoning quest:', error);
      throw error;
    }
  }

  /**
   * Check if quest is completed
   */
  static isQuestCompleted(quest, progress) {
    const requiredObjectives = quest.objectives.filter(obj => !obj.optional);
    
    return requiredObjectives.every((objective, index) => {
      const currentProgress = progress[index] || 0;
      return currentProgress >= objective.quantity;
    });
  }

  /**
   * Award quest rewards
   */
  static async awardRewards(character, rewards) {
    try {
      // Award experience
      if (rewards.experience) {
        character.experience += rewards.experience;
        
        // Check for level up
        const ExperienceService = require('./gameService').ExperienceService;
        ExperienceService.processLevelUp(character);
      }

      // Award gold
      if (rewards.gold) {
        character.gold += rewards.gold;
      }

      // Award items
      if (rewards.items && rewards.items.length > 0) {
        const InventoryService = require('./gameService').InventoryService;
        
        for (const item of rewards.items) {
          InventoryService.addItem(character, item, item.quantity || 1);
        }
      }

      // Award tokens
      if (rewards.tokens && rewards.tokens.length > 0) {
        // Token rewards would be handled by token service
        // For now, just log the reward
        logger.info('Token rewards awarded', {
          characterId: character.characterId,
          tokens: rewards.tokens
        });
      }

      // Award reputation
      if (rewards.reputation && rewards.reputation.length > 0) {
        if (!character.reputation) character.reputation = {};
        
        for (const rep of rewards.reputation) {
          character.reputation[rep.faction] = (character.reputation[rep.faction] || 0) + rep.amount;
        }
      }

      // Award titles
      if (rewards.titles && rewards.titles.length > 0) {
        if (!character.titles) character.titles = [];
        
        for (const title of rewards.titles) {
          if (!character.titles.includes(title)) {
            character.titles.push(title);
          }
        }
      }
    } catch (error) {
      logger.error('Error awarding quest rewards:', error);
      throw error;
    }
  }
}

/**
 * Quest Query Service
 */
class QuestQueryService {
  /**
   * Get quests by type
   */
  static async getQuestsByType(type, filters = {}) {
    try {
      const cacheKey = `quests_by_type_${type}_${JSON.stringify(filters)}`;
      let quests = cache.get(cacheKey);

      if (!quests) {
        const query = { type, status: QUEST_STATUS.AVAILABLE };
        
        if (filters.difficulty) {
          query.difficulty = filters.difficulty;
        }
        
        if (filters.minLevel) {
          query.requiredLevel = { $gte: filters.minLevel };
        }
        
        if (filters.maxLevel) {
          query.requiredLevel = { ...query.requiredLevel, $lte: filters.maxLevel };
        }

        quests = await Quest.find(query).sort({ priority: -1, createdAt: -1 });
        cache.set(cacheKey, quests, 600); // Cache for 10 minutes
      }

      return quests;
    } catch (error) {
      logger.error('Error getting quests by type:', error);
      throw error;
    }
  }

  /**
   * Get daily quests
   */
  static async getDailyQuests() {
    try {
      const cacheKey = 'daily_quests';
      let quests = cache.get(cacheKey);

      if (!quests) {
        quests = await Quest.find({
          isDaily: true,
          status: QUEST_STATUS.AVAILABLE,
          hidden: false
        }).sort({ priority: -1 });

        cache.set(cacheKey, quests, 3600); // Cache for 1 hour
      }

      return quests;
    } catch (error) {
      logger.error('Error getting daily quests:', error);
      throw error;
    }
  }

  /**
   * Get weekly quests
   */
  static async getWeeklyQuests() {
    try {
      const cacheKey = 'weekly_quests';
      let quests = cache.get(cacheKey);

      if (!quests) {
        quests = await Quest.find({
          isWeekly: true,
          status: QUEST_STATUS.AVAILABLE,
          hidden: false
        }).sort({ priority: -1 });

        cache.set(cacheKey, quests, 3600); // Cache for 1 hour
      }

      return quests;
    } catch (error) {
      logger.error('Error getting weekly quests:', error);
      throw error;
    }
  }

  /**
   * Get event quests
   */
  static async getEventQuests(eventId = null) {
    try {
      const cacheKey = `event_quests_${eventId || 'all'}`;
      let quests = cache.get(cacheKey);

      if (!quests) {
        const query = {
          isEvent: true,
          status: QUEST_STATUS.AVAILABLE,
          hidden: false
        };

        if (eventId) {
          query.eventId = eventId;
        }

        quests = await Quest.find(query).sort({ priority: -1 });
        cache.set(cacheKey, quests, 600); // Cache for 10 minutes
      }

      return quests;
    } catch (error) {
      logger.error('Error getting event quests:', error);
      throw error;
    }
  }

  /**
   * Search quests
   */
  static async searchQuests(searchParams) {
    try {
      const { 
        query, 
        category, 
        difficulty, 
        minLevel, 
        maxLevel, 
        type, 
        tags,
        page = 1,
        limit = 20 
      } = searchParams;

      const searchQuery = { status: QUEST_STATUS.AVAILABLE, hidden: false };

      // Text search
      if (query) {
        searchQuery.$or = [
          { name: { $regex: query, $options: 'i' } },
          { description: { $regex: query, $options: 'i' } },
          { shortDescription: { $regex: query, $options: 'i' } }
        ];
      }

      // Category filter
      if (category) {
        searchQuery.category = category;
      }

      // Difficulty filter
      if (difficulty) {
        searchQuery.difficulty = difficulty;
      }

      // Level range filter
      if (minLevel || maxLevel) {
        searchQuery.requiredLevel = {};
        if (minLevel) searchQuery.requiredLevel.$gte = minLevel;
        if (maxLevel) searchQuery.requiredLevel.$lte = maxLevel;
      }

      // Type filter
      if (type) {
        searchQuery.type = type;
      }

      // Tags filter
      if (tags && tags.length > 0) {
        searchQuery.tags = { $in: tags };
      }

      // Execute search with pagination
      const skip = (page - 1) * limit;
      const quests = await Quest.find(searchQuery)
        .sort({ priority: -1, createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit));

      const total = await Quest.countDocuments(searchQuery);

      return {
        quests,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error('Error searching quests:', error);
      throw error;
    }
  }
}

/**
 * Quest Statistics Service
 */
class QuestStatisticsService {
  /**
   * Get quest completion statistics
   */
  static async getQuestStats(questId) {
    try {
      const quest = await Quest.findOne({ questId });
      
      if (!quest) {
        throw new NotFoundError('Quest not found');
      }

      // Get characters who have completed this quest
      const completedCount = await Character.countDocuments({
        completedQuests: questId
      });

      // Get characters who have this quest active
      const activeCount = await Character.countDocuments({
        'activeQuests.questId': questId
      });

      // Calculate completion rate
      const totalAttempts = completedCount + activeCount;
      const completionRate = totalAttempts > 0 ? (completedCount / totalAttempts) : 0;

      return {
        questId,
        questName: quest.name,
        completedCount,
        activeCount,
        totalAttempts,
        completionRate: Math.round(completionRate * 100) / 100,
        averageCompletionTime: quest.averageCompletionTime || 0
      };
    } catch (error) {
      logger.error('Error getting quest stats:', error);
      throw error;
    }
  }

  /**
   * Get player quest statistics
   */
  static async getPlayerQuestStats(characterId) {
    try {
      const character = await Character.findOne({ characterId });
      
      if (!character) {
        throw new NotFoundError('Character not found');
      }

      const completedCount = character.completedQuests ? character.completedQuests.length : 0;
      const activeCount = character.activeQuests ? character.activeQuests.length : 0;

      // Get quest completion by type
      const completedQuestIds = character.completedQuests || [];
      const typeStats = {};

      if (completedQuestIds.length > 0) {
        const completedQuests = await Quest.find({
          questId: { $in: completedQuestIds }
        }, 'type');

        completedQuests.forEach(quest => {
          typeStats[quest.type] = (typeStats[quest.type] || 0) + 1;
        });
      }

      return {
        characterId,
        completedCount,
        activeCount,
        completionByType: typeStats
      };
    } catch (error) {
      logger.error('Error getting player quest stats:', error);
      throw error;
    }
  }
}

module.exports = {
  QuestManagementService,
  QuestProgressService,
  QuestQueryService,
  QuestStatisticsService
};
