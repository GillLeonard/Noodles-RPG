// Database utilities for the Noodles RPG game

const mongoose = require('mongoose');
const { logger } = require('./logger');

/**
 * Database configuration
 */
const DB_CONFIG = {
  // Connection options
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  bufferMaxEntries: 0,
  bufferCommands: false,
  
  // Retry options
  maxRetries: 3,
  retryDelay: 1000,
  
  // Index options
  autoIndex: process.env.NODE_ENV !== 'production',
  autoCreate: true
};

/**
 * Database connection manager
 */
class DatabaseManager {
  constructor() {
    this.connection = null;
    this.isConnected = false;
    this.retryCount = 0;
    this.retryTimer = null;
  }

  /**
   * Connect to MongoDB
   */
  async connect(uri) {
    try {
      if (this.isConnected) {
        logger.info('Database already connected');
        return this.connection;
      }

      logger.info('Connecting to MongoDB...');
      
      this.connection = await mongoose.connect(uri, DB_CONFIG);
      this.isConnected = true;
      this.retryCount = 0;
      
      logger.info('Successfully connected to MongoDB');
      
      // Set up connection event listeners
      this.setupEventListeners();
      
      return this.connection;
    } catch (error) {
      logger.error('Failed to connect to MongoDB', { error: error.message });
      await this.handleConnectionError(error);
      throw error;
    }
  }

  /**
   * Disconnect from MongoDB
   */
  async disconnect() {
    try {
      if (this.connection && this.isConnected) {
        await mongoose.disconnect();
        this.isConnected = false;
        this.connection = null;
        
        if (this.retryTimer) {
          clearTimeout(this.retryTimer);
          this.retryTimer = null;
        }
        
        logger.info('Disconnected from MongoDB');
      }
    } catch (error) {
      logger.error('Error disconnecting from MongoDB', { error: error.message });
    }
  }

  /**
   * Setup connection event listeners
   */
  setupEventListeners() {
    if (!this.connection) return;

    // Connection events
    mongoose.connection.on('connected', () => {
      logger.info('MongoDB connection established');
      this.isConnected = true;
    });

    mongoose.connection.on('error', (error) => {
      logger.error('MongoDB connection error', { error: error.message });
      this.isConnected = false;
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
      this.isConnected = false;
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconnected');
      this.isConnected = true;
    });

    // Process termination events
    process.on('SIGINT', async () => {
      logger.info('Received SIGINT, closing MongoDB connection');
      await this.disconnect();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      logger.info('Received SIGTERM, closing MongoDB connection');
      await this.disconnect();
      process.exit(0);
    });
  }

  /**
   * Handle connection errors with retry logic
   */
  async handleConnectionError(error) {
    if (this.retryCount < DB_CONFIG.maxRetries) {
      this.retryCount++;
      const delay = DB_CONFIG.retryDelay * this.retryCount;
      
      logger.warn(`Retrying connection in ${delay}ms (attempt ${this.retryCount}/${DB_CONFIG.maxRetries})`);
      
      this.retryTimer = setTimeout(async () => {
        try {
          await this.connect(process.env.MONGODB_URI);
        } catch (retryError) {
          logger.error('Retry connection failed', { error: retryError.message });
        }
      }, delay);
    } else {
      logger.error('Max retry attempts reached, giving up');
    }
  }

  /**
   * Get connection status
   */
  getStatus() {
    return {
      isConnected: this.isConnected,
      retryCount: this.retryCount,
      readyState: this.connection ? this.connection.readyState : 0
    };
  }

  /**
   * Health check
   */
  async healthCheck() {
    try {
      if (!this.isConnected) {
        return { status: 'disconnected', message: 'Database not connected' };
      }

      // Ping the database
      await mongoose.connection.db.admin().ping();
      
      return { 
        status: 'healthy', 
        message: 'Database connection is healthy',
        readyState: this.connection.readyState
      };
    } catch (error) {
      logger.error('Database health check failed', { error: error.message });
      return { 
        status: 'unhealthy', 
        message: 'Database health check failed',
        error: error.message
      };
    }
  }
}

/**
 * Database utilities
 */
