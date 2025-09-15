// Event scheduler system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Schedule types
 */
const SCHEDULE_TYPES = {
  ONCE: 'once',
  REPEAT: 'repeat',
  CRON: 'cron',
  INTERVAL: 'interval',
  DELAY: 'delay'
};

/**
 * Schedule status
 */
const SCHEDULE_STATUS = {
  PENDING: 'pending',
  RUNNING: 'running',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  PAUSED: 'paused'
};

/**
 * Priority levels
 */
const PRIORITY_LEVELS = {
  LOW: 'low',
  NORMAL: 'normal',
  HIGH: 'high',
  CRITICAL: 'critical'
};

/**
 * Scheduler system class
 */
class SchedulerSystem {
  constructor() {
    this.schedules = new Map();
    this.jobs = new Map();
    this.jobQueue = [];
    this.runningJobs = new Set();
    this.maxConcurrentJobs = 10;
    this.initializeDefaultSchedules();
  }

  /**
   * Initialize default schedules
   */
  initializeDefaultSchedules() {
    // Daily maintenance schedule
    this.addSchedule('daily_maintenance', {
      name: 'Daily Maintenance',
      description: 'Perform daily maintenance tasks',
      type: SCHEDULE_TYPES.CRON,
      cron: '0 2 * * *', // 2 AM daily
      enabled: true,
      priority: PRIORITY_LEVELS.HIGH,
      job: 'maintenance',
      data: { tasks: ['cleanup', 'backup', 'optimize'] }
    });

    // Hourly data sync schedule
    this.addSchedule('hourly_sync', {
      name: 'Hourly Data Sync',
      description: 'Sync data every hour',
      type: SCHEDULE_TYPES.INTERVAL,
      interval: 60 * 60 * 1000, // 1 hour
      enabled: true,
      priority: PRIORITY_LEVELS.NORMAL,
      job: 'data_sync',
      data: { types: ['character', 'nft', 'battle'] }
    });

    // Weekly report generation
    this.addSchedule('weekly_reports', {
      name: 'Weekly Reports',
      description: 'Generate weekly reports',
      type: SCHEDULE_TYPES.CRON,
      cron: '0 0 * * 1', // Monday at midnight
      enabled: true,
      priority: PRIORITY_LEVELS.NORMAL,
      job: 'report_generation',
      data: { reportType: 'weekly' }
    });

    // Real-time event processing
    this.addSchedule('realtime_events', {
      name: 'Real-time Events',
      description: 'Process real-time game events',
      type: SCHEDULE_TYPES.INTERVAL,
      interval: 1000, // 1 second
      enabled: true,
      priority: PRIORITY_LEVELS.CRITICAL,
      job: 'event_processing',
      data: { realtime: true }
    });

    logger.info('Scheduler system initialized with default schedules');
  }

  /**
   * Add schedule
   */
  addSchedule(scheduleId, scheduleData) {
    const schedule = {
      scheduleId,
      name: scheduleData.name,
      description: scheduleData.description,
      type: scheduleData.type,
      cron: scheduleData.cron,
      interval: scheduleData.interval,
      delay: scheduleData.delay,
      enabled: scheduleData.enabled !== false,
      priority: scheduleData.priority || PRIORITY_LEVELS.NORMAL,
      job: scheduleData.job,
      data: scheduleData.data || {},
      createdAt: Date.now(),
      lastRun: null,
      nextRun: null,
      runCount: 0,
      successCount: 0,
      failureCount: 0
    };

    // Calculate next run time
    schedule.nextRun = this.calculateNextRun(schedule);

    this.schedules.set(scheduleId, schedule);
    logger.info('Schedule added', { scheduleId, name: schedule.name });
  }

