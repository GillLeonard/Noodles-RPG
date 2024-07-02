// Event system utilities for the Noodles RPG game

const EventEmitter = require('events');
const { logger } = require('./logger');

/**
 * Event types
 */
const EVENT_TYPES = {
  // Character events
  CHARACTER_CREATED: 'character.created',
  CHARACTER_LEVEL_UP: 'character.levelUp',
  CHARACTER_DIED: 'character.died',
  CHARACTER_REVIVED: 'character.revived',
  
  // Battle events
  BATTLE_STARTED: 'battle.started',
  BATTLE_ENDED: 'battle.ended',
  BATTLE_ACTION: 'battle.action',
  BATTLE_ROUND: 'battle.round',
  
  // NFT events
  NFT_MINTED: 'nft.minted',
  NFT_TRANSFERRED: 'nft.transferred',
  NFT_ENHANCED: 'nft.enhanced',
  NFT_REPAIRED: 'nft.repaired',
  NFT_LISTED: 'nft.listed',
  NFT_SOLD: 'nft.sold',
  
  // Token events
  TOKEN_TRANSFERRED: 'token.transferred',
  TOKEN_STAKED: 'token.staked',
  TOKEN_UNSTAKED: 'token.unstaked',
  TOKEN_BURNED: 'token.burned',
  
  // Guild events
  GUILD_CREATED: 'guild.created',
  GUILD_JOINED: 'guild.joined',
  GUILD_LEFT: 'guild.left',
  GUILD_DISBANDED: 'guild.disbanded',
  
  // Social events
  FRIEND_REQUEST_SENT: 'friend.requestSent',
  FRIEND_REQUEST_ACCEPTED: 'friend.requestAccepted',
  FRIEND_REQUEST_REJECTED: 'friend.requestRejected',
  FRIEND_REMOVED: 'friend.removed',
  
  // System events
  PLAYER_CONNECTED: 'player.connected',
  PLAYER_DISCONNECTED: 'player.disconnected',
  SERVER_STARTED: 'server.started',
  SERVER_STOPPED: 'server.stopped',
  
  // Error events
  ERROR_OCCURRED: 'error.occurred',
  VALIDATION_FAILED: 'validation.failed',
  AUTHENTICATION_FAILED: 'auth.failed'
};

/**
 * Event manager class
 */
class EventManager extends EventEmitter {
  constructor() {
    super();
    this.eventHistory = [];
    this.maxHistorySize = 1000;
    this.eventHandlers = new Map();
    this.setupDefaultHandlers();
  }

  /**
   * Emit event with logging and history
   */
  emit(eventType, data = {}) {
    try {
      // Add metadata to event data
      const eventData = {
        type: eventType,
        data,
        timestamp: new Date(),
        id: this.generateEventId()
      };
      
      // Add to history
      this.addToHistory(eventData);
      
      // Log event
      logger.info(`Event emitted: ${eventType}`, eventData);
      
      // Emit event
      super.emit(eventType, eventData);
      
      // Emit generic event
      super.emit('*', eventData);
      
      return true;
    } catch (error) {
      logger.error('Failed to emit event', { eventType, error: error.message });
      return false;
    }
  }

