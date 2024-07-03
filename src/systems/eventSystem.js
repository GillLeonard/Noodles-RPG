// Event system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Event types
 */
const EVENT_TYPES = {
  DOUBLE_EXPERIENCE: 'double_experience',
  DOUBLE_GOLD: 'double_gold',
  DOUBLE_TOKENS: 'double_tokens',
  HALF_PRICE_MARKET: 'half_price_market',
  BONUS_DROPS: 'bonus_drops',
  SPECIAL_DUNGEON: 'special_dungeon',
  PVP_TOURNAMENT: 'pvp_tournament',
  GUILD_WAR: 'guild_war',
  SEASONAL: 'seasonal',
  LIMITED_TIME: 'limited_time'
};

/**
 * Event status
 */
const EVENT_STATUS = {
  SCHEDULED: 'scheduled',
  ACTIVE: 'active',
  ENDED: 'ended',
  CANCELLED: 'cancelled'
};

/**
 * Event system class
 */
class EventSystem {
  constructor() {
    this.events = new Map();
    this.activeEvents = new Set();
    this.playerEventProgress = new Map(); // playerId -> eventId -> progress
    this.initializeDefaultEvents();
  }

  /**
   * Initialize default events
   */
  initializeDefaultEvents() {
    // Double Experience Weekend
    this.createEvent({
      eventId: 'double_exp_weekend',
      name: 'Double Experience Weekend',
      description: 'Gain double experience from all sources',
      type: EVENT_TYPES.DOUBLE_EXPERIENCE,
      startTime: Date.now() + (7 * 24 * 60 * 60 * 1000), // Next week
      endTime: Date.now() + (9 * 24 * 60 * 60 * 1000), // 2 days later
      status: EVENT_STATUS.SCHEDULED,
      rewards: {
        experienceMultiplier: 2.0
      },
      requirements: {
        minLevel: 1
      }
    });

    // Double Gold Week
    this.createEvent({
      eventId: 'double_gold_week',
      name: 'Double Gold Week',
      description: 'Earn double gold from all sources',
      type: EVENT_TYPES.DOUBLE_GOLD,
      startTime: Date.now() + (14 * 24 * 60 * 60 * 1000), // 2 weeks from now
      endTime: Date.now() + (21 * 24 * 60 * 60 * 1000), // 1 week later
      status: EVENT_STATUS.SCHEDULED,
      rewards: {
        goldMultiplier: 2.0
      },
      requirements: {
        minLevel: 5
      }
    });

    // PvP Tournament
    this.createEvent({
      eventId: 'pvp_tournament_monthly',
      name: 'Monthly PvP Tournament',
      description: 'Compete in the monthly PvP tournament',
      type: EVENT_TYPES.PVP_TOURNAMENT,
      startTime: Date.now() + (30 * 24 * 60 * 60 * 1000), // Next month
      endTime: Date.now() + (37 * 24 * 60 * 60 * 1000), // 1 week later
      status: EVENT_STATUS.SCHEDULED,
      rewards: {
        winner: { tokens: 1000, gold: 10000, title: 'Tournament Champion' },
        top10: { tokens: 500, gold: 5000, title: 'Tournament Elite' },
        top100: { tokens: 100, gold: 1000, title: 'Tournament Warrior' }
      },
      requirements: {
        minLevel: 10,
        minPvpWins: 5
      }
    });

    // Special Dungeon Event
    this.createEvent({
      eventId: 'special_dungeon_event',
      name: 'Special Dungeon Event',
      description: 'Access to special dungeons with unique rewards',
      type: EVENT_TYPES.SPECIAL_DUNGEON,
      startTime: Date.now() + (3 * 24 * 60 * 60 * 1000), // 3 days from now
      endTime: Date.now() + (10 * 24 * 60 * 60 * 1000), // 1 week later
      status: EVENT_STATUS.SCHEDULED,
      rewards: {
        specialDungeons: ['dragon_lair', 'demon_castle', 'crystal_cave'],
        bonusRewards: {
          experience: 1.5,
          gold: 1.5,
          dropRate: 2.0
        }
      },
      requirements: {
        minLevel: 15
      }
    });

    logger.info('Event system initialized with default events');
  }

  /**
   * Create a new event
   */
  createEvent(eventData) {
    const event = {
      eventId: eventData.eventId,
      name: eventData.name,
      description: eventData.description,
      type: eventData.type,
      startTime: eventData.startTime,
      endTime: eventData.endTime,
      status: eventData.status || EVENT_STATUS.SCHEDULED,
      rewards: eventData.rewards || {},
      requirements: eventData.requirements || {},
      createdAt: Date.now(),
      participants: new Set(),
      progress: {}
    };

    this.events.set(event.eventId, event);

    // Emit event created event
    eventManager.emit('game_event.created', {
      eventId: event.eventId,
      name: event.name,
      type: event.type,
      startTime: event.startTime,
      endTime: event.endTime
    });

    logger.info('Game event created', {
      eventId: event.eventId,
      name: event.name,
      type: event.type
    });

    return event;
  }

