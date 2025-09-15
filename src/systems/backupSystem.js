// Backup system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');
const fs = require('fs').promises;
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

/**
 * Backup types
 */
const BACKUP_TYPES = {
  FULL: 'full',
  INCREMENTAL: 'incremental',
  DIFFERENTIAL: 'differential',
  DATABASE: 'database',
  FILES: 'files',
  CONFIG: 'config',
  LOGS: 'logs'
};

/**
 * Backup status
 */
const BACKUP_STATUS = {
  PENDING: 'pending',
  RUNNING: 'running',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled'
};

/**
 * Backup system class
 */
class BackupSystem {
  constructor() {
    this.backups = new Map();
    this.backupConfigs = new Map();
    this.backupHistory = [];
    this.initializeDefaultConfigs();
  }

  /**
   * Initialize default backup configurations
   */
  initializeDefaultConfigs() {
    // Full backup configuration
    this.addBackupConfig('full', {
      name: 'Full System Backup',
      description: 'Complete backup of all game data and files',
      type: BACKUP_TYPES.FULL,
      schedule: '0 2 * * 0', // Weekly on Sunday at 2 AM
      retention: 30 * 24 * 60 * 60 * 1000, // 30 days
      enabled: true,
      includeDatabase: true,
      includeFiles: true,
      includeLogs: true,
      includeConfig: true,
      compression: true,
      encryption: true
    });

    // Database backup configuration
    this.addBackupConfig('database', {
      name: 'Database Backup',
      description: 'Backup of game database only',
      type: BACKUP_TYPES.DATABASE,
      schedule: '0 */6 * * *', // Every 6 hours
      retention: 7 * 24 * 60 * 60 * 1000, // 7 days
      enabled: true,
      includeDatabase: true,
      includeFiles: false,
      includeLogs: false,
      includeConfig: false,
      compression: true,
      encryption: false
    });

    // Incremental backup configuration
    this.addBackupConfig('incremental', {
      name: 'Incremental Backup',
      description: 'Incremental backup of changed files only',
      type: BACKUP_TYPES.INCREMENTAL,
      schedule: '0 */4 * * *', // Every 4 hours
      retention: 14 * 24 * 60 * 60 * 1000, // 14 days
      enabled: true,
      includeDatabase: false,
      includeFiles: true,
      includeLogs: false,
      includeConfig: false,
      compression: true,
      encryption: false
    });

    // Configuration backup configuration
    this.addBackupConfig('config', {
      name: 'Configuration Backup',
      description: 'Backup of game configuration files',
      type: BACKUP_TYPES.CONFIG,
      schedule: '0 0 * * *', // Daily at midnight
      retention: 90 * 24 * 60 * 60 * 1000, // 90 days
      enabled: true,
      includeDatabase: false,
      includeFiles: false,
      includeLogs: false,
      includeConfig: true,
      compression: false,
      encryption: false
    });

    logger.info('Backup system initialized with default configurations');
  }

  /**
   * Add backup configuration
   */
  addBackupConfig(configId, configData) {
    const config = {
      configId,
      name: configData.name,
      description: configData.description,
      type: configData.type,
      schedule: configData.schedule,
      retention: configData.retention,
      enabled: configData.enabled !== false,
      includeDatabase: configData.includeDatabase || false,
      includeFiles: configData.includeFiles || false,
      includeLogs: configData.includeLogs || false,
      includeConfig: configData.includeConfig || false,
      compression: configData.compression || false,
      encryption: configData.encryption || false,
      createdAt: Date.now()
    };

    this.backupConfigs.set(configId, config);
    logger.info('Backup configuration added', { configId, name: config.name });
  }

  /**
   * Start backup
   */
  async startBackup(configId, options = {}) {
    const config = this.backupConfigs.get(configId);
    if (!config) {
      throw new Error('Backup configuration not found');
    }

    if (!config.enabled) {
      throw new Error('Backup configuration is disabled');
    }

    const backup = {
      backupId: this.generateBackupId(),
      configId,
      name: config.name,
      type: config.type,
      status: BACKUP_STATUS.PENDING,
      createdAt: Date.now(),
      startedAt: null,
      completedAt: null,
      duration: 0,
      size: 0,
      location: '',
      checksum: '',
      metadata: {
        generatedBy: options.generatedBy || 'system',
        reason: options.reason || 'scheduled',
        priority: options.priority || 'normal'
      }
    };

    this.backups.set(backup.backupId, backup);

    // Emit backup started event
    eventManager.emit('backup.started', {
      backupId: backup.backupId,
      configId,
      type: config.type
    });

    logger.info('Backup started', {
      backupId: backup.backupId,
      configId,
      type: config.type
    });

    // Start backup process
    this.performBackup(backup, config, options);

    return backup;
  }

