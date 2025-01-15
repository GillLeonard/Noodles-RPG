// Notification service for the Noodles RPG game

const { NOTIFICATION_TYPES, GAME_EVENTS } = require('../constants/gameConstants');
const gameEvents = require('../events/gameEvents');
const logger = require('../utils/logger');
const cache = require('../utils/cache');

/**
 * In-Game Notification Service
 */
class NotificationService {
  constructor() {
    this.subscribers = new Map();
    this.notificationQueue = new Map();
    this.setupEventListeners();
  }

  /**
   * Setup game event listeners
   */
  setupEventListeners() {
    // Character events
    gameEvents.on(GAME_EVENTS.CHARACTER_LEVEL_UP, (data) => {
      this.sendNotification(data.characterId, {
        type: NOTIFICATION_TYPES.SUCCESS,
        title: 'Level Up!',
        message: `Congratulations! You reached level ${data.newLevel}!`,
        data: data,
        priority: 'high'
      });
    });

    gameEvents.on(GAME_EVENTS.CHARACTER_CREATED, (data) => {
      this.sendNotification(data.playerId, {
        type: NOTIFICATION_TYPES.SUCCESS,
        title: 'Character Created',
        message: `Welcome ${data.name} to Noodles RPG!`,
        data: data,
        priority: 'normal'
      });
    });

    // Quest events
    gameEvents.on(GAME_EVENTS.QUEST_COMPLETED, (data) => {
      this.sendNotification(data.characterId, {
        type: NOTIFICATION_TYPES.ACHIEVEMENT,
        title: 'Quest Completed!',
        message: `You completed "${data.questName}"!`,
        data: data,
        priority: 'high'
      });
    });

    gameEvents.on(GAME_EVENTS.QUEST_STARTED, (data) => {
      this.sendNotification(data.characterId, {
        type: NOTIFICATION_TYPES.INFO,
        title: 'Quest Started',
        message: `Started quest: "${data.questName}"`,
        data: data,
        priority: 'normal'
      });
    });

    // Battle events
    gameEvents.on(GAME_EVENTS.BATTLE_WON, (data) => {
      this.sendNotification(data.characterId, {
        type: NOTIFICATION_TYPES.SUCCESS,
        title: 'Victory!',
        message: `You won the battle and gained ${data.experience} experience!`,
        data: data,
        priority: 'high'
      });
    });

    gameEvents.on(GAME_EVENTS.BATTLE_LOST, (data) => {
      this.sendNotification(data.characterId, {
        type: NOTIFICATION_TYPES.WARNING,
        title: 'Defeat',
        message: 'You were defeated in battle. Better luck next time!',
        data: data,
        priority: 'normal'
      });
    });

    // NFT events
    gameEvents.on(GAME_EVENTS.NFT_MINTED, (data) => {
      this.sendNotification(data.ownerId, {
        type: NOTIFICATION_TYPES.SUCCESS,
        title: 'NFT Minted!',
        message: `Successfully minted: ${data.itemName}`,
        data: data,
        priority: 'high'
      });
    });

    gameEvents.on(GAME_EVENTS.NFT_SOLD, (data) => {
      this.sendNotification(data.sellerId, {
        type: NOTIFICATION_TYPES.SUCCESS,
        title: 'NFT Sold!',
        message: `Your ${data.itemName} sold for ${data.price} tokens!`,
        data: data,
        priority: 'high'
      });

      this.sendNotification(data.buyerId, {
        type: NOTIFICATION_TYPES.INFO,
        title: 'NFT Purchased!',
        message: `You purchased ${data.itemName} for ${data.price} tokens!`,
        data: data,
        priority: 'normal'
      });
    });

    // Guild events
    gameEvents.on(GAME_EVENTS.GUILD_JOINED, (data) => {
      this.sendNotification(data.playerId, {
        type: NOTIFICATION_TYPES.SUCCESS,
        title: 'Guild Joined!',
        message: `Welcome to ${data.guildName}!`,
        data: data,
        priority: 'normal'
      });
    });

    gameEvents.on(GAME_EVENTS.GUILD_LEFT, (data) => {
      this.sendNotification(data.playerId, {
        type: NOTIFICATION_TYPES.INFO,
        title: 'Guild Left',
        message: `You left ${data.guildName}`,
        data: data,
        priority: 'low'
      });
    });

    // Friend events
    gameEvents.on(GAME_EVENTS.FRIEND_REQUEST_SENT, (data) => {
      this.sendNotification(data.targetPlayerId, {
        type: NOTIFICATION_TYPES.FRIEND,
        title: 'Friend Request',
        message: `${data.senderName} sent you a friend request`,
        data: data,
        priority: 'normal',
        actionable: true,
        actions: [
          { type: 'accept', label: 'Accept' },
          { type: 'reject', label: 'Reject' }
        ]
      });
    });

    gameEvents.on(GAME_EVENTS.FRIEND_REQUEST_ACCEPTED, (data) => {
      this.sendNotification(data.requesterId, {
        type: NOTIFICATION_TYPES.SUCCESS,
        title: 'Friend Request Accepted',
        message: `${data.accepterName} accepted your friend request!`,
        data: data,
        priority: 'normal'
      });
    });

    // Achievement events
    gameEvents.on(GAME_EVENTS.ACHIEVEMENT_UNLOCKED, (data) => {
      this.sendNotification(data.characterId, {
        type: NOTIFICATION_TYPES.ACHIEVEMENT,
        title: 'Achievement Unlocked!',
        message: `You unlocked: ${data.achievementName}`,
        data: data,
        priority: 'high',
        showModal: true
      });
    });

    // Token events
    gameEvents.on(GAME_EVENTS.TOKEN_TRANSFERRED, (data) => {
      if (data.fromPlayerId) {
        this.sendNotification(data.fromPlayerId, {
          type: NOTIFICATION_TYPES.INFO,
          title: 'Tokens Sent',
          message: `Sent ${data.amount} ${data.tokenSymbol} to ${data.toPlayerName}`,
          data: data,
          priority: 'normal'
        });
      }

      if (data.toPlayerId) {
        this.sendNotification(data.toPlayerId, {
          type: NOTIFICATION_TYPES.SUCCESS,
          title: 'Tokens Received',
          message: `Received ${data.amount} ${data.tokenSymbol} from ${data.fromPlayerName}`,
          data: data,
          priority: 'normal'
        });
      }
    });

    // Item events
    gameEvents.on(GAME_EVENTS.ITEM_EQUIPPED, (data) => {
      this.sendNotification(data.characterId, {
        type: NOTIFICATION_TYPES.INFO,
        title: 'Item Equipped',
        message: `Equipped: ${data.item.name}`,
        data: data,
        priority: 'low'
      });
    });
  }

