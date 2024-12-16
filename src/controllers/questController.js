// Quest controller for handling quest-related requests

const { RESPONSE_CODES, SUCCESS_MESSAGES, QUEST_STATUS } = require('../constants/gameConstants');
const { NotFoundError, ValidationError, GameError } = require('../middleware/errorMiddleware');
const { catchAsync } = require('../middleware/errorMiddleware');
const Quest = require('../models/Quest');
const Character = require('../models/Character');
const Player = require('../models/Player');
const QuestSystem = require('../systems/questSystem');
const logger = require('../utils/logger');

/**
 * Get all available quests for a character
 */
const getAvailableQuests = catchAsync(async (req, res) => {
  const { characterId } = req.params;
  const { page = 1, limit = 20, questType, difficulty } = req.query;

  // Verify character exists and belongs to player
  const character = await Character.findOne({ 
    characterId, 
    playerId: req.user.playerId 
  });
  
  if (!character) {
    throw new NotFoundError('Character not found');
  }

  // Build filter
  const filter = {
    status: QUEST_STATUS.AVAILABLE,
    requiredLevel: { $lte: character.level }
  };

  if (questType) {
    filter.type = questType;
  }

  if (difficulty) {
    filter.difficulty = difficulty;
  }

  // Get quests with pagination
  const skip = (page - 1) * limit;
  const quests = await Quest.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Quest.countDocuments(filter);

  res.status(RESPONSE_CODES.SUCCESS).json({
    status: 'success',
    data: {
      quests,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
});

/**
 * Get quest details by ID
 */
const getQuestById = catchAsync(async (req, res) => {
  const { questId } = req.params;

  const quest = await Quest.findOne({ questId });
  
  if (!quest) {
    throw new NotFoundError('Quest not found');
  }

  res.status(RESPONSE_CODES.SUCCESS).json({
    status: 'success',
    data: {
      quest
    }
  });
});

/**
 * Start a quest
 */
const startQuest = catchAsync(async (req, res) => {
  const { characterId, questId } = req.params;

  // Verify character exists and belongs to player
  const character = await Character.findOne({ 
    characterId, 
    playerId: req.user.playerId 
  });
  
  if (!character) {
    throw new NotFoundError('Character not found');
  }

  // Get quest details
  const quest = await Quest.findOne({ questId });
  
  if (!quest) {
    throw new NotFoundError('Quest not found');
  }

  // Check if quest is available
  if (quest.status !== QUEST_STATUS.AVAILABLE) {
    throw new GameError('Quest is not available');
  }

  // Check level requirement
  if (character.level < quest.requiredLevel) {
    throw new GameError(`Level ${quest.requiredLevel} required to start this quest`);
  }

  // Check prerequisite quests
  if (quest.prerequisites && quest.prerequisites.length > 0) {
    const completedQuests = character.completedQuests || [];
    const hasPrerequisites = quest.prerequisites.every(prereq => 
      completedQuests.includes(prereq)
    );
    
    if (!hasPrerequisites) {
      throw new GameError('Prerequisite quests not completed');
    }
  }

  // Check if already active
  const activeQuests = character.activeQuests || [];
  if (activeQuests.some(q => q.questId === questId)) {
    throw new GameError('Quest is already active');
  }

  // Start the quest using quest system
  const result = await QuestSystem.startQuest(character, quest);

  // Update character's active quests
  if (!character.activeQuests) {
    character.activeQuests = [];
  }
  
  character.activeQuests.push({
    questId: quest.questId,
    startedAt: new Date(),
    progress: result.progress,
    status: QUEST_STATUS.IN_PROGRESS
  });

  await character.save();

  logger.info(`Character ${characterId} started quest ${questId}`);

  res.status(RESPONSE_CODES.SUCCESS).json({
    status: 'success',
    message: 'Quest started successfully',
    data: {
      quest,
      progress: result.progress
    }
  });
});

/**
 * Update quest progress
 */
const updateQuestProgress = catchAsync(async (req, res) => {
  const { characterId, questId } = req.params;
  const { action, target, amount = 1 } = req.body;

  // Verify character exists and belongs to player
  const character = await Character.findOne({ 
    characterId, 
    playerId: req.user.playerId 
  });
  
  if (!character) {
    throw new NotFoundError('Character not found');
  }

  // Check if quest is active
  const activeQuest = character.activeQuests?.find(q => q.questId === questId);
  if (!activeQuest) {
    throw new GameError('Quest is not active');
  }

  // Get quest details
  const quest = await Quest.findOne({ questId });
  
  if (!quest) {
    throw new NotFoundError('Quest not found');
  }

  // Update progress using quest system
  const result = await QuestSystem.updateQuestProgress(
    character, 
    quest, 
    action, 
    target, 
    amount
  );

  // Update character's quest progress
  activeQuest.progress = result.progress;
  activeQuest.lastUpdated = new Date();

  // Check if quest is completed
  if (result.completed) {
    activeQuest.status = QUEST_STATUS.COMPLETED;
    activeQuest.completedAt = new Date();
    
    // Move to completed quests
    if (!character.completedQuests) {
      character.completedQuests = [];
    }
    character.completedQuests.push(questId);
    
    // Remove from active quests
    character.activeQuests = character.activeQuests.filter(q => q.questId !== questId);
    
    // Award rewards
    if (quest.rewards) {
      await this.awardQuestRewards(character, quest.rewards);
    }
  }

  await character.save();

  logger.info(`Quest progress updated for character ${characterId}, quest ${questId}`);

  res.status(RESPONSE_CODES.SUCCESS).json({
    status: 'success',
    message: result.completed ? 'Quest completed!' : 'Progress updated',
    data: {
      progress: result.progress,
      completed: result.completed,
      rewards: result.completed ? quest.rewards : null
    }
  });
});

/**
 * Abandon a quest
 */
const abandonQuest = catchAsync(async (req, res) => {
  const { characterId, questId } = req.params;

  // Verify character exists and belongs to player
  const character = await Character.findOne({ 
    characterId, 
    playerId: req.user.playerId 
  });
  
  if (!character) {
    throw new NotFoundError('Character not found');
  }

  // Check if quest is active
  const activeQuestIndex = character.activeQuests?.findIndex(q => q.questId === questId);
  if (activeQuestIndex === -1) {
    throw new GameError('Quest is not active');
  }

  // Get quest details to check if it can be abandoned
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

  logger.info(`Character ${characterId} abandoned quest ${questId}`);

  res.status(RESPONSE_CODES.SUCCESS).json({
    status: 'success',
    message: 'Quest abandoned successfully'
  });
});

/**
 * Get character's active quests
 */
const getActiveQuests = catchAsync(async (req, res) => {
  const { characterId } = req.params;

  // Verify character exists and belongs to player
  const character = await Character.findOne({ 
    characterId, 
    playerId: req.user.playerId 
  });
  
  if (!character) {
    throw new NotFoundError('Character not found');
  }

  const activeQuests = character.activeQuests || [];
  
  // Get full quest details
  const questDetails = await Promise.all(
    activeQuests.map(async (activeQuest) => {
      const quest = await Quest.findOne({ questId: activeQuest.questId });
      return {
        ...quest?.toObject(),
        progress: activeQuest.progress,
        startedAt: activeQuest.startedAt,
        lastUpdated: activeQuest.lastUpdated
      };
    })
  );

  res.status(RESPONSE_CODES.SUCCESS).json({
    status: 'success',
    data: {
      activeQuests: questDetails.filter(quest => quest.questId) // Filter out null quests
    }
  });
});

/**
 * Get character's completed quests
 */
const getCompletedQuests = catchAsync(async (req, res) => {
  const { characterId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  // Verify character exists and belongs to player
  const character = await Character.findOne({ 
    characterId, 
    playerId: req.user.playerId 
  });
  
  if (!character) {
    throw new NotFoundError('Character not found');
  }

  const completedQuestIds = character.completedQuests || [];
  
  // Pagination
  const skip = (page - 1) * limit;
  const paginatedIds = completedQuestIds.slice(skip, skip + parseInt(limit));
  
  // Get quest details
  const completedQuests = await Quest.find({
    questId: { $in: paginatedIds }
  });

  res.status(RESPONSE_CODES.SUCCESS).json({
    status: 'success',
    data: {
      completedQuests,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: completedQuestIds.length,
        pages: Math.ceil(completedQuestIds.length / limit)
      }
    }
  });
});

/**
 * Create a new quest (Admin only)
 */
const createQuest = catchAsync(async (req, res) => {
  const questData = req.body;

  // Validate quest data
  if (!questData.name || !questData.description) {
    throw new ValidationError('Quest name and description are required');
  }

  if (!questData.objectives || !Array.isArray(questData.objectives) || questData.objectives.length === 0) {
    throw new ValidationError('Quest must have at least one objective');
  }

  // Generate quest ID
  questData.questId = `quest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  questData.status = QUEST_STATUS.AVAILABLE;
  questData.createdAt = new Date();

  const quest = new Quest(questData);
  await quest.save();

  logger.info(`New quest created: ${quest.questId}`);

  res.status(RESPONSE_CODES.CREATED).json({
    status: 'success',
    message: SUCCESS_MESSAGES.CREATED,
    data: {
      quest
    }
  });
});

/**
 * Update quest (Admin only)
 */
const updateQuest = catchAsync(async (req, res) => {
  const { questId } = req.params;
  const updateData = req.body;

  const quest = await Quest.findOneAndUpdate(
    { questId },
    { ...updateData, lastUpdated: new Date() },
    { new: true, runValidators: true }
  );

  if (!quest) {
    throw new NotFoundError('Quest not found');
  }

  logger.info(`Quest updated: ${questId}`);

  res.status(RESPONSE_CODES.SUCCESS).json({
    status: 'success',
    message: SUCCESS_MESSAGES.UPDATED,
    data: {
      quest
    }
  });
});

/**
 * Delete quest (Admin only)
 */
const deleteQuest = catchAsync(async (req, res) => {
  const { questId } = req.params;

  const quest = await Quest.findOneAndDelete({ questId });

  if (!quest) {
    throw new NotFoundError('Quest not found');
  }

  logger.info(`Quest deleted: ${questId}`);

  res.status(RESPONSE_CODES.SUCCESS).json({
    status: 'success',
    message: SUCCESS_MESSAGES.DELETED
  });
});

/**
 * Award quest rewards to character
 */
const awardQuestRewards = async (character, rewards) => {
  if (rewards.experience) {
    character.experience += rewards.experience;
  }
  
  if (rewards.gold) {
    character.gold += rewards.gold;
  }
  
  if (rewards.items && rewards.items.length > 0) {
    rewards.items.forEach(item => {
      character.inventory.push(item);
    });
  }
  
  // Process level up if needed
  const ExperienceService = require('../services/gameService').ExperienceService;
  ExperienceService.processLevelUp(character);
};

module.exports = {
  getAvailableQuests,
  getQuestById,
  startQuest,
  updateQuestProgress,
  abandonQuest,
  getActiveQuests,
  getCompletedQuests,
  createQuest,
  updateQuest,
  deleteQuest
};
