const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  // Transaction Information
  transactionId: {
    type: String,
    required: true,
    unique: true
  },
  
  type: {
    type: String,
    enum: ['transfer', 'mint', 'burn', 'stake', 'unstake', 'reward', 'fee', 'purchase', 'sale', 'swap'],
    required: true
  },
  
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'failed', 'cancelled'],
    default: 'pending'
  },
  
  // Participants
  from: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Player',
    default: null
  },
  
  to: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Player',
    default: null
  },
  
  // Token Information
  token: {
    tokenId: { type: String, required: true },
    symbol: { type: String, required: true },
    type: { type: String, required: true }
  },
  
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  
  // Transaction Details
  details: {
    description: { type: String, default: '' },
    metadata: { type: Map, of: mongoose.Schema.Types.Mixed },
    tags: [String],
    category: { type: String, default: 'general' }
  },
  
  // Fees
  fees: {
    network: { type: Number, default: 0 },
    platform: { type: Number, default: 0 },
    total: { type: Number, default: 0 }
  },
  
  // Blockchain Information
  blockchain: {
    network: {
      type: String,
      enum: ['ethereum', 'polygon', 'bsc', 'arbitrum'],
      required: true
    },
    transactionHash: { type: String, default: null },
    blockNumber: { type: Number, default: null },
    gasUsed: { type: Number, default: 0 },
    gasPrice: { type: Number, default: 0 },
    isOnChain: { type: Boolean, default: false }
  },
  
  // Related Entities
  related: {
    battleId: { type: String, default: null },
    nftId: { type: mongoose.Schema.Types.ObjectId, ref: 'NFT', default: null },
    itemId: { type: String, default: null },
    dungeonId: { type: String, default: null },
    guildId: { type: mongoose.Schema.Types.ObjectId, ref: 'Guild', default: null }
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  
  confirmedAt: {
    type: Date,
    default: null
  },
  
  expiresAt: {
    type: Date,
    default: null
  }
});

// Indexes for better performance
transactionSchema.index({ transactionId: 1 });
transactionSchema.index({ type: 1 });
transactionSchema.index({ status: 1 });
transactionSchema.index({ from: 1 });
transactionSchema.index({ to: 1 });
transactionSchema.index({ 'token.tokenId': 1 });
transactionSchema.index({ 'blockchain.transactionHash': 1 });
transactionSchema.index({ createdAt: -1 });

// Pre-save middleware to generate transaction ID
transactionSchema.pre('save', function(next) {
  if (!this.transactionId) {
    this.transactionId = this.generateTransactionId();
  }
  next();
});

// Method to generate unique transaction ID
transactionSchema.methods.generateTransactionId = function() {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substr(2, 5);
  return `tx_${timestamp}_${random}`;
};

// Method to confirm transaction
transactionSchema.methods.confirm = function(blockchainData = {}) {
  this.status = 'confirmed';
  this.confirmedAt = new Date();
  
  if (blockchainData.transactionHash) {
    this.blockchain.transactionHash = blockchainData.transactionHash;
  }
  if (blockchainData.blockNumber) {
    this.blockchain.blockNumber = blockchainData.blockNumber;
  }
  if (blockchainData.gasUsed) {
    this.blockchain.gasUsed = blockchainData.gasUsed;
  }
  if (blockchainData.gasPrice) {
    this.blockchain.gasPrice = blockchainData.gasPrice;
  }
  
  this.blockchain.isOnChain = true;
};

// Method to fail transaction
transactionSchema.methods.fail = function(reason = '') {
  this.status = 'failed';
  this.details.metadata.set('failureReason', reason);
};

// Method to cancel transaction
transactionSchema.methods.cancel = function(reason = '') {
  this.status = 'cancelled';
  this.details.metadata.set('cancellationReason', reason);
};

// Method to check if transaction is expired
transactionSchema.methods.isExpired = function() {
  if (!this.expiresAt) return false;
  return new Date() > this.expiresAt;
};

// Method to get transaction summary
transactionSchema.methods.getSummary = function() {
  return {
    transactionId: this.transactionId,
    type: this.type,
    status: this.status,
    from: this.from,
    to: this.to,
    token: this.token,
    amount: this.amount,
    fees: this.fees,
    blockchain: this.blockchain,
    related: this.related,
    createdAt: this.createdAt,
    confirmedAt: this.confirmedAt,
    expiresAt: this.expiresAt
  };
};

// Method to get transaction details
transactionSchema.methods.getDetails = function() {
  return {
    transactionId: this.transactionId,
    type: this.type,
    status: this.status,
    from: this.from,
    to: this.to,
    token: this.token,
    amount: this.amount,
    details: this.details,
    fees: this.fees,
    blockchain: this.blockchain,
    related: this.related,
    createdAt: this.createdAt,
    confirmedAt: this.confirmedAt,
    expiresAt: this.expiresAt
  };
};

// Static method to get transaction statistics
transactionSchema.statics.getStats = function(filter = {}) {
  return this.aggregate([
    { $match: filter },
    {
      $group: {
        _id: null,
        totalTransactions: { $sum: 1 },
        totalVolume: { $sum: '$amount' },
        totalFees: { $sum: '$fees.total' },
        byType: {
          $push: {
            type: '$type',
            amount: '$amount'
          }
        },
        byStatus: {
          $push: {
            status: '$status',
            count: 1
          }
        }
      }
    }
  ]);
};

// Static method to get user transaction history
transactionSchema.statics.getUserHistory = function(userId, options = {}) {
  const { page = 1, limit = 20, type, status, tokenId } = options;
  
  const filter = {
    $or: [
      { from: userId },
      { to: userId }
    ]
  };
  
  if (type) filter.type = type;
  if (status) filter.status = status;
  if (tokenId) filter['token.tokenId'] = tokenId;
  
  return this.find(filter)
    .populate('from', 'username')
    .populate('to', 'username')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);
};

module.exports = mongoose.model('Transaction', transactionSchema);
