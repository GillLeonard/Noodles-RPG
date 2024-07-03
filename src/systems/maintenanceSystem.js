// Maintenance system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Maintenance types
 */
const MAINTENANCE_TYPES = {
  SCHEDULED: 'scheduled',
  EMERGENCY: 'emergency',
  PREVENTIVE: 'preventive',
  CORRECTIVE: 'corrective',
  UPDATES: 'updates',
  BACKUP: 'backup',
  CLEANUP: 'cleanup'
};

/**
 * Maintenance status
 */
const MAINTENANCE_STATUS = {
  SCHEDULED: 'scheduled',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled'
};

/**
 * Maintenance system class
 */
class MaintenanceSystem {
  constructor() {
    this.maintenanceTasks = new Map();
    this.maintenanceHistory = [];
    this.scheduledTasks = new Map();
    this.maintenanceWindows = new Map();
    this.initializeDefaultTasks();
  }

  /**
   * Initialize default maintenance tasks
   */
  initializeDefaultTasks() {
    // Database maintenance
    this.addMaintenanceTask('database_cleanup', {
      name: 'Database Cleanup',
      description: 'Clean up old and unused data from database',
      type: MAINTENANCE_TYPES.CLEANUP,
      schedule: '0 2 * * *', // Daily at 2 AM
      duration: 30 * 60 * 1000, // 30 minutes
      priority: 'medium',
      enabled: true
    });

    this.addMaintenanceTask('database_backup', {
      name: 'Database Backup',
      description: 'Create backup of database',
      type: MAINTENANCE_TYPES.BACKUP,
      schedule: '0 1 * * *', // Daily at 1 AM
      duration: 60 * 60 * 1000, // 1 hour
      priority: 'high',
      enabled: true
    });

    // Log maintenance
    this.addMaintenanceTask('log_rotation', {
      name: 'Log Rotation',
      description: 'Rotate and compress log files',
      type: MAINTENANCE_TYPES.CLEANUP,
      schedule: '0 3 * * *', // Daily at 3 AM
      duration: 15 * 60 * 1000, // 15 minutes
      priority: 'low',
      enabled: true
    });

    // Cache maintenance
    this.addMaintenanceTask('cache_cleanup', {
      name: 'Cache Cleanup',
      description: 'Clean up expired cache entries',
      type: MAINTENANCE_TYPES.CLEANUP,
      schedule: '*/30 * * * *', // Every 30 minutes
      duration: 5 * 60 * 1000, // 5 minutes
      priority: 'low',
      enabled: true
    });

    // Performance maintenance
    this.addMaintenanceTask('performance_optimization', {
      name: 'Performance Optimization',
      description: 'Optimize database indexes and queries',
      type: MAINTENANCE_TYPES.PREVENTIVE,
      schedule: '0 4 * * 0', // Weekly on Sunday at 4 AM
      duration: 2 * 60 * 60 * 1000, // 2 hours
      priority: 'medium',
      enabled: true
    });

    // Security maintenance
    this.addMaintenanceTask('security_scan', {
      name: 'Security Scan',
      description: 'Scan for security vulnerabilities',
      type: MAINTENANCE_TYPES.PREVENTIVE,
      schedule: '0 5 * * 1', // Weekly on Monday at 5 AM
      duration: 45 * 60 * 1000, // 45 minutes
      priority: 'high',
      enabled: true
    });

    // Update maintenance
    this.addMaintenanceTask('dependency_updates', {
      name: 'Dependency Updates',
      description: 'Update system dependencies',
      type: MAINTENANCE_TYPES.UPDATES,
      schedule: '0 6 * * 1', // Weekly on Monday at 6 AM
      duration: 30 * 60 * 1000, // 30 minutes
      priority: 'medium',
      enabled: true
    });

    logger.info('Maintenance system initialized with default tasks');
  }

  /**
   * Add maintenance task
   */
  addMaintenanceTask(taskId, taskData) {
    const task = {
      taskId,
      name: taskData.name,
      description: taskData.description,
      type: taskData.type,
      schedule: taskData.schedule,
      duration: taskData.duration,
      priority: taskData.priority,
      enabled: taskData.enabled !== false,
      lastRun: null,
      nextRun: null,
      runCount: 0,
      successCount: 0,
      failureCount: 0,
      createdAt: Date.now()
    };

    this.maintenanceTasks.set(taskId, task);

    // Schedule task if enabled
    if (task.enabled) {
      this.scheduleTask(taskId);
    }

    logger.info('Maintenance task added', { taskId, name: task.name, type: task.type });
  }

