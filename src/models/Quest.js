// Quest model for the Noodles RPG game

const mongoose = require('mongoose');
const { QUEST_TYPES, QUEST_STATUS, DUNGEON_DIFFICULTIES } = require('../constants/gameConstants');

const questObjectiveSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ['kill', 'collect', 'deliver', 'interact', 'explore', 'survive', 'escort', 'craft']
  },
  target: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  currentProgress: {
    type: Number,
    default: 0,
    min: 0
  },
  description: {
    type: String,
    required: true
  },
  optional: {
    type: Boolean,
    default: false
  }
});

const questRewardSchema = new mongoose.Schema({
  experience: {
    type: Number,
    default: 0,
    min: 0
  },
  gold: {
    type: Number,
    default: 0,
    min: 0
  },
  items: [{
    itemId: String,
    name: String,
    quantity: {
      type: Number,
      default: 1,
      min: 1
    },
    rarity: String
  }],
  tokens: [{
    tokenId: String,
    amount: {
      type: Number,
      min: 0
    }
  }],
  reputation: [{
    faction: String,
    amount: Number
  }],
  titles: [String],
  skills: [{
    skillId: String,
    experience: {
      type: Number,
      min: 0
    }
  }]
});

const questSchema = new mongoose.Schema({
  questId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxLength: 100
  },
  description: {
    type: String,
    required: true,
    maxLength: 1000
  },
  shortDescription: {
    type: String,
    maxLength: 200
  },
  type: {
    type: String,
    required: true,
    enum: Object.values(QUEST_TYPES),
    default: QUEST_TYPES.SIDE
  },
  status: {
    type: String,
    enum: Object.values(QUEST_STATUS),
    default: QUEST_STATUS.AVAILABLE
  },
  difficulty: {
    type: String,
    enum: Object.values(DUNGEON_DIFFICULTIES),
    default: DUNGEON_DIFFICULTIES.NORMAL
  },
  requiredLevel: {
    type: Number,
    required: true,
    min: 1,
    max: 1000,
    default: 1
  },
  maxLevel: {
    type: Number,
    min: 1,
    max: 1000
  },
  prerequisites: [{
    type: String // Quest IDs that must be completed first
  }],
  objectives: [questObjectiveSchema],
  rewards: questRewardSchema,
  timeLimit: {
    type: Number, // Time limit in seconds
    min: 0
  },
  isRepeatable: {
    type: Boolean,
    default: false
  },
  repeatCooldown: {
    type: Number, // Cooldown in seconds before quest can be repeated
    min: 0
  },
  canAbandon: {
    type: Boolean,
    default: true
  },
  autoComplete: {
    type: Boolean,
    default: false
  },
  questGiver: {
    npcId: String,
    name: String,
    location: {
      x: Number,
      y: Number,
      zone: String
    }
  },
  startLocation: {
    x: Number,
    y: Number,
    zone: String,
    description: String
  },
  endLocation: {
    x: Number,
    y: Number,
    zone: String,
    description: String
  },
  category: {
    type: String,
    enum: ['combat', 'exploration', 'social', 'crafting', 'story', 'event', 'pvp', 'guild']
  },
  tags: [String],
  questLine: {
    lineId: String,
    name: String,
    order: Number
  },
  conditions: {
    requiredClass: [String],
    requiredRace: [String],
    requiredGuild: String,
    requiredItem: [{
      itemId: String,
      quantity: Number
    }],
    requiredReputation: [{
      faction: String,
      level: Number
    }],
    forbiddenQuests: [String], // Quest IDs that cannot be active
    requiredCompletedQuests: [String]
  },
  hints: [String],
  lore: {
    type: String,
    maxLength: 2000
  },
  isDaily: {
    type: Boolean,
    default: false
  },
  isWeekly: {
    type: Boolean,
    default: false
  },
  isEvent: {
    type: Boolean,
    default: false
  },
  eventId: String,
  seasonId: String,
  availableFrom: Date,
  availableUntil: Date,
  priority: {
    type: Number,
    default: 0
  },
  hidden: {
    type: Boolean,
    default: false
  },
  discoverable: {
    type: Boolean,
    default: true
  },
  shareable: {
    type: Boolean,
    default: false
  },
  groupQuest: {
    type: Boolean,
    default: false
  },
  maxGroupSize: {
    type: Number,
    min: 1,
    max: 10
  },
  minGroupSize: {
    type: Number,
    min: 1,
    max: 10
  },
  difficulty_rating: {
    type: Number,
    min: 1,
    max: 10,
    default: 5
  },
  estimatedDuration: {
    type: Number, // Estimated completion time in minutes
    min: 1
  },
  completionCount: {
    type: Number,
    default: 0,
    min: 0
  },
  successRate: {
    type: Number,
    min: 0,
    max: 1,
    default: 1
  },
  averageCompletionTime: {
    type: Number,
    min: 0
  },
  createdBy: {
    type: String,
    default: 'system'
  },
  version: {
    type: Number,
    default: 1,
    min: 1
  },
  changelog: [{
    version: Number,
    changes: String,
    updatedAt: Date,
    updatedBy: String
  }],
  flags: {
    isMainStory: {
      type: Boolean,
      default: false
    },
    isTutorial: {
      type: Boolean,
      default: false
    },
    isPvP: {
      type: Boolean,
      default: false
    },
    requiresParty: {
      type: Boolean,
      default: false
    },
    isDangerous: {
      type: Boolean,
      default: false
    },
    hasTimerWarning: {
      type: Boolean,
      default: false
    }
  },
  metadata: {
    region: String,
    continent: String,
    biome: String,
    weather: String,
    timeOfDay: String,
    musicTrack: String,
    ambientSounds: [String]
  },
  scripts: {
    onStart: String,
    onProgress: String,
    onComplete: String,
    onAbandon: String,
    onFail: String
  },
  variables: [{
    name: String,
    value: mongoose.Schema.Types.Mixed,
    description: String
  }]
}, {
  timestamps: true
});

