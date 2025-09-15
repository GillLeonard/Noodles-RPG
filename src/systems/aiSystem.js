// AI system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * AI types
 */
const AI_TYPES = {
  NPC: 'npc',
  ENEMY: 'enemy',
  COMPANION: 'companion',
  MERCHANT: 'merchant',
  QUEST_GIVER: 'quest_giver',
  BOSS: 'boss',
  MINION: 'minion',
  PET: 'pet'
};

/**
 * AI behaviors
 */
const AI_BEHAVIORS = {
  PASSIVE: 'passive',
  AGGRESSIVE: 'aggressive',
  DEFENSIVE: 'defensive',
  NEUTRAL: 'neutral',
  FLEEING: 'fleeing',
  HUNTING: 'hunting',
  PATROLLING: 'patrolling',
  GUARDING: 'guarding'
};

/**
 * AI states
 */
const AI_STATES = {
  IDLE: 'idle',
  MOVING: 'moving',
  ATTACKING: 'attacking',
  DEFENDING: 'defending',
  FLEEING: 'fleeing',
  DEAD: 'dead',
  STUNNED: 'stunned',
  CONFUSED: 'confused'
};

/**
 * AI system class
 */
class AISystem {
  constructor() {
    this.aiEntities = new Map();
    this.aiConfigs = new Map();
    this.aiBehaviors = new Map();
    this.aiHistory = [];
    this.initializeDefaultConfigs();
  }

  /**
   * Initialize default AI configurations
   */
  initializeDefaultConfigs() {
    // NPC AI configuration
    this.addAIConfig('npc', {
      name: 'NPC AI',
      description: 'AI for non-player characters',
      type: AI_TYPES.NPC,
      behavior: AI_BEHAVIORS.NEUTRAL,
      intelligence: 0.7,
      aggression: 0.3,
      fear: 0.4,
      curiosity: 0.6,
      memory: 0.8,
      learning: 0.5,
      enabled: true
    });

    // Enemy AI configuration
    this.addAIConfig('enemy', {
      name: 'Enemy AI',
      description: 'AI for enemy characters',
      type: AI_TYPES.ENEMY,
      behavior: AI_BEHAVIORS.AGGRESSIVE,
      intelligence: 0.6,
      aggression: 0.9,
      fear: 0.2,
      curiosity: 0.3,
      memory: 0.6,
      learning: 0.4,
      enabled: true
    });

    // Boss AI configuration
    this.addAIConfig('boss', {
      name: 'Boss AI',
      description: 'AI for boss characters',
      type: AI_TYPES.BOSS,
      behavior: AI_BEHAVIORS.AGGRESSIVE,
      intelligence: 0.9,
      aggression: 0.95,
      fear: 0.1,
      curiosity: 0.2,
      memory: 0.9,
      learning: 0.8,
      enabled: true
    });

    // Companion AI configuration
    this.addAIConfig('companion', {
      name: 'Companion AI',
      description: 'AI for companion characters',
      type: AI_TYPES.COMPANION,
      behavior: AI_BEHAVIORS.DEFENSIVE,
      intelligence: 0.8,
      aggression: 0.4,
      fear: 0.3,
      curiosity: 0.7,
      memory: 0.9,
      learning: 0.7,
      enabled: true
    });

    // Merchant AI configuration
    this.addAIConfig('merchant', {
      name: 'Merchant AI',
      description: 'AI for merchant characters',
      type: AI_TYPES.MERCHANT,
      behavior: AI_BEHAVIORS.PASSIVE,
      intelligence: 0.8,
      aggression: 0.1,
      fear: 0.6,
      curiosity: 0.5,
      memory: 0.9,
      learning: 0.6,
      enabled: true
    });

    logger.info('AI system initialized with default configurations');
  }

  /**
   * Add AI configuration
   */
  addAIConfig(configId, configData) {
    const config = {
      configId,
      name: configData.name,
      description: configData.description,
      type: configData.type,
      behavior: configData.behavior,
      intelligence: configData.intelligence || 0.5,
      aggression: configData.aggression || 0.5,
      fear: configData.fear || 0.5,
      curiosity: configData.curiosity || 0.5,
      memory: configData.memory || 0.5,
      learning: configData.learning || 0.5,
      enabled: configData.enabled !== false,
      createdAt: Date.now()
    };

    this.aiConfigs.set(configId, config);
    logger.info('AI configuration added', { configId, name: config.name });
  }

