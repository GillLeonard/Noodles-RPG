// Notification system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Notification types
 */
const NOTIFICATION_TYPES = {
  INFO: 'info',
  SUCCESS: 'success',
  WARNING: 'warning',
  ERROR: 'error',
  ACHIEVEMENT: 'achievement',
  QUEST: 'quest',
  BATTLE: 'battle',
  SOCIAL: 'social',
  ECONOMY: 'economy',
  SYSTEM: 'system'
};

/**
 * Notification priorities
 */
const NOTIFICATION_PRIORITIES = {
  LOW: 'low',
  NORMAL: 'normal',
  HIGH: 'high',
  URGENT: 'urgent'
};

/**
 * Notification system class
 */
class NotificationSystem {
  constructor() {
    this.notifications = new Map(); // playerId -> notifications array
    this.maxNotificationsPerPlayer = 100;
    this.notificationExpiry = 7 * 24 * 60 * 60 * 1000; // 7 days
    this.setupEventHandlers();
  }

  /**
   * Setup event handlers
   */
  setupEventHandlers() {
    // Character events
    eventManager.registerHandler(EVENT_TYPES.CHARACTER_CREATED, this.handleCharacterCreated.bind(this));
    eventManager.registerHandler(EVENT_TYPES.CHARACTER_LEVEL_UP, this.handleCharacterLevelUp.bind(this));
    eventManager.registerHandler(EVENT_TYPES.CHARACTER_DIED, this.handleCharacterDied.bind(this));
    
    // Battle events
    eventManager.registerHandler(EVENT_TYPES.BATTLE_STARTED, this.handleBattleStarted.bind(this));
    eventManager.registerHandler(EVENT_TYPES.BATTLE_ENDED, this.handleBattleEnded.bind(this));
    
    // NFT events
    eventManager.registerHandler(EVENT_TYPES.NFT_MINTED, this.handleNFTMinted.bind(this));
    eventManager.registerHandler(EVENT_TYPES.NFT_SOLD, this.handleNFTSold.bind(this));
    
    // Token events
    eventManager.registerHandler(EVENT_TYPES.TOKEN_TRANSFERRED, this.handleTokenTransferred.bind(this));
    
    // Guild events
    eventManager.registerHandler(EVENT_TYPES.GUILD_CREATED, this.handleGuildCreated.bind(this));
    eventManager.registerHandler(EVENT_TYPES.GUILD_JOINED, this.handleGuildJoined.bind(this));
    
    // Social events
    eventManager.registerHandler(EVENT_TYPES.FRIEND_REQUEST_SENT, this.handleFriendRequestSent.bind(this));
    eventManager.registerHandler(EVENT_TYPES.FRIEND_REQUEST_ACCEPTED, this.handleFriendRequestAccepted.bind(this));
  }

  /**
   * Send notification to player
   */
  sendNotification(playerId, notification) {
    const notificationData = {
      id: this.generateNotificationId(),
      playerId,
      type: notification.type || NOTIFICATION_TYPES.INFO,
      priority: notification.priority || NOTIFICATION_PRIORITIES.NORMAL,
      title: notification.title,
      message: notification.message,
      data: notification.data || {},
      read: false,
      createdAt: Date.now(),
      expiresAt: Date.now() + (notification.expiresIn || this.notificationExpiry)
    };

    if (!this.notifications.has(playerId)) {
      this.notifications.set(playerId, []);
    }

    const playerNotifications = this.notifications.get(playerId);
    playerNotifications.push(notificationData);

    // Limit notifications per player
    if (playerNotifications.length > this.maxNotificationsPerPlayer) {
      playerNotifications.splice(0, playerNotifications.length - this.maxNotificationsPerPlayer);
    }

    // Emit notification sent event
    eventManager.emit('notification.sent', {
      playerId,
      notification: notificationData
    });

    logger.info('Notification sent', { 
      playerId, 
      notificationId: notificationData.id,
      type: notificationData.type,
      priority: notificationData.priority
    });

    return notificationData;
  }

