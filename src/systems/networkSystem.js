// Network system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');
const WebSocket = require('ws');
const http = require('http');
const url = require('url');

/**
 * Connection types
 */
const CONNECTION_TYPES = {
  WEBSOCKET: 'websocket',
  HTTP: 'http',
  TCP: 'tcp',
  UDP: 'udp',
  P2P: 'p2p'
};

/**
 * Connection status
 */
const CONNECTION_STATUS = {
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  RECONNECTING: 'reconnecting',
  FAILED: 'failed',
  TIMEOUT: 'timeout'
};

/**
 * Message types
 */
const MESSAGE_TYPES = {
  HEARTBEAT: 'heartbeat',
  AUTHENTICATION: 'authentication',
  GAME_STATE: 'game_state',
  PLAYER_ACTION: 'player_action',
  CHAT: 'chat',
  NOTIFICATION: 'notification',
  ERROR: 'error',
  PING: 'ping',
  PONG: 'pong'
};

/**
 * Network system class
 */
class NetworkSystem {
  constructor() {
    this.connections = new Map();
    this.connectionConfigs = new Map();
    this.messageHandlers = new Map();
    this.connectionHistory = [];
    this.initializeDefaultConfigs();
  }

  /**
   * Initialize default network configurations
   */
  initializeDefaultConfigs() {
    // WebSocket configuration
    this.addConnectionConfig('websocket', {
      name: 'WebSocket Connection',
      description: 'WebSocket connection for real-time communication',
      type: CONNECTION_TYPES.WEBSOCKET,
      port: 8080,
      enabled: true,
      maxConnections: 1000,
      heartbeatInterval: 30000, // 30 seconds
      timeout: 60000, // 60 seconds
      compression: true,
      encryption: false
    });

    // HTTP configuration
    this.addConnectionConfig('http', {
      name: 'HTTP Connection',
      description: 'HTTP connection for API requests',
      type: CONNECTION_TYPES.HTTP,
      port: 3000,
      enabled: true,
      maxConnections: 5000,
      timeout: 30000, // 30 seconds
      compression: true,
      encryption: false
    });

    // P2P configuration
    this.addConnectionConfig('p2p', {
      name: 'P2P Connection',
      description: 'Peer-to-peer connection for direct communication',
      type: CONNECTION_TYPES.P2P,
      enabled: true,
      maxConnections: 100,
      timeout: 10000, // 10 seconds
      compression: true,
      encryption: true
    });

    logger.info('Network system initialized with default configurations');
  }

  /**
   * Add connection configuration
   */
  addConnectionConfig(configId, configData) {
    const config = {
      configId,
      name: configData.name,
      description: configData.description,
      type: configData.type,
      port: configData.port,
      enabled: configData.enabled !== false,
      maxConnections: configData.maxConnections || 1000,
      heartbeatInterval: configData.heartbeatInterval || 30000,
      timeout: configData.timeout || 60000,
      compression: configData.compression || false,
      encryption: configData.encryption || false,
      createdAt: Date.now()
    };

    this.connectionConfigs.set(configId, config);
    logger.info('Connection configuration added', { configId, name: config.name });
  }

  /**
   * Create connection
   */
  createConnection(connectionId, configId, options = {}) {
    const config = this.connectionConfigs.get(configId);
    if (!config) {
      throw new Error('Connection configuration not found');
    }

    if (!config.enabled) {
      throw new Error('Connection configuration is disabled');
    }

    const connection = {
      connectionId,
      configId,
      type: config.type,
      status: CONNECTION_STATUS.CONNECTING,
      createdAt: Date.now(),
      lastActivity: Date.now(),
      messageCount: 0,
      errorCount: 0,
      metadata: {
        userAgent: options.userAgent || 'Unknown',
        ip: options.ip || '127.0.0.1',
        port: options.port || config.port,
        userId: options.userId || null
      }
    };

    this.connections.set(connectionId, connection);

    // Emit connection created event
    eventManager.emit('network.connection_created', {
      connectionId,
      configId,
      type: config.type
    });

    logger.info('Connection created', {
      connectionId,
      configId,
      type: config.type
    });

    return connection;
  }

