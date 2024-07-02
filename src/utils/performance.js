// Performance monitoring utilities for the Noodles RPG game

const os = require('os');
const process = require('process');
const { logger } = require('./logger');

/**
 * Performance metrics collector
 */
class PerformanceMonitor {
  constructor() {
    this.metrics = {
      requests: {
        total: 0,
        successful: 0,
        failed: 0,
        averageResponseTime: 0
      },
      database: {
        queries: 0,
        averageQueryTime: 0,
        slowQueries: 0
      },
      memory: {
        used: 0,
        total: 0,
        percentage: 0
      },
      cpu: {
        usage: 0,
        loadAverage: []
      },
      uptime: {
        startTime: Date.now(),
        current: 0
      }
    };
    
    this.responseTimes = [];
    this.queryTimes = [];
    this.maxSamples = 1000;
    
    // Start monitoring
    this.startMonitoring();
  }

  /**
   * Start performance monitoring
   */
  startMonitoring() {
    // Monitor every 30 seconds
    this.monitoringInterval = setInterval(() => {
      this.updateSystemMetrics();
    }, 30000);
    
    // Log metrics every 5 minutes
    this.loggingInterval = setInterval(() => {
      this.logMetrics();
    }, 300000);
  }

  /**
   * Stop performance monitoring
   */
  stopMonitoring() {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }
    
    if (this.loggingInterval) {
      clearInterval(this.loggingInterval);
    }
  }

  /**
   * Record request metrics
   */
  recordRequest(responseTime, success = true) {
    this.metrics.requests.total++;
    
    if (success) {
      this.metrics.requests.successful++;
    } else {
      this.metrics.requests.failed++;
    }
    
    // Add response time to samples
    this.responseTimes.push(responseTime);
    
    // Keep only recent samples
    if (this.responseTimes.length > this.maxSamples) {
      this.responseTimes = this.responseTimes.slice(-this.maxSamples);
    }
    
    // Update average response time
    this.metrics.requests.averageResponseTime = 
      this.responseTimes.reduce((a, b) => a + b, 0) / this.responseTimes.length;
  }

  /**
   * Record database query metrics
   */
  recordQuery(queryTime, isSlow = false) {
    this.metrics.database.queries++;
    
    if (isSlow) {
      this.metrics.database.slowQueries++;
    }
    
    // Add query time to samples
    this.queryTimes.push(queryTime);
    
    // Keep only recent samples
    if (this.queryTimes.length > this.maxSamples) {
      this.queryTimes = this.queryTimes.slice(-this.maxSamples);
    }
    
    // Update average query time
    this.metrics.database.averageQueryTime = 
      this.queryTimes.reduce((a, b) => a + b, 0) / this.queryTimes.length;
  }

  /**
   * Update system metrics
   */
  updateSystemMetrics() {
    // Memory metrics
    const memUsage = process.memoryUsage();
    this.metrics.memory.used = memUsage.heapUsed;
    this.metrics.memory.total = memUsage.heapTotal;
    this.metrics.memory.percentage = (memUsage.heapUsed / memUsage.heapTotal) * 100;
    
    // CPU metrics
    this.metrics.cpu.loadAverage = os.loadavg();
    
    // Uptime
    this.metrics.uptime.current = Date.now() - this.metrics.uptime.startTime;
  }

  /**
   * Get current metrics
   */
  getMetrics() {
    this.updateSystemMetrics();
    return { ...this.metrics };
  }

  /**
   * Get performance summary
   */
  getPerformanceSummary() {
    const metrics = this.getMetrics();
    
    return {
      requests: {
        total: metrics.requests.total,
        successRate: metrics.requests.total > 0 ? 
          (metrics.requests.successful / metrics.requests.total) * 100 : 0,
        averageResponseTime: Math.round(metrics.requests.averageResponseTime)
      },
      database: {
        totalQueries: metrics.database.queries,
        averageQueryTime: Math.round(metrics.database.averageQueryTime),
        slowQueryRate: metrics.database.queries > 0 ? 
          (metrics.database.slowQueries / metrics.database.queries) * 100 : 0
      },
      system: {
        memoryUsage: Math.round(metrics.memory.percentage),
        cpuLoad: metrics.cpu.loadAverage[0],
        uptime: Math.round(metrics.uptime.current / 1000)
      }
    };
  }

  /**
   * Log performance metrics
   */
  logMetrics() {
    const summary = this.getPerformanceSummary();
    
    logger.info('Performance metrics', {
      requests: summary.requests,
      database: summary.database,
      system: summary.system
    });
  }

  /**
   * Check for performance issues
   */
  checkPerformanceIssues() {
    const issues = [];
    const metrics = this.getMetrics();
    
    // Check response time
    if (metrics.requests.averageResponseTime > 1000) {
      issues.push('High average response time');
    }
    
    // Check success rate
    if (metrics.requests.total > 0) {
      const successRate = (metrics.requests.successful / metrics.requests.total) * 100;
      if (successRate < 95) {
        issues.push('Low success rate');
      }
    }
    
    // Check memory usage
    if (metrics.memory.percentage > 80) {
      issues.push('High memory usage');
    }
    
    // Check CPU load
    if (metrics.cpu.loadAverage[0] > os.cpus().length) {
      issues.push('High CPU load');
    }
    
    // Check slow queries
    if (metrics.database.queries > 0) {
      const slowQueryRate = (metrics.database.slowQueries / metrics.database.queries) * 100;
      if (slowQueryRate > 10) {
        issues.push('High slow query rate');
      }
    }
    
    return issues;
  }

  /**
   * Reset metrics
   */
  reset() {
    this.metrics = {
      requests: {
        total: 0,
        successful: 0,
        failed: 0,
        averageResponseTime: 0
      },
      database: {
        queries: 0,
        averageQueryTime: 0,
        slowQueries: 0
      },
      memory: {
        used: 0,
        total: 0,
        percentage: 0
      },
      cpu: {
        usage: 0,
        loadAverage: []
      },
      uptime: {
        startTime: Date.now(),
        current: 0
      }
    };
    
    this.responseTimes = [];
    this.queryTimes = [];
  }
}

