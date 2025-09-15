// Data synchronization system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');
const crypto = require('crypto');

/**
 * Sync types
 */
const SYNC_TYPES = {
  FULL: 'full',
  INCREMENTAL: 'incremental',
  DIFFERENTIAL: 'differential',
  REAL_TIME: 'real_time',
  BATCH: 'batch',
  MANUAL: 'manual'
};

/**
 * Sync status
 */
const SYNC_STATUS = {
  PENDING: 'pending',
  RUNNING: 'running',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  CONFLICT: 'conflict'
};

/**
 * Data types
 */
const DATA_TYPES = {
  CHARACTER: 'character',
  PLAYER: 'player',
  NFT: 'nft',
  ITEM: 'item',
  BATTLE: 'battle',
  DUNGEON: 'dungeon',
  TOKEN: 'token',
  TRANSACTION: 'transaction',
  GUILD: 'guild',
  FRIEND: 'friend'
};

/**
 * Sync system class
 */
class SyncSystem {
  constructor() {
    this.syncs = new Map();
    this.syncConfigs = new Map();
    this.syncHistory = [];
    this.dataVersions = new Map();
    this.conflicts = new Map();
    this.initializeDefaultConfigs();
  }

  /**
   * Initialize default sync configurations
   */
  initializeDefaultConfigs() {
    // Real-time sync configuration
    this.addSyncConfig('realtime', {
      name: 'Real-time Sync',
      description: 'Synchronize data in real-time across all clients',
      type: SYNC_TYPES.REAL_TIME,
      enabled: true,
      priority: 'high',
      dataTypes: [DATA_TYPES.CHARACTER, DATA_TYPES.PLAYER, DATA_TYPES.NFT],
      interval: 0, // Real-time
      retryAttempts: 3,
      conflictResolution: 'last_write_wins'
    });

    // Incremental sync configuration
    this.addSyncConfig('incremental', {
      name: 'Incremental Sync',
      description: 'Synchronize only changed data since last sync',
      type: SYNC_TYPES.INCREMENTAL,
      enabled: true,
      priority: 'medium',
      dataTypes: [DATA_TYPES.ITEM, DATA_TYPES.BATTLE, DATA_TYPES.DUNGEON],
      interval: 30 * 1000, // 30 seconds
      retryAttempts: 5,
      conflictResolution: 'merge'
    });

    // Batch sync configuration
    this.addSyncConfig('batch', {
      name: 'Batch Sync',
      description: 'Synchronize data in batches for better performance',
      type: SYNC_TYPES.BATCH,
      enabled: true,
      priority: 'low',
      dataTypes: [DATA_TYPES.TOKEN, DATA_TYPES.TRANSACTION, DATA_TYPES.GUILD],
      interval: 5 * 60 * 1000, // 5 minutes
      retryAttempts: 3,
      conflictResolution: 'timestamp_based'
    });

    // Full sync configuration
    this.addSyncConfig('full', {
      name: 'Full Sync',
      description: 'Synchronize all data from scratch',
      type: SYNC_TYPES.FULL,
      enabled: true,
      priority: 'low',
      dataTypes: Object.values(DATA_TYPES),
      interval: 24 * 60 * 60 * 1000, // 24 hours
      retryAttempts: 2,
      conflictResolution: 'server_wins'
    });

    logger.info('Sync system initialized with default configurations');
  }

  /**
   * Add sync configuration
   */
  addSyncConfig(configId, configData) {
    const config = {
      configId,
      name: configData.name,
      description: configData.description,
      type: configData.type,
      enabled: configData.enabled !== false,
      priority: configData.priority || 'medium',
      dataTypes: configData.dataTypes || [],
      interval: configData.interval || 0,
      retryAttempts: configData.retryAttempts || 3,
      conflictResolution: configData.conflictResolution || 'last_write_wins',
      createdAt: Date.now()
    };

    this.syncConfigs.set(configId, config);
    logger.info('Sync configuration added', { configId, name: config.name });
  }

