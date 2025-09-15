// Update system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');
const fs = require('fs').promises;
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

/**
 * Update types
 */
const UPDATE_TYPES = {
  HOTFIX: 'hotfix',
  PATCH: 'patch',
  MINOR: 'minor',
  MAJOR: 'major',
  SECURITY: 'security',
  FEATURE: 'feature',
  BUGFIX: 'bugfix',
  PERFORMANCE: 'performance'
};

/**
 * Update status
 */
const UPDATE_STATUS = {
  PENDING: 'pending',
  DOWNLOADING: 'downloading',
  INSTALLING: 'installing',
  TESTING: 'testing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  ROLLED_BACK: 'rolled_back'
};

/**
 * Update system class
 */
class UpdateSystem {
  constructor() {
    this.updates = new Map();
    this.updateConfigs = new Map();
    this.updateHistory = [];
    this.currentVersion = '1.0.0';
    this.initializeDefaultConfigs();
  }

  /**
   * Initialize default update configurations
   */
  initializeDefaultConfigs() {
    // Hotfix update configuration
    this.addUpdateConfig('hotfix', {
      name: 'Hotfix Updates',
      description: 'Critical bug fixes and security patches',
      type: UPDATE_TYPES.HOTFIX,
      priority: 'high',
      autoInstall: true,
      requireRestart: true,
      rollbackEnabled: true,
      testingRequired: false,
      maxDowntime: 5 * 60 * 1000, // 5 minutes
      enabled: true
    });

    // Patch update configuration
    this.addUpdateConfig('patch', {
      name: 'Patch Updates',
      description: 'Bug fixes and minor improvements',
      type: UPDATE_TYPES.PATCH,
      priority: 'medium',
      autoInstall: false,
      requireRestart: true,
      rollbackEnabled: true,
      testingRequired: true,
      maxDowntime: 15 * 60 * 1000, // 15 minutes
      enabled: true
    });

    // Minor update configuration
    this.addUpdateConfig('minor', {
      name: 'Minor Updates',
      description: 'New features and significant improvements',
      type: UPDATE_TYPES.MINOR,
      priority: 'medium',
      autoInstall: false,
      requireRestart: true,
      rollbackEnabled: true,
      testingRequired: true,
      maxDowntime: 30 * 60 * 1000, // 30 minutes
      enabled: true
    });

    // Major update configuration
    this.addUpdateConfig('major', {
      name: 'Major Updates',
      description: 'Major version updates with breaking changes',
      type: UPDATE_TYPES.MAJOR,
      priority: 'low',
      autoInstall: false,
      requireRestart: true,
      rollbackEnabled: true,
      testingRequired: true,
      maxDowntime: 60 * 60 * 1000, // 1 hour
      enabled: true
    });

    // Security update configuration
    this.addUpdateConfig('security', {
      name: 'Security Updates',
      description: 'Security patches and vulnerability fixes',
      type: UPDATE_TYPES.SECURITY,
      priority: 'critical',
      autoInstall: true,
      requireRestart: true,
      rollbackEnabled: false,
      testingRequired: false,
      maxDowntime: 10 * 60 * 1000, // 10 minutes
      enabled: true
    });

    logger.info('Update system initialized with default configurations');
  }

  /**
   * Add update configuration
   */
  addUpdateConfig(configId, configData) {
    const config = {
      configId,
      name: configData.name,
      description: configData.description,
      type: configData.type,
      priority: configData.priority,
      autoInstall: configData.autoInstall || false,
      requireRestart: configData.requireRestart !== false,
      rollbackEnabled: configData.rollbackEnabled !== false,
      testingRequired: configData.testingRequired || false,
      maxDowntime: configData.maxDowntime || 0,
      enabled: configData.enabled !== false,
      createdAt: Date.now()
    };

    this.updateConfigs.set(configId, config);
    logger.info('Update configuration added', { configId, name: config.name });
  }

  /**
   * Check for updates
   */
  async checkForUpdates() {
    logger.info('Checking for updates...');

    // Simulate checking for updates
    const availableUpdates = await this.fetchAvailableUpdates();
    
    if (availableUpdates.length > 0) {
      logger.info('Updates available', { count: availableUpdates.length });
      
      // Emit updates available event
      eventManager.emit('update.updates_available', {
        updates: availableUpdates,
        count: availableUpdates.length
      });
    } else {
      logger.info('No updates available');
    }

    return availableUpdates;
  }

