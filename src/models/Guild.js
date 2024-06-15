const mongoose = require('mongoose');

const guildSchema = new mongoose.Schema({
  // Basic Information
  guildId: {
    type: String,
    required: true,
    unique: true
  },
  
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30
  },
  
  tag: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 2,
    maxlength: 6,
    uppercase: true
  },
  
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  
  // Guild Settings
  settings: {
    maxMembers: {
      type: Number,
      default: 50,
      min: 10,
      max: 200
    },
    minLevel: {
      type: Number,
      default: 1,
      min: 1,
      max: 100
    },
    isPublic: {
      type: Boolean,
      default: true
    },
    allowInvites: {
      type: Boolean,
      default: true
    },
    requireApproval: {
      type: Boolean,
      default: false
    },
    language: {
      type: String,
      default: 'en'
    },
    timezone: {
      type: String,
      default: 'UTC'
    }
  },
  
  // Guild Hierarchy
  leader: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Player',
    required: true
  },
  
  officers: [{
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      required: true
    },
    role: {
      type: String,
      enum: ['vice_leader', 'officer', 'recruiter', 'treasurer'],
      required: true
    },
    assignedAt: {
      type: Date,
      default: Date.now
    },
    permissions: [{
      type: String,
      enum: ['invite_members', 'kick_members', 'manage_roles', 'manage_treasury', 'manage_events', 'manage_wars']
    }]
  }],
  
  // Members
  members: [{
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      required: true
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    role: {
      type: String,
      enum: ['member', 'veteran', 'elite'],
      default: 'member'
    },
    contribution: {
      type: Number,
      default: 0
    },
    lastActiveAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Guild Resources
  resources: {
    treasury: {
      type: Number,
      default: 0,
      min: 0
    },
    experience: {
      type: Number,
      default: 0,
      min: 0
    },
    level: {
      type: Number,
      default: 1,
      min: 1,
      max: 100
    },
    reputation: {
      type: Number,
      default: 0
    }
  },
  
  // Guild Assets
  assets: {
    land: [{
      landId: { type: String, required: true },
      coordinates: {
        x: { type: Number, required: true },
        y: { type: Number, required: true },
        z: { type: Number, required: true }
      },
      type: { type: String, enum: ['territory', 'building', 'resource'], required: true },
      level: { type: Number, default: 1 },
      acquiredAt: { type: Date, default: Date.now }
    }],
    buildings: [{
      buildingId: { type: String, required: true },
      type: { type: String, required: true },
      level: { type: Number, default: 1 },
      location: {
        x: { type: Number, required: true },
        y: { type: Number, required: true },
        z: { type: Number, required: true }
      },
      builtAt: { type: Date, default: Date.now },
      isActive: { type: Boolean, default: true }
    }],
    nfts: [{
      nftId: { type: mongoose.Schema.Types.ObjectId, ref: 'NFT', required: true },
      tokenId: { type: String, required: true },
      acquiredAt: { type: Date, default: Date.now },
      isLocked: { type: Boolean, default: false }
    }]
  },
  
  // Guild Activities
  activities: {
    wars: [{
      warId: { type: String, required: true },
      opponentGuildId: { type: String, required: true },
      status: { type: String, enum: ['pending', 'active', 'completed', 'cancelled'], default: 'pending' },
      startDate: { type: Date, default: Date.now },
      endDate: { type: Date, default: null },
      result: { type: String, enum: ['victory', 'defeat', 'draw'], default: null }
    }],
    events: [{
      eventId: { type: String, required: true },
      name: { type: String, required: true },
      description: { type: String, default: '' },
      type: { type: String, enum: ['raid', 'pvp', 'social', 'training'], required: true },
      startDate: { type: Date, required: true },
      endDate: { type: Date, required: true },
      participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Player' }],
      rewards: [{
        type: { type: String, enum: ['experience', 'coins', 'items', 'nfts'], required: true },
        amount: { type: Number, required: true },
        itemId: { type: String, default: null }
      }]
    }],
    quests: [{
      questId: { type: String, required: true },
      title: { type: String, required: true },
      description: { type: String, required: true },
      type: { type: String, enum: ['daily', 'weekly', 'monthly', 'special'], required: true },
      requirements: [{
        type: { type: String, required: true },
        value: { type: Number, required: true },
        description: { type: String, required: true }
      }],
      rewards: [{
        type: { type: String, enum: ['experience', 'coins', 'items', 'nfts'], required: true },
        amount: { type: Number, required: true },
        itemId: { type: String, default: null }
      }],
      isActive: { type: Boolean, default: true },
      expiresAt: { type: Date, default: null }
    }]
  },
  
  // Guild Statistics
  stats: {
    totalMembers: { type: Number, default: 1 },
    activeMembers: { type: Number, default: 1 },
    warsWon: { type: Number, default: 0 },
    warsLost: { type: Number, default: 0 },
    totalExperience: { type: Number, default: 0 },
    totalContribution: { type: Number, default: 0 },
    averageLevel: { type: Number, default: 1 },
    rank: { type: Number, default: 0 }
  },
  
  // Status and Flags
  status: {
    type: String,
    enum: ['active', 'inactive', 'disbanded', 'suspended'],
    default: 'active'
  },
  
  isVerified: {
    type: Boolean,
    default: false
  },
  
  // Blockchain Information
  blockchain: {
    isOnChain: { type: Boolean, default: false },
    contractAddress: { type: String, default: null },
    tokenId: { type: String, default: null },
    transactionHash: { type: String, default: null }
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
  
  lastActivityAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for better performance
guildSchema.index({ guildId: 1 });
guildSchema.index({ name: 1 });
guildSchema.index({ tag: 1 });
guildSchema.index({ leader: 1 });
guildSchema.index({ 'members.playerId': 1 });
guildSchema.index({ status: 1 });
guildSchema.index({ 'resources.level': -1 });
guildSchema.index({ createdAt: -1 });

// Pre-save middleware to update timestamps
guildSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Method to generate unique guild ID
guildSchema.methods.generateGuildId = function() {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substr(2, 5);
  return `guild_${timestamp}_${random}`;
};

// Method to add member
guildSchema.methods.addMember = function(playerId, role = 'member') {
  // Check if guild is full
  if (this.members.length >= this.settings.maxMembers) {
    throw new Error('Guild is full');
  }
  
  // Check if player is already a member
  const existingMember = this.members.find(m => m.playerId.toString() === playerId.toString());
  if (existingMember) {
    throw new Error('Player is already a member');
  }
  
  this.members.push({
    playerId,
    role,
    joinedAt: new Date(),
    contribution: 0,
    lastActiveAt: new Date()
  });
  
  this.stats.totalMembers = this.members.length;
  this.stats.activeMembers = this.members.length;
  
  return this;
};

// Method to remove member
guildSchema.methods.removeMember = function(playerId) {
  const memberIndex = this.members.findIndex(m => m.playerId.toString() === playerId.toString());
  if (memberIndex === -1) {
    throw new Error('Member not found');
  }
  
  // Remove from officers if they are one
  this.officers = this.officers.filter(o => o.playerId.toString() !== playerId.toString());
  
  // Remove from members
  this.members.splice(memberIndex, 1);
  
  this.stats.totalMembers = this.members.length;
  this.stats.activeMembers = this.members.length;
  
  return this;
};

// Method to promote member to officer
guildSchema.methods.promoteToOfficer = function(playerId, role, permissions = []) {
  const member = this.members.find(m => m.playerId.toString() === playerId.toString());
  if (!member) {
    throw new Error('Member not found');
  }
  
  // Check if already an officer
  const existingOfficer = this.officers.find(o => o.playerId.toString() === playerId.toString());
  if (existingOfficer) {
    throw new Error('Player is already an officer');
  }
  
  this.officers.push({
    playerId,
    role,
    permissions,
    assignedAt: new Date()
  });
  
  return this;
};

// Method to demote officer
guildSchema.methods.demoteOfficer = function(playerId) {
  const officerIndex = this.officers.findIndex(o => o.playerId.toString() === playerId.toString());
  if (officerIndex === -1) {
    throw new Error('Officer not found');
  }
  
  this.officers.splice(officerIndex, 1);
  return this;
};

// Method to check if player is member
guildSchema.methods.isMember = function(playerId) {
  return this.members.some(m => m.playerId.toString() === playerId.toString());
};

// Method to check if player is officer
guildSchema.methods.isOfficer = function(playerId) {
  return this.officers.some(o => o.playerId.toString() === playerId.toString());
};

// Method to check if player is leader
guildSchema.methods.isLeader = function(playerId) {
  return this.leader.toString() === playerId.toString();
};

// Method to check permissions
guildSchema.methods.hasPermission = function(playerId, permission) {
  if (this.isLeader(playerId)) return true;
  
  const officer = this.officers.find(o => o.playerId.toString() === playerId.toString());
  return officer && officer.permissions.includes(permission);
};

// Method to add contribution
guildSchema.methods.addContribution = function(playerId, amount) {
  const member = this.members.find(m => m.playerId.toString() === playerId.toString());
  if (!member) {
    throw new Error('Member not found');
  }
  
  member.contribution += amount;
  this.stats.totalContribution += amount;
  
  return this;
};

// Method to level up guild
guildSchema.methods.levelUp = function() {
  if (this.resources.level >= 100) {
    throw new Error('Guild is already at maximum level');
  }
  
  const requiredExp = this.getRequiredExperience(this.resources.level);
  if (this.resources.experience < requiredExp) {
    throw new Error('Insufficient experience to level up');
  }
  
  this.resources.level += 1;
  this.resources.experience -= requiredExp;
  
  // Increase max members based on level
  this.settings.maxMembers = Math.min(200, 50 + (this.resources.level * 2));
  
  return this;
};

// Method to get required experience for level
guildSchema.methods.getRequiredExperience = function(level) {
  return Math.floor(1000 * Math.pow(1.2, level - 1));
};

// Method to get guild summary
guildSchema.methods.getSummary = function() {
  return {
    guildId: this.guildId,
    name: this.name,
    tag: this.tag,
    description: this.description,
    leader: this.leader,
    memberCount: this.members.length,
    maxMembers: this.settings.maxMembers,
    level: this.resources.level,
    experience: this.resources.experience,
    reputation: this.resources.reputation,
    stats: this.stats,
    status: this.status,
    isPublic: this.settings.isPublic,
    createdAt: this.createdAt,
    lastActivityAt: this.lastActivityAt
  };
};

// Method to get guild details
guildSchema.methods.getDetails = function() {
  return {
    guildId: this.guildId,
    name: this.name,
    tag: this.tag,
    description: this.description,
    settings: this.settings,
    leader: this.leader,
    officers: this.officers,
    members: this.members,
    resources: this.resources,
    assets: this.assets,
    activities: this.activities,
    stats: this.stats,
    status: this.status,
    isVerified: this.isVerified,
    blockchain: this.blockchain,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
    lastActivityAt: this.lastActivityAt
  };
};

module.exports = mongoose.model('Guild', guildSchema);