  /**
   * Start sync
   */
  async startSync(configId, options = {}) {
    const config = this.syncConfigs.get(configId);
    if (!config) {
      throw new Error('Sync configuration not found');
    }

    if (!config.enabled) {
      throw new Error('Sync configuration is disabled');
    }

    const sync = {
      syncId: this.generateSyncId(),
      configId,
      name: config.name,
      type: config.type,
      status: SYNC_STATUS.PENDING,
      createdAt: Date.now(),
      startedAt: null,
      completedAt: null,
      duration: 0,
      dataTypes: config.dataTypes,
      recordsProcessed: 0,
      recordsSynced: 0,
      conflicts: 0,
      errors: 0,
      metadata: {
        initiatedBy: options.initiatedBy || 'system',
        reason: options.reason || 'scheduled',
        priority: config.priority
      }
    };

    this.syncs.set(sync.syncId, sync);

    // Emit sync started event
    eventManager.emit('sync.started', {
      syncId: sync.syncId,
      configId,
      type: config.type
    });

    logger.info('Sync started', {
      syncId: sync.syncId,
      configId,
      type: config.type
    });

    // Start sync process
    this.performSync(sync, config, options);

    return sync;
  }

  /**
   * Perform sync
   */
  async performSync(sync, config, options) {
    try {
      sync.status = SYNC_STATUS.RUNNING;
      sync.startedAt = Date.now();

      // Emit sync running event
      eventManager.emit('sync.running', {
        syncId: sync.syncId,
        configId: sync.configId,
        type: sync.type
      });

      logger.info('Sync running', {
        syncId: sync.syncId,
        configId: sync.configId,
        type: sync.type
      });

      // Perform sync based on type
      let syncResult = {};
      switch (config.type) {
        case SYNC_TYPES.FULL:
          syncResult = await this.performFullSync(sync, config, options);
          break;
        case SYNC_TYPES.INCREMENTAL:
          syncResult = await this.performIncrementalSync(sync, config, options);
          break;
        case SYNC_TYPES.DIFFERENTIAL:
          syncResult = await this.performDifferentialSync(sync, config, options);
          break;
        case SYNC_TYPES.REAL_TIME:
          syncResult = await this.performRealTimeSync(sync, config, options);
          break;
        case SYNC_TYPES.BATCH:
          syncResult = await this.performBatchSync(sync, config, options);
          break;
        case SYNC_TYPES.MANUAL:
          syncResult = await this.performManualSync(sync, config, options);
          break;
        default:
          throw new Error(`Unknown sync type: ${config.type}`);
      }

      // Update sync results
      sync.recordsProcessed = syncResult.recordsProcessed || 0;
      sync.recordsSynced = syncResult.recordsSynced || 0;
      sync.conflicts = syncResult.conflicts || 0;
      sync.errors = syncResult.errors || 0;

      // Update sync status
      sync.status = SYNC_STATUS.COMPLETED;
      sync.completedAt = Date.now();
      sync.duration = sync.completedAt - sync.startedAt;

      // Emit sync completed event
      eventManager.emit('sync.completed', {
        syncId: sync.syncId,
        configId: sync.configId,
        type: sync.type,
        duration: sync.duration,
        recordsProcessed: sync.recordsProcessed,
        recordsSynced: sync.recordsSynced,
        conflicts: sync.conflicts,
        errors: sync.errors
      });

      logger.info('Sync completed', {
        syncId: sync.syncId,
        configId: sync.configId,
        type: sync.type,
        duration: sync.duration,
        recordsProcessed: sync.recordsProcessed,
        recordsSynced: sync.recordsSynced
      });

    } catch (error) {
      sync.status = SYNC_STATUS.FAILED;
      sync.completedAt = Date.now();
      sync.duration = sync.completedAt - sync.startedAt;
      sync.error = error.message;

      // Emit sync failed event
      eventManager.emit('sync.failed', {
        syncId: sync.syncId,
        configId: sync.configId,
        type: sync.type,
        error: error.message
      });

      logger.error('Sync failed', {
        syncId: sync.syncId,
        configId: sync.configId,
        type: sync.type,
        error: error.message
      });
    }
  }

  /**
   * Perform full sync
   */
  async performFullSync(sync, config, options) {
    logger.info('Performing full sync', { syncId: sync.syncId });

    // Simulate full sync
    await new Promise(resolve => setTimeout(resolve, 5000));

    const result = {
      recordsProcessed: 1000,
      recordsSynced: 950,
      conflicts: 25,
      errors: 25
    };

    logger.info('Full sync completed', { syncId: sync.syncId, result });
    return result;
  }