  /**
   * Fetch available updates
   */
  async fetchAvailableUpdates() {
    // Simulate fetching updates from remote server
    await new Promise(resolve => setTimeout(resolve, 1000));

    const updates = [
      {
        id: 'update_001',
        version: '1.0.1',
        type: UPDATE_TYPES.HOTFIX,
        title: 'Critical Bug Fix',
        description: 'Fix for character creation bug',
        size: 1024 * 1024, // 1MB
        downloadUrl: 'https://updates.example.com/1.0.1.zip',
        checksum: 'sha256:abc123...',
        releaseDate: new Date().toISOString(),
        changelog: [
          'Fixed character creation bug',
          'Improved error handling',
          'Updated security patches'
        ]
      },
      {
        id: 'update_002',
        version: '1.1.0',
        type: UPDATE_TYPES.MINOR,
        title: 'New Features Update',
        description: 'Added new quest system and improved UI',
        size: 10 * 1024 * 1024, // 10MB
        downloadUrl: 'https://updates.example.com/1.1.0.zip',
        checksum: 'sha256:def456...',
        releaseDate: new Date().toISOString(),
        changelog: [
          'Added new quest system',
          'Improved user interface',
          'Enhanced performance',
          'Fixed minor bugs'
        ]
      }
    ];

    return updates;
  }

  /**
   * Install update
   */
  async installUpdate(updateId, options = {}) {
    const update = await this.fetchUpdateById(updateId);
    if (!update) {
      throw new Error('Update not found');
    }

    const config = this.getUpdateConfig(update.type);
    if (!config) {
      throw new Error('Update configuration not found');
    }

    const updateRecord = {
      updateId: this.generateUpdateId(),
      originalUpdateId: updateId,
      version: update.version,
      type: update.type,
      status: UPDATE_STATUS.PENDING,
      createdAt: Date.now(),
      startedAt: null,
      completedAt: null,
      duration: 0,
      size: update.size,
      location: '',
      checksum: update.checksum,
      metadata: {
        installedBy: options.installedBy || 'system',
        reason: options.reason || 'manual',
        priority: config.priority
      }
    };

    this.updates.set(updateRecord.updateId, updateRecord);

    // Emit update started event
    eventManager.emit('update.started', {
      updateId: updateRecord.updateId,
      version: update.version,
      type: update.type
    });

    logger.info('Update installation started', {
      updateId: updateRecord.updateId,
      version: update.version,
      type: update.type
    });

    // Start update process
    this.performUpdate(updateRecord, update, config, options);

    return updateRecord;
  }

  /**
   * Perform update
   */
  async performUpdate(updateRecord, update, config, options) {
    try {
      updateRecord.status = UPDATE_STATUS.DOWNLOADING;
      updateRecord.startedAt = Date.now();

      // Emit update downloading event
      eventManager.emit('update.downloading', {
        updateId: updateRecord.updateId,
        version: update.version,
        size: update.size
      });

      logger.info('Update downloading', {
        updateId: updateRecord.updateId,
        version: update.version,
        size: update.size
      });

      // Download update
      const downloadPath = await this.downloadUpdate(update);
      updateRecord.location = downloadPath;

      // Verify checksum
      const isValid = await this.verifyUpdateChecksum(downloadPath, update.checksum);
      if (!isValid) {
        throw new Error('Update checksum verification failed');
      }

      updateRecord.status = UPDATE_STATUS.INSTALLING;

      // Emit update installing event
      eventManager.emit('update.installing', {
        updateId: updateRecord.updateId,
        version: update.version
      });

      logger.info('Update installing', {
        updateId: updateRecord.updateId,
        version: update.version
      });

      // Install update
      await this.installUpdateFiles(downloadPath, update, config);

      if (config.testingRequired) {
        updateRecord.status = UPDATE_STATUS.TESTING;

        // Emit update testing event
        eventManager.emit('update.testing', {
          updateId: updateRecord.updateId,
          version: update.version
        });

        logger.info('Update testing', {
          updateId: updateRecord.updateId,
          version: update.version
        });

        // Test update
        const testResult = await this.testUpdate(update, config);
        if (!testResult.success) {
          throw new Error(`Update test failed: ${testResult.error}`);
        }
      }

      // Update completed
      updateRecord.status = UPDATE_STATUS.COMPLETED;
      updateRecord.completedAt = Date.now();
      updateRecord.duration = updateRecord.completedAt - updateRecord.startedAt;

      // Update current version
      this.currentVersion = update.version;

      // Emit update completed event
      eventManager.emit('update.completed', {
        updateId: updateRecord.updateId,
        version: update.version,
        type: update.type,
        duration: updateRecord.duration
      });

      logger.info('Update completed', {
        updateId: updateRecord.updateId,
        version: update.version,
        type: update.type,
        duration: updateRecord.duration
      });

    } catch (error) {
      updateRecord.status = UPDATE_STATUS.FAILED;
      updateRecord.completedAt = Date.now();
      updateRecord.duration = updateRecord.completedAt - updateRecord.startedAt;
      updateRecord.error = error.message;

      // Emit update failed event
      eventManager.emit('update.failed', {
        updateId: updateRecord.updateId,
        version: update.version,
        type: update.type,
        error: error.message
      });

      logger.error('Update failed', {
        updateId: updateRecord.updateId,
        version: update.version,
        type: update.type,
        error: error.message
      });
    }
  }