  /**
   * Connect to server
   */
  async connectToServer(connectionId, configId, serverUrl, options = {}) {
    const connection = this.createConnection(connectionId, configId, options);
    const config = this.connectionConfigs.get(configId);

    try {
      switch (config.type) {
        case CONNECTION_TYPES.WEBSOCKET:
          await this.connectWebSocket(connection, serverUrl, options);
          break;
        case CONNECTION_TYPES.HTTP:
          await this.connectHTTP(connection, serverUrl, options);
          break;
        case CONNECTION_TYPES.P2P:
          await this.connectP2P(connection, serverUrl, options);
          break;
        default:
          throw new Error(`Unsupported connection type: ${config.type}`);
      }

      connection.status = CONNECTION_STATUS.CONNECTED;
      connection.lastActivity = Date.now();

      // Emit connection established event
      eventManager.emit('network.connection_established', {
        connectionId,
        configId,
        type: config.type
      });

      logger.info('Connection established', {
        connectionId,
        configId,
        type: config.type
      });

    } catch (error) {
      connection.status = CONNECTION_STATUS.FAILED;
      connection.error = error.message;

      // Emit connection failed event
      eventManager.emit('network.connection_failed', {
        connectionId,
        configId,
        type: config.type,
        error: error.message
      });

      logger.error('Connection failed', {
        connectionId,
        configId,
        type: config.type,
        error: error.message
      });
    }

    return connection;
  }

  /**
   * Connect WebSocket
   */
  async connectWebSocket(connection, serverUrl, options) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(serverUrl, {
        headers: options.headers || {},
        handshakeTimeout: connection.timeout || 60000
      });

      ws.on('open', () => {
        connection.socket = ws;
        resolve();
      });

      ws.on('message', (data) => {
        this.handleMessage(connection.connectionId, data);
      });

      ws.on('close', (code, reason) => {
        connection.status = CONNECTION_STATUS.DISCONNECTED;
        logger.info('WebSocket connection closed', {
          connectionId: connection.connectionId,
          code,
          reason: reason.toString()
        });
      });

