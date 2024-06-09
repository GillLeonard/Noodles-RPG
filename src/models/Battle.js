const mongoose = require('mongoose');

const battleSchema = new mongoose.Schema({
  // Battle Information
  battleId: {
    type: String,
    required: true,
    unique: true
  },
  
  battleType: {
    type: String,
    enum: ['pve', 'pvp', 'guild', 'dungeon', 'boss', 'arena'],
    required: true
  },
  
  status: {
    type: String,
    enum: ['pending', 'active', 'completed', 'cancelled', 'timeout'],
    default: 'pending'
  },
  
  // Participants
  participants: [{
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      required: true
    },
    characterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Character',
      required: true
    },
    team: {
      type: String,
      enum: ['red', 'blue', 'neutral'],
      default: 'neutral'
    },
    isAI: {
      type: Boolean,
      default: false
    },
    aiLevel: {
      type: Number,
      default: 1,
      min: 1,
      max: 100
    }
  }],
  
  // Battle Configuration
  settings: {
    maxDuration: {
      type: Number,
      default: 300 // 5 minutes in seconds
    },
    turnTimeLimit: {
      type: Number,
      default: 30 // 30 seconds per turn
    },
    allowSpectators: {
      type: Boolean,
      default: true
    },
    isRanked: {
      type: Boolean,
      default: false
    },
    entryFee: {
      type: Number,
      default: 0
    },
    rewardMultiplier: {
      type: Number,
      default: 1.0
    }
  },
  
  // Battle State
  currentTurn: {
    type: Number,
    default: 0
  },
  
  currentPlayer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Player',
    default: null
  },
  
  turnStartTime: {
    type: Date,
    default: null
  },
  
  // Battle Log
  actions: [{
    turn: { type: Number, required: true },
    playerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
    actionType: {
      type: String,
      enum: ['attack', 'defend', 'skill', 'item', 'flee', 'wait'],
      required: true
    },
    targetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
    skillId: { type: String, default: null },
    itemId: { type: String, default: null },
    damage: { type: Number, default: 0 },
    healing: { type: Number, default: 0 },
    effects: [{
      type: { type: String, required: true },
      value: { type: Number, required: true },
      duration: { type: Number, required: true }
    }],
    timestamp: { type: Date, default: Date.now },
    success: { type: Boolean, default: true },
    critical: { type: Boolean, default: false }
  }],
  
  // Battle Results
  results: {
    winner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      default: null
    },
    loser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      default: null
    },
    isDraw: {
      type: Boolean,
      default: false
    },
    duration: {
      type: Number,
      default: 0 // in seconds
    },
    totalTurns: {
      type: Number,
      default: 0
    }
  },
  
  // Rewards
  rewards: [{
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      required: true
    },
    experience: { type: Number, default: 0 },
    coins: { type: Number, default: 0 },
    items: [{
      itemId: { type: String, required: true },
      quantity: { type: Number, default: 1 },
      rarity: { type: String, default: 'common' }
    }],
    nfts: [{
      nftId: { type: mongoose.Schema.Types.ObjectId, ref: 'NFT' },
      tokenId: { type: String, required: true }
    }],
    achievements: [{
      achievementId: { type: String, required: true },
      progress: { type: Number, default: 100 }
    }]
  }],
  
  // Dungeon/Boss Specific
  dungeon: {
    dungeonId: { type: String, default: null },
    difficulty: { type: String, enum: ['easy', 'normal', 'hard', 'nightmare'], default: 'normal' },
    floor: { type: Number, default: 1 },
    bossId: { type: String, default: null }
  },
  
  // Arena Specific
  arena: {
    arenaId: { type: String, default: null },
    tier: { type: String, enum: ['bronze', 'silver', 'gold', 'platinum', 'diamond'], default: 'bronze' },
    ratingChange: { type: Number, default: 0 }
  },
  
  // Spectators
  spectators: [{
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Blockchain Information
  blockchain: {
    transactionHash: { type: String, default: null },
    blockNumber: { type: Number, default: null },
    isRecorded: { type: Boolean, default: false }
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  
  startedAt: {
    type: Date,
    default: null
  },
  
  completedAt: {
    type: Date,
    default: null
  }
});

// Indexes for better performance
battleSchema.index({ battleId: 1 });
battleSchema.index({ status: 1 });
battleSchema.index({ battleType: 1 });
battleSchema.index({ 'participants.playerId': 1 });
battleSchema.index({ createdAt: -1 });
battleSchema.index({ 'results.winner': 1 });

// Pre-save middleware to generate battle ID
battleSchema.pre('save', function(next) {
  if (!this.battleId) {
    this.battleId = this.generateBattleId();
  }
  next();
});

// Method to generate unique battle ID
battleSchema.methods.generateBattleId = function() {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substr(2, 5);
  return `battle_${timestamp}_${random}`;
};

// Method to add participant
battleSchema.methods.addParticipant = function(playerId, characterId, team = 'neutral', isAI = false, aiLevel = 1) {
  this.participants.push({
    playerId,
    characterId,
    team,
    isAI,
    aiLevel
  });
};

// Method to start battle
battleSchema.methods.startBattle = function() {
  this.status = 'active';
  this.startedAt = new Date();
  this.currentTurn = 1;
  this.currentPlayer = this.participants[0].playerId;
  this.turnStartTime = new Date();
};

// Method to end battle
battleSchema.methods.endBattle = function(winnerId, isDraw = false) {
  this.status = 'completed';
  this.completedAt = new Date();
  this.results.winner = winnerId;
  this.results.isDraw = isDraw;
  this.results.duration = Math.floor((this.completedAt - this.startedAt) / 1000);
  this.results.totalTurns = this.currentTurn;
};

// Method to add action to battle log
battleSchema.methods.addAction = function(action) {
  this.actions.push({
    turn: this.currentTurn,
    playerId: action.playerId,
    actionType: action.actionType,
    targetId: action.targetId,
    skillId: action.skillId,
    itemId: action.itemId,
    damage: action.damage || 0,
    healing: action.healing || 0,
    effects: action.effects || [],
    success: action.success !== false,
    critical: action.critical || false
  });
};

// Method to advance turn
battleSchema.methods.advanceTurn = function() {
  this.currentTurn += 1;
  const currentIndex = this.participants.findIndex(p => p.playerId.toString() === this.currentPlayer.toString());
  const nextIndex = (currentIndex + 1) % this.participants.length;
  this.currentPlayer = this.participants[nextIndex].playerId;
  this.turnStartTime = new Date();
};

// Method to check if battle is timed out
battleSchema.methods.isTimedOut = function() {
  if (this.status !== 'active') return false;
  
  const now = new Date();
  const battleDuration = (now - this.startedAt) / 1000;
  const turnDuration = (now - this.turnStartTime) / 1000;
  
  return battleDuration > this.settings.maxDuration || turnDuration > this.settings.turnTimeLimit;
};

// Method to get battle statistics
battleSchema.methods.getStats = function() {
  const stats = {
    totalActions: this.actions.length,
    totalDamage: this.actions.reduce((sum, action) => sum + (action.damage || 0), 0),
    totalHealing: this.actions.reduce((sum, action) => sum + (action.healing || 0), 0),
    criticalHits: this.actions.filter(action => action.critical).length,
    averageTurnTime: 0,
    mostUsedAction: null
  };
  
  // Calculate average turn time
  if (this.actions.length > 0) {
    const actionTimes = this.actions.map(action => action.timestamp);
    const totalTime = actionTimes[actionTimes.length - 1] - actionTimes[0];
    stats.averageTurnTime = totalTime / this.actions.length;
  }
  
  // Find most used action type
  const actionCounts = {};
  this.actions.forEach(action => {
    actionCounts[action.actionType] = (actionCounts[action.actionType] || 0) + 1;
  });
  
  stats.mostUsedAction = Object.keys(actionCounts).reduce((a, b) => 
    actionCounts[a] > actionCounts[b] ? a : b, null
  );
  
  return stats;
};

// Method to calculate rewards
battleSchema.methods.calculateRewards = function() {
  const baseRewards = {
    experience: 100,
    coins: 50
  };
  
  // Apply multipliers based on battle type and settings
  const multiplier = this.settings.rewardMultiplier;
  
  this.participants.forEach(participant => {
    const reward = {
      playerId: participant.playerId,
      experience: Math.floor(baseRewards.experience * multiplier),
      coins: Math.floor(baseRewards.coins * multiplier),
      items: [],
      nfts: [],
      achievements: []
    };
    
    // Add bonus rewards for winner
    if (participant.playerId.toString() === this.results.winner?.toString()) {
      reward.experience = Math.floor(reward.experience * 1.5);
      reward.coins = Math.floor(reward.coins * 1.5);
    }
    
    this.rewards.push(reward);
  });
  
  return this.rewards;
};

module.exports = mongoose.model('Battle', battleSchema);