  /**
   * Get notifications for player
   */
  getNotifications(playerId, options = {}) {
    const playerNotifications = this.notifications.get(playerId) || [];
    let filteredNotifications = [...playerNotifications];

    // Filter by read status
    if (options.read !== undefined) {
      filteredNotifications = filteredNotifications.filter(n => n.read === options.read);
    }

    // Filter by type
    if (options.type) {
      filteredNotifications = filteredNotifications.filter(n => n.type === options.type);
    }

    // Filter by priority
    if (options.priority) {
      filteredNotifications = filteredNotifications.filter(n => n.priority === options.priority);
    }

    // Sort by creation time (newest first)
    filteredNotifications.sort((a, b) => b.createdAt - a.createdAt);

    // Limit results
    if (options.limit) {
      filteredNotifications = filteredNotifications.slice(0, options.limit);
    }

    return filteredNotifications;
  }

  /**
   * Mark notification as read
   */
  markAsRead(playerId, notificationId) {
    const playerNotifications = this.notifications.get(playerId);
    if (!playerNotifications) {
      return false;
    }

    const notification = playerNotifications.find(n => n.id === notificationId);
    if (!notification) {
      return false;
    }

    notification.read = true;
    notification.readAt = Date.now();

    // Emit notification read event
    eventManager.emit('notification.read', {
      playerId,
      notificationId
    });

    logger.debug('Notification marked as read', { playerId, notificationId });
    return true;
  }

  /**
   * Mark all notifications as read
   */
  markAllAsRead(playerId) {
    const playerNotifications = this.notifications.get(playerId);
    if (!playerNotifications) {
      return 0;
    }

    let count = 0;
    for (const notification of playerNotifications) {
      if (!notification.read) {
        notification.read = true;
        notification.readAt = Date.now();
        count++;
      }
    }

    // Emit all notifications read event
    eventManager.emit('notification.all_read', {
      playerId,
      count
    });

    logger.info('All notifications marked as read', { playerId, count });
    return count;
  }

  /**
   * Delete notification
   */
  deleteNotification(playerId, notificationId) {
    const playerNotifications = this.notifications.get(playerId);
    if (!playerNotifications) {
      return false;
    }

    const index = playerNotifications.findIndex(n => n.id === notificationId);
    if (index === -1) {
      return false;
    }

    playerNotifications.splice(index, 1);

    // Emit notification deleted event
    eventManager.emit('notification.deleted', {
      playerId,
      notificationId
    });

    logger.debug('Notification deleted', { playerId, notificationId });
    return true;
  }

  /**
   * Clear expired notifications
   */
  clearExpiredNotifications(playerId = null) {
    const now = Date.now();
    let totalCleared = 0;

    if (playerId) {
      const playerNotifications = this.notifications.get(playerId);
      if (playerNotifications) {
        const initialLength = playerNotifications.length;
        const filtered = playerNotifications.filter(n => n.expiresAt > now);
        this.notifications.set(playerId, filtered);
        totalCleared = initialLength - filtered.length;
      }
    } else {
      for (const [pid, playerNotifications] of this.notifications) {
        const initialLength = playerNotifications.length;
        const filtered = playerNotifications.filter(n => n.expiresAt > now);
        this.notifications.set(pid, filtered);
        totalCleared += initialLength - filtered.length;
      }
    }

    if (totalCleared > 0) {
      logger.info('Expired notifications cleared', { playerId, count: totalCleared });
    }

    return totalCleared;
  }

  /**
   * Get notification count for player
   */
  getNotificationCount(playerId, unreadOnly = true) {
    const playerNotifications = this.notifications.get(playerId) || [];
    
    if (unreadOnly) {
      return playerNotifications.filter(n => !n.read).length;
    }
    
    return playerNotifications.length;
  }