  /**
   * Perform incremental sync
   */
  async performIncrementalSync(sync, config, options) {
    logger.info('Performing incremental sync', { syncId: sync.syncId });

    // Simulate incremental sync
    await new Promise(resolve => setTimeout(resolve, 2000));

    const result = {
      recordsProcessed: 150,
      recordsSynced: 140,
      conflicts: 5,
      errors: 5
    };

    logger.info('Incremental sync completed', { syncId: sync.syncId, result });
    return result;
  }

  /**
   * Perform differential sync
   */
  async performDifferentialSync(sync, config, options) {
    logger.info('Performing differential sync', { syncId: sync.syncId });

    // Simulate differential sync
    await new Promise(resolve => setTimeout(resolve, 3000));

    const result = {
      recordsProcessed: 300,
      recordsSynced: 280,
      conflicts: 10,
      errors: 10
    };

    logger.info('Differential sync completed', { syncId: sync.syncId, result });
    return result;
  }

  /**
   * Perform real-time sync
   */
  async performRealTimeSync(sync, config, options) {
    logger.info('Performing real-time sync', { syncId: sync.syncId });

    // Simulate real-time sync
    await new Promise(resolve => setTimeout(resolve, 500));

    const result = {
      recordsProcessed: 50,
      recordsSynced: 48,
      conflicts: 1,
      errors: 1
    };

    logger.info('Real-time sync completed', { syncId: sync.syncId, result });
    return result;
  }

  /**
   * Perform batch sync
   */
  async performBatchSync(sync, config, options) {
    logger.info('Performing batch sync', { syncId: sync.syncId });

    // Simulate batch sync
    await new Promise(resolve => setTimeout(resolve, 4000));

    const result = {
      recordsProcessed: 500,
      recordsSynced: 480,
      conflicts: 15,
      errors: 5
    };

    logger.info('Batch sync completed', { syncId: sync.syncId, result });
    return result;
  }

  /**
   * Perform manual sync
   */
  async performManualSync(sync, config, options) {
    logger.info('Performing manual sync', { syncId: sync.syncId });

    // Simulate manual sync
    await new Promise(resolve => setTimeout(resolve, 1000));

    const result = {
      recordsProcessed: 100,
      recordsSynced: 95,
      conflicts: 3,
      errors: 2
    };

    logger.info('Manual sync completed', { syncId: sync.syncId, result });
    return result;
  }

  /**
   * Sync data
   */
  async syncData(dataType, data, options = {}) {
    const syncId = this.generateSyncId();
    const timestamp = Date.now();

    logger.info('Syncing data', { syncId, dataType, recordCount: data.length });

    // Simulate data sync
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Check for conflicts
    const conflicts = await this.checkConflicts(dataType, data);
    if (conflicts.length > 0) {
      await this.handleConflicts(conflicts, options);
    }

    // Update data versions
    for (const record of data) {
      this.dataVersions.set(`${dataType}_${record.id}`, {
        version: record.version || 1,
        timestamp,
        checksum: this.calculateChecksum(record)
      });
    }

    // Emit data synced event
    eventManager.emit('sync.data_synced', {
      syncId,
      dataType,
      recordCount: data.length,
      conflicts: conflicts.length
    });

    logger.info('Data synced', { syncId, dataType, recordCount: data.length });
    return { syncId, recordCount: data.length, conflicts: conflicts.length };
  }

  /**
   * Check for conflicts
   */
  async checkConflicts(dataType, data) {
    const conflicts = [];

    for (const record of data) {
      const key = `${dataType}_${record.id}`;
      const existingVersion = this.dataVersions.get(key);

      if (existingVersion && record.version && record.version < existingVersion.version) {
        conflicts.push({
          dataType,
          recordId: record.id,
          localVersion: existingVersion.version,
          remoteVersion: record.version,
          timestamp: Date.now()
        });
      }
    }

    return conflicts;
  }

  /**
   * Handle conflicts
   */
  async handleConflicts(conflicts, options) {
    const resolutionStrategy = options.conflictResolution || 'last_write_wins';

    for (const conflict of conflicts) {
      switch (resolutionStrategy) {
        case 'last_write_wins':
          await this.resolveLastWriteWins(conflict);
          break;
        case 'server_wins':
          await this.resolveServerWins(conflict);
          break;
        case 'merge':
          await this.resolveMerge(conflict);
          break;
        case 'timestamp_based':
          await this.resolveTimestampBased(conflict);
          break;
        default:
          logger.warn('Unknown conflict resolution strategy', { strategy: resolutionStrategy });
      }
    }

    logger.info('Conflicts handled', { count: conflicts.length, strategy: resolutionStrategy });
  }