  /**
   * Calculate next run time
   */
  calculateNextRun(schedule) {
    const now = Date.now();

    switch (schedule.type) {
      case SCHEDULE_TYPES.ONCE:
        return schedule.delay ? now + schedule.delay : now;
      case SCHEDULE_TYPES.INTERVAL:
        return now + schedule.interval;
      case SCHEDULE_TYPES.CRON:
        return this.calculateCronNextRun(schedule.cron);
      case SCHEDULE_TYPES.DELAY:
        return now + schedule.delay;
      default:
        return now;
    }
  }

  /**
   * Calculate next run time for cron expression
   */
  calculateCronNextRun(cron) {
    // Simplified cron calculation - in real implementation, use a cron library
    const now = new Date();
    const nextRun = new Date(now);
    nextRun.setHours(nextRun.getHours() + 1); // Simple hourly increment
    return nextRun.getTime();
  }

  /**
   * Start scheduler
   */
  start() {
    logger.info('Scheduler started');
    
    // Process schedules every second
    setInterval(() => {
      this.processSchedules();
    }, 1000);

    // Process job queue
    setInterval(() => {
      this.processJobQueue();
    }, 100);
  }

  /**
   * Process schedules
   */
  processSchedules() {
    const now = Date.now();
    const enabledSchedules = Array.from(this.schedules.values())
      .filter(schedule => schedule.enabled && schedule.nextRun <= now);

    for (const schedule of enabledSchedules) {
      this.executeSchedule(schedule);
    }
  }

  /**
   * Execute schedule
   */
  async executeSchedule(schedule) {
    const job = {
      jobId: this.generateJobId(),
      scheduleId: schedule.scheduleId,
      name: schedule.name,
      type: schedule.type,
      priority: schedule.priority,
      status: SCHEDULE_STATUS.PENDING,
      createdAt: Date.now(),
      startedAt: null,
      completedAt: null,
      duration: 0,
      data: schedule.data,
      retryCount: 0,
      maxRetries: 3
    };

    this.jobs.set(job.jobId, job);
    this.jobQueue.push(job);

    // Update schedule
    schedule.lastRun = Date.now();
    schedule.nextRun = this.calculateNextRun(schedule);
    schedule.runCount++;

    // Emit schedule executed event
    eventManager.emit('scheduler.schedule_executed', {
      scheduleId: schedule.scheduleId,
      jobId: job.jobId,
      name: schedule.name
    });

    logger.info('Schedule executed', {
      scheduleId: schedule.scheduleId,
      jobId: job.jobId,
      name: schedule.name
    });
  }

  /**
   * Process job queue
   */
  processJobQueue() {
    if (this.jobQueue.length === 0 || this.runningJobs.size >= this.maxConcurrentJobs) {
      return;
    }

    // Sort by priority
    this.jobQueue.sort((a, b) => {
      const priorityOrder = {
        [PRIORITY_LEVELS.CRITICAL]: 4,
        [PRIORITY_LEVELS.HIGH]: 3,
        [PRIORITY_LEVELS.NORMAL]: 2,
        [PRIORITY_LEVELS.LOW]: 1
      };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });

    const job = this.jobQueue.shift();
    if (job) {
      this.executeJob(job);
    }
  }