  /**
   * Send notification to a specific recipient
   */
  sendNotification(recipientId, notification) {
    try {
      const notificationData = {
        id: this.generateNotificationId(),
        recipientId,
        timestamp: new Date(),
        read: false,
        ...notification
      };

      // Add to queue if recipient is not online
      if (!this.isRecipientOnline(recipientId)) {
        this.queueNotification(recipientId, notificationData);
        return;
      }

      // Send immediately if recipient is online
      this.deliverNotification(recipientId, notificationData);

      logger.info('Notification sent', {
        notificationId: notificationData.id,
        recipientId,
        type: notification.type,
        title: notification.title
      });
    } catch (error) {
      logger.error('Error sending notification:', error);
    }
  }

  /**
   * Send bulk notifications
   */
  sendBulkNotification(recipientIds, notification) {
    try {
      recipientIds.forEach(recipientId => {
        this.sendNotification(recipientId, notification);
      });

      logger.info('Bulk notification sent', {
        recipientCount: recipientIds.length,
        type: notification.type,
        title: notification.title
      });
    } catch (error) {
      logger.error('Error sending bulk notification:', error);
    }
  }

  /**
   * Send broadcast notification to all online players
   */
  sendBroadcast(notification) {
    try {
      const onlineRecipients = Array.from(this.subscribers.keys());
      this.sendBulkNotification(onlineRecipients, notification);

      logger.info('Broadcast notification sent', {
        recipientCount: onlineRecipients.length,
        type: notification.type,
        title: notification.title
      });
    } catch (error) {
      logger.error('Error sending broadcast notification:', error);
    }
  }

  /**
   * Send system announcement
   */
  sendSystemAnnouncement(message, priority = 'normal') {
    const announcement = {
      type: NOTIFICATION_TYPES.INFO,
      title: 'System Announcement',
      message,
      priority,
      system: true,
      persistent: true
    };

    this.sendBroadcast(announcement);
  }