// Indexes
questSchema.index({ type: 1, status: 1 });
questSchema.index({ requiredLevel: 1 });
questSchema.index({ category: 1 });
questSchema.index({ isDaily: 1, isWeekly: 1 });
questSchema.index({ availableFrom: 1, availableUntil: 1 });
questSchema.index({ questLine: 1 });
questSchema.index({ tags: 1 });
questSchema.index({ 'questGiver.npcId': 1 });
questSchema.index({ difficulty: 1 });
questSchema.index({ priority: -1 });

// Virtual fields
questSchema.virtual('isExpired').get(function() {
  return this.availableUntil && new Date() > this.availableUntil;
});

questSchema.virtual('isAvailable').get(function() {
  const now = new Date();
  const availableFrom = !this.availableFrom || now >= this.availableFrom;
  const availableUntil = !this.availableUntil || now <= this.availableUntil;
  return this.status === QUEST_STATUS.AVAILABLE && availableFrom && availableUntil && !this.hidden;
});

questSchema.virtual('totalObjectives').get(function() {
  return this.objectives.length;
});

questSchema.virtual('requiredObjectives').get(function() {
  return this.objectives.filter(obj => !obj.optional).length;
});

questSchema.virtual('optionalObjectives').get(function() {
  return this.objectives.filter(obj => obj.optional).length;
});

questSchema.virtual('completionPercentage').get(function() {
  if (this.objectives.length === 0) return 0;
  
  const totalProgress = this.objectives.reduce((sum, obj) => {
    return sum + Math.min(obj.currentProgress / obj.quantity, 1);
  }, 0);
  
  return Math.floor((totalProgress / this.objectives.length) * 100);
});

// Instance methods
questSchema.methods.isCompletedBy = function(character) {
  return character.completedQuests && character.completedQuests.includes(this.questId);
};

questSchema.methods.isActiveFor = function(character) {
  return character.activeQuests && character.activeQuests.some(q => q.questId === this.questId);
};

questSchema.methods.canBeStartedBy = function(character) {
  // Check level requirement
  if (character.level < this.requiredLevel) return false;
  if (this.maxLevel && character.level > this.maxLevel) return false;
  
  // Check if already completed and not repeatable
  if (!this.isRepeatable && this.isCompletedBy(character)) return false;
  
  // Check if already active
  if (this.isActiveFor(character)) return false;
  
  // Check prerequisites
  if (this.prerequisites && this.prerequisites.length > 0) {
    const completedQuests = character.completedQuests || [];
    const hasPrerequisites = this.prerequisites.every(prereq => 
      completedQuests.includes(prereq)
    );
    if (!hasPrerequisites) return false;
  }
  
  // Check class requirement
  if (this.conditions.requiredClass && this.conditions.requiredClass.length > 0) {
    if (!this.conditions.requiredClass.includes(character.class)) return false;
  }
  
  // Check availability window
  if (!this.isAvailable) return false;
  
  return true;
};

