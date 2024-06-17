const mongoose = require('mongoose');

// Validate MongoDB ObjectId
const validateObjectId = (paramName = 'id') => {
  return (req, res, next) => {
    const id = req.params[paramName];
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ 
        error: `Invalid ${paramName} format` 
      });
    }
    
    next();
  };
};

// Validate character creation data
const validateCharacterCreation = (req, res, next) => {
  const { name, class: characterClass } = req.body;
  const errors = [];

  // Validate name
  if (!name || typeof name !== 'string') {
    errors.push('Character name is required and must be a string');
  } else if (name.length < 3 || name.length > 20) {
    errors.push('Character name must be between 3 and 20 characters');
  } else if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
    errors.push('Character name can only contain letters, numbers, underscores, and hyphens');
  }

  // Validate class
  const validClasses = ['warrior', 'mage', 'archer', 'assassin', 'paladin', 'priest'];
  if (!characterClass || !validClasses.includes(characterClass)) {
    errors.push(`Character class must be one of: ${validClasses.join(', ')}`);
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate attribute update data
const validateAttributeUpdate = (req, res, next) => {
  const { attributes } = req.body;
  const errors = [];

  if (!attributes || typeof attributes !== 'object') {
    return res.status(400).json({
      error: 'Attributes object is required'
    });
  }

  const validAttributes = ['strength', 'agility', 'intelligence', 'vitality', 'luck'];
  
  for (const [attr, value] of Object.entries(attributes)) {
    if (!validAttributes.includes(attr)) {
      errors.push(`Invalid attribute: ${attr}`);
      continue;
    }

    if (typeof value !== 'number' || !Number.isInteger(value)) {
      errors.push(`${attr} must be an integer`);
    } else if (value < 1 || value > 100) {
      errors.push(`${attr} must be between 1 and 100`);
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate experience addition
const validateExperienceAddition = (req, res, next) => {
  const { amount } = req.body;
  const errors = [];

  if (amount === undefined || amount === null) {
    errors.push('Experience amount is required');
  } else if (typeof amount !== 'number' || !Number.isInteger(amount)) {
    errors.push('Experience amount must be an integer');
  } else if (amount < 1 || amount > 10000) {
    errors.push('Experience amount must be between 1 and 10000');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate item equipment
const validateItemEquip = (req, res, next) => {
  const { itemId, slot } = req.body;
  const errors = [];

  if (!itemId || typeof itemId !== 'string') {
    errors.push('Item ID is required and must be a string');
  }

  const validSlots = ['helmet', 'armor', 'weapon', 'shield', 'boots', 'accessory'];
  if (!slot || !validSlots.includes(slot)) {
    errors.push(`Equipment slot must be one of: ${validSlots.join(', ')}`);
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate item unequipment
const validateItemUnequip = (req, res, next) => {
  const { slot } = req.body;
  const errors = [];

  const validSlots = ['helmet', 'armor', 'weapon', 'shield', 'boots', 'accessory'];
  if (!slot || !validSlots.includes(slot)) {
    errors.push(`Equipment slot must be one of: ${validSlots.join(', ')}`);
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate player registration data
const validatePlayerRegistration = (req, res, next) => {
  const { username, email, password, walletAddress } = req.body;
  const errors = [];

  // Validate username
  if (!username || typeof username !== 'string') {
    errors.push('Username is required and must be a string');
  } else if (username.length < 3 || username.length > 20) {
    errors.push('Username must be between 3 and 20 characters');
  } else if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
    errors.push('Username can only contain letters, numbers, underscores, and hyphens');
  }

  // Validate email
  if (!email || typeof email !== 'string') {
    errors.push('Email is required and must be a string');
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Invalid email format');
  }

  // Validate password
  if (!password || typeof password !== 'string') {
    errors.push('Password is required and must be a string');
  } else if (password.length < 6) {
    errors.push('Password must be at least 6 characters long');
  }

  // Validate wallet address
  if (!walletAddress || typeof walletAddress !== 'string') {
    errors.push('Wallet address is required and must be a string');
  } else if (!/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
    errors.push('Invalid Ethereum wallet address format');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate player login data
const validatePlayerLogin = (req, res, next) => {
  const { username, password } = req.body;
  const errors = [];

  if (!username || typeof username !== 'string') {
    errors.push('Username is required and must be a string');
  }

  if (!password || typeof password !== 'string') {
    errors.push('Password is required and must be a string');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate pagination parameters
const validatePagination = (req, res, next) => {
  const { page = 1, limit = 10 } = req.query;
  const errors = [];

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);

  if (isNaN(pageNum) || pageNum < 1) {
    errors.push('Page must be a positive integer');
  }

  if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
    errors.push('Limit must be between 1 and 100');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  // Add parsed values to request
  req.pagination = {
    page: pageNum,
    limit: limitNum,
    skip: (pageNum - 1) * limitNum
  };

  next();
};

// Validate NFT creation
const validateNFTCreation = (req, res, next) => {
  const { itemId, quantity } = req.body;
  const errors = [];

  if (!itemId || typeof itemId !== 'string') {
    errors.push('Item ID is required and must be a string');
  }

  if (quantity !== undefined) {
    if (typeof quantity !== 'number' || !Number.isInteger(quantity)) {
      errors.push('Quantity must be an integer');
    } else if (quantity < 1 || quantity > 10) {
      errors.push('Quantity must be between 1 and 10');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate NFT transfer
const validateNFTTransfer = (req, res, next) => {
  const { toPlayerId, transactionHash } = req.body;
  const errors = [];

  if (!toPlayerId || typeof toPlayerId !== 'string') {
    errors.push('Recipient player ID is required and must be a string');
  }

  if (transactionHash && typeof transactionHash !== 'string') {
    errors.push('Transaction hash must be a string');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate NFT listing
const validateNFTListing = (req, res, next) => {
  const { price, currency, duration } = req.body;
  const errors = [];

  if (!price || typeof price !== 'number') {
    errors.push('Price is required and must be a number');
  } else if (price <= 0) {
    errors.push('Price must be greater than 0');
  }

  const validCurrencies = ['ETH', 'USDC', 'USDT', 'GAME_TOKEN'];
  if (currency && !validCurrencies.includes(currency)) {
    errors.push(`Currency must be one of: ${validCurrencies.join(', ')}`);
  }

  if (duration !== undefined) {
    if (typeof duration !== 'number' || !Number.isInteger(duration)) {
      errors.push('Duration must be an integer');
    } else if (duration < 1 || duration > 30) {
      errors.push('Duration must be between 1 and 30 days');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate NFT purchase
const validateNFTPurchase = (req, res, next) => {
  const { transactionHash } = req.body;
  const errors = [];

  if (transactionHash && typeof transactionHash !== 'string') {
    errors.push('Transaction hash must be a string');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate NFT enhancement
const validateNFTEnhancement = (req, res, next) => {
  const { materials } = req.body;
  const errors = [];

  if (!materials || !Array.isArray(materials)) {
    errors.push('Materials array is required');
  } else {
    materials.forEach((material, index) => {
      if (!material.itemId || typeof material.itemId !== 'string') {
        errors.push(`Material ${index + 1}: Item ID is required and must be a string`);
      }
      if (!material.quantity || typeof material.quantity !== 'number' || !Number.isInteger(material.quantity)) {
        errors.push(`Material ${index + 1}: Quantity is required and must be an integer`);
      } else if (material.quantity < 1) {
        errors.push(`Material ${index + 1}: Quantity must be at least 1`);
      }
    });
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate NFT repair
const validateNFTRepair = (req, res, next) => {
  const { repairAmount } = req.body;
  const errors = [];

  if (repairAmount !== undefined) {
    if (typeof repairAmount !== 'number' || !Number.isInteger(repairAmount)) {
      errors.push('Repair amount must be an integer');
    } else if (repairAmount < 1 || repairAmount > 100) {
      errors.push('Repair amount must be between 1 and 100');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate battle creation
const validateBattleCreation = (req, res, next) => {
  const { battleType, participants, settings } = req.body;
  const errors = [];

  const validTypes = ['pve', 'pvp', 'guild', 'dungeon', 'boss', 'arena'];
  if (!battleType || !validTypes.includes(battleType)) {
    errors.push(`Battle type must be one of: ${validTypes.join(', ')}`);
  }

  if (participants && !Array.isArray(participants)) {
    errors.push('Participants must be an array');
  } else if (participants && participants.length < 1) {
    errors.push('At least one participant is required');
  }

  if (settings && typeof settings !== 'object') {
    errors.push('Settings must be an object');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate battle ID
const validateBattleId = (req, res, next) => {
  const { battleId } = req.params;
  const errors = [];

  if (!battleId || typeof battleId !== 'string') {
    errors.push('Battle ID is required and must be a string');
  } else if (!battleId.startsWith('battle_')) {
    errors.push('Invalid battle ID format');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate battle join
const validateBattleJoin = (req, res, next) => {
  const { characterId } = req.body;
  const errors = [];

  if (!characterId || typeof characterId !== 'string') {
    errors.push('Character ID is required and must be a string');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate battle action
const validateBattleAction = (req, res, next) => {
  const { actionType, targetId, skillId, itemId } = req.body;
  const errors = [];

  const validActions = ['attack', 'defend', 'skill', 'item', 'flee', 'wait'];
  if (!actionType || !validActions.includes(actionType)) {
    errors.push(`Action type must be one of: ${validActions.join(', ')}`);
  }

  if (['attack', 'skill'].includes(actionType) && !targetId) {
    errors.push('Target ID is required for attack and skill actions');
  }

  if (actionType === 'skill' && !skillId) {
    errors.push('Skill ID is required for skill actions');
  }

  if (actionType === 'item' && !itemId) {
    errors.push('Item ID is required for item actions');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate battle end
const validateBattleEnd = (req, res, next) => {
  const { winnerId, isDraw } = req.body;
  const errors = [];

  if (isDraw === undefined || typeof isDraw !== 'boolean') {
    errors.push('isDraw must be a boolean');
  }

  if (!isDraw && !winnerId) {
    errors.push('Winner ID is required when battle is not a draw');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate dungeon ID
const validateDungeonId = (req, res, next) => {
  const { dungeonId } = req.params;
  const errors = [];

  if (!dungeonId || typeof dungeonId !== 'string') {
    errors.push('Dungeon ID is required and must be a string');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate dungeon battle
const validateDungeonBattle = (req, res, next) => {
  const { characterId } = req.body;
  const errors = [];

  if (!characterId || typeof characterId !== 'string') {
    errors.push('Character ID is required and must be a string');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate token ID
const validateTokenId = (req, res, next) => {
  const { tokenId } = req.params;
  const errors = [];

  if (!tokenId || typeof tokenId !== 'string') {
    errors.push('Token ID is required and must be a string');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate token transfer
const validateTokenTransfer = (req, res, next) => {
  const { toPlayerId, amount, description } = req.body;
  const errors = [];

  if (!toPlayerId || typeof toPlayerId !== 'string') {
    errors.push('Recipient player ID is required and must be a string');
  }

  if (!amount || typeof amount !== 'number') {
    errors.push('Amount is required and must be a number');
  } else if (amount <= 0) {
    errors.push('Amount must be greater than 0');
  }

  if (description && typeof description !== 'string') {
    errors.push('Description must be a string');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate staking
const validateStaking = (req, res, next) => {
  const { amount, duration } = req.body;
  const errors = [];

  if (!amount || typeof amount !== 'number') {
    errors.push('Amount is required and must be a number');
  } else if (amount <= 0) {
    errors.push('Amount must be greater than 0');
  }

  if (duration !== undefined) {
    if (typeof duration !== 'number' || !Number.isInteger(duration)) {
      errors.push('Duration must be an integer');
    } else if (duration < 1) {
      errors.push('Duration must be at least 1 day');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate staking ID
const validateStakingId = (req, res, next) => {
  const { stakingId } = req.params;
  const errors = [];

  if (!stakingId || typeof stakingId !== 'string') {
    errors.push('Staking ID is required and must be a string');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate token burn
const validateTokenBurn = (req, res, next) => {
  const { amount, reason } = req.body;
  const errors = [];

  if (!amount || typeof amount !== 'number') {
    errors.push('Amount is required and must be a number');
  } else if (amount <= 0) {
    errors.push('Amount must be greater than 0');
  }

  if (reason && typeof reason !== 'string') {
    errors.push('Reason must be a string');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate proposal creation
const validateProposalCreation = (req, res, next) => {
  const { title, description, actions, votingPeriod } = req.body;
  const errors = [];

  if (!title || typeof title !== 'string') {
    errors.push('Title is required and must be a string');
  } else if (title.length < 5 || title.length > 100) {
    errors.push('Title must be between 5 and 100 characters');
  }

  if (!description || typeof description !== 'string') {
    errors.push('Description is required and must be a string');
  } else if (description.length < 10 || description.length > 1000) {
    errors.push('Description must be between 10 and 1000 characters');
  }

  if (!actions || !Array.isArray(actions)) {
    errors.push('Actions must be an array');
  } else if (actions.length === 0) {
    errors.push('At least one action is required');
  }

  if (votingPeriod !== undefined) {
    if (typeof votingPeriod !== 'number' || !Number.isInteger(votingPeriod)) {
      errors.push('Voting period must be an integer');
    } else if (votingPeriod < 1 || votingPeriod > 30) {
      errors.push('Voting period must be between 1 and 30 days');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate proposal ID
const validateProposalId = (req, res, next) => {
  const { proposalId } = req.params;
  const errors = [];

  if (!proposalId || typeof proposalId !== 'string') {
    errors.push('Proposal ID is required and must be a string');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate vote
const validateVote = (req, res, next) => {
  const { support, votingPower } = req.body;
  const errors = [];

  if (support === undefined || typeof support !== 'boolean') {
    errors.push('Support must be a boolean (true for yes, false for no)');
  }

  if (votingPower !== undefined) {
    if (typeof votingPower !== 'number') {
      errors.push('Voting power must be a number');
    } else if (votingPower < 0) {
      errors.push('Voting power must be non-negative');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate guild creation
const validateGuildCreation = (req, res, next) => {
  const { name, tag, description, settings } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string') {
    errors.push('Guild name is required and must be a string');
  } else if (name.length < 3 || name.length > 30) {
    errors.push('Guild name must be between 3 and 30 characters');
  }

  if (!tag || typeof tag !== 'string') {
    errors.push('Guild tag is required and must be a string');
  } else if (tag.length < 2 || tag.length > 6) {
    errors.push('Guild tag must be between 2 and 6 characters');
  } else if (!/^[A-Z0-9]+$/.test(tag)) {
    errors.push('Guild tag can only contain uppercase letters and numbers');
  }

  if (description && typeof description !== 'string') {
    errors.push('Description must be a string');
  } else if (description && description.length > 500) {
    errors.push('Description must be less than 500 characters');
  }

  if (settings && typeof settings !== 'object') {
    errors.push('Settings must be an object');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate guild ID
const validateGuildId = (req, res, next) => {
  const { guildId } = req.params;
  const errors = [];

  if (!guildId || typeof guildId !== 'string') {
    errors.push('Guild ID is required and must be a string');
  } else if (!guildId.startsWith('guild_')) {
    errors.push('Invalid guild ID format');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate guild invite
const validateGuildInvite = (req, res, next) => {
  const { playerId } = req.body;
  const errors = [];

  if (!playerId || typeof playerId !== 'string') {
    errors.push('Player ID is required and must be a string');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate guild settings
const validateGuildSettings = (req, res, next) => {
  const { settings } = req.body;
  const errors = [];

  if (!settings || typeof settings !== 'object') {
    errors.push('Settings must be an object');
  } else {
    if (settings.maxMembers !== undefined) {
      if (typeof settings.maxMembers !== 'number' || !Number.isInteger(settings.maxMembers)) {
        errors.push('Max members must be an integer');
      } else if (settings.maxMembers < 10 || settings.maxMembers > 200) {
        errors.push('Max members must be between 10 and 200');
      }
    }

    if (settings.minLevel !== undefined) {
      if (typeof settings.minLevel !== 'number' || !Number.isInteger(settings.minLevel)) {
        errors.push('Min level must be an integer');
      } else if (settings.minLevel < 1 || settings.minLevel > 100) {
        errors.push('Min level must be between 1 and 100');
      }
    }

    if (settings.isPublic !== undefined && typeof settings.isPublic !== 'boolean') {
      errors.push('Is public must be a boolean');
    }

    if (settings.allowInvites !== undefined && typeof settings.allowInvites !== 'boolean') {
      errors.push('Allow invites must be a boolean');
    }

    if (settings.requireApproval !== undefined && typeof settings.requireApproval !== 'boolean') {
      errors.push('Require approval must be a boolean');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate friend request
const validateFriendRequest = (req, res, next) => {
  const { playerId, message } = req.body;
  const errors = [];

  if (!playerId || typeof playerId !== 'string') {
    errors.push('Player ID is required and must be a string');
  }

  if (message && typeof message !== 'string') {
    errors.push('Message must be a string');
  } else if (message && message.length > 200) {
    errors.push('Message must be less than 200 characters');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Validate player search
const validatePlayerSearch = (req, res, next) => {
  const { query, page, limit } = req.query;
  const errors = [];

  if (!query || typeof query !== 'string') {
    errors.push('Search query is required and must be a string');
  } else if (query.length < 2) {
    errors.push('Search query must be at least 2 characters');
  } else if (query.length > 50) {
    errors.push('Search query must be less than 50 characters');
  }

  if (page !== undefined) {
    const pageNum = parseInt(page);
    if (isNaN(pageNum) || pageNum < 1) {
      errors.push('Page must be a positive integer');
    }
  }

  if (limit !== undefined) {
    const limitNum = parseInt(limit);
    if (isNaN(limitNum) || limitNum < 1 || limitNum > 50) {
      errors.push('Limit must be between 1 and 50');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

// Sanitize input data
const sanitizeInput = (req, res, next) => {
  // Remove potentially dangerous characters from string inputs
  const sanitizeString = (str) => {
    if (typeof str !== 'string') return str;
    return str.replace(/[<>\"'&]/g, '');
  };

  // Recursively sanitize object
  const sanitizeObject = (obj) => {
    if (typeof obj !== 'object' || obj === null) return obj;
    
    if (Array.isArray(obj)) {
      return obj.map(sanitizeObject);
    }
    
    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
      sanitized[key] = typeof value === 'string' ? sanitizeString(value) : sanitizeObject(value);
    }
    return sanitized;
  };

  req.body = sanitizeObject(req.body);
  req.query = sanitizeObject(req.query);
  req.params = sanitizeObject(req.params);

  next();
};

module.exports = {
  validateObjectId,
  validateCharacterCreation,
  validateAttributeUpdate,
  validateExperienceAddition,
  validateItemEquip,
  validateItemUnequip,
  validatePlayerRegistration,
  validatePlayerLogin,
  validatePagination,
  validateNFTCreation,
  validateNFTTransfer,
  validateNFTListing,
  validateNFTPurchase,
  validateNFTEnhancement,
  validateNFTRepair,
  validateBattleCreation,
  validateBattleId,
  validateBattleJoin,
  validateBattleAction,
  validateBattleEnd,
  validateDungeonId,
  validateDungeonBattle,
  validateTokenId,
  validateTokenTransfer,
  validateStaking,
  validateStakingId,
  validateTokenBurn,
  validateProposalCreation,
  validateProposalId,
  validateVote,
  validateGuildCreation,
  validateGuildId,
  validateGuildInvite,
  validateGuildSettings,
  validateFriendRequest,
  validatePlayerSearch,
  sanitizeInput
};
