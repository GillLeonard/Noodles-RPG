const mongoose = require('mongoose');

const tokenSchema = new mongoose.Schema({
  // Token Information
  tokenId: {
    type: String,
    required: true,
    unique: true
  },
  
  name: {
    type: String,
    required: true,
    trim: true
  },
  
  symbol: {
    type: String,
    required: true,
    trim: true,
    uppercase: true
  },
  
  type: {
    type: String,
    enum: ['utility', 'governance', 'reward', 'staking'],
    required: true
  },
  
  // Token Economics
  totalSupply: {
    type: Number,
    required: true,
    min: 0
  },
  
  circulatingSupply: {
    type: Number,
    required: true,
    min: 0
  },
  
  decimals: {
    type: Number,
    default: 18,
    min: 0,
    max: 18
  },
  
  // Blockchain Information
  blockchain: {
    network: {
      type: String,
      enum: ['ethereum', 'polygon', 'bsc', 'arbitrum'],
      required: true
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
    tokenStandard: {
      type: String,
      enum: ['ERC20', 'ERC721', 'ERC1155'],
      default: 'ERC20'
    },
    isMinted: {
      type: Boolean,
      default: false
    }
  },
  
  // Token Distribution
  distribution: {
    team: { type: Number, default: 0 },
    investors: { type: Number, default: 0 },
    community: { type: Number, default: 0 },
    treasury: { type: Number, default: 0 },
    rewards: { type: Number, default: 0 },
    liquidity: { type: Number, default: 0 }
  },
  
  // Utility Functions
  utility: {
    canBeUsedFor: [{
      type: String,
      enum: ['equipment_upgrade', 'character_enhancement', 'marketplace_fees', 'governance_voting', 'staking', 'burning']
    }],
    burnRate: { type: Number, default: 0 }, // Percentage of tokens burned per transaction
    transactionFee: { type: Number, default: 0 }, // Fee in tokens
    minimumBalance: { type: Number, default: 0 }
  },
  
  // Staking Information
  staking: {
    isStakeable: { type: Boolean, default: false },
    minStakeAmount: { type: Number, default: 0 },
    maxStakeAmount: { type: Number, default: null },
    stakingPeriod: { type: Number, default: 0 }, // in days
    apy: { type: Number, default: 0 }, // Annual percentage yield
    lockPeriod: { type: Number, default: 0 }, // in days
    earlyUnstakePenalty: { type: Number, default: 0 } // Percentage penalty
  },
  
  // Governance Information
  governance: {
    isGovernanceToken: { type: Boolean, default: false },
    votingPower: { type: Number, default: 1 }, // Voting power per token
    proposalThreshold: { type: Number, default: 0 }, // Minimum tokens needed to create proposal
    quorum: { type: Number, default: 0 }, // Percentage of tokens needed for quorum
    votingPeriod: { type: Number, default: 7 }, // in days
    executionDelay: { type: Number, default: 1 } // in days
  },
  
  // Price and Market Data
  market: {
    currentPrice: { type: Number, default: 0 },
    priceChange24h: { type: Number, default: 0 },
    marketCap: { type: Number, default: 0 },
    volume24h: { type: Number, default: 0 },
    lastUpdated: { type: Date, default: Date.now }
  },
  
  // Status and Flags
  status: {
    type: String,
    enum: ['active', 'inactive', 'paused', 'deprecated'],
    default: 'active'
  },
  
  isTransferable: {
    type: Boolean,
    default: true
  },
  
  isMintable: {
    type: Boolean,
    default: false
  },
  
  isBurnable: {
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
  }
});

// Indexes for better performance
tokenSchema.index({ tokenId: 1 });
tokenSchema.index({ symbol: 1 });
tokenSchema.index({ type: 1 });
tokenSchema.index({ 'blockchain.contractAddress': 1 });
tokenSchema.index({ status: 1 });

// Pre-save middleware to update timestamps
tokenSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Method to calculate market cap
tokenSchema.methods.calculateMarketCap = function() {
  return this.circulatingSupply * this.market.currentPrice;
};

// Method to check if token can be used for specific purpose
tokenSchema.methods.canBeUsedFor = function(purpose) {
  return this.utility.canBeUsedFor.includes(purpose);
};

// Method to check if token is stakeable
tokenSchema.methods.isStakeable = function() {
  return this.staking.isStakeable && this.status === 'active';
};

// Method to check if token is governance token
tokenSchema.methods.isGovernanceToken = function() {
  return this.governance.isGovernanceToken && this.status === 'active';
};

// Method to get staking rewards
tokenSchema.methods.getStakingRewards = function(amount, days) {
  if (!this.isStakeable()) return 0;
  
  const annualReward = amount * (this.staking.apy / 100);
  const dailyReward = annualReward / 365;
  return dailyReward * days;
};

// Method to check if user can create proposal
tokenSchema.methods.canCreateProposal = function(userBalance) {
  if (!this.isGovernanceToken()) return false;
  return userBalance >= this.governance.proposalThreshold;
};

// Method to calculate voting power
tokenSchema.methods.calculateVotingPower = function(balance) {
  if (!this.isGovernanceToken()) return 0;
  return balance * this.governance.votingPower;
};

// Method to update market data
tokenSchema.methods.updateMarketData = function(priceData) {
  this.market.currentPrice = priceData.price || this.market.currentPrice;
  this.market.priceChange24h = priceData.priceChange24h || this.market.priceChange24h;
  this.market.volume24h = priceData.volume24h || this.market.volume24h;
  this.market.lastUpdated = new Date();
  this.market.marketCap = this.calculateMarketCap();
};

// Method to mint tokens
tokenSchema.methods.mint = function(amount, to) {
  if (!this.isMintable) {
    throw new Error('Token is not mintable');
  }
  
  if (this.circulatingSupply + amount > this.totalSupply) {
    throw new Error('Minting would exceed total supply');
  }
  
  this.circulatingSupply += amount;
  return this;
};

// Method to burn tokens
tokenSchema.methods.burn = function(amount) {
  if (!this.isBurnable) {
    throw new Error('Token is not burnable');
  }
  
  if (this.circulatingSupply < amount) {
    throw new Error('Insufficient circulating supply to burn');
  }
  
  this.circulatingSupply -= amount;
  return this;
};

// Method to get token summary
tokenSchema.methods.getSummary = function() {
  return {
    tokenId: this.tokenId,
    name: this.name,
    symbol: this.symbol,
    type: this.type,
    totalSupply: this.totalSupply,
    circulatingSupply: this.circulatingSupply,
    decimals: this.decimals,
    blockchain: this.blockchain,
    utility: this.utility,
    staking: this.staking,
    governance: this.governance,
    market: this.market,
    status: this.status,
    isTransferable: this.isTransferable,
    isMintable: this.isMintable,
    isBurnable: this.isBurnable,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt
  };
};

module.exports = mongoose.model('Token', tokenSchema);