  /**
   * Create AI entity
   */
  createAIEntity(entityId, configId, options = {}) {
    const config = this.aiConfigs.get(configId);
    if (!config) {
      throw new Error('AI configuration not found');
    }

    const entity = {
      entityId,
      configId,
      name: options.name || `AI Entity ${entityId}`,
      type: config.type,
      behavior: config.behavior,
      state: AI_STATES.IDLE,
      intelligence: config.intelligence,
      aggression: config.aggression,
      fear: config.fear,
      curiosity: config.curiosity,
      memory: config.memory,
      learning: config.learning,
      health: options.health || 100,
      maxHealth: options.maxHealth || 100,
      level: options.level || 1,
      experience: options.experience || 0,
      position: options.position || { x: 0, y: 0, z: 0 },
      target: null,
      lastAction: null,
      actionHistory: [],
      memoryBank: [],
      createdAt: Date.now(),
      lastUpdate: Date.now()
    };

    this.aiEntities.set(entityId, entity);

    // Emit AI entity created event
    eventManager.emit('ai.entity_created', {
      entityId,
      configId,
      type: config.type,
      name: entity.name
    });

    logger.info('AI entity created', {
      entityId,
      configId,
      type: config.type,
      name: entity.name
    });

    return entity;
  }

  /**
   * Update AI entity
   */
  updateAIEntity(entityId, deltaTime) {
    const entity = this.aiEntities.get(entityId);
    if (!entity) {
      return;
    }

    // Update AI state
    this.updateAIState(entity, deltaTime);

    // Make AI decision
    const decision = this.makeAIDecision(entity, deltaTime);

    // Execute AI action
    if (decision) {
      this.executeAIAction(entity, decision);
    }

    // Update memory
    this.updateAIMemory(entity, decision);

    // Learn from experience
    this.updateAILearning(entity, decision);

    entity.lastUpdate = Date.now();
  }

  /**
   * Update AI state
   */
  updateAIState(entity, deltaTime) {
    const currentState = entity.state;

    // State transitions based on health and behavior
    if (entity.health <= 0) {
      entity.state = AI_STATES.DEAD;
    } else if (entity.health < entity.maxHealth * 0.2 && entity.fear > 0.7) {
      entity.state = AI_STATES.FLEEING;
    } else if (entity.target && entity.aggression > 0.6) {
      entity.state = AI_STATES.ATTACKING;
    } else if (entity.target && entity.aggression < 0.4) {
      entity.state = AI_STATES.DEFENDING;
    } else if (entity.state === AI_STATES.IDLE && Math.random() < 0.1) {
      entity.state = AI_STATES.MOVING;
    } else if (entity.state === AI_STATES.MOVING && Math.random() < 0.2) {
      entity.state = AI_STATES.IDLE;
    }

    // Emit state change event
    if (entity.state !== currentState) {
      eventManager.emit('ai.state_changed', {
        entityId: entity.entityId,
        oldState: currentState,
        newState: entity.state
      });
    }
  }

  /**
   * Make AI decision
   */
  makeAIDecision(entity, deltaTime) {
    const decisions = [];

    // Analyze current situation
    const situation = this.analyzeSituation(entity);

    // Generate possible actions
    const actions = this.generateActions(entity, situation);

    // Evaluate actions
    for (const action of actions) {
      const score = this.evaluateAction(entity, action, situation);
      decisions.push({ action, score });
    }

    // Select best action
    decisions.sort((a, b) => b.score - a.score);
    const bestDecision = decisions[0];

    return bestDecision ? bestDecision.action : null;
  }

  /**
   * Analyze current situation
   */
  analyzeSituation(entity) {
    const situation = {
      health: entity.health / entity.maxHealth,
      threatLevel: 0,
      opportunities: [],
      obstacles: [],
      nearbyEntities: [],
      environment: 'normal'
    };

    // Calculate threat level
    if (entity.target) {
      situation.threatLevel = this.calculateThreatLevel(entity, entity.target);
    }

    // Find opportunities
    if (entity.curiosity > 0.5) {
      situation.opportunities.push('explore');
    }

    if (entity.aggression > 0.7 && entity.target) {
      situation.opportunities.push('attack');
    }

    if (entity.fear > 0.6) {
      situation.opportunities.push('flee');
    }

    return situation;
  }

