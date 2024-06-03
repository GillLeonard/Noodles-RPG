const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const playerSchema = new mongoose.Schema({
  // Basic Information
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 20
  },
  
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  
  // Wallet Information
  wallet: {
    address: {
      type: String,
      required: true,
      unique: true,
      validate: {
        validator: function(v) {
          return /^0x[a-fA-F0-9]{40}$/.test(v);
        },
        message: 'Invalid Ethereum address format'
      }
    },
    network: {
      type: String,
      enum: ['ethereum', 'polygon', 'bsc', 'arbitrum'],
      default: 'ethereum'
    },
    isVerified: {
      type: Boolean,
      default: false
    }
  },
  
  // Player Profile
  profile: {
    displayName: {
      type: String,
      trim: true,
      maxlength: 30
    },
    avatar: {
      type: String,
      default: null
    },
    bio: {
      type: String,
      maxlength: 500
    },
    country: {
      type: String,
      maxlength: 2 // ISO country code
    },
    timezone: {
      type: String,
      default: 'UTC'
    }
  },
  
  // Game Statistics
  stats: {
    totalPlayTime: {
      type: Number,
      default: 0 // in minutes
    },
    charactersCreated: {
      type: Number,
      default: 0
    },
    totalBattles: {
      type: Number,
      default: 0
    },
    battlesWon: {
      type: Number,
      default: 0
    },
    totalExperience: {
      type: Number,
      default: 0
    },
    achievements: [{
      achievementId: { type: String, required: true },
      unlockedAt: { type: Date, default: Date.now },
      progress: { type: Number, default: 100 }
    }]
  },
  
  // Token Balances
  tokens: {
    utility: {
      type: Number,
      default: 1000,
      min: 0
    },
    governance: {
      type: Number,
      default: 0,
      min: 0
    },
    staked: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  
  // Social Features
  social: {
    friends: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player'
    }],
    blocked: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player'
    }],
    guildId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Guild',
      default: null
    },
    guildRole: {
      type: String,
      enum: ['member', 'officer', 'leader'],
      default: 'member'
    }
  },
  
  // Settings
  settings: {
    notifications: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      inGame: { type: Boolean, default: true }
    },
    privacy: {
      showOnline: { type: Boolean, default: true },
      showStats: { type: Boolean, default: true },
      allowFriendRequests: { type: Boolean, default: true }
    },
    gameplay: {
      autoSave: { type: Boolean, default: true },
      soundEnabled: { type: Boolean, default: true },
      musicEnabled: { type: Boolean, default: true }
    }
  },
  
  // Account Status
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'banned'],
    default: 'active'
  },
  
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  
  emailVerificationToken: {
    type: String,
    default: null
  },
  
  passwordResetToken: {
    type: String,
    default: null
  },
  
  passwordResetExpires: {
    type: Date,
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
  },
  
  lastLoginAt: {
    type: Date,
    default: Date.now
  },
  
  lastActiveAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for better performance
playerSchema.index({ username: 1 });
playerSchema.index({ email: 1 });
playerSchema.index({ 'wallet.address': 1 });
playerSchema.index({ status: 1 });
playerSchema.index({ 'social.guildId': 1 });

// Pre-save middleware to hash password
playerSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Pre-save middleware to update timestamps
playerSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Method to compare password
playerSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to get public profile
playerSchema.methods.getPublicProfile = function() {
  return {
    id: this._id,
    username: this.username,
    profile: this.profile,
    stats: {
      totalPlayTime: this.stats.totalPlayTime,
      charactersCreated: this.stats.charactersCreated,
      totalBattles: this.stats.totalBattles,
      battlesWon: this.stats.battlesWon,
      winRate: this.stats.totalBattles > 0 ? 
        (this.stats.battlesWon / this.stats.totalBattles * 100).toFixed(2) : 0
    },
    social: {
      guildId: this.social.guildId,
      guildRole: this.social.guildRole
    },
    createdAt: this.createdAt,
    lastActiveAt: this.lastActiveAt
  };
};

// Method to add achievement
playerSchema.methods.addAchievement = function(achievementId, progress = 100) {
  const existingAchievement = this.stats.achievements.find(
    ach => ach.achievementId === achievementId
  );
  
  if (existingAchievement) {
    existingAchievement.progress = Math.max(existingAchievement.progress, progress);
  } else {
    this.stats.achievements.push({
      achievementId,
      progress,
      unlockedAt: new Date()
    });
  }
};

// Method to update play time
playerSchema.methods.updatePlayTime = function(minutes) {
  this.stats.totalPlayTime += minutes;
  this.lastActiveAt = new Date();
};

// Method to check if player can create character
playerSchema.methods.canCreateCharacter = function() {
  return this.stats.charactersCreated < 5; // Max 5 characters per player
};

// Virtual for win rate
playerSchema.virtual('winRate').get(function() {
  if (this.stats.totalBattles === 0) return 0;
  return (this.stats.battlesWon / this.stats.totalBattles * 100).toFixed(2);
});

module.exports = mongoose.model('Player', playerSchema);
