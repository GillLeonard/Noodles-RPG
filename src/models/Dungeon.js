const mongoose = require('mongoose');

const dungeonSchema = new mongoose.Schema({
  // Basic Information
  dungeonId: {
    type: String,
    required: true,
    unique: true
  },
  
  name: {
    type: String,
    required: true,
    trim: true
  },
  
  description: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  
  // Dungeon Configuration
  difficulty: {
    type: String,
    enum: ['easy', 'normal', 'hard', 'nightmare'],
    required: true
  },
  
  level: {
    min: { type: Number, required: true, min: 1 },
    max: { type: Number, required: true, min: 1 }
  },
  
  floors: {
    type: Number,
    required: true,
    min: 1,
    max: 100
  },
  
  // Entry Requirements
  requirements: {
    minLevel: { type: Number, default: 1 },
    maxLevel: { type: Number, default: 100 },
    requiredItems: [{
      itemId: { type: String, required: true },
      quantity: { type: Number, required: true, min: 1 }
    }],
    entryFee: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      enum: ['GAME_TOKEN', 'ETH', 'USDC'],
      default: 'GAME_TOKEN'
    },
    cooldown: {
      type: Number,
      default: 0 // in hours
    }
  },
  
  // Dungeon Structure
  structure: {
    floors: [{
      floorNumber: { type: Number, required: true },
      name: { type: String, required: true },
      description: { type: String, default: '' },
      enemies: [{
        enemyId: { type: String, required: true },
        level: { type: Number, required: true },
        quantity: { type: Number, default: 1 },
        spawnRate: { type: Number, default: 1.0 } // 0-1
      }],
      boss: {
        enemyId: { type: String, default: null },
        level: { type: Number, default: null },
        isRequired: { type: Boolean, default: false }
      },
      rewards: {
        experience: { type: Number, default: 0 },
        coins: { type: Number, default: 0 },
        items: [{
          itemId: { type: String, required: true },
          quantity: { type: Number, default: 1 },
          dropRate: { type: Number, default: 0.1 } // 0-1
        }],
        nfts: [{
          nftId: { type: String, required: true },
          dropRate: { type: Number, default: 0.01 } // 0-1
        }]
      },
      timeLimit: { type: Number, default: 1800 }, // 30 minutes in seconds
      maxPlayers: { type: Number, default: 4 }
    }]
  },
  
  // Rewards
  rewards: {
    completion: {
      experience: { type: Number, default: 0 },
      coins: { type: Number, default: 0 },
      items: [{
        itemId: { type: String, required: true },
        quantity: { type: Number, default: 1 },
        guaranteed: { type: Boolean, default: false }
      }],
      nfts: [{
        nftId: { type: String, required: true },
        dropRate: { type: Number, default: 0.1 }
      }]
    },
    firstClear: {
      experience: { type: Number, default: 0 },
      coins: { type: Number, default: 0 },
      items: [{
        itemId: { type: String, required: true },
        quantity: { type: Number, default: 1 }
      }],
      nfts: [{
        nftId: { type: String, required: true }
      }]
    },
    achievements: [{
      achievementId: { type: String, required: true },
      condition: { type: String, required: true }, // 'complete', 'first_clear', 'speed_run'
      value: { type: Number, default: 1 }
    }]
  },
  
  // Statistics
  stats: {
    totalAttempts: { type: Number, default: 0 },
    totalCompletions: { type: Number, default: 0 },
    averageCompletionTime: { type: Number, default: 0 },
    fastestCompletion: { type: Number, default: null },
    successRate: { type: Number, default: 0 }
  },
  
  // Status and Availability
  status: {
    type: String,
    enum: ['active', 'inactive', 'maintenance', 'event'],
    default: 'active'
  },
  
  isEvent: {
    type: Boolean,
    default: false
  },
  
  eventStartDate: {
    type: Date,
    default: null
  },
  
  eventEndDate: {
    type: Date,
    default: null
  },
  
  // Blockchain Integration
  blockchain: {
    isOnChain: { type: Boolean, default: false },
    contractAddress: { type: String, default: null },
    tokenId: { type: String, default: null }
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for better performance
dungeonSchema.index({ dungeonId: 1 });
dungeonSchema.index({ difficulty: 1 });
dungeonSchema.index({ 'level.min': 1, 'level.max': 1 });
dungeonSchema.index({ status: 1 });
dungeonSchema.index({ isEvent: 1 });
dungeonSchema.index({ createdAt: -1 });

// Pre-save middleware to update timestamps
dungeonSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Method to check if player can enter dungeon
dungeonSchema.methods.canPlayerEnter = function(playerLevel, playerItems = []) {
  // Check level requirements
  if (playerLevel < this.requirements.minLevel || playerLevel > this.requirements.maxLevel) {
    return { canEnter: false, reason: 'Level requirement not met' };
  }
  
  // Check item requirements
  for (const requiredItem of this.requirements.requiredItems) {
    const playerItem = playerItems.find(item => item.itemId === requiredItem.itemId);
    if (!playerItem || playerItem.quantity < requiredItem.quantity) {
      return { canEnter: false, reason: `Required item not found: ${requiredItem.itemId}` };
    }
  }
  
  // Check if dungeon is active
  if (this.status !== 'active') {
    return { canEnter: false, reason: 'Dungeon is not available' };
  }
  
  // Check event availability
  if (this.isEvent) {
    const now = new Date();
    if (this.eventStartDate && now < this.eventStartDate) {
      return { canEnter: false, reason: 'Event has not started yet' };
    }
    if (this.eventEndDate && now > this.eventEndDate) {
      return { canEnter: false, reason: 'Event has ended' };
    }
  }
  
  return { canEnter: true };
};

// Method to calculate entry cost
dungeonSchema.methods.getEntryCost = function() {
  return {
    amount: this.requirements.entryFee,
    currency: this.requirements.currency
  };
};

// Method to get floor information
dungeonSchema.methods.getFloor = function(floorNumber) {
  return this.structure.floors.find(floor => floor.floorNumber === floorNumber);
};

// Method to get boss information
dungeonSchema.methods.getBoss = function(floorNumber) {
  const floor = this.getFloor(floorNumber);
  return floor ? floor.boss : null;
};

// Method to calculate floor rewards
dungeonSchema.methods.getFloorRewards = function(floorNumber) {
  const floor = this.getFloor(floorNumber);
  if (!floor) return null;
  
  return {
    experience: floor.rewards.experience,
    coins: floor.rewards.coins,
    items: floor.rewards.items.map(item => ({
      itemId: item.itemId,
      quantity: item.quantity,
      dropRate: item.dropRate
    })),
    nfts: floor.rewards.nfts.map(nft => ({
      nftId: nft.nftId,
      dropRate: nft.dropRate
    }))
  };
};

// Method to calculate completion rewards
dungeonSchema.methods.getCompletionRewards = function(isFirstClear = false) {
  const baseRewards = isFirstClear ? this.rewards.firstClear : this.rewards.completion;
  
  return {
    experience: baseRewards.experience,
    coins: baseRewards.coins,
    items: baseRewards.items.map(item => ({
      itemId: item.itemId,
      quantity: item.quantity,
      guaranteed: item.guaranteed || false
    })),
    nfts: baseRewards.nfts.map(nft => ({
      nftId: nft.nftId,
      dropRate: nft.dropRate
    }))
  };
};

// Method to update statistics
dungeonSchema.methods.updateStats = function(completed, completionTime) {
  this.stats.totalAttempts += 1;
  
  if (completed) {
    this.stats.totalCompletions += 1;
    
    // Update average completion time
    const totalTime = this.stats.averageCompletionTime * (this.stats.totalCompletions - 1) + completionTime;
    this.stats.averageCompletionTime = totalTime / this.stats.totalCompletions;
    
    // Update fastest completion
    if (!this.stats.fastestCompletion || completionTime < this.stats.fastestCompletion) {
      this.stats.fastestCompletion = completionTime;
    }
  }
  
  // Update success rate
  this.stats.successRate = this.stats.totalCompletions / this.stats.totalAttempts;
};

// Method to check if dungeon is available
dungeonSchema.methods.isAvailable = function() {
  if (this.status !== 'active') return false;
  
  if (this.isEvent) {
    const now = new Date();
    if (this.eventStartDate && now < this.eventStartDate) return false;
    if (this.eventEndDate && now > this.eventEndDate) return false;
  }
  
  return true;
};

// Method to get dungeon summary
dungeonSchema.methods.getSummary = function() {
  return {
    dungeonId: this.dungeonId,
    name: this.name,
    description: this.description,
    difficulty: this.difficulty,
    level: this.level,
    floors: this.floors,
    requirements: this.requirements,
    rewards: this.rewards.completion,
    stats: this.stats,
    status: this.status,
    isEvent: this.isEvent,
    isAvailable: this.isAvailable()
  };
};

module.exports = mongoose.model('Dungeon', dungeonSchema);