  /**
   * Generate possible actions
   */
  generateActions(entity, situation) {
    const actions = [];

    // Basic actions
    actions.push({ type: 'idle', priority: 0.1 });
    actions.push({ type: 'move', priority: 0.3 });

    // Combat actions
    if (entity.target && entity.aggression > 0.5) {
      actions.push({ type: 'attack', priority: 0.8 });
      actions.push({ type: 'defend', priority: 0.6 });
    }

    // Survival actions
    if (situation.health < 0.3) {
      actions.push({ type: 'flee', priority: 0.9 });
      actions.push({ type: 'heal', priority: 0.7 });
    }

    // Exploration actions
    if (entity.curiosity > 0.6) {
      actions.push({ type: 'explore', priority: 0.4 });
      actions.push({ type: 'investigate', priority: 0.5 });
    }

    // Social actions
    if (entity.type === AI_TYPES.NPC || entity.type === AI_TYPES.MERCHANT) {
      actions.push({ type: 'talk', priority: 0.3 });
      actions.push({ type: 'trade', priority: 0.2 });
    }

    return actions;
  }

  /**
   * Evaluate action
   */
  evaluateAction(entity, action, situation) {
    let score = action.priority || 0;

    // Adjust score based on entity traits
    switch (action.type) {
      case 'attack':
        score *= entity.aggression;
        if (situation.threatLevel > 0.7) score *= 1.5;
        break;
      case 'flee':
        score *= entity.fear;
        if (situation.health < 0.3) score *= 2.0;
        break;
      case 'explore':
        score *= entity.curiosity;
        break;
      case 'defend':
        score *= (1 - entity.aggression);
        if (situation.threatLevel > 0.5) score *= 1.3;
        break;
      case 'heal':
        if (situation.health < 0.5) score *= 1.5;
        break;
    }

    // Adjust score based on current state
    if (entity.state === AI_STATES.ATTACKING && action.type === 'attack') {
      score *= 1.2;
    } else if (entity.state === AI_STATES.FLEEING && action.type === 'flee') {
      score *= 1.2;
    }

    return score;
  }

  /**
   * Execute AI action
   */
  executeAIAction(entity, action) {
    entity.lastAction = action;
    entity.actionHistory.push({
      action,
      timestamp: Date.now()
    });

    // Keep only last 100 actions
    if (entity.actionHistory.length > 100) {
      entity.actionHistory = entity.actionHistory.slice(-100);
    }

    // Emit action executed event
    eventManager.emit('ai.action_executed', {
      entityId: entity.entityId,
      action: action.type,
      priority: action.priority
    });

    logger.debug('AI action executed', {
      entityId: entity.entityId,
      action: action.type,
      priority: action.priority
    });
  }

  /**
   * Update AI memory
   */
  updateAIMemory(entity, decision) {
    if (!decision) return;

    const memory = {
      action: decision.type,
      timestamp: Date.now(),
      context: {
        health: entity.health / entity.maxHealth,
        state: entity.state,
        target: entity.target ? entity.target.entityId : null
      },
      outcome: null // Will be updated later
    };

    entity.memoryBank.push(memory);

    // Keep only last 1000 memories
    if (entity.memoryBank.length > 1000) {
      entity.memoryBank = entity.memoryBank.slice(-1000);
    }
  }

  /**
   * Update AI learning
   */
  updateAILearning(entity, decision) {
    if (!decision || entity.learning < 0.1) return;

    // Simple learning: adjust traits based on success/failure
    const recentMemories = entity.memoryBank.slice(-10);
    const successRate = this.calculateSuccessRate(recentMemories);

    if (successRate > 0.7) {
      // Successful actions - reinforce traits
      if (decision.type === 'attack') {
        entity.aggression = Math.min(1.0, entity.aggression + 0.01);
      } else if (decision.type === 'flee') {
        entity.fear = Math.min(1.0, entity.fear + 0.01);
      } else if (decision.type === 'explore') {
        entity.curiosity = Math.min(1.0, entity.curiosity + 0.01);
      }
    } else if (successRate < 0.3) {
      // Failed actions - adjust traits
      if (decision.type === 'attack') {
        entity.aggression = Math.max(0.0, entity.aggression - 0.01);
      } else if (decision.type === 'flee') {
        entity.fear = Math.max(0.0, entity.fear - 0.01);
      } else if (decision.type === 'explore') {
        entity.curiosity = Math.max(0.0, entity.curiosity - 0.01);
      }
    }
  }