const databaseUtils = {
  /**
   * Create database indexes
   */
  createIndexes: async () => {
    try {
      logger.info('Creating database indexes...');
      
      // Character indexes
      await mongoose.connection.db.collection('characters').createIndex({ characterId: 1 }, { unique: true });
      await mongoose.connection.db.collection('characters').createIndex({ playerId: 1 });
      await mongoose.connection.db.collection('characters').createIndex({ blockchainAddress: 1 });
      
      // Player indexes
      await mongoose.connection.db.collection('players').createIndex({ playerId: 1 }, { unique: true });
      await mongoose.connection.db.collection('players').createIndex({ username: 1 }, { unique: true });
      await mongoose.connection.db.collection('players').createIndex({ email: 1 }, { unique: true });
      await mongoose.connection.db.collection('players').createIndex({ blockchainAddress: 1 });
      
      // NFT indexes
      await mongoose.connection.db.collection('nfts').createIndex({ nftId: 1 }, { unique: true });
      await mongoose.connection.db.collection('nfts').createIndex({ ownerId: 1 });
      await mongoose.connection.db.collection('nfts').createIndex({ assetType: 1 });
      await mongoose.connection.db.collection('nfts').createIndex({ isListed: 1 });
      await mongoose.connection.db.collection('nfts').createIndex({ tokenId: 1 });
      
      // Item indexes
      await mongoose.connection.db.collection('items').createIndex({ itemId: 1 }, { unique: true });
      await mongoose.connection.db.collection('items').createIndex({ itemType: 1 });
      await mongoose.connection.db.collection('items').createIndex({ rarity: 1 });
      await mongoose.connection.db.collection('items').createIndex({ requiredLevel: 1 });
      
      // Battle indexes
      await mongoose.connection.db.collection('battles').createIndex({ battleId: 1 }, { unique: true });
      await mongoose.connection.db.collection('battles').createIndex({ status: 1 });
      await mongoose.connection.db.collection('battles').createIndex({ participants: 1 });
      await mongoose.connection.db.collection('battles').createIndex({ startTime: 1 });
      
      // Dungeon indexes
      await mongoose.connection.db.collection('dungeons').createIndex({ dungeonId: 1 }, { unique: true });
      await mongoose.connection.db.collection('dungeons').createIndex({ difficulty: 1 });
      await mongoose.connection.db.collection('dungeons').createIndex({ requiredLevel: 1 });
      
      // Token indexes
      await mongoose.connection.db.collection('tokens').createIndex({ tokenId: 1 }, { unique: true });
      await mongoose.connection.db.collection('tokens').createIndex({ type: 1 });
      await mongoose.connection.db.collection('tokens').createIndex({ contractAddress: 1 });
      
      // Transaction indexes
      await mongoose.connection.db.collection('transactions').createIndex({ transactionId: 1 }, { unique: true });
      await mongoose.connection.db.collection('transactions').createIndex({ fromPlayerId: 1 });
      await mongoose.connection.db.collection('transactions').createIndex({ toPlayerId: 1 });
      await mongoose.connection.db.collection('transactions').createIndex({ tokenId: 1 });
      await mongoose.connection.db.collection('transactions').createIndex({ type: 1 });
      await mongoose.connection.db.collection('transactions').createIndex({ timestamp: 1 });
      
      // Guild indexes
      await mongoose.connection.db.collection('guilds').createIndex({ guildId: 1 }, { unique: true });
      await mongoose.connection.db.collection('guilds').createIndex({ name: 1 }, { unique: true });
      await mongoose.connection.db.collection('guilds').createIndex({ leaderId: 1 });
      await mongoose.connection.db.collection('guilds').createIndex({ members: 1 });
      
      // Friend indexes
      await mongoose.connection.db.collection('friends').createIndex({ friendshipId: 1 }, { unique: true });
      await mongoose.connection.db.collection('friends').createIndex({ player1Id: 1 });
      await mongoose.connection.db.collection('friends').createIndex({ player2Id: 1 });
      await mongoose.connection.db.collection('friends').createIndex({ status: 1 });
      
      logger.info('Database indexes created successfully');
    } catch (error) {
      logger.error('Failed to create database indexes', { error: error.message });
      throw error;
    }
  },

  /**
   * Drop all indexes
   */
  dropIndexes: async () => {
    try {
      logger.info('Dropping database indexes...');
      
      const collections = [
        'characters', 'players', 'nfts', 'items', 'battles', 
        'dungeons', 'tokens', 'transactions', 'guilds', 'friends'
      ];
      
      for (const collectionName of collections) {
        try {
          await mongoose.connection.db.collection(collectionName).dropIndexes();
        } catch (error) {
          // Collection might not exist or have no indexes
          logger.debug(`No indexes to drop for collection: ${collectionName}`);
        }
      }
      
      logger.info('Database indexes dropped successfully');
    } catch (error) {
      logger.error('Failed to drop database indexes', { error: error.message });
      throw error;
    }
  },

  /**
   * Get collection statistics
   */
  getCollectionStats: async () => {
    try {
      const stats = {};
      const collections = [
        'characters', 'players', 'nfts', 'items', 'battles', 
        'dungeons', 'tokens', 'transactions', 'guilds', 'friends'
      ];
      
      for (const collectionName of collections) {
        try {
          const collection = mongoose.connection.db.collection(collectionName);
          const count = await collection.countDocuments();
          const indexes = await collection.indexes();
          
          stats[collectionName] = {
            count,
            indexes: indexes.length
          };
        } catch (error) {
          stats[collectionName] = {
            count: 0,
            indexes: 0,
            error: error.message
          };
        }
      }
      
      return stats;
    } catch (error) {
      logger.error('Failed to get collection statistics', { error: error.message });
      throw error;
    }
  },

  /**
   * Backup database
   */
  backup: async (backupPath = './backups') => {
    try {
      logger.info('Starting database backup...');
      
      // This is a simplified backup - in production, use mongodump
      const collections = [
        'characters', 'players', 'nfts', 'items', 'battles', 
        'dungeons', 'tokens', 'transactions', 'guilds', 'friends'
      ];
      
      const backup = {
        timestamp: new Date(),
        collections: {}
      };
      
      for (const collectionName of collections) {
        try {
          const collection = mongoose.connection.db.collection(collectionName);
          const documents = await collection.find({}).toArray();
          backup.collections[collectionName] = documents;
        } catch (error) {
          logger.warn(`Failed to backup collection ${collectionName}`, { error: error.message });
        }
      }
      
      // Save backup to file
      const fs = require('fs');
      const path = require('path');
      
      if (!fs.existsSync(backupPath)) {
        fs.mkdirSync(backupPath, { recursive: true });
      }
      
      const filename = `backup_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      const filepath = path.join(backupPath, filename);
      
      fs.writeFileSync(filepath, JSON.stringify(backup, null, 2));
      
      logger.info(`Database backup completed: ${filepath}`);
      return filepath;
    } catch (error) {
      logger.error('Database backup failed', { error: error.message });
      throw error;
    }
  },

  /**
   * Restore database from backup
   */
  restore: async (backupPath) => {
    try {
      logger.info(`Restoring database from backup: ${backupPath}`);
      
      const fs = require('fs');
      const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
      
      for (const [collectionName, documents] of Object.entries(backup.collections)) {
        if (documents && documents.length > 0) {
          const collection = mongoose.connection.db.collection(collectionName);
          
          // Clear existing documents
          await collection.deleteMany({});
          
          // Insert backup documents
          await collection.insertMany(documents);
          
          logger.info(`Restored ${documents.length} documents to ${collectionName}`);
        }
      }
      
      logger.info('Database restore completed');
    } catch (error) {
      logger.error('Database restore failed', { error: error.message });
      throw error;
    }
  }
};

/**
 * Create database manager instance
 */
const dbManager = new DatabaseManager();

/**
 * Database middleware
 */
const databaseMiddleware = (req, res, next) => {
  req.db = {
    manager: dbManager,
    utils: databaseUtils,
    connection: mongoose.connection
  };
  next();
};

module.exports = {
  DatabaseManager,
  databaseUtils,
  dbManager,
  databaseMiddleware,
  DB_CONFIG
};