  /**
   * Handle character created event
   */
  handleCharacterCreated(eventData) {
    const { playerId, character } = eventData.data;
    
    this.sendNotification(playerId, {
      type: NOTIFICATION_TYPES.SUCCESS,
      priority: NOTIFICATION_PRIORITIES.HIGH,
      title: 'Character Created',
      message: `Welcome to Noodles RPG, ${character.name}!`,
      data: { characterId: character.characterId, characterName: character.name }
    });
  }

  /**
   * Handle character level up event
   */
  handleCharacterLevelUp(eventData) {
    const { playerId, newLevel, oldLevel } = eventData.data;
    
    this.sendNotification(playerId, {
      type: NOTIFICATION_TYPES.SUCCESS,
      priority: NOTIFICATION_PRIORITIES.HIGH,
      title: 'Level Up!',
      message: `Congratulations! You reached level ${newLevel}!`,
      data: { newLevel, oldLevel }
    });
  }

  /**
   * Handle character died event
   */
  handleCharacterDied(eventData) {
    const { playerId, cause } = eventData.data;
    
    this.sendNotification(playerId, {
      type: NOTIFICATION_TYPES.WARNING,
      priority: NOTIFICATION_PRIORITIES.HIGH,
      title: 'Character Died',
      message: `Your character has died! Cause: ${cause}`,
      data: { cause }
    });
  }

  /**
   * Handle battle started event
   */
  handleBattleStarted(eventData) {
    const { participants } = eventData.data;
    
    participants.forEach(playerId => {
      this.sendNotification(playerId, {
        type: NOTIFICATION_TYPES.BATTLE,
        priority: NOTIFICATION_PRIORITIES.NORMAL,
        title: 'Battle Started',
        message: 'A battle has begun!',
        data: { battleId: eventData.data.battleId }
      });
    });
  }

  /**
   * Handle battle ended event
   */
  handleBattleEnded(eventData) {
    const { participants, winner } = eventData.data;
    
    participants.forEach(playerId => {
      const isWinner = playerId === winner;
      this.sendNotification(playerId, {
        type: isWinner ? NOTIFICATION_TYPES.SUCCESS : NOTIFICATION_TYPES.INFO,
        priority: NOTIFICATION_PRIORITIES.NORMAL,
        title: isWinner ? 'Victory!' : 'Defeat',
        message: isWinner ? 'You won the battle!' : 'You were defeated in battle.',
        data: { battleId: eventData.data.battleId, isWinner }
      });
    });
  }

  /**
   * Handle NFT minted event
   */
  handleNFTMinted(eventData) {
    const { ownerId, assetType } = eventData.data;
    
    this.sendNotification(ownerId, {
      type: NOTIFICATION_TYPES.SUCCESS,
      priority: NOTIFICATION_PRIORITIES.NORMAL,
      title: 'NFT Minted',
      message: `New ${assetType} NFT minted!`,
      data: { nftId: eventData.data.nftId, assetType }
    });
  }

  /**
   * Handle NFT sold event
   */
  handleNFTSold(eventData) {
    const { sellerId, buyerId, price, assetType } = eventData.data;
    
    this.sendNotification(sellerId, {
      type: NOTIFICATION_TYPES.ECONOMY,
      priority: NOTIFICATION_PRIORITIES.NORMAL,
      title: 'NFT Sold',
      message: `Your ${assetType} NFT sold for ${price} gold!`,
      data: { nftId: eventData.data.nftId, price, assetType }
    });
    
    this.sendNotification(buyerId, {
      type: NOTIFICATION_TYPES.ECONOMY,
      priority: NOTIFICATION_PRIORITIES.NORMAL,
      title: 'NFT Purchased',
      message: `You purchased ${assetType} NFT for ${price} gold!`,
      data: { nftId: eventData.data.nftId, price, assetType }
    });
  }

