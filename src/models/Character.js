const mongoose = require('mongoose');

const characterSchema = new mongoose.Schema({
  // Basic Information
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 20
  },
  
  // Player Information
  playerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Player',
    required: true
  },
  
  // Character Stats
  level: {
    type: Number,
    default: 1,
    min: 1,
    max: 100
  },
  
  experience: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Core Attributes
  attributes: {
    strength: {
      type: Number,
      default: 10,
      min: 1,
      max: 100
    },
    agility: {
      type: Number,
      default: 10,
      min: 1,
      max: 100
    },
    intelligence: {
      type: Number,
      default: 10,
      min: 1,
      max: 100
    },
    vitality: {
      type: Number,
      default: 10,
      min: 1,
      max: 100
    },
    luck: {
      type: Number,
      default: 10,
      min: 1,
      max: 100
    }
  },
  
  // Combat Stats
  combatStats: {
    health: {
      current: { type: Number, default: 100 },
      maximum: { type: Number, default: 100 }
    },
    mana: {
      current: { type: Number, default: 50 },
      maximum: { type: Number, default: 50 }
    },
    attack: { type: Number, default: 10 },
    defense: { type: Number, default: 5 },
    speed: { type: Number, default: 10 },
    criticalChance: { type: Number, default: 5 },
    criticalDamage: { type: Number, default: 150 }
  },
  
  // Character Class
  class: {
    type: String,
    enum: ['warrior', 'mage', 'archer', 'assassin', 'paladin', 'priest'],
    default: 'warrior'
  },
  
  // Skills and Abilities
  skills: [{
    skillId: { type: String, required: true },
    level: { type: Number, default: 1, min: 1, max: 10 },
    unlockedAt: { type: Date, default: Date.now }
  }],
  
  // Equipment (NFT References)
  equipment: {
    helmet: { type: String, default: null },
    armor: { type: String, default: null },
    weapon: { type: String, default: null },
    shield: { type: String, default: null },
    boots: { type: String, default: null },
    accessory: { type: String, default: null }
  },
  
  // Inventory
  inventory: [{
    itemId: { type: String, required: true },
    quantity: { type: Number, default: 1, min: 1 },
    nftTokenId: { type: String, default: null }
  }],
  
  // Blockchain Information
  blockchain: {
    nftTokenId: { type: String, unique: true, sparse: true },
    contractAddress: { type: String, default: null },
    transactionHash: { type: String, default: null },
    isMinted: { type: Boolean, default: false }
  },
  
  // Status and Location
  status: {
    type: String,
    enum: ['active', 'inactive', 'banned', 'deleted'],
    default: 'active'
  },
  
  location: {
    world: { type: String, default: 'starter' },
    zone: { type: String, default: 'village' },
    coordinates: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
      z: { type: Number, default: 0 }
    }
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  
  updatedAt: {
    type: Date,
    default: Date.now
  },
  
  lastLoginAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for better performance
characterSchema.index({ playerId: 1 });
characterSchema.index({ name: 1 });
characterSchema.index({ 'blockchain.nftTokenId': 1 });
characterSchema.index({ status: 1 });

// Pre-save middleware to update timestamps
characterSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Virtual for total stats calculation
characterSchema.virtual('totalStats').get(function() {
  const attrs = this.attributes;
  return attrs.strength + attrs.agility + attrs.intelligence + attrs.vitality + attrs.luck;
});

// Method to calculate level from experience
characterSchema.methods.calculateLevel = function() {
  const exp = this.experience;
  let level = 1;
  let requiredExp = 100;
  
  while (exp >= requiredExp && level < 100) {
    level++;
    requiredExp += Math.floor(requiredExp * 1.2);
  }
  
  return level;
};

// Method to add experience and level up
characterSchema.methods.addExperience = function(amount) {
  this.experience += amount;
  const newLevel = this.calculateLevel();
  
  if (newLevel > this.level) {
    this.level = newLevel;
    this.levelUp();
    return { leveledUp: true, newLevel };
  }
  
  return { leveledUp: false, currentLevel: this.level };
};

// Method to handle level up bonuses
characterSchema.methods.levelUp = function() {
  // Increase health and mana
  this.combatStats.health.maximum += 10;
  this.combatStats.health.current = this.combatStats.health.maximum;
  this.combatStats.mana.maximum += 5;
  this.combatStats.mana.current = this.combatStats.mana.maximum;
  
  // Increase base stats based on class
  const classBonuses = {
    warrior: { strength: 3, vitality: 2, agility: 1 },
    mage: { intelligence: 3, mana: 2, vitality: 1 },
    archer: { agility: 3, strength: 1, intelligence: 1 },
    assassin: { agility: 3, strength: 2, intelligence: 1 },
    paladin: { vitality: 3, strength: 2, intelligence: 1 },
    priest: { intelligence: 3, vitality: 2, agility: 1 }
  };
  
  const bonuses = classBonuses[this.class] || classBonuses.warrior;
  Object.keys(bonuses).forEach(stat => {
    if (this.attributes[stat]) {
      this.attributes[stat] += bonuses[stat];
    }
    if (this.combatStats[stat]) {
      this.combatStats[stat] += bonuses[stat];
    }
  });
};

// Method to calculate combat effectiveness
characterSchema.methods.getCombatPower = function() {
  const stats = this.combatStats;
  const attrs = this.attributes;
  
  return Math.floor(
    (stats.attack * 0.3) +
    (stats.defense * 0.2) +
    (stats.speed * 0.1) +
    (attrs.strength * 0.2) +
    (attrs.agility * 0.1) +
    (attrs.intelligence * 0.1)
  );
};

module.exports = mongoose.model('Character', characterSchema);