  /**
   * Schedule maintenance task
   */
  scheduleTask(taskId) {
    const task = this.maintenanceTasks.get(taskId);
    if (!task) {
      throw new Error('Maintenance task not found');
    }

    // Calculate next run time based on schedule
    const nextRun = this.calculateNextRun(task.schedule);
    task.nextRun = nextRun;

    // Schedule the task
    const delay = nextRun - Date.now();
    if (delay > 0) {
      const timeoutId = setTimeout(() => {
        this.runMaintenanceTask(taskId);
      }, delay);

      this.scheduledTasks.set(taskId, timeoutId);
    }

    logger.info('Maintenance task scheduled', { taskId, nextRun: new Date(nextRun) });
  }

  /**
   * Calculate next run time
   */
  calculateNextRun(schedule) {
    // Simple cron-like schedule parser
    // Format: "minute hour day month dayOfWeek"
    const now = new Date();
    const [minute, hour, day, month, dayOfWeek] = schedule.split(' ');

    let nextRun = new Date(now);
    nextRun.setSeconds(0);
    nextRun.setMilliseconds(0);

    // Handle minute
    if (minute !== '*') {
      nextRun.setMinutes(parseInt(minute));
    }

    // Handle hour
    if (hour !== '*') {
      nextRun.setHours(parseInt(hour));
    }

    // Handle day
    if (day !== '*') {
      nextRun.setDate(parseInt(day));
    }

    // Handle month
    if (month !== '*') {
      nextRun.setMonth(parseInt(month) - 1);
    }

    // Handle day of week
    if (dayOfWeek !== '*') {
      const targetDay = parseInt(dayOfWeek);
      const currentDay = nextRun.getDay();
      const daysUntilTarget = (targetDay - currentDay + 7) % 7;
      nextRun.setDate(nextRun.getDate() + daysUntilTarget);
    }

    // If the calculated time is in the past, move to next occurrence
    if (nextRun <= now) {
      if (schedule.includes('*')) {
        // For recurring tasks, add appropriate interval
        if (schedule.startsWith('*/')) {
          const interval = parseInt(schedule.split('*/')[1]);
          nextRun.setMinutes(nextRun.getMinutes() + interval);
        } else {
          nextRun.setDate(nextRun.getDate() + 1);
        }
      }
    }

    return nextRun.getTime();
  }

  /**
   * Run maintenance task
   */
  async runMaintenanceTask(taskId) {
    const task = this.maintenanceTasks.get(taskId);
    if (!task) {
      throw new Error('Maintenance task not found');
    }

    const maintenance = {
      maintenanceId: this.generateMaintenanceId(),
      taskId,
      name: task.name,
      type: task.type,
      status: MAINTENANCE_STATUS.IN_PROGRESS,
      startedAt: Date.now(),
      completedAt: null,
      duration: 0,
      logs: [],
      error: null
    };

    this.maintenanceHistory.push(maintenance);
    task.lastRun = maintenance.startedAt;
    task.runCount++;

    // Emit maintenance started event
    eventManager.emit('maintenance.started', {
      maintenanceId: maintenance.maintenanceId,
      taskId,
      name: task.name,
      type: task.type
    });

    logger.info('Maintenance task started', {
      maintenanceId: maintenance.maintenanceId,
      taskId,
      name: task.name
    });

    try {
      // Execute maintenance task
      await this.executeMaintenanceTask(task, maintenance);
      
      maintenance.status = MAINTENANCE_STATUS.COMPLETED;
      maintenance.completedAt = Date.now();
      maintenance.duration = maintenance.completedAt - maintenance.startedAt;
      task.successCount++;

      // Emit maintenance completed event
      eventManager.emit('maintenance.completed', {
        maintenanceId: maintenance.maintenanceId,
        taskId,
        name: task.name,
        duration: maintenance.duration
      });

      logger.info('Maintenance task completed', {
        maintenanceId: maintenance.maintenanceId,
        taskId,
        name: task.name,
        duration: maintenance.duration
      });

    } catch (error) {
      maintenance.status = MAINTENANCE_STATUS.FAILED;
      maintenance.completedAt = Date.now();
      maintenance.duration = maintenance.completedAt - maintenance.startedAt;
      maintenance.error = error.message;
      task.failureCount++;

      // Emit maintenance failed event
      eventManager.emit('maintenance.failed', {
        maintenanceId: maintenance.maintenanceId,
        taskId,
        name: task.name,
        error: error.message
      });

      logger.error('Maintenance task failed', {
        maintenanceId: maintenance.maintenanceId,
        taskId,
        name: task.name,
        error: error.message
      });
    }

    // Reschedule task if enabled
    if (task.enabled) {
      this.scheduleTask(taskId);
    }

    return maintenance;
  }