  /**
   * Handle token transferred event
   */
  handleTokenTransferred(eventData) {
    const { fromPlayerId, toPlayerId, amount } = eventData.data;
    
    this.sendNotification(fromPlayerId, {
      type: NOTIFICATION_TYPES.ECONOMY,
      priority: NOTIFICATION_PRIORITIES.NORMAL,
      title: 'Tokens Sent',
      message: `You sent ${amount} tokens`,
      data: { amount, toPlayerId }
    });
    
    this.sendNotification(toPlayerId, {
      type: NOTIFICATION_TYPES.ECONOMY,
      priority: NOTIFICATION_PRIORITIES.NORMAL,
      title: 'Tokens Received',
      message: `You received ${amount} tokens`,
      data: { amount, fromPlayerId }
    });
  }

  /**
   * Handle guild created event
   */
  handleGuildCreated(eventData) {
    const { leaderId, guildName } = eventData.data;
    
    this.sendNotification(leaderId, {
      type: NOTIFICATION_TYPES.SUCCESS,
      priority: NOTIFICATION_PRIORITIES.HIGH,
      title: 'Guild Created',
      message: `Guild "${guildName}" created successfully!`,
      data: { guildId: eventData.data.guildId, guildName }
    });
  }

  /**
   * Handle guild joined event
   */
  handleGuildJoined(eventData) {
    const { playerId, guildName } = eventData.data;
    
    this.sendNotification(playerId, {
      type: NOTIFICATION_TYPES.SOCIAL,
      priority: NOTIFICATION_PRIORITIES.NORMAL,
      title: 'Guild Joined',
      message: `Welcome to guild "${guildName}"!`,
      data: { guildId: eventData.data.guildId, guildName }
    });
  }

  /**
   * Handle friend request sent event
   */
  handleFriendRequestSent(eventData) {
    const { toPlayerId, fromPlayerName } = eventData.data;
    
    this.sendNotification(toPlayerId, {
      type: NOTIFICATION_TYPES.SOCIAL,
      priority: NOTIFICATION_PRIORITIES.NORMAL,
      title: 'Friend Request',
      message: `${fromPlayerName} wants to be your friend!`,
      data: { fromPlayerId: eventData.data.fromPlayerId, fromPlayerName }
    });
  }

  /**
   * Handle friend request accepted event
   */
  handleFriendRequestAccepted(eventData) {
    const { fromPlayerId, toPlayerId, toPlayerName } = eventData.data;
    
    this.sendNotification(fromPlayerId, {
      type: NOTIFICATION_TYPES.SOCIAL,
      priority: NOTIFICATION_PRIORITIES.NORMAL,
      title: 'Friend Request Accepted',
      message: `${toPlayerName} accepted your friend request!`,
      data: { toPlayerId, toPlayerName }
    });
  }

  /**
   * Generate unique notification ID
   */
  generateNotificationId() {
    return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get notification statistics
   */
  getNotificationStatistics() {
    const stats = {
      totalNotifications: 0,
      unreadNotifications: 0,
      notificationsByType: {},
      notificationsByPriority: {},
      playersWithNotifications: 0
    };

    for (const [playerId, playerNotifications] of this.notifications) {
      if (playerNotifications.length > 0) {
        stats.playersWithNotifications++;
      }

      for (const notification of playerNotifications) {
        stats.totalNotifications++;
        
        if (!notification.read) {
          stats.unreadNotifications++;
        }

        stats.notificationsByType[notification.type] = 
          (stats.notificationsByType[notification.type] || 0) + 1;
        
        stats.notificationsByPriority[notification.priority] = 
          (stats.notificationsByPriority[notification.priority] || 0) + 1;
      }
    }

    return stats;
  }
}

/**
 * Create notification system instance
 */
const notificationSystem = new NotificationSystem();

module.exports = {
  NotificationSystem,
  notificationSystem,
  NOTIFICATION_TYPES,
  NOTIFICATION_PRIORITIES
};