  /**
   * Subscribe a recipient to receive notifications
   */
  subscribe(recipientId, connection) {
    this.subscribers.set(recipientId, connection);

    // Deliver any queued notifications
    this.deliverQueuedNotifications(recipientId);

    logger.debug('Notification subscription added', { recipientId });
  }

  /**
   * Unsubscribe a recipient from notifications
   */
  unsubscribe(recipientId) {
    this.subscribers.delete(recipientId);
    logger.debug('Notification subscription removed', { recipientId });
  }

  /**
   * Check if recipient is online
   */
  isRecipientOnline(recipientId) {
    return this.subscribers.has(recipientId);
  }

  /**
   * Queue notification for offline recipient
   */
  queueNotification(recipientId, notification) {
    if (!this.notificationQueue.has(recipientId)) {
      this.notificationQueue.set(recipientId, []);
    }

    const queue = this.notificationQueue.get(recipientId);
    queue.push(notification);

    // Limit queue size to prevent memory issues
    const maxQueueSize = 100;
    if (queue.length > maxQueueSize) {
      queue.shift(); // Remove oldest notification
    }

    // Cache in Redis or database for persistence
    this.persistNotification(notification);
  }

  /**
   * Deliver notification to online recipient
   */
  deliverNotification(recipientId, notification) {
    const connection = this.subscribers.get(recipientId);
    
    if (connection && connection.readyState === 1) { // WebSocket.OPEN
      try {
        connection.send(JSON.stringify({
          type: 'notification',
          data: notification
        }));
      } catch (error) {
        logger.error('Error delivering notification via WebSocket:', error);
        // Fall back to queuing
        this.queueNotification(recipientId, notification);
      }
    }
  }

  /**
   * Deliver all queued notifications to a recipient
   */
  deliverQueuedNotifications(recipientId) {
    const queue = this.notificationQueue.get(recipientId);
    
    if (!queue || queue.length === 0) {
      return;
    }

    queue.forEach(notification => {
      this.deliverNotification(recipientId, notification);
    });

    // Clear queue after delivery
    this.notificationQueue.delete(recipientId);
  }

  /**
   * Get notification history for a recipient
   */
  getNotificationHistory(recipientId, options = {}) {
    try {
      const { page = 1, limit = 20, unreadOnly = false } = options;
      
      // This would typically query a database
      // For now, return from cache or queue
      const cacheKey = `notifications_${recipientId}`;
      let notifications = cache.get(cacheKey) || [];

      if (unreadOnly) {
        notifications = notifications.filter(n => !n.read);
      }

      // Apply pagination
      const skip = (page - 1) * limit;
      const paginatedNotifications = notifications
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(skip, skip + limit);

      return {
        notifications: paginatedNotifications,
        pagination: {
          page,
          limit,
          total: notifications.length,
          pages: Math.ceil(notifications.length / limit)
        }
      };
    } catch (error) {
      logger.error('Error getting notification history:', error);
      throw error;
    }
  }

  /**
   * Mark notification as read
   */
  markAsRead(recipientId, notificationId) {
    try {
      const cacheKey = `notifications_${recipientId}`;
      const notifications = cache.get(cacheKey) || [];
      
      const notification = notifications.find(n => n.id === notificationId);
      if (notification) {
        notification.read = true;
        cache.set(cacheKey, notifications);
      }

      logger.debug('Notification marked as read', { recipientId, notificationId });
    } catch (error) {
      logger.error('Error marking notification as read:', error);
    }
  }

  /**
   * Mark all notifications as read for a recipient
   */
  markAllAsRead(recipientId) {
    try {
      const cacheKey = `notifications_${recipientId}`;
      const notifications = cache.get(cacheKey) || [];
      
      notifications.forEach(notification => {
        notification.read = true;
      });
      
      cache.set(cacheKey, notifications);

      logger.debug('All notifications marked as read', { recipientId });
    } catch (error) {
      logger.error('Error marking all notifications as read:', error);
    }
  }

  /**
   * Delete notification
   */
  deleteNotification(recipientId, notificationId) {
    try {
      const cacheKey = `notifications_${recipientId}`;
      const notifications = cache.get(cacheKey) || [];
      
      const filteredNotifications = notifications.filter(n => n.id !== notificationId);
      cache.set(cacheKey, filteredNotifications);

      logger.debug('Notification deleted', { recipientId, notificationId });
    } catch (error) {
      logger.error('Error deleting notification:', error);
    }
  }

