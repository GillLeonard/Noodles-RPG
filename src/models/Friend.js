const mongoose = require('mongoose');

const friendSchema = new mongoose.Schema({
  // Players involved in friendship
  requester: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Player',
    required: true
  },
  
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Player',
    required: true
  },
  
  // Friendship status
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined', 'blocked'],
    default: 'pending'
  },
  
  // Friendship metadata
  metadata: {
    message: {
      type: String,
      trim: true,
      maxlength: 200
    },
    source: {
      type: String,
      enum: ['search', 'guild', 'battle', 'recommendation', 'direct'],
      default: 'direct'
    }
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  
  acceptedAt: {
    type: Date,
    default: null
  },
  
  lastInteractionAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for better performance
friendSchema.index({ requester: 1, recipient: 1 }, { unique: true });
friendSchema.index({ requester: 1, status: 1 });
friendSchema.index({ recipient: 1, status: 1 });
friendSchema.index({ status: 1 });
friendSchema.index({ createdAt: -1 });

// Pre-save middleware to ensure requester != recipient
friendSchema.pre('save', function(next) {
  if (this.requester.toString() === this.recipient.toString()) {
    return next(new Error('Cannot be friends with yourself'));
  }
  next();
});

// Method to accept friendship
friendSchema.methods.accept = function() {
  if (this.status !== 'pending') {
    throw new Error('Friendship request is not pending');
  }
  
  this.status = 'accepted';
  this.acceptedAt = new Date();
  this.lastInteractionAt = new Date();
  
  return this;
};

// Method to decline friendship
friendSchema.methods.decline = function() {
  if (this.status !== 'pending') {
    throw new Error('Friendship request is not pending');
  }
  
  this.status = 'declined';
  this.lastInteractionAt = new Date();
  
  return this;
};

// Method to block user
friendSchema.methods.block = function() {
  this.status = 'blocked';
  this.lastInteractionAt = new Date();
  
  return this;
};

// Method to unblock user
friendSchema.methods.unblock = function() {
  if (this.status !== 'blocked') {
    throw new Error('User is not blocked');
  }
  
  this.status = 'declined';
  this.lastInteractionAt = new Date();
  
  return this;
};

// Method to update last interaction
friendSchema.methods.updateLastInteraction = function() {
  this.lastInteractionAt = new Date();
  return this;
};

// Method to get friendship summary
friendSchema.methods.getSummary = function() {
  return {
    id: this._id,
    requester: this.requester,
    recipient: this.recipient,
    status: this.status,
    message: this.metadata.message,
    source: this.metadata.source,
    createdAt: this.createdAt,
    acceptedAt: this.acceptedAt,
    lastInteractionAt: this.lastInteractionAt
  };
};

// Static method to get friends list
friendSchema.statics.getFriends = function(playerId, status = 'accepted') {
  return this.find({
    $or: [
      { requester: playerId, status: status },
      { recipient: playerId, status: status }
    ]
  })
  .populate('requester', 'username profile.displayName profile.avatar')
  .populate('recipient', 'username profile.displayName profile.avatar')
  .sort({ lastInteractionAt: -1 });
};

// Static method to get pending requests
friendSchema.statics.getPendingRequests = function(playerId) {
  return this.find({
    recipient: playerId,
    status: 'pending'
  })
  .populate('requester', 'username profile.displayName profile.avatar')
  .sort({ createdAt: -1 });
};

// Static method to get sent requests
friendSchema.statics.getSentRequests = function(playerId) {
  return this.find({
    requester: playerId,
    status: 'pending'
  })
  .populate('recipient', 'username profile.displayName profile.avatar')
  .sort({ createdAt: -1 });
};

// Static method to get blocked users
friendSchema.statics.getBlockedUsers = function(playerId) {
  return this.find({
    $or: [
      { requester: playerId, status: 'blocked' },
      { recipient: playerId, status: 'blocked' }
    ]
  })
  .populate('requester', 'username profile.displayName profile.avatar')
  .populate('recipient', 'username profile.displayName profile.avatar')
  .sort({ lastInteractionAt: -1 });
};

// Static method to check if users are friends
friendSchema.statics.areFriends = function(playerId1, playerId2) {
  return this.findOne({
    $or: [
      { requester: playerId1, recipient: playerId2, status: 'accepted' },
      { requester: playerId2, recipient: playerId1, status: 'accepted' }
    ]
  });
};

// Static method to check if user is blocked
friendSchema.statics.isBlocked = function(playerId1, playerId2) {
  return this.findOne({
    $or: [
      { requester: playerId1, recipient: playerId2, status: 'blocked' },
      { requester: playerId2, recipient: playerId1, status: 'blocked' }
    ]
  });
};

// Static method to get friendship between two users
friendSchema.statics.getFriendship = function(playerId1, playerId2) {
  return this.findOne({
    $or: [
      { requester: playerId1, recipient: playerId2 },
      { requester: playerId2, recipient: playerId1 }
    ]
  });
};

// Static method to get friend recommendations
friendSchema.statics.getRecommendations = function(playerId, limit = 10) {
  // This would typically use more sophisticated algorithms
  // For now, return random players who are not already friends
  return this.aggregate([
    {
      $match: {
        $or: [
          { requester: playerId },
          { recipient: playerId }
        ]
      }
    },
    {
      $group: {
        _id: null,
        friends: {
          $push: {
            $cond: [
              { $eq: ['$requester', playerId] },
              '$recipient',
              '$requester'
            ]
          }
        }
      }
    },
    {
      $lookup: {
        from: 'players',
        localField: 'friends',
        foreignField: '_id',
        as: 'friendData'
      }
    }
  ]);
};

module.exports = mongoose.model('Friend', friendSchema);