  /**
   * Add event to history
   */
  addToHistory(eventData) {
    this.eventHistory.push(eventData);
    
    // Trim history if it exceeds max size
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory = this.eventHistory.slice(-this.maxHistorySize);
    }
  }

  /**
   * Generate unique event ID
   */
  generateEventId() {
    return `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Register event handler
   */
  registerHandler(eventType, handler, options = {}) {
    const handlerId = this.generateEventId();
    const handlerData = {
      id: handlerId,
      eventType,
      handler,
      options,
      registeredAt: new Date()
    };
    
    if (!this.eventHandlers.has(eventType)) {
      this.eventHandlers.set(eventType, []);
    }
    
    this.eventHandlers.get(eventType).push(handlerData);
    
    // Register with EventEmitter
    this.on(eventType, handler);
    
    logger.info(`Event handler registered: ${eventType}`, { handlerId });
    
    return handlerId;
  }

  /**
   * Unregister event handler
   */
  unregisterHandler(eventType, handlerId) {
    if (!this.eventHandlers.has(eventType)) {
      return false;
    }
    
    const handlers = this.eventHandlers.get(eventType);
    const handlerIndex = handlers.findIndex(h => h.id === handlerId);
    
    if (handlerIndex === -1) {
      return false;
    }
    
    const handlerData = handlers[handlerIndex];
    handlers.splice(handlerIndex, 1);
    
    // Remove from EventEmitter
    this.removeListener(eventType, handlerData.handler);
    
    logger.info(`Event handler unregistered: ${eventType}`, { handlerId });
    
    return true;
  }

  /**
   * Get event history
   */
  getHistory(eventType = null, limit = 100) {
    let history = this.eventHistory;
    
    if (eventType) {
      history = history.filter(event => event.type === eventType);
    }
    
    return history.slice(-limit);
  }

  /**
   * Get event statistics
   */
  getStats() {
    const stats = {
      totalEvents: this.eventHistory.length,
      eventTypes: {},
      handlers: {}
    };
    
    // Count events by type
    this.eventHistory.forEach(event => {
      stats.eventTypes[event.type] = (stats.eventTypes[event.type] || 0) + 1;
    });
    
    // Count handlers by type
    this.eventHandlers.forEach((handlers, eventType) => {
      stats.handlers[eventType] = handlers.length;
    });
    
    return stats;
  }

  /**
   * Setup default event handlers
   */
  setupDefaultHandlers() {
    // Character event handlers
    this.registerHandler(EVENT_TYPES.CHARACTER_CREATED, (eventData) => {
      logger.info('Character created', eventData.data);
    });
    
    this.registerHandler(EVENT_TYPES.CHARACTER_LEVEL_UP, (eventData) => {
      logger.info('Character leveled up', eventData.data);
    });
    
    // Battle event handlers
    this.registerHandler(EVENT_TYPES.BATTLE_STARTED, (eventData) => {
      logger.info('Battle started', eventData.data);
    });
    
    this.registerHandler(EVENT_TYPES.BATTLE_ENDED, (eventData) => {
      logger.info('Battle ended', eventData.data);
    });
    
    // NFT event handlers
    this.registerHandler(EVENT_TYPES.NFT_MINTED, (eventData) => {
      logger.info('NFT minted', eventData.data);
    });
    
    this.registerHandler(EVENT_TYPES.NFT_SOLD, (eventData) => {
      logger.info('NFT sold', eventData.data);
    });
    
    // Error event handlers
    this.registerHandler(EVENT_TYPES.ERROR_OCCURRED, (eventData) => {
      logger.error('Error occurred', eventData.data);
    });
  }
}

/**
 * Event decorator for methods
 */
const eventEmitter = (eventType, dataExtractor = null) => {
  return (target, propertyName, descriptor) => {
    const method = descriptor.value;
    
    descriptor.value = async function(...args) {
      try {
        const result = await method.apply(this, args);
        
        // Extract event data
        let eventData = {};
        if (dataExtractor) {
          eventData = dataExtractor(result, args);
        } else {
          eventData = { result, args };
        }
        
        // Emit event
        if (global.eventManager) {
          global.eventManager.emit(eventType, eventData);
        }
        
        return result;
      } catch (error) {
        // Emit error event
        if (global.eventManager) {
          global.eventManager.emit(EVENT_TYPES.ERROR_OCCURRED, {
            method: propertyName,
            error: error.message,
            args
          });
        }
        
        throw error;
      }
    };
  };
};

/**
 * Event middleware for Express
 */
const eventMiddleware = (req, res, next) => {
  // Emit request started event
  if (global.eventManager) {
    global.eventManager.emit('request.started', {
      method: req.method,
      url: req.url,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });
  }
  
  // Override res.json to emit response event
  const originalJson = res.json;
  res.json = function(data) {
    // Emit response event
    if (global.eventManager) {
      global.eventManager.emit('request.completed', {
        method: req.method,
        url: req.url,
        statusCode: res.statusCode,
        responseTime: Date.now() - req.startTime
      });
    }
    
    return originalJson.call(this, data);
  };
  
  req.startTime = Date.now();
  next();
};

/**
 * Event utilities
 */
const eventUtils = {
  /**
   * Create event data for character events
   */
  createCharacterEvent: (characterId, playerId, eventType, additionalData = {}) => {
    return {
      characterId,
      playerId,
      eventType,
      ...additionalData
    };
  },

  /**
   * Create event data for battle events
   */
  createBattleEvent: (battleId, eventType, additionalData = {}) => {
    return {
      battleId,
      eventType,
      ...additionalData
    };
  },

  /**
   * Create event data for NFT events
   */
  createNFTEvent: (nftId, ownerId, eventType, additionalData = {}) => {
    return {
      nftId,
      ownerId,
      eventType,
      ...additionalData
    };
  },

  /**
   * Create event data for token events
   */
  createTokenEvent: (tokenId, fromPlayerId, toPlayerId, amount, eventType, additionalData = {}) => {
    return {
      tokenId,
      fromPlayerId,
      toPlayerId,
      amount,
      eventType,
      ...additionalData
    };
  },

  /**
   * Create event data for guild events
   */
  createGuildEvent: (guildId, playerId, eventType, additionalData = {}) => {
    return {
      guildId,
      playerId,
      eventType,
      ...additionalData
    };
  },

  /**
   * Create event data for social events
   */
  createSocialEvent: (playerId, targetPlayerId, eventType, additionalData = {}) => {
    return {
      playerId,
      targetPlayerId,
      eventType,
      ...additionalData
    };
  },

  /**
   * Create event data for system events
   */
  createSystemEvent: (eventType, additionalData = {}) => {
    return {
      eventType,
      ...additionalData
    };
  }
};

/**
 * Create event manager instance
 */
const eventManager = new EventManager();

// Make event manager globally available
global.eventManager = eventManager;

module.exports = {
  EVENT_TYPES,
  EventManager,
  eventManager,
  eventEmitter,
  eventMiddleware,
  eventUtils
};