  /**
   * Start an event
   */
  startEvent(eventId) {
    const event = this.events.get(eventId);
    if (!event) {
      throw new Error('Event not found');
    }

    if (event.status !== EVENT_STATUS.SCHEDULED) {
      throw new Error('Event cannot be started');
    }

    event.status = EVENT_STATUS.ACTIVE;
    event.startedAt = Date.now();
    this.activeEvents.add(eventId);

    // Emit event started event
    eventManager.emit('game_event.started', {
      eventId: event.eventId,
      name: event.name,
      type: event.type
    });

    logger.info('Game event started', {
      eventId: event.eventId,
      name: event.name
    });

    return event;
  }

  /**
   * End an event
   */
  endEvent(eventId) {
    const event = this.events.get(eventId);
    if (!event) {
      throw new Error('Event not found');
    }

    if (event.status !== EVENT_STATUS.ACTIVE) {
      throw new Error('Event is not active');
    }

    event.status = EVENT_STATUS.ENDED;
    event.endedAt = Date.now();
    this.activeEvents.delete(eventId);

    // Distribute rewards
    this.distributeEventRewards(eventId);

    // Emit event ended event
    eventManager.emit('game_event.ended', {
      eventId: event.eventId,
      name: event.name,
      type: event.type,
      participants: Array.from(event.participants)
    });

    logger.info('Game event ended', {
      eventId: event.eventId,
      name: event.name,
      participants: event.participants.size
    });

    return event;
  }

  /**
   * Join an event
   */
  joinEvent(eventId, playerId) {
    const event = this.events.get(eventId);
    if (!event) {
      throw new Error('Event not found');
    }

    if (event.status !== EVENT_STATUS.ACTIVE) {
      throw new Error('Event is not active');
    }

    // Check requirements
    if (!this.checkEventRequirements(event, playerId)) {
      throw new Error('Event requirements not met');
    }

    event.participants.add(playerId);

    // Initialize player progress
    if (!this.playerEventProgress.has(playerId)) {
      this.playerEventProgress.set(playerId, new Map());
    }
    this.playerEventProgress.get(playerId).set(eventId, {
      joinedAt: Date.now(),
      progress: 0,
      rewards: []
    });

    // Emit player joined event
    eventManager.emit('game_event.player_joined', {
      eventId: event.eventId,
      playerId,
      eventName: event.name
    });

    logger.info('Player joined event', {
      eventId: event.eventId,
      playerId,
      eventName: event.name
    });

    return true;
  }

  /**
   * Leave an event
   */
  leaveEvent(eventId, playerId) {
    const event = this.events.get(eventId);
    if (!event) {
      throw new Error('Event not found');
    }

    event.participants.delete(playerId);

    // Remove player progress
    const playerProgress = this.playerEventProgress.get(playerId);
    if (playerProgress) {
      playerProgress.delete(eventId);
    }

    // Emit player left event
    eventManager.emit('game_event.player_left', {
      eventId: event.eventId,
      playerId,
      eventName: event.name
    });

    logger.info('Player left event', {
      eventId: event.eventId,
      playerId,
      eventName: event.name
    });

    return true;
  }

  /**
   * Update event progress
   */
  updateEventProgress(eventId, playerId, progress) {
    const event = this.events.get(eventId);
    if (!event) {
      return false;
    }

    if (!event.participants.has(playerId)) {
      return false;
    }

    const playerProgress = this.playerEventProgress.get(playerId);
    if (!playerProgress) {
      return false;
    }

    const eventProgress = playerProgress.get(eventId);
    if (!eventProgress) {
      return false;
    }

    eventProgress.progress = Math.max(eventProgress.progress, progress);
    eventProgress.lastUpdated = Date.now();

    // Emit progress update event
    eventManager.emit('game_event.progress_updated', {
      eventId: event.eventId,
      playerId,
      progress: eventProgress.progress
    });

    return true;
  }

  /**
   * Check event requirements
   */
  checkEventRequirements(event, playerId) {
    const requirements = event.requirements;
    
    // This would need to be implemented based on actual player data
    // For now, return true for all requirements
    return true;
  }