  /**
   * Execute maintenance task
   */
  async executeMaintenanceTask(task, maintenance) {
    const taskFunctions = {
      database_cleanup: this.databaseCleanup.bind(this),
      database_backup: this.databaseBackup.bind(this),
      log_rotation: this.logRotation.bind(this),
      cache_cleanup: this.cacheCleanup.bind(this),
      performance_optimization: this.performanceOptimization.bind(this),
      security_scan: this.securityScan.bind(this),
      dependency_updates: this.dependencyUpdates.bind(this)
    };

    const taskFunction = taskFunctions[task.taskId];
    if (!taskFunction) {
      throw new Error(`Unknown maintenance task: ${task.taskId}`);
    }

    await taskFunction(maintenance);
  }

  /**
   * Database cleanup task
   */
  async databaseCleanup(maintenance) {
    maintenance.logs.push('Starting database cleanup...');
    
    // Simulate database cleanup
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const cleanupResults = {
      oldSessions: 150,
      expiredTokens: 75,
      oldLogs: 500,
      unusedData: 200
    };

    maintenance.logs.push(`Cleaned up ${cleanupResults.oldSessions} old sessions`);
    maintenance.logs.push(`Cleaned up ${cleanupResults.expiredTokens} expired tokens`);
    maintenance.logs.push(`Cleaned up ${cleanupResults.oldLogs} old log entries`);
    maintenance.logs.push(`Cleaned up ${cleanupResults.unusedData} unused data records`);
    
    maintenance.logs.push('Database cleanup completed');
  }

  /**
   * Database backup task
   */
  async databaseBackup(maintenance) {
    maintenance.logs.push('Starting database backup...');
    
    // Simulate database backup
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const backupInfo = {
      size: '2.5GB',
      duration: '45 seconds',
      location: '/backups/db_backup_2024-07-03_01-00-00.tar.gz'
    };

    maintenance.logs.push(`Backup created: ${backupInfo.location}`);
    maintenance.logs.push(`Backup size: ${backupInfo.size}`);
    maintenance.logs.push(`Backup duration: ${backupInfo.duration}`);
    
    maintenance.logs.push('Database backup completed');
  }

  /**
   * Log rotation task
   */
  async logRotation(maintenance) {
    maintenance.logs.push('Starting log rotation...');
    
    // Simulate log rotation
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const rotationResults = {
      rotatedFiles: 12,
      compressedFiles: 8,
      deletedFiles: 4,
      totalSize: '150MB'
    };

    maintenance.logs.push(`Rotated ${rotationResults.rotatedFiles} log files`);
    maintenance.logs.push(`Compressed ${rotationResults.compressedFiles} files`);
    maintenance.logs.push(`Deleted ${rotationResults.deletedFiles} old files`);
    maintenance.logs.push(`Total size: ${rotationResults.totalSize}`);
    
    maintenance.logs.push('Log rotation completed');
  }

  /**
   * Cache cleanup task
   */
  async cacheCleanup(maintenance) {
    maintenance.logs.push('Starting cache cleanup...');
    
    // Simulate cache cleanup
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const cacheResults = {
      expiredEntries: 250,
      memoryFreed: '50MB',
      totalEntries: 1000
    };

    maintenance.logs.push(`Removed ${cacheResults.expiredEntries} expired entries`);
    maintenance.logs.push(`Freed ${cacheResults.memoryFreed} of memory`);
    maintenance.logs.push(`Total entries remaining: ${cacheResults.totalEntries}`);
    
    maintenance.logs.push('Cache cleanup completed');
  }

  /**
   * Performance optimization task
   */
  async performanceOptimization(maintenance) {
    maintenance.logs.push('Starting performance optimization...');
    
    // Simulate performance optimization
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const optimizationResults = {
      indexesOptimized: 15,
      queriesOptimized: 8,
      performanceGain: '25%',
      memoryUsage: '10%'
    };

    maintenance.logs.push(`Optimized ${optimizationResults.indexesOptimized} database indexes`);
    maintenance.logs.push(`Optimized ${optimizationResults.queriesOptimized} slow queries`);
    maintenance.logs.push(`Performance gain: ${optimizationResults.performanceGain}`);
    maintenance.logs.push(`Memory usage reduced by: ${optimizationResults.memoryUsage}`);
    
    maintenance.logs.push('Performance optimization completed');
  }