  /**
   * Get unread notification count
   */
  getUnreadCount(recipientId) {
    try {
      const cacheKey = `notifications_${recipientId}`;
      const notifications = cache.get(cacheKey) || [];
      
      return notifications.filter(n => !n.read).length;
    } catch (error) {
      logger.error('Error getting unread count:', error);
      return 0;
    }
  }

  /**
   * Persist notification to database/cache
   */
  persistNotification(notification) {
    try {
      const cacheKey = `notifications_${notification.recipientId}`;
      const notifications = cache.get(cacheKey) || [];
      
      notifications.push(notification);
      
      // Limit stored notifications to prevent memory issues
      const maxStoredNotifications = 1000;
      if (notifications.length > maxStoredNotifications) {
        notifications.shift(); // Remove oldest
      }
      
      cache.set(cacheKey, notifications, 7 * 24 * 60 * 60); // 7 days TTL
    } catch (error) {
      logger.error('Error persisting notification:', error);
    }
  }

  /**
   * Generate unique notification ID
   */
  generateNotificationId() {
    return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Create notification template
   */
  createTemplate(type, template) {
    const templateId = `template_${type}_${Date.now()}`;
    cache.set(`notification_template_${templateId}`, template);
    return templateId;
  }

  /**
   * Send notification from template
   */
  sendFromTemplate(recipientId, templateId, variables = {}) {
    try {
      const template = cache.get(`notification_template_${templateId}`);
      
      if (!template) {
        throw new Error('Notification template not found');
      }

      // Replace variables in template
      const notification = {
        ...template,
        title: this.replaceVariables(template.title, variables),
        message: this.replaceVariables(template.message, variables)
      };

      this.sendNotification(recipientId, notification);
    } catch (error) {
      logger.error('Error sending notification from template:', error);
    }
  }

  /**
   * Replace variables in text
   */
  replaceVariables(text, variables) {
    let result = text;
    Object.keys(variables).forEach(key => {
      const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
      result = result.replace(regex, variables[key]);
    });
    return result;
  }

  /**
   * Send scheduled notification
   */
  scheduleNotification(recipientId, notification, deliveryTime) {
    const delay = deliveryTime.getTime() - Date.now();
    
    if (delay <= 0) {
      // Send immediately if time has passed
      this.sendNotification(recipientId, notification);
      return;
    }

    setTimeout(() => {
      this.sendNotification(recipientId, notification);
    }, delay);

    logger.info('Notification scheduled', {
      recipientId,
      deliveryTime,
      delay,
      type: notification.type
    });
  }

  /**
   * Send reminder notification
   */
  sendReminder(recipientId, message, reminderType = 'general') {
    const reminder = {
      type: NOTIFICATION_TYPES.INFO,
      title: 'Reminder',
      message,
      priority: 'normal',
      reminderType,
      dismissible: true
    };

    this.sendNotification(recipientId, reminder);
  }

  /**
   * Send maintenance notification
   */
  sendMaintenanceNotification(message, startTime, duration) {
    const notification = {
      type: NOTIFICATION_TYPES.WARNING,
      title: 'Scheduled Maintenance',
      message: `${message} Maintenance will begin at ${startTime.toLocaleString()} and last approximately ${duration} minutes.`,
      priority: 'high',
      persistent: true,
      system: true
    };

    this.sendBroadcast(notification);
  }

  /**
   * Clean up expired notifications
   */
  cleanupExpiredNotifications() {
    try {
      const expirationTime = 7 * 24 * 60 * 60 * 1000; // 7 days
      const cutoffTime = new Date(Date.now() - expirationTime);

      // This would typically clean up from database
      // For cache-based implementation, TTL handles this automatically
      
      logger.info('Notification cleanup completed');
    } catch (error) {
      logger.error('Error during notification cleanup:', error);
    }
  }

  /**
   * Get notification statistics
   */
  getStatistics() {
    try {
      return {
        activeSubscribers: this.subscribers.size,
        queuedNotifications: Array.from(this.notificationQueue.values())
          .reduce((total, queue) => total + queue.length, 0),
        totalSent: cache.get('notification_stats_sent') || 0,
        totalQueued: cache.get('notification_stats_queued') || 0
      };
    } catch (error) {
      logger.error('Error getting notification statistics:', error);
      return {
        activeSubscribers: 0,
        queuedNotifications: 0,
        totalSent: 0,
        totalQueued: 0
      };
    }
  }
}

// Export singleton instance
const notificationService = new NotificationService();

module.exports = notificationService;