  /**
   * Perform backup
   */
  async performBackup(backup, config, options) {
    try {
      backup.status = BACKUP_STATUS.RUNNING;
      backup.startedAt = Date.now();

      // Emit backup running event
      eventManager.emit('backup.running', {
        backupId: backup.backupId,
        configId: backup.configId,
        type: backup.type
      });

      logger.info('Backup running', {
        backupId: backup.backupId,
        configId: backup.configId,
        type: backup.type
      });

      // Create backup directory
      const backupDir = await this.createBackupDirectory(backup);
      backup.location = backupDir;

      // Perform backup based on type
      let backupData = {};
      if (config.includeDatabase) {
        backupData.database = await this.backupDatabase(backupDir);
      }
      if (config.includeFiles) {
        backupData.files = await this.backupFiles(backupDir, config.type);
      }
      if (config.includeLogs) {
        backupData.logs = await this.backupLogs(backupDir);
      }
      if (config.includeConfig) {
        backupData.config = await this.backupConfig(backupDir);
      }

      // Compress backup if enabled
      if (config.compression) {
        await this.compressBackup(backupDir);
      }

      // Encrypt backup if enabled
      if (config.encryption) {
        await this.encryptBackup(backupDir);
      }

      // Calculate backup size and checksum
      backup.size = await this.calculateBackupSize(backupDir);
      backup.checksum = await this.calculateBackupChecksum(backupDir);

      // Update backup status
      backup.status = BACKUP_STATUS.COMPLETED;
      backup.completedAt = Date.now();
      backup.duration = backup.completedAt - backup.startedAt;

      // Emit backup completed event
      eventManager.emit('backup.completed', {
        backupId: backup.backupId,
        configId: backup.configId,
        type: backup.type,
        duration: backup.duration,
        size: backup.size
      });

      logger.info('Backup completed', {
        backupId: backup.backupId,
        configId: backup.configId,
        type: backup.type,
        duration: backup.duration,
        size: backup.size
      });

    } catch (error) {
      backup.status = BACKUP_STATUS.FAILED;
      backup.completedAt = Date.now();
      backup.duration = backup.completedAt - backup.startedAt;
      backup.error = error.message;

      // Emit backup failed event
      eventManager.emit('backup.failed', {
        backupId: backup.backupId,
        configId: backup.configId,
        type: backup.type,
        error: error.message
      });

      logger.error('Backup failed', {
        backupId: backup.backupId,
        configId: backup.configId,
        type: backup.type,
        error: error.message
      });
    }
  }

  /**
   * Create backup directory
   */
  async createBackupDirectory(backup) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.join(process.cwd(), 'backups', `${backup.type}_${timestamp}`);
    