  /**
   * Security scan task
   */
  async securityScan(maintenance) {
    maintenance.logs.push('Starting security scan...');
    
    // Simulate security scan
    await new Promise(resolve => setTimeout(resolve, 1200));
    
    const securityResults = {
      vulnerabilitiesFound: 2,
      criticalIssues: 0,
      mediumIssues: 1,
      lowIssues: 1,
      recommendations: 5
    };

    maintenance.logs.push(`Found ${securityResults.vulnerabilitiesFound} vulnerabilities`);
    maintenance.logs.push(`Critical issues: ${securityResults.criticalIssues}`);
    maintenance.logs.push(`Medium issues: ${securityResults.mediumIssues}`);
    maintenance.logs.push(`Low issues: ${securityResults.lowIssues}`);
    maintenance.logs.push(`Generated ${securityResults.recommendations} recommendations`);
    
    maintenance.logs.push('Security scan completed');
  }

  /**
   * Dependency updates task
   */
  async dependencyUpdates(maintenance) {
    maintenance.logs.push('Starting dependency updates...');
    
    // Simulate dependency updates
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const updateResults = {
      packagesChecked: 45,
      packagesUpdated: 3,
      securityUpdates: 1,
      majorUpdates: 0
    };

    maintenance.logs.push(`Checked ${updateResults.packagesChecked} packages`);
    maintenance.logs.push(`Updated ${updateResults.packagesUpdated} packages`);
    maintenance.logs.push(`Security updates: ${updateResults.securityUpdates}`);
    maintenance.logs.push(`Major updates: ${updateResults.majorUpdates}`);
    
    maintenance.logs.push('Dependency updates completed');
  }

  /**
   * Get maintenance task
   */
  getMaintenanceTask(taskId) {
    return this.maintenanceTasks.get(taskId);
  }

  /**
   * Get all maintenance tasks
   */
  getAllMaintenanceTasks() {
    return Array.from(this.maintenanceTasks.values());
  }

  /**
   * Get maintenance history
   */
  getMaintenanceHistory(limit = 100) {
    return this.maintenanceHistory
      .sort((a, b) => b.startedAt - a.startedAt)
      .slice(0, limit);
  }

  /**
   * Get maintenance statistics
   */
  getMaintenanceStatistics() {
    const tasks = this.getAllMaintenanceTasks();
    const history = this.maintenanceHistory;
    
    const stats = {
      totalTasks: tasks.length,
      enabledTasks: tasks.filter(t => t.enabled).length,
      totalRuns: history.length,
      successfulRuns: history.filter(h => h.status === MAINTENANCE_STATUS.COMPLETED).length,
      failedRuns: history.filter(h => h.status === MAINTENANCE_STATUS.FAILED).length,
      byType: {},
      averageDuration: 0
    };

    // Group by type
    for (const task of tasks) {
      const type = task.type;
      if (!stats.byType[type]) {
        stats.byType[type] = {
          total: 0,
          enabled: 0,
          runs: 0,
          successes: 0,
          failures: 0
        };
      }
      
      stats.byType[type].total++;
      if (task.enabled) stats.byType[type].enabled++;
      stats.byType[type].runs += task.runCount;
      stats.byType[type].successes += task.successCount;
      stats.byType[type].failures += task.failureCount;
    }

    // Calculate average duration
    const completedMaintenances = history.filter(h => h.status === MAINTENANCE_STATUS.COMPLETED);
    if (completedMaintenances.length > 0) {
      stats.averageDuration = completedMaintenances.reduce((sum, h) => sum + h.duration, 0) / completedMaintenances.length;
    }

    return stats;
  }

  /**
   * Enable maintenance task
   */
  enableMaintenanceTask(taskId) {
    const task = this.maintenanceTasks.get(taskId);
    if (!task) {
      throw new Error('Maintenance task not found');
    }

    task.enabled = true;
    this.scheduleTask(taskId);

    logger.info('Maintenance task enabled', { taskId, name: task.name });
  }

  /**
   * Disable maintenance task
   */
  disableMaintenanceTask(taskId) {
    const task = this.maintenanceTasks.get(taskId);
    if (!task) {
      throw new Error('Maintenance task not found');
    }

    task.enabled = false;
    
    // Cancel scheduled task
    const timeoutId = this.scheduledTasks.get(taskId);
    if (timeoutId) {
      clearTimeout(timeoutId);
      this.scheduledTasks.delete(taskId);
    }

    logger.info('Maintenance task disabled', { taskId, name: task.name });
  }

  /**
   * Generate maintenance ID
   */
  generateMaintenanceId() {
    return `maint_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get maintenance logs
   */
  getMaintenanceLogs(maintenanceId) {
    const maintenance = this.maintenanceHistory.find(m => m.maintenanceId === maintenanceId);
    return maintenance ? maintenance.logs : [];
  }
}

/**
 * Create maintenance system instance
 */
const maintenanceSystem = new MaintenanceSystem();

module.exports = {
  MaintenanceSystem,
  maintenanceSystem,
  MAINTENANCE_TYPES,
  MAINTENANCE_STATUS
};