  /**
   * Resolve conflict using last write wins
   */
  async resolveLastWriteWins(conflict) {
    // Simulate conflict resolution
    logger.info('Resolving conflict using last write wins', { conflictId: conflict.recordId });
  }

  /**
   * Resolve conflict using server wins
   */
  async resolveServerWins(conflict) {
    // Simulate conflict resolution
    logger.info('Resolving conflict using server wins', { conflictId: conflict.recordId });
  }

  /**
   * Resolve conflict using merge
   */
  async resolveMerge(conflict) {
    // Simulate conflict resolution
    logger.info('Resolving conflict using merge', { conflictId: conflict.recordId });
  }

  /**
   * Resolve conflict using timestamp based
   */
  async resolveTimestampBased(conflict) {
    // Simulate conflict resolution
    logger.info('Resolving conflict using timestamp based', { conflictId: conflict.recordId });
  }

  /**
   * Calculate checksum
   */
  calculateChecksum(data) {
    return crypto.createHash('md5').update(JSON.stringify(data)).digest('hex');
  }

  /**
   * Get sync
   */
  getSync(syncId) {
    return this.syncs.get(syncId);
  }

  /**
   * Get all syncs
   */
  getAllSyncs() {
    return Array.from(this.syncs.values());
  }

  /**
   * Get sync history
   */
  getSyncHistory(limit = 100) {
    return this.syncHistory
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit);
  }

  /**
   * Get sync statistics
   */
  getSyncStatistics() {
    const syncs = this.getAllSyncs();
    const configs = Array.from(this.syncConfigs.values());
    
    const stats = {
      totalSyncs: syncs.length,
      completedSyncs: syncs.filter(s => s.status === SYNC_STATUS.COMPLETED).length,
      failedSyncs: syncs.filter(s => s.status === SYNC_STATUS.FAILED).length,
      runningSyncs: syncs.filter(s => s.status === SYNC_STATUS.RUNNING).length,
      totalConfigs: configs.length,
      enabledConfigs: configs.filter(c => c.enabled).length,
      byType: {},
      totalRecordsProcessed: 0,
      totalRecordsSynced: 0,
      totalConflicts: 0,
      totalErrors: 0,
      averageDuration: 0
    };

    // Group by type
    for (const config of configs) {
      const type = config.type;
      if (!stats.byType[type]) {
        stats.byType[type] = {
          total: 0,
          completed: 0,
          failed: 0
        };
      }
      
      stats.byType[type].total++;
    }

    // Calculate totals
    for (const sync of syncs) {
      stats.totalRecordsProcessed += sync.recordsProcessed;
      stats.totalRecordsSynced += sync.recordsSynced;
      stats.totalConflicts += sync.conflicts;
      stats.totalErrors += sync.errors;
    }

    // Calculate average duration
    const completedSyncs = syncs.filter(s => s.status === SYNC_STATUS.COMPLETED);
    if (completedSyncs.length > 0) {
      stats.averageDuration = completedSyncs.reduce((sum, s) => sum + s.duration, 0) / completedSyncs.length;
    }

    return stats;
  }

  /**
   * Generate sync ID
   */
  generateSyncId() {
    return `sync_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get data version
   */
  getDataVersion(dataType, recordId) {
    const key = `${dataType}_${recordId}`;
    return this.dataVersions.get(key);
  }

  /**
   * Set data version
   */
  setDataVersion(dataType, recordId, version, timestamp) {
    const key = `${dataType}_${recordId}`;
    this.dataVersions.set(key, {
      version,
      timestamp,
      checksum: this.calculateChecksum({ dataType, recordId, version, timestamp })
    });
  }

  /**
   * Get conflicts
   */
  getConflicts(limit = 100) {
    return Array.from(this.conflicts.values())
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }

  /**
   * Clear conflicts
   */
  clearConflicts() {
    this.conflicts.clear();
    logger.info('Conflicts cleared');
  }
}

/**
 * Create sync system instance
 */
const syncSystem = new SyncSystem();

module.exports = {
  SyncSystem,
  syncSystem,
  SYNC_TYPES,
  SYNC_STATUS,
  DATA_TYPES
};
