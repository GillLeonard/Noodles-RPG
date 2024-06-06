const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  // Basic Item Information
  itemId: {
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
  
  // Item Classification
  itemType: {
    type: String,
    enum: ['equipment', 'consumable', 'material', 'special'],
    required: true
  },
  
  category: {
    type: String,
    required: true
  },
  
  subcategory: {
    type: String,
    default: null
  },
  
  rarity: {
    type: String,
    enum: ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'],
    default: 'common'
  },
  
  // Visual Information
  icon: {
    type: String,
    required: true
  },
  
  image: {
    type: String,
    default: null
  },
  
  // Item Properties
  properties: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },
  
  // Equipment Specific Properties
  equipment: {
    slot: {
      type: String,
      enum: ['helmet', 'armor', 'weapon', 'shield', 'boots', 'accessory'],
      default: null
    },
    level: {
      type: Number,
      default: 1,
      min: 1,
      max: 100
    },
    classRestriction: [{
      type: String,
      enum: ['warrior', 'mage', 'archer', 'assassin', 'paladin', 'priest']
    }],
    attributes: {
      strength: { type: Number, default: 0 },
      agility: { type: Number, default: 0 },
      intelligence: { type: Number, default: 0 },
      vitality: { type: Number, default: 0 },
      luck: { type: Number, default: 0 }
    },
    combatStats: {
      attack: { type: Number, default: 0 },
      defense: { type: Number, default: 0 },
      speed: { type: Number, default: 0 },
      health: { type: Number, default: 0 },
      mana: { type: Number, default: 0 },
      criticalChance: { type: Number, default: 0 },
      criticalDamage: { type: Number, default: 0 }
    },
    durability: {
      maximum: { type: Number, default: 100 },
      repairCost: { type: Number, default: 10 }
    }
  },
  
  // Consumable Specific Properties
  consumable: {
    effect: {
      type: String,
      enum: ['heal', 'mana', 'buff', 'debuff', 'special'],
      default: 'heal'
    },
    value: { type: Number, default: 0 },
    duration: { type: Number, default: 0 }, // in seconds
    cooldown: { type: Number, default: 0 }, // in seconds
    stackable: { type: Boolean, default: true },
    maxStack: { type: Number, default: 99 }
  },
  
  // Material Specific Properties
  material: {
    craftingUse: {
      type: String,
      enum: ['equipment', 'consumable', 'enhancement', 'special'],
      default: 'equipment'
    },
    rarity: { type: String, default: 'common' },
    dropRate: { type: Number, default: 0.1 }, // 0-1
    sources: [{
      type: String,
      enum: ['monster', 'chest', 'quest', 'crafting', 'shop']
    }]
  },
  
  // Crafting Information
  crafting: {
    craftable: { type: Boolean, default: false },
    craftingLevel: { type: Number, default: 1, min: 1, max: 10 },
    materials: [{
      itemId: { type: String, required: true },
      quantity: { type: Number, required: true, min: 1 }
    }],
    craftingTime: { type: Number, default: 0 }, // in seconds
    craftingCost: { type: Number, default: 0 },
    resultQuantity: { type: Number, default: 1 }
  },
  
  // Enhancement Information
  enhancement: {
    enhanceable: { type: Boolean, default: false },
    maxEnhancementLevel: { type: Number, default: 10 },
    enhancementMaterials: [{
      itemId: { type: String, required: true },
      quantity: { type: Number, required: true, min: 1 }
    }],
    enhancementCost: { type: Number, default: 0 },
    successRate: { type: Number, default: 1.0 }, // 0-1
    failurePenalty: { type: String, enum: ['none', 'durability', 'level', 'destroy'], default: 'durability' }
  },
  
  // Trading and Economy
  economy: {
    basePrice: { type: Number, default: 0 },
    currency: { 
      type: String, 
      enum: ['GAME_TOKEN', 'ETH', 'USDC', 'USDT'],
      default: 'GAME_TOKEN'
    },
    tradeable: { type: Boolean, default: true },
    sellable: { type: Boolean, default: true },
    droppable: { type: Boolean, default: true }
  },
  
  // Drop Information
  drop: {
    dropRate: { type: Number, default: 0.01 }, // 0-1
    minLevel: { type: Number, default: 1 },
    maxLevel: { type: Number, default: 100 },
    sources: [{
      type: String,
      enum: ['monster', 'boss', 'dungeon', 'quest', 'chest', 'event']
    }],
    zones: [String],
    conditions: [{
      type: String,
      enum: ['first_kill', 'rare_drop', 'event_only', 'guild_quest']
    }]
  },
  
  // Status and Flags
  status: {
    type: String,
    enum: ['active', 'inactive', 'deprecated'],
    default: 'active'
  },
  
  isNFT: {
    type: Boolean,
    default: false
  },
  
  nftContract: {
    type: String,
    default: null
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
itemSchema.index({ itemId: 1 });
itemSchema.index({ itemType: 1, category: 1 });
itemSchema.index({ rarity: 1 });
itemSchema.index({ 'equipment.slot': 1 });
itemSchema.index({ 'crafting.craftable': 1 });
itemSchema.index({ status: 1 });

// Pre-save middleware to update timestamps
itemSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Virtual for total attribute value
itemSchema.virtual('totalAttributes').get(function() {
  if (this.itemType !== 'equipment') return 0;
  
  const attrs = this.equipment.attributes;
  return attrs.strength + attrs.agility + attrs.intelligence + attrs.vitality + attrs.luck;
});

// Method to check if item can be equipped by character class
itemSchema.methods.canBeEquippedBy = function(characterClass) {
  if (this.itemType !== 'equipment') return false;
  
  const restrictions = this.equipment.classRestriction;
  return restrictions.length === 0 || restrictions.includes(characterClass);
};

// Method to check if item can be used at character level
itemSchema.methods.canBeUsedAtLevel = function(characterLevel) {
  if (this.itemType === 'equipment') {
    return characterLevel >= this.equipment.level;
  }
  
  if (this.itemType === 'consumable') {
    return true; // Consumables can be used at any level
  }
  
  return characterLevel >= this.drop.minLevel && characterLevel <= this.drop.maxLevel;
};

// Method to calculate enhancement cost
itemSchema.methods.getEnhancementCost = function(currentLevel) {
  if (!this.enhancement.enhanceable) return 0;
  
  const baseCost = this.enhancement.enhancementCost;
  const levelMultiplier = Math.pow(1.5, currentLevel);
  
  return Math.floor(baseCost * levelMultiplier);
};

// Method to calculate crafting cost
itemSchema.methods.getCraftingCost = function() {
  if (!this.crafting.craftable) return 0;
  
  return this.crafting.craftingCost;
};

// Method to get drop chance for specific conditions
itemSchema.methods.getDropChance = function(conditions = {}) {
  let baseRate = this.drop.dropRate;
  
  // Apply condition modifiers
  if (conditions.firstKill && this.drop.conditions.includes('first_kill')) {
    baseRate *= 2;
  }
  
  if (conditions.eventOnly && this.drop.conditions.includes('event_only')) {
    baseRate *= 1.5;
  }
  
  if (conditions.guildQuest && this.drop.conditions.includes('guild_quest')) {
    baseRate *= 1.2;
  }
  
  return Math.min(1, baseRate);
};

// Method to check if item is available in zone
itemSchema.methods.isAvailableInZone = function(zone) {
  return this.drop.zones.length === 0 || this.drop.zones.includes(zone);
};

// Method to get item value based on rarity and type
itemSchema.methods.getValue = function() {
  const baseValue = this.economy.basePrice;
  const rarityMultiplier = this.getRarityMultiplier();
  
  return Math.floor(baseValue * rarityMultiplier);
};

// Method to get rarity multiplier
itemSchema.methods.getRarityMultiplier = function() {
  const multipliers = {
    common: 1,
    uncommon: 2,
    rare: 5,
    epic: 10,
    legendary: 25,
    mythic: 100
  };
  
  return multipliers[this.rarity] || 1;
};

// Method to check if item can be crafted
itemSchema.methods.canBeCrafted = function() {
  return this.crafting.craftable && this.status === 'active';
};

// Method to check if item can be enhanced
itemSchema.methods.canBeEnhanced = function() {
  return this.enhancement.enhanceable && this.itemType === 'equipment' && this.status === 'active';
};

module.exports = mongoose.model('Item', itemSchema);