/**
 * Performance middleware for Express
 */
const performanceMiddleware = (req, res, next) => {
  const startTime = Date.now();
  
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    const success = res.statusCode < 400;
    
    if (global.performanceMonitor) {
      global.performanceMonitor.recordRequest(responseTime, success);
    }
  });
  
  next();
};

/**
 * Database performance middleware
 */
const databasePerformanceMiddleware = (req, res, next) => {
  const originalQuery = req.db?.connection?.collection;
  
  if (originalQuery) {
    req.db.connection.collection = function(name) {
      const collection = originalQuery.call(this, name);
      
      // Wrap collection methods to measure performance
      const methods = ['find', 'findOne', 'insertOne', 'insertMany', 'updateOne', 'updateMany', 'deleteOne', 'deleteMany'];
      
      methods.forEach(method => {
        const originalMethod = collection[method];
        if (originalMethod) {
          collection[method] = function(...args) {
            const startTime = Date.now();
            
            return originalMethod.apply(this, args).then(result => {
              const queryTime = Date.now() - startTime;
              const isSlow = queryTime > 1000; // Consider queries over 1 second as slow
              
              if (global.performanceMonitor) {
                global.performanceMonitor.recordQuery(queryTime, isSlow);
              }
              
              return result;
            });
          };
        }
      });
      
      return collection;
    };
  }
  
  next();
};

/**
 * Performance decorator for methods
 */
const measurePerformance = (operationName) => {
  return (target, propertyName, descriptor) => {
    const method = descriptor.value;
    
    descriptor.value = async function(...args) {
      const startTime = Date.now();
      
      try {
        const result = await method.apply(this, args);
        const duration = Date.now() - startTime;
        
        if (global.performanceMonitor) {
          global.performanceMonitor.recordQuery(duration, duration > 1000);
        }
        
        logger.debug(`Performance: ${operationName}`, {
          method: propertyName,
          duration: `${duration}ms`,
          success: true
        });
        
        return result;
      } catch (error) {
        const duration = Date.now() - startTime;
        
        logger.debug(`Performance: ${operationName}`, {
          method: propertyName,
          duration: `${duration}ms`,
          success: false,
          error: error.message
        });
        
        throw error;
      }
    };
  };
};

/**
 * Performance utilities
 */
const performanceUtils = {
  /**
   * Get system information
   */
  getSystemInfo() {
    return {
      platform: os.platform(),
      arch: os.arch(),
      cpus: os.cpus().length,
      totalMemory: os.totalmem(),
      freeMemory: os.freemem(),
      uptime: os.uptime(),
      nodeVersion: process.version,
      pid: process.pid
    };
  },

  /**
   * Get memory usage
   */
  getMemoryUsage() {
    const usage = process.memoryUsage();
    return {
      rss: usage.rss,
      heapTotal: usage.heapTotal,
      heapUsed: usage.heapUsed,
      external: usage.external,
      arrayBuffers: usage.arrayBuffers
    };
  },

  /**
   * Get CPU usage
   */
  getCPUUsage() {
    return {
      loadAverage: os.loadavg(),
      cpus: os.cpus()
    };
  },

  /**
   * Format bytes
   */
  formatBytes(bytes) {
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  },

  /**
   * Format duration
   */
  formatDuration(ms) {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
    if (ms < 3600000) return `${(ms / 60000).toFixed(2)}m`;
    return `${(ms / 3600000).toFixed(2)}h`;
  },

  /**
   * Create performance report
   */
  createReport() {
    const monitor = global.performanceMonitor;
    if (!monitor) return null;
    
    const metrics = monitor.getMetrics();
    const summary = monitor.getPerformanceSummary();
    const issues = monitor.checkPerformanceIssues();
    const systemInfo = performanceUtils.getSystemInfo();
    
    return {
      timestamp: new Date(),
      summary,
      issues,
      systemInfo,
      metrics
    };
  }
};

/**
 * Create performance monitor instance
 */
const performanceMonitor = new PerformanceMonitor();

// Make performance monitor globally available
global.performanceMonitor = performanceMonitor;

module.exports = {
  PerformanceMonitor,
  performanceMonitor,
  performanceMiddleware,
  databasePerformanceMiddleware,
  measurePerformance,
  performanceUtils
};
