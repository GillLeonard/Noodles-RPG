const mongoose = require('mongoose');

const nftSchema = new mongoose.Schema({
  // Basic NFT Information
  tokenId: {
    type: String,
    required: true,
    unique: true
  },
  
  contractAddress: {
    type: String,
    required: true,
    validate: {
      validator: function(v) {
        return /^0x[a-fA-F0-9]{40}$/.test(v);
      },
      message: 'Invalid contract address format'
    }
  },
  
  // NFT Metadata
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
  
  image: {
    type: String,
    required: true
  },
  
  animationUrl: {
    type: String,
    default: null
  },
  
  // NFT Properties
  properties: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },
  
  // Item Type and Category
  itemType: {
    type: String,
    enum: ['equipment', 'consumable', 'material', 'land', 'pet', 'accessory', 'special'],
    required: true
  },
  
  category: {
    type: String,
    required: true
  },
  
  rarity: {
    type: String,
    enum: ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'],
    default: 'common'
  },
  
  // Game Stats (for equipment)
  gameStats: {
    level: {
      type: Number,
      default: 1,
      min: 1,
      max: 100
    },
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
      current: { type: Number, default: 100 },
      maximum: { type: Number, default: 100 }
    }
  },
  
  // Equipment Specific
  equipmentSlot: {
    type: String,
    enum: ['helmet', 'armor', 'weapon', 'shield', 'boots', 'accessory'],
    default: null
  },
  
  // Crafting and Enhancement
  crafting: {
    materials: [{
      itemId: { type: String, required: true },
      quantity: { type: Number, required: true, min: 1 }
    }],
    craftingLevel: { type: Number, default: 1, min: 1, max: 10 },
    enhancementLevel: { type: Number, default: 0, min: 0, max: 10 },
    enhancementMaterials: [{
      itemId: { type: String, required: true },
      quantity: { type: Number, required: true, min: 1 }
    }]
  },
  
  // Ownership and Trading
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Player',
    required: true
  },
  
  previousOwners: [{
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
    acquiredAt: { type: Date, default: Date.now },
    transactionHash: { type: String, default: null }
  }],
  
  // Market Information
  market: {
    isListed: { type: Boolean, default: false },
    price: { type: Number, default: 0 },
    currency: { 
      type: String, 
      enum: ['ETH', 'USDC', 'USDT', 'GAME_TOKEN'],
      default: 'ETH'
    },
    listingDate: { type: Date, default: null },
    expirationDate: { type: Date, default: null }
  },
  
  // Blockchain Information
  blockchain: {
    network: {
      type: String,
      enum: ['ethereum', 'polygon', 'bsc', 'arbitrum'],
      default: 'ethereum'
    },
    transactionHash: { type: String, required: true },
    blockNumber: { type: Number, required: true },
    gasUsed: { type: Number, default: 0 },
    isMinted: { type: Boolean, default: true },
    isBurned: { type: Boolean, default: false }
  },
  
  // IPFS Storage
  ipfs: {
    metadataHash: { type: String, default: null },
    imageHash: { type: String, default: null },
    animationHash: { type: String, default: null }
  },
  
  // Status and Flags
  status: {
    type: String,
    enum: ['active', 'inactive', 'locked', 'burned'],
    default: 'active'
  },
  
  isTransferable: {
    type: Boolean,
    default: true
  },
  
  isTradeable: {
    type: Boolean,
    default: true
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
  
  lastTransferredAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for better performance
nftSchema.index({ tokenId: 1, contractAddress: 1 });
nftSchema.index({ owner: 1 });
nftSchema.index({ itemType: 1, category: 1 });
nftSchema.index({ rarity: 1 });
nftSchema.index({ 'market.isListed': 1 });
nftSchema.index({ status: 1 });
nftSchema.index({ createdAt: -1 });

// Pre-save middleware to update timestamps
nftSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Virtual for total stats calculation
nftSchema.virtual('totalStats').get(function() {
  const attrs = this.gameStats.attributes;
  return attrs.strength + attrs.agility + attrs.intelligence + attrs.vitality + attrs.luck;
});

// Method to calculate market value
nftSchema.methods.calculateMarketValue = function() {
  const baseValue = this.getBaseValue();
  const rarityMultiplier = this.getRarityMultiplier();
  const levelMultiplier = 1 + (this.gameStats.level - 1) * 0.1;
  const enhancementMultiplier = 1 + this.crafting.enhancementLevel * 0.2;
  
  return Math.floor(baseValue * rarityMultiplier * levelMultiplier * enhancementMultiplier);
};

// Method to get base value based on item type
nftSchema.methods.getBaseValue = function() {
  const baseValues = {
    equipment: 100,
    consumable: 10,
    material: 5,
    land: 1000,
    pet: 500,
    accessory: 50,
    special: 200
  };
  
  return baseValues[this.itemType] || 10;
};

// Method to get rarity multiplier
nftSchema.methods.getRarityMultiplier = function() {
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

// Method to check if NFT can be enhanced
nftSchema.methods.canBeEnhanced = function() {
  return this.itemType === 'equipment' && 
         this.crafting.enhancementLevel < 10 && 
         this.status === 'active';
};

// Method to enhance NFT
nftSchema.methods.enhance = function(materials) {
  if (!this.canBeEnhanced()) {
    throw new Error('NFT cannot be enhanced');
  }
  
  // Validate materials
  const requiredMaterials = this.crafting.enhancementMaterials;
  for (const required of requiredMaterials) {
    const provided = materials.find(m => m.itemId === required.itemId);
    if (!provided || provided.quantity < required.quantity) {
      throw new Error(`Insufficient materials for enhancement`);
    }
  }
  
  // Enhance the NFT
  this.crafting.enhancementLevel += 1;
  
  // Increase stats based on enhancement level
  const statIncrease = this.crafting.enhancementLevel * 2;
  Object.keys(this.gameStats.attributes).forEach(attr => {
    this.gameStats.attributes[attr] += statIncrease;
  });
  
  Object.keys(this.gameStats.combatStats).forEach(stat => {
    this.gameStats.combatStats[stat] += statIncrease;
  });
  
  return this;
};

// Method to repair durability
nftSchema.methods.repair = function(repairAmount = 100) {
  if (this.itemType !== 'equipment') {
    throw new Error('Only equipment can be repaired');
  }
  
  this.gameStats.durability.current = Math.min(
    this.gameStats.durability.maximum,
    this.gameStats.durability.current + repairAmount
  );
  
  return this;
};

// Method to transfer ownership
nftSchema.methods.transferOwnership = function(newOwnerId, transactionHash = null) {
  if (!this.isTransferable) {
    throw new Error('NFT is not transferable');
  }
  
  // Add current owner to previous owners
  this.previousOwners.push({
    owner: this.owner,
    acquiredAt: this.lastTransferredAt,
    transactionHash: transactionHash
  });
  
  // Update ownership
  this.owner = newOwnerId;
  this.lastTransferredAt = new Date();
  
  // Remove from market if listed
  if (this.market.isListed) {
    this.market.isListed = false;
    this.market.price = 0;
    this.market.listingDate = null;
    this.market.expirationDate = null;
  }
  
  return this;
};

// Method to list on market
nftSchema.methods.listOnMarket = function(price, currency = 'ETH', duration = 7) {
  if (!this.isTradeable) {
    throw new Error('NFT is not tradeable');
  }
  
  if (this.status !== 'active') {
    throw new Error('Only active NFTs can be listed');
  }
  
  this.market.isListed = true;
  this.market.price = price;
  this.market.currency = currency;
  this.market.listingDate = new Date();
  this.market.expirationDate = new Date(Date.now() + duration * 24 * 60 * 60 * 1000);
  
  return this;
};

// Method to remove from market
nftSchema.methods.removeFromMarket = function() {
  this.market.isListed = false;
  this.market.price = 0;
  this.market.listingDate = null;
  this.market.expirationDate = null;
  
  return this;
};

// Method to burn NFT
nftSchema.methods.burn = function() {
  this.status = 'burned';
  this.isTransferable = false;
  this.isTradeable = false;
  this.blockchain.isBurned = true;
  
  return this;
};

module.exports = mongoose.model('NFT', nftSchema);