  /**
   * Execute job
   */
  async executeJob(job) {
    this.runningJobs.add(job.jobId);
    job.status = SCHEDULE_STATUS.RUNNING;
    job.startedAt = Date.now();

    // Emit job started event
    eventManager.emit('scheduler.job_started', {
      jobId: job.jobId,
      scheduleId: job.scheduleId,
      name: job.name
    });

    logger.info('Job started', {
      jobId: job.jobId,
      scheduleId: job.scheduleId,
      name: job.name
    });

    try {
      // Execute job based on type
      await this.executeJobByType(job);

      // Job completed successfully
      job.status = SCHEDULE_STATUS.COMPLETED;
      job.completedAt = Date.now();
      job.duration = job.completedAt - job.startedAt;

      // Update schedule success count
      const schedule = this.schedules.get(job.scheduleId);
      if (schedule) {
        schedule.successCount++;
      }

      // Emit job completed event
      eventManager.emit('scheduler.job_completed', {
        jobId: job.jobId,
        scheduleId: job.scheduleId,
        name: job.name,
        duration: job.duration
      });

      logger.info('Job completed', {
        jobId: job.jobId,
        scheduleId: job.scheduleId,
        name: job.name,
        duration: job.duration
      });

    } catch (error) {
      // Job failed
      job.status = SCHEDULE_STATUS.FAILED;
      job.completedAt = Date.now();
      job.duration = job.completedAt - job.startedAt;
      job.error = error.message;

      // Update schedule failure count
      const schedule = this.schedules.get(job.scheduleId);
      if (schedule) {
        schedule.failureCount++;
      }

      // Retry if possible
      if (job.retryCount < job.maxRetries) {
        job.retryCount++;
        job.status = SCHEDULE_STATUS.PENDING;
        job.startedAt = null;
        job.completedAt = null;
        job.duration = 0;
        this.jobQueue.push(job);
      }

      // Emit job failed event
      eventManager.emit('scheduler.job_failed', {
        jobId: job.jobId,
        scheduleId: job.scheduleId,
        name: job.name,
        error: error.message,
        retryCount: job.retryCount
      });

      logger.error('Job failed', {
        jobId: job.jobId,
        scheduleId: job.scheduleId,
        name: job.name,
        error: error.message,
        retryCount: job.retryCount
      });
    } finally {
      this.runningJobs.delete(job.jobId);
    }
  }

  /**
   * Execute job by type
   */
  async executeJobByType(job) {
    switch (job.data.job) {
      case 'maintenance':
        await this.executeMaintenanceJob(job);
        break;
      case 'data_sync':
        await this.executeDataSyncJob(job);
        break;
      case 'report_generation':
        await this.executeReportGenerationJob(job);
        break;
      case 'event_processing':
        await this.executeEventProcessingJob(job);
        break;
      default:
        throw new Error(`Unknown job type: ${job.data.job}`);
    }
  }

  /**
   * Execute maintenance job
   */
  async executeMaintenanceJob(job) {
    logger.info('Executing maintenance job', { jobId: job.jobId });

    // Simulate maintenance tasks
    const tasks = job.data.tasks || [];
    for (const task of tasks) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      logger.info('Maintenance task completed', { jobId: job.jobId, task });
    }