  /**
   * Calculate success rate
   */
  calculateSuccessRate(memories) {
    if (memories.length === 0) return 0.5;

    const successfulMemories = memories.filter(m => m.outcome === 'success');
    return successfulMemories.length / memories.length;
  }

  /**
   * Calculate threat level
   */
  calculateThreatLevel(entity, target) {
    // Simple threat calculation
    const healthRatio = entity.health / entity.maxHealth;
    const levelDifference = Math.abs(entity.level - (target.level || 1));
    const aggressionFactor = entity.aggression;

    return Math.min(1.0, (1 - healthRatio) + (levelDifference * 0.1) + (1 - aggressionFactor));
  }

  /**
   * Set AI target
   */
  setAITarget(entityId, targetId) {
    const entity = this.aiEntities.get(entityId);
    if (entity) {
      entity.target = { entityId: targetId };
      logger.info('AI target set', { entityId, targetId });
    }
  }

  /**
   * Clear AI target
   */
  clearAITarget(entityId) {
    const entity = this.aiEntities.get(entityId);
    if (entity) {
      entity.target = null;
      logger.info('AI target cleared', { entityId });
    }
  }

  /**
   * Get AI entity
   */
  getAIEntity(entityId) {
    return this.aiEntities.get(entityId);
  }

  /**
   * Get all AI entities
   */
  getAllAIEntities() {
    return Array.from(this.aiEntities.values());
  }

  /**
   * Get AI entities by type
   */
  getAIEntitiesByType(type) {
    return Array.from(this.aiEntities.values())
      .filter(entity => entity.type === type);
  }

  /**
   * Get AI statistics
   */
  getAIStatistics() {
    const entities = this.getAllAIEntities();
    const configs = Array.from(this.aiConfigs.values());
    
    const stats = {
      totalEntities: entities.length,
      totalConfigs: configs.length,
      byType: {},
      byState: {},
      byBehavior: {},
      averageIntelligence: 0,
      averageAggression: 0,
      averageFear: 0,
      averageCuriosity: 0
    };

    // Group by type
    for (const entity of entities) {
      const type = entity.type;
      if (!stats.byType[type]) {
        stats.byType[type] = 0;
      }
      stats.byType[type]++;
    }

    // Group by state
    for (const entity of entities) {
      const state = entity.state;
      if (!stats.byState[state]) {
        stats.byState[state] = 0;
      }
      stats.byState[state]++;
    }

    // Group by behavior
    for (const entity of entities) {
      const behavior = entity.behavior;
      if (!stats.byBehavior[behavior]) {
        stats.byBehavior[behavior] = 0;
      }
      stats.byBehavior[behavior]++;
    }

    // Calculate averages
    if (entities.length > 0) {
      stats.averageIntelligence = entities.reduce((sum, e) => sum + e.intelligence, 0) / entities.length;
      stats.averageAggression = entities.reduce((sum, e) => sum + e.aggression, 0) / entities.length;
      stats.averageFear = entities.reduce((sum, e) => sum + e.fear, 0) / entities.length;
      stats.averageCuriosity = entities.reduce((sum, e) => sum + e.curiosity, 0) / entities.length;
    }

    return stats;
  }

  /**
   * Remove AI entity
   */
  removeAIEntity(entityId) {
    const entity = this.aiEntities.get(entityId);
    if (entity) {
      this.aiEntities.delete(entityId);
      
      // Emit entity removed event
      eventManager.emit('ai.entity_removed', {
        entityId,
        type: entity.type,
        name: entity.name
      });

      logger.info('AI entity removed', { entityId, type: entity.type });
    }
  }

  /**
   * Update all AI entities
   */
  updateAllAIEntities(deltaTime) {
    for (const entity of this.aiEntities.values()) {
      this.updateAIEntity(entity.entityId, deltaTime);
    }
  }
}

/**
 * Create AI system instance
 */
const aiSystem = new AISystem();

module.exports = {
  AISystem,
  aiSystem,
  AI_TYPES,
  AI_BEHAVIORS,
  AI_STATES
};