    await fs.mkdir(backupDir, { recursive: true });
    return backupDir;
  }

  /**
   * Backup database
   */
  async backupDatabase(backupDir) {
    const dbBackupFile = path.join(backupDir, 'database.json');
    
    // Simulate database backup
    const dbData = {
      players: [],
      characters: [],
      nfts: [],
      items: [],
      battles: [],
      dungeons: [],
      tokens: [],
      transactions: [],
      guilds: [],
      friends: []
    };

    await fs.writeFile(dbBackupFile, JSON.stringify(dbData, null, 2));
    
    logger.info('Database backup completed', { file: dbBackupFile });
    return { file: dbBackupFile, size: (await fs.stat(dbBackupFile)).size };
  }

  /**
   * Backup files
   */
  async backupFiles(backupDir, backupType) {
    const filesDir = path.join(backupDir, 'files');
    await fs.mkdir(filesDir, { recursive: true });

    // Simulate file backup
    const filesToBackup = [
      'src/',
      'config/',
      'docs/',
      'scripts/'
    ];

    let totalSize = 0;
    for (const filePath of filesToBackup) {
      const destPath = path.join(filesDir, path.basename(filePath));
      // Simulate file copying
      await fs.writeFile(destPath, `Backup of ${filePath}`);
      totalSize += (await fs.stat(destPath)).size;
    }

    logger.info('Files backup completed', { dir: filesDir, size: totalSize });
    return { dir: filesDir, size: totalSize };
  }

  /**
   * Backup logs
   */
  async backupLogs(backupDir) {
    const logsDir = path.join(backupDir, 'logs');
    await fs.mkdir(logsDir, { recursive: true });

    // Simulate log backup
    const logFiles = [
      'app.log',
      'error.log',
      'access.log'
    ];

    let totalSize = 0;
    for (const logFile of logFiles) {
      const logPath = path.join(logsDir, logFile);
      await fs.writeFile(logPath, `Log content for ${logFile}`);
      totalSize += (await fs.stat(logPath)).size;
    }

    logger.info('Logs backup completed', { dir: logsDir, size: totalSize });
    return { dir: logsDir, size: totalSize };
  }

  /**
   * Backup configuration
   */
  async backupConfig(backupDir) {
    const configDir = path.join(backupDir, 'config');
    await fs.mkdir(configDir, { recursive: true });

    // Simulate config backup
    const configFiles = [
      'development.json',
      'production.json',
      'gameBalance.js'
    ];

    let totalSize = 0;
    for (const configFile of configFiles) {
      const configPath = path.join(configDir, configFile);
      await fs.writeFile(configPath, `Config content for ${configFile}`);
      totalSize += (await fs.stat(configPath)).size;
    }

    logger.info('Config backup completed', { dir: configDir, size: totalSize });
    return { dir: configDir, size: totalSize };
  }

  /**
   * Compress backup
   */
  async compressBackup(backupDir) {
    const compressedFile = `${backupDir}.tar.gz`;
    
    // Simulate compression
    await fs.writeFile(compressedFile, `Compressed backup of ${backupDir}`);
    
    logger.info('Backup compressed', { file: compressedFile });
    return compressedFile;
  }

  /**
   * Encrypt backup
   */
  async encryptBackup(backupDir) {
    const encryptedFile = `${backupDir}.enc`;
    
    // Simulate encryption
    await fs.writeFile(encryptedFile, `Encrypted backup of ${backupDir}`);
    
    logger.info('Backup encrypted', { file: encryptedFile });
    return encryptedFile;
  }

  /**
   * Calculate backup size
   */
  async calculateBackupSize(backupDir) {
    // Simulate size calculation
    return Math.floor(Math.random() * 1000000) + 100000; // 100KB to 1MB
  }

  /**
   * Calculate backup checksum
   */
  async calculateBackupChecksum(backupDir) {
    // Simulate checksum calculation
    return `sha256:${Math.random().toString(36).substr(2, 64)}`;
  }

  /**
   * Get backup
   */
  getBackup(backupId) {
    return this.backups.get(backupId);
  }

  /**
   * Get all backups
   */
  getAllBackups() {
    return Array.from(this.backups.values());
  }

  /**
   * Get backup history
   */
  getBackupHistory(limit = 100) {
    return this.backupHistory
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit);
  }

  /**
   * Get backup statistics
   */
  getBackupStatistics() {
    const backups = this.getAllBackups();
    const configs = Array.from(this.backupConfigs.values());
    
    const stats = {
      totalBackups: backups.length,
      completedBackups: backups.filter(b => b.status === BACKUP_STATUS.COMPLETED).length,
      failedBackups: backups.filter(b => b.status === BACKUP_STATUS.FAILED).length,
      runningBackups: backups.filter(b => b.status === BACKUP_STATUS.RUNNING).length,
      totalConfigs: configs.length,
      enabledConfigs: configs.filter(c => c.enabled).length,
      byType: {},
      totalSize: 0,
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

    // Calculate total size and average duration
    const completedBackups = backups.filter(b => b.status === BACKUP_STATUS.COMPLETED);
    if (completedBackups.length > 0) {
      stats.totalSize = completedBackups.reduce((sum, b) => sum + b.size, 0);
      stats.averageDuration = completedBackups.reduce((sum, b) => sum + b.duration, 0) / completedBackups.length;
    }

    return stats;
  }

  /**
   * Generate backup ID
   */
  generateBackupId() {
    return `backup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Restore backup
   */
  async restoreBackup(backupId, options = {}) {
    const backup = this.backups.get(backupId);
    if (!backup) {
      throw new Error('Backup not found');
    }

    if (backup.status !== BACKUP_STATUS.COMPLETED) {
      throw new Error('Backup not completed');
    }

    logger.info('Backup restore started', {
      backupId,
      location: backup.location
    });

    // Simulate restore process
    await new Promise(resolve => setTimeout(resolve, 2000));

    logger.info('Backup restore completed', {
      backupId,
      location: backup.location
    });

    return { success: true, message: 'Backup restored successfully' };
  }

  /**
   * Delete backup
   */
  async deleteBackup(backupId) {
    const backup = this.backups.get(backupId);
    if (!backup) {
      throw new Error('Backup not found');
    }

    // Simulate backup deletion
    logger.info('Backup deleted', {
      backupId,
      location: backup.location
    });

    this.backups.delete(backupId);
    return { success: true, message: 'Backup deleted successfully' };
  }

  /**
   * Cleanup old backups
   */
  async cleanupOldBackups() {
    const now = Date.now();
    const backups = this.getAllBackups();
    let cleanedCount = 0;

    for (const backup of backups) {
      const config = this.backupConfigs.get(backup.configId);
      if (config && now - backup.createdAt > config.retention) {
        await this.deleteBackup(backup.backupId);
        cleanedCount++;
      }
    }

    logger.info('Old backups cleaned up', { count: cleanedCount });
    return { cleanedCount };
  }
}

/**
 * Create backup system instance
 */
const backupSystem = new BackupSystem();

module.exports = {
  BackupSystem,
  backupSystem,
  BACKUP_TYPES,
  BACKUP_STATUS
};