  /**
   * Distribute event rewards
   */
  distributeEventRewards(eventId) {
    const event = this.events.get(eventId);
    if (!event) {
      return;
    }

    for (const playerId of event.participants) {
      const playerProgress = this.playerEventProgress.get(playerId);
      if (!playerProgress) {
        continue;
      }

      const eventProgress = playerProgress.get(eventId);
      if (!eventProgress) {
        continue;
      }

      // Calculate rewards based on progress and event type
      const rewards = this.calculateEventRewards(event, eventProgress.progress);
      
      if (rewards.length > 0) {
        eventProgress.rewards = rewards;
        
        // Emit rewards distributed event
        eventManager.emit('game_event.rewards_distributed', {
          eventId: event.eventId,
          playerId,
          rewards
        });
      }
    }
  }

  /**
   * Calculate event rewards
   */
  calculateEventRewards(event, progress) {
    const rewards = [];
    
    switch (event.type) {
      case EVENT_TYPES.DOUBLE_EXPERIENCE:
        rewards.push({
          type: 'experience',
          amount: progress * 100,
          multiplier: event.rewards.experienceMultiplier
        });
        break;
        
      case EVENT_TYPES.DOUBLE_GOLD:
        rewards.push({
          type: 'gold',
          amount: progress * 50,
          multiplier: event.rewards.goldMultiplier
        });
        break;
        
      case EVENT_TYPES.PVP_TOURNAMENT:
        // Tournament rewards are based on ranking
        if (progress >= 100) {
          rewards.push(event.rewards.winner);
        } else if (progress >= 80) {
          rewards.push(event.rewards.top10);
        } else if (progress >= 50) {
          rewards.push(event.rewards.top100);
        }
        break;
        
      case EVENT_TYPES.SPECIAL_DUNGEON:
        rewards.push({
          type: 'special_dungeon_access',
          dungeons: event.rewards.specialDungeons
        });
        break;
    }
    
    return rewards;
  }

  /**
   * Get active events
   */
  getActiveEvents() {
    return Array.from(this.activeEvents).map(eventId => this.events.get(eventId));
  }

  /**
   * Get upcoming events
   */
  getUpcomingEvents(limit = 10) {
    const now = Date.now();
    return Array.from(this.events.values())
      .filter(event => event.status === EVENT_STATUS.SCHEDULED && event.startTime > now)
      .sort((a, b) => a.startTime - b.startTime)
      .slice(0, limit);
  }

  /**
   * Get player events
   */
  getPlayerEvents(playerId) {
    const playerProgress = this.playerEventProgress.get(playerId);
    if (!playerProgress) {
      return [];
    }

    return Array.from(playerProgress.keys()).map(eventId => {
      const event = this.events.get(eventId);
      const progress = playerProgress.get(eventId);
      return {
        ...event,
        progress: progress.progress,
        rewards: progress.rewards
      };
    });
  }

  /**
   * Get event statistics
   */
  getEventStatistics() {
    const stats = {
      totalEvents: this.events.size,
      activeEvents: this.activeEvents.size,
      eventTypes: {},
      totalParticipants: 0,
      averageParticipants: 0
    };

    for (const event of this.events.values()) {
      stats.eventTypes[event.type] = (stats.eventTypes[event.type] || 0) + 1;
      stats.totalParticipants += event.participants.size;
    }

    stats.averageParticipants = stats.totalEvents > 0 ? 
      stats.totalParticipants / stats.totalEvents : 0;

    return stats;
  }

  /**
   * Check for events that should start or end
   */
  checkEventTimers() {
    const now = Date.now();
    let startedCount = 0;
    let endedCount = 0;

    for (const event of this.events.values()) {
      if (event.status === EVENT_STATUS.SCHEDULED && event.startTime <= now) {
        this.startEvent(event.eventId);
        startedCount++;
      } else if (event.status === EVENT_STATUS.ACTIVE && event.endTime <= now) {
        this.endEvent(event.eventId);
        endedCount++;
      }
    }

    if (startedCount > 0 || endedCount > 0) {
      logger.info('Event timers checked', { startedCount, endedCount });
    }
  }

  /**
   * Get event leaderboard
   */
  getEventLeaderboard(eventId, limit = 10) {
    const event = this.events.get(eventId);
    if (!event) {
      return [];
    }

    const leaderboard = [];
    
    for (const playerId of event.participants) {
      const playerProgress = this.playerEventProgress.get(playerId);
      if (!playerProgress) {
        continue;
      }

      const eventProgress = playerProgress.get(eventId);
      if (!eventProgress) {
        continue;
      }

      leaderboard.push({
        playerId,
        progress: eventProgress.progress,
        joinedAt: eventProgress.joinedAt
      });
    }

    return leaderboard
      .sort((a, b) => b.progress - a.progress)
      .slice(0, limit);
  }
}

/**
 * Create event system instance
 */
const eventSystem = new EventSystem();

// Check event timers every minute
setInterval(() => {
  eventSystem.checkEventTimers();
}, 60000);

module.exports = {
  EventSystem,
  eventSystem,
  EVENT_TYPES,
  EVENT_STATUS
};