  /**
   * Download update
   */
  async downloadUpdate(update) {
    const downloadPath = path.join(process.cwd(), 'updates', `${update.version}.zip`);
    
    // Simulate download
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Create dummy file
    await fs.writeFile(downloadPath, `Update content for version ${update.version}`);
    
    logger.info('Update downloaded', { path: downloadPath, size: update.size });
    return downloadPath;
  }

  /**
   * Verify update checksum
   */
  async verifyUpdateChecksum(filePath, expectedChecksum) {
    // Simulate checksum verification
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // In real implementation, calculate actual checksum
    const actualChecksum = 'sha256:abc123...';
    return actualChecksum === expectedChecksum;
  }

  /**
   * Install update files
   */
  async installUpdateFiles(downloadPath, update, config) {
    // Simulate file installation
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    logger.info('Update files installed', { version: update.version });
  }

  /**
   * Test update
   */
  async testUpdate(update, config) {
    // Simulate testing
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Simulate test result
    const success = Math.random() > 0.1; // 90% success rate
    
    if (success) {
      logger.info('Update test passed', { version: update.version });
      return { success: true };
    } else {
      logger.error('Update test failed', { version: update.version });
      return { success: false, error: 'Test failed' };
    }
  }

  /**
   * Rollback update
   */
  async rollbackUpdate(updateId) {
    const update = this.updates.get(updateId);
    if (!update) {
      throw new Error('Update not found');
    }

    if (update.status !== UPDATE_STATUS.COMPLETED) {
      throw new Error('Update not completed');
    }

    logger.info('Rolling back update', {
      updateId,
      version: update.version
    });

    // Simulate rollback
    await new Promise(resolve => setTimeout(resolve, 2000));

    update.status = UPDATE_STATUS.ROLLED_BACK;
    update.completedAt = Date.now();

    // Emit rollback completed event
    eventManager.emit('update.rolled_back', {
      updateId,
      version: update.version
    });

    logger.info('Update rolled back', {
      updateId,
      version: update.version
    });

    return { success: true, message: 'Update rolled back successfully' };
  }

  /**
   * Get update by ID
   */
  async fetchUpdateById(updateId) {
    // Simulate fetching update by ID
    await new Promise(resolve => setTimeout(resolve, 100));

    const updates = await this.fetchAvailableUpdates();
    return updates.find(update => update.id === updateId);
  }

  /**
   * Get update configuration
   */
  getUpdateConfig(type) {
    const configs = Array.from(this.updateConfigs.values());
    return configs.find(config => config.type === type);
  }

  /**
   * Get update
   */
  getUpdate(updateId) {
    return this.updates.get(updateId);
  }

  /**
   * Get all updates
   */
  getAllUpdates() {
    return Array.from(this.updates.values());
  }

  /**
   * Get update history
   */
  getUpdateHistory(limit = 100) {
    return this.updateHistory
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit);
  }

  /**
   * Get update statistics
   */
  getUpdateStatistics() {
    const updates = this.getAllUpdates();
    const configs = Array.from(this.updateConfigs.values());
    
    const stats = {
      totalUpdates: updates.length,
      completedUpdates: updates.filter(u => u.status === UPDATE_STATUS.COMPLETED).length,
      failedUpdates: updates.filter(u => u.status === UPDATE_STATUS.FAILED).length,
      rolledBackUpdates: updates.filter(u => u.status === UPDATE_STATUS.ROLLED_BACK).length,
      totalConfigs: configs.length,
      enabledConfigs: configs.filter(c => c.enabled).length,
      byType: {},
      currentVersion: this.currentVersion,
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

    // Calculate average duration
    const completedUpdates = updates.filter(u => u.status === UPDATE_STATUS.COMPLETED);
    if (completedUpdates.length > 0) {
      stats.averageDuration = completedUpdates.reduce((sum, u) => sum + u.duration, 0) / completedUpdates.length;
    }

    return stats;
  }

  /**
   * Generate update ID
   */
  generateUpdateId() {
    return `update_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get current version
   */
  getCurrentVersion() {
    return this.currentVersion;
  }

  /**
   * Set current version
   */
  setCurrentVersion(version) {
    this.currentVersion = version;
    logger.info('Current version updated', { version });
  }

  /**
   * Check if update is available
   */
  async isUpdateAvailable() {
    const updates = await this.checkForUpdates();
    return updates.length > 0;
  }

  /**
   * Get update changelog
   */
  async getUpdateChangelog(version) {
    const updates = await this.fetchAvailableUpdates();
    const update = updates.find(u => u.version === version);
    return update ? update.changelog : [];
  }
}

/**
 * Create update system instance
 */
const updateSystem = new UpdateSystem();

module.exports = {
  UpdateSystem,
  updateSystem,
  UPDATE_TYPES,
  UPDATE_STATUS
};