      ws.on('error', (error) => {
        connection.error = error.message;
        reject(error);
      });
    });
  }

  /**
   * Connect HTTP
   */
  async connectHTTP(connection, serverUrl, options) {
    // Simulate HTTP connection
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    connection.socket = {
      type: 'http',
      url: serverUrl,
      options
    };
  }

  /**
   * Connect P2P
   */
  async connectP2P(connection, serverUrl, options) {
    // Simulate P2P connection
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    connection.socket = {
      type: 'p2p',
      url: serverUrl,
      options
    };
  }

  /**
   * Send message
   */
  async sendMessage(connectionId, message, options = {}) {
    const connection = this.connections.get(connectionId);
    if (!connection) {
      throw new Error('Connection not found');
    }

    if (connection.status !== CONNECTION_STATUS.CONNECTED) {
      throw new Error('Connection not connected');
    }

    const messageData = {
      id: this.generateMessageId(),
      type: message.type || MESSAGE_TYPES.GAME_STATE,
      data: message.data || {},
      timestamp: Date.now(),
      connectionId,
      options
    };

    try {
      await this.sendMessageByType(connection, messageData);
      
      connection.messageCount++;
      connection.lastActivity = Date.now();

      // Emit message sent event
      eventManager.emit('network.message_sent', {
        connectionId,
        messageId: messageData.id,
        type: messageData.type
      });

      logger.debug('Message sent', {
        connectionId,
        messageId: messageData.id,
        type: messageData.type
      });

    } catch (error) {
      connection.errorCount++;
      connection.error = error.message;

      // Emit message failed event
      eventManager.emit('network.message_failed', {
        connectionId,
        messageId: messageData.id,
        type: messageData.type,
        error: error.message
      });

      logger.error('Message send failed', {
        connectionId,
        messageId: messageData.id,
        type: messageData.type,
        error: error.message
      });

      throw error;
    }
  }

  /**
   * Send message by type
   */
  async sendMessageByType(connection, messageData) {
    switch (connection.type) {
      case CONNECTION_TYPES.WEBSOCKET:
        if (connection.socket && connection.socket.readyState === WebSocket.OPEN) {
          connection.socket.send(JSON.stringify(messageData));
        } else {
          throw new Error('WebSocket not connected');
        }
        break;
      case CONNECTION_TYPES.HTTP:
        // Simulate HTTP message sending
        await new Promise(resolve => setTimeout(resolve, 100));
        break;
      case CONNECTION_TYPES.P2P:
        // Simulate P2P message sending
        await new Promise(resolve => setTimeout(resolve, 200));
        break;
      default:
        throw new Error(`Unsupported connection type: ${connection.type}`);
    }
  }

  /**
   * Handle message
   */
  handleMessage(connectionId, data) {
    const connection = this.connections.get(connectionId);
    if (!connection) return;

    try {
      const message = JSON.parse(data);
      connection.lastActivity = Date.now();

      // Emit message received event
      eventManager.emit('network.message_received', {
        connectionId,
        messageId: message.id,
        type: message.type
      });

      // Handle message by type
      this.handleMessageByType(connectionId, message);

      logger.debug('Message received', {
        connectionId,
        messageId: message.id,
        type: message.type
      });

    } catch (error) {
      connection.errorCount++;
      connection.error = error.message;

      logger.error('Message handling failed', {
        connectionId,
        error: error.message
      });
    }
  }

  /**
   * Handle message by type
   */
  handleMessageByType(connectionId, message) {
    const handler = this.messageHandlers.get(message.type);
    if (handler) {
      handler(connectionId, message);
    } else {
      logger.warn('No handler for message type', {
        connectionId,
        messageType: message.type
      });
    }
  }

  /**
   * Register message handler
   */
  registerMessageHandler(messageType, handler) {
    this.messageHandlers.set(messageType, handler);
    logger.info('Message handler registered', { messageType });
  }

  /**
   * Unregister message handler
   */
  unregisterMessageHandler(messageType) {
    this.messageHandlers.delete(messageType);
    logger.info('Message handler unregistered', { messageType });
  }

  /**
   * Disconnect connection
   */
  async disconnectConnection(connectionId) {
    const connection = this.connections.get(connectionId);
    if (!connection) {
      throw new Error('Connection not found');
    }

    try {
      if (connection.socket) {
        switch (connection.type) {
          case CONNECTION_TYPES.WEBSOCKET:
            connection.socket.close();
            break;
          case CONNECTION_TYPES.HTTP:
            // Simulate HTTP disconnection
            await new Promise(resolve => setTimeout(resolve, 100));
            break;
          case CONNECTION_TYPES.P2P:
            // Simulate P2P disconnection
            await new Promise(resolve => setTimeout(resolve, 200));
            break;
        }
      }

      connection.status = CONNECTION_STATUS.DISCONNECTED;
      connection.lastActivity = Date.now();

      // Emit connection disconnected event
      eventManager.emit('network.connection_disconnected', {
        connectionId,
        type: connection.type
      });

      logger.info('Connection disconnected', {
        connectionId,
        type: connection.type
      });

    } catch (error) {
      connection.error = error.message;
      logger.error('Connection disconnect failed', {
        connectionId,
        error: error.message
      });
    }
  }

  /**
   * Get connection
   */
  getConnection(connectionId) {
    return this.connections.get(connectionId);
  }

  /**
   * Get all connections
   */
  getAllConnections() {
    return Array.from(this.connections.values());
  }

  /**
   * Get connections by type
   */
  getConnectionsByType(type) {
    return Array.from(this.connections.values())
      .filter(connection => connection.type === type);
  }

  /**
   * Get active connections
   */
  getActiveConnections() {
    return Array.from(this.connections.values())
      .filter(connection => connection.status === CONNECTION_STATUS.CONNECTED);
  }

  /**
   * Get network statistics
   */
  getNetworkStatistics() {
    const connections = this.getAllConnections();
    const configs = Array.from(this.connectionConfigs.values());
    
    const stats = {
      totalConnections: connections.length,
      activeConnections: connections.filter(c => c.status === CONNECTION_STATUS.CONNECTED).length,
      disconnectedConnections: connections.filter(c => c.status === CONNECTION_STATUS.DISCONNECTED).length,
      failedConnections: connections.filter(c => c.status === CONNECTION_STATUS.FAILED).length,
      totalConfigs: configs.length,
      enabledConfigs: configs.filter(c => c.enabled).length,
      byType: {},
      byStatus: {},
      totalMessages: 0,
      totalErrors: 0,
      averageMessageCount: 0,
      averageErrorCount: 0
    };

    // Group by type
    for (const connection of connections) {
      const type = connection.type;
      if (!stats.byType[type]) {
        stats.byType[type] = 0;
      }
      stats.byType[type]++;
    }

    // Group by status
    for (const connection of connections) {
      const status = connection.status;
      if (!stats.byStatus[status]) {
        stats.byStatus[status] = 0;
      }
      stats.byStatus[status]++;
    }

    // Calculate totals
    for (const connection of connections) {
      stats.totalMessages += connection.messageCount;
      stats.totalErrors += connection.errorCount;
    }

    // Calculate averages
    if (connections.length > 0) {
      stats.averageMessageCount = stats.totalMessages / connections.length;
      stats.averageErrorCount = stats.totalErrors / connections.length;
    }

    return stats;
  }

  /**
   * Generate message ID
   */
  generateMessageId() {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Cleanup inactive connections
   */
  cleanupInactiveConnections() {
    const now = Date.now();
    const inactiveThreshold = 5 * 60 * 1000; // 5 minutes

    const inactiveConnections = Array.from(this.connections.values())
      .filter(connection => 
        connection.status === CONNECTION_STATUS.CONNECTED &&
        now - connection.lastActivity > inactiveThreshold
      );

    for (const connection of inactiveConnections) {
      this.disconnectConnection(connection.connectionId);
    }

    if (inactiveConnections.length > 0) {
      logger.info('Inactive connections cleaned up', { count: inactiveConnections.length });
    }
  }

  /**
   * Start heartbeat
   */
  startHeartbeat() {
    setInterval(() => {
      this.sendHeartbeat();
    }, 30000); // 30 seconds

    logger.info('Heartbeat started');
  }

  /**
   * Send heartbeat
   */
  sendHeartbeat() {
    const activeConnections = this.getActiveConnections();
    
    for (const connection of activeConnections) {
      this.sendMessage(connection.connectionId, {
        type: MESSAGE_TYPES.HEARTBEAT,
        data: { timestamp: Date.now() }
      }).catch(error => {
        logger.error('Heartbeat failed', {
          connectionId: connection.connectionId,
          error: error.message
        });
      });
    }
  }

  /**
   * Remove connection
   */
  removeConnection(connectionId) {
    const connection = this.connections.get(connectionId);
    if (connection) {
      this.connections.delete(connectionId);
      
      // Emit connection removed event
      eventManager.emit('network.connection_removed', {
        connectionId,
        type: connection.type
      });

      logger.info('Connection removed', {
        connectionId,
        type: connection.type
      });
    }
  }
}

/**
 * Create network system instance
 */
const networkSystem = new NetworkSystem();

module.exports = {
  NetworkSystem,
  networkSystem,
  CONNECTION_TYPES,
  CONNECTION_STATUS,
  MESSAGE_TYPES
};