questSchema.methods.getProgress = function(character) {
  const activeQuest = character.activeQuests?.find(q => q.questId === this.questId);
  return activeQuest ? activeQuest.progress : null;
};

questSchema.methods.updateProgress = function(character, objectiveIndex, amount = 1) {
  const activeQuest = character.activeQuests?.find(q => q.questId === this.questId);
  if (!activeQuest || !activeQuest.progress) return false;
  
  const objective = this.objectives[objectiveIndex];
  if (!objective) return false;
  
  const currentProgress = activeQuest.progress[objectiveIndex] || 0;
  const newProgress = Math.min(currentProgress + amount, objective.quantity);
  
  if (!activeQuest.progress) activeQuest.progress = {};
  activeQuest.progress[objectiveIndex] = newProgress;
  
  return newProgress >= objective.quantity;
};

questSchema.methods.isCompleted = function(character) {
  const activeQuest = character.activeQuests?.find(q => q.questId === this.questId);
  if (!activeQuest || !activeQuest.progress) return false;
  
  const requiredObjectives = this.objectives.filter(obj => !obj.optional);
  
  return requiredObjectives.every((obj, index) => {
    const progress = activeQuest.progress[index] || 0;
    return progress >= obj.quantity;
  });
};

questSchema.methods.calculateRewards = function(character) {
  const baseRewards = { ...this.rewards.toObject() };
  
  // Apply level-based scaling
  const levelMultiplier = 1 + (character.level - this.requiredLevel) * 0.05;
  
  if (baseRewards.experience) {
    baseRewards.experience = Math.floor(baseRewards.experience * levelMultiplier);
  }
  
  if (baseRewards.gold) {
    baseRewards.gold = Math.floor(baseRewards.gold * levelMultiplier);
  }
  
  return baseRewards;
};

// Static methods
questSchema.statics.findAvailableForCharacter = function(character, options = {}) {
  const filter = {
    status: QUEST_STATUS.AVAILABLE,
    requiredLevel: { $lte: character.level },
    hidden: false
  };
  
  if (options.type) {
    filter.type = options.type;
  }
  
  if (options.category) {
    filter.category = options.category;
  }
  
  const now = new Date();
  filter.$or = [
    { availableFrom: { $exists: false } },
    { availableFrom: { $lte: now } }
  ];
  
  filter.$or = [
    { availableUntil: { $exists: false } },
    { availableUntil: { $gte: now } }
  ];
  
  return this.find(filter);
};

questSchema.statics.findByQuestLine = function(questLineId) {
  return this.find({ 'questLine.lineId': questLineId }).sort({ 'questLine.order': 1 });
};

questSchema.statics.findDailyQuests = function() {
  return this.find({ 
    isDaily: true, 
    status: QUEST_STATUS.AVAILABLE,
    hidden: false 
  });
};

questSchema.statics.findWeeklyQuests = function() {
  return this.find({ 
    isWeekly: true, 
    status: QUEST_STATUS.AVAILABLE,
    hidden: false 
  });
};

questSchema.statics.findEventQuests = function(eventId) {
  const filter = { 
    isEvent: true, 
    status: QUEST_STATUS.AVAILABLE,
    hidden: false 
  };
  
  if (eventId) {
    filter.eventId = eventId;
  }
  
  return this.find(filter);
};

// Middleware
questSchema.pre('save', function(next) {
  // Ensure objectives have proper structure
  this.objectives.forEach((obj, index) => {
    if (obj.currentProgress === undefined) {
      obj.currentProgress = 0;
    }
  });
  
  // Validate quest line order
  if (this.questLine && this.questLine.order < 1) {
    this.questLine.order = 1;
  }
  
  next();
});

questSchema.pre('findOneAndUpdate', function(next) {
  this.set({ updatedAt: new Date() });
  next();
});

// Export model
const Quest = mongoose.model('Quest', questSchema);

module.exports = Quest;