    logger.info('Maintenance job completed', { jobId: job.jobId });
  }

  /**
   * Execute data sync job
   */
  async executeDataSyncJob(job) {
    logger.info('Executing data sync job', { jobId: job.jobId });

    // Simulate data sync
    const types = job.data.types || [];
    for (const type of types) {
      await new Promise(resolve => setTimeout(resolve, 500));
      logger.info('Data sync completed', { jobId: job.jobId, type });
    }

    logger.info('Data sync job completed', { jobId: job.jobId });
  }

  /**
   * Execute report generation job
   */
  async executeReportGenerationJob(job) {
    logger.info('Executing report generation job', { jobId: job.jobId });

    // Simulate report generation
    const reportType = job.data.reportType || 'weekly';
    await new Promise(resolve => setTimeout(resolve, 2000));
    logger.info('Report generation completed', { jobId: job.jobId, reportType });

    logger.info('Report generation job completed', { jobId: job.jobId });
  }

  /**
   * Execute event processing job
   */
  async executeEventProcessingJob(job) {
    logger.info('Executing event processing job', { jobId: job.jobId });

    // Simulate event processing
    await new Promise(resolve => setTimeout(resolve, 100));
    logger.info('Event processing completed', { jobId: job.jobId });

    logger.info('Event processing job completed', { jobId: job.jobId });
  }

  /**
   * Get schedule
   */
  getSchedule(scheduleId) {
    return this.schedules.get(scheduleId);
  }

  /**
   * Get all schedules
   */
  getAllSchedules() {
    return Array.from(this.schedules.values());
  }

  /**
   * Get job
   */
  getJob(jobId) {
    return this.jobs.get(jobId);
  }

  /**
   * Get all jobs
   */
  getAllJobs() {
    return Array.from(this.jobs.values());
  }

  /**
   * Get job queue
   */
  getJobQueue() {
    return [...this.jobQueue];
  }

  /**
   * Get running jobs
   */
  getRunningJobs() {
    return Array.from(this.runningJobs);
  }

  /**
   * Get scheduler statistics
   */
  getSchedulerStatistics() {
    const schedules = this.getAllSchedules();
    const jobs = this.getAllJobs();
    
    const stats = {
      totalSchedules: schedules.length,
      enabledSchedules: schedules.filter(s => s.enabled).length,
      totalJobs: jobs.length,
      completedJobs: jobs.filter(j => j.status === SCHEDULE_STATUS.COMPLETED).length,
      failedJobs: jobs.filter(j => j.status === SCHEDULE_STATUS.FAILED).length,
      runningJobs: jobs.filter(j => j.status === SCHEDULE_STATUS.RUNNING).length,
      pendingJobs: jobs.filter(j => j.status === SCHEDULE_STATUS.PENDING).length,
      queuedJobs: this.jobQueue.length,
      byType: {},
      byPriority: {},
      averageJobDuration: 0,
      successRate: 0
    };

    // Group by type
    for (const schedule of schedules) {
      const type = schedule.type;
      if (!stats.byType[type]) {
        stats.byType[type] = 0;
      }
      stats.byType[type]++;
    }

    // Group by priority
    for (const job of jobs) {
      const priority = job.priority;
      if (!stats.byPriority[priority]) {
        stats.byPriority[priority] = 0;
      }
      stats.byPriority[priority]++;
    }

    // Calculate average job duration
    const completedJobs = jobs.filter(j => j.status === SCHEDULE_STATUS.COMPLETED);
    if (completedJobs.length > 0) {
      stats.averageJobDuration = completedJobs.reduce((sum, j) => sum + j.duration, 0) / completedJobs.length;
    }

    // Calculate success rate
    const totalJobs = jobs.length;
    if (totalJobs > 0) {
      stats.successRate = stats.completedJobs / totalJobs;
    }

    return stats;
  }

  /**
   * Generate job ID
   */
  generateJobId() {
    return `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Pause schedule
   */
  pauseSchedule(scheduleId) {
    const schedule = this.schedules.get(scheduleId);
    if (schedule) {
      schedule.enabled = false;
      logger.info('Schedule paused', { scheduleId, name: schedule.name });
    }
  }

  /**
   * Resume schedule
   */
  resumeSchedule(scheduleId) {
    const schedule = this.schedules.get(scheduleId);
    if (schedule) {
      schedule.enabled = true;
      schedule.nextRun = this.calculateNextRun(schedule);
      logger.info('Schedule resumed', { scheduleId, name: schedule.name });
    }
  }

  /**
   * Cancel job
   */
  cancelJob(jobId) {
    const job = this.jobs.get(jobId);
    if (job && job.status === SCHEDULE_STATUS.PENDING) {
      job.status = SCHEDULE_STATUS.CANCELLED;
      const index = this.jobQueue.findIndex(j => j.jobId === jobId);
      if (index !== -1) {
        this.jobQueue.splice(index, 1);
      }
      logger.info('Job cancelled', { jobId, name: job.name });
    }
  }

  /**
   * Clear completed jobs
   */
  clearCompletedJobs() {
    const completedJobs = Array.from(this.jobs.values())
      .filter(job => job.status === SCHEDULE_STATUS.COMPLETED);
    
    for (const job of completedJobs) {
      this.jobs.delete(job.jobId);
    }

    logger.info('Completed jobs cleared', { count: completedJobs.length });
  }
}

/**
 * Create scheduler system instance
 */
const schedulerSystem = new SchedulerSystem();

module.exports = {
  SchedulerSystem,
  schedulerSystem,
  SCHEDULE_TYPES,
  SCHEDULE_STATUS,
  PRIORITY_LEVELS
};
