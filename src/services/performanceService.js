// Performance monitoring service for the Noodles RPG game

const os = require('os');
const cluster = require('cluster');
const logger = require('../utils/logger');
const cache = require('../utils/cache');

/**
 * Performance Metrics Collection Service
 */
class PerformanceService {
  constructor() {
    this.metrics = {
      requests: new Map(),
      database: new Map(),
      memory: [],
      cpu: [],
      errors: [],
      slowQueries: []
    };
    
    this.thresholds = {
      responseTime: 1000, // 1 second
      memoryUsage: 0.85,  // 85% of available memory
      cpuUsage: 0.80,     // 80% CPU usage
      errorRate: 0.05,    // 5% error rate
      slowQueryTime: 2000 // 2 seconds
    };

    this.alerts = new Set();
    this.startMonitoring();
  }

  /**
   * Start performance monitoring
   */
  startMonitoring() {
    // Collect system metrics every 30 seconds
    setInterval(() => {
      this.collectSystemMetrics();
    }, 30000);

    // Collect memory metrics every 10 seconds
    setInterval(() => {
      this.collectMemoryMetrics();
    }, 10000);

    // Clean old metrics every 5 minutes
    setInterval(() => {
      this.cleanOldMetrics();
    }, 300000);

    // Generate performance report every hour
    setInterval(() => {
      this.generatePerformanceReport();
    }, 3600000);

    logger.info('Performance monitoring started');
  }

  /**
   * Record API request metrics
   */
  recordRequest(req, res, responseTime) {
    try {
      const timestamp = Date.now();
      const endpoint = `${req.method} ${req.route ? req.route.path : req.path}`;
      
      const metric = {
        timestamp,
        endpoint,
        method: req.method,
        statusCode: res.statusCode,
        responseTime,
        userAgent: req.get('User-Agent'),
        ip: req.ip,
        userId: req.user?.playerId
      };

      // Store in metrics map
      if (!this.metrics.requests.has(endpoint)) {
        this.metrics.requests.set(endpoint, []);
      }
      
      this.metrics.requests.get(endpoint).push(metric);

      // Check for performance issues
      this.checkResponseTimeAlert(endpoint, responseTime);

      // Store in cache for real-time access
      const cacheKey = `metrics_requests_${timestamp}`;
      cache.set(cacheKey, metric, 3600); // 1 hour TTL
    } catch (error) {
      logger.error('Error recording request metric:', error);
    }
  }

  /**
   * Record database query metrics
   */
  recordDatabaseQuery(query, duration, collection = 'unknown') {
    try {
      const timestamp = Date.now();
      
      const metric = {
        timestamp,
        query: this.sanitizeQuery(query),
        duration,
        collection,
        slow: duration > this.thresholds.slowQueryTime
      };

      if (!this.metrics.database.has(collection)) {
        this.metrics.database.set(collection, []);
      }
      
      this.metrics.database.get(collection).push(metric);

      // Alert for slow queries
      if (metric.slow) {
        this.metrics.slowQueries.push(metric);
        this.checkSlowQueryAlert(metric);
      }

      // Store in cache
      const cacheKey = `metrics_db_${timestamp}`;
      cache.set(cacheKey, metric, 3600);
    } catch (error) {
      logger.error('Error recording database metric:', error);
    }
  }

  /**
   * Record error occurrence
   */
  recordError(error, context = {}) {
    try {
      const timestamp = Date.now();
      
      const metric = {
        timestamp,
        message: error.message,
        stack: error.stack,
        code: error.code,
        statusCode: error.statusCode,
        context,
        severity: this.getErrorSeverity(error)
      };

      this.metrics.errors.push(metric);

      // Check error rate
      this.checkErrorRateAlert();

      // Store in cache
      const cacheKey = `metrics_error_${timestamp}`;
      cache.set(cacheKey, metric, 86400); // 24 hours TTL
    } catch (err) {
      logger.error('Error recording error metric:', err);
    }
  }

  /**
   * Collect system metrics
   */
  collectSystemMetrics() {
    try {
      const cpuUsage = process.cpuUsage();
      const loadAverage = os.loadavg();
      const freeMemory = os.freemem();
      const totalMemory = os.totalmem();
      
      const systemMetric = {
        timestamp: Date.now(),
        cpu: {
          user: cpuUsage.user,
          system: cpuUsage.system,
          loadAverage: loadAverage[0] // 1-minute load average
        },
        memory: {
          free: freeMemory,
          total: totalMemory,
          used: totalMemory - freeMemory,
          percentage: (totalMemory - freeMemory) / totalMemory
        },
        uptime: process.uptime(),
        nodeVersion: process.version,
        platform: os.platform(),
        arch: os.arch()
      };

      this.metrics.cpu.push(systemMetric);

      // Check thresholds
      this.checkSystemAlert(systemMetric);

      // Store in cache
      cache.set('current_system_metrics', systemMetric, 60);
    } catch (error) {
      logger.error('Error collecting system metrics:', error);
    }
  }

  /**
   * Collect memory metrics
   */
  collectMemoryMetrics() {
    try {
      const memoryUsage = process.memoryUsage();
      
      const memoryMetric = {
        timestamp: Date.now(),
        heapUsed: memoryUsage.heapUsed,
        heapTotal: memoryUsage.heapTotal,
        external: memoryUsage.external,
        rss: memoryUsage.rss,
        arrayBuffers: memoryUsage.arrayBuffers || 0,
        heapUsedMB: Math.round(memoryUsage.heapUsed / 1024 / 1024 * 100) / 100,
        heapTotalMB: Math.round(memoryUsage.heapTotal / 1024 / 1024 * 100) / 100
      };

      this.metrics.memory.push(memoryMetric);

      // Check memory usage
      this.checkMemoryAlert(memoryMetric);

      // Store in cache
      cache.set('current_memory_metrics', memoryMetric, 60);
    } catch (error) {
      logger.error('Error collecting memory metrics:', error);
    }
  }

  /**
   * Get performance summary
   */
  getPerformanceSummary(timeRange = 3600000) { // Default: 1 hour
    try {
      const now = Date.now();
      const startTime = now - timeRange;

      // Calculate request metrics
      const requestMetrics = this.calculateRequestMetrics(startTime, now);
      
      // Calculate database metrics
      const databaseMetrics = this.calculateDatabaseMetrics(startTime, now);
      
      // Calculate error metrics
      const errorMetrics = this.calculateErrorMetrics(startTime, now);
      
      // Get current system state
      const currentSystem = cache.get('current_system_metrics') || {};
      const currentMemory = cache.get('current_memory_metrics') || {};

      return {
        timeRange: {
          start: new Date(startTime),
          end: new Date(now),
          duration: timeRange
        },
        requests: requestMetrics,
        database: databaseMetrics,
        errors: errorMetrics,
        system: currentSystem,
        memory: currentMemory,
        alerts: Array.from(this.alerts),
        health: this.calculateHealthScore()
      };
    } catch (error) {
      logger.error('Error getting performance summary:', error);
      throw error;
    }
  }

  /**
   * Calculate request metrics
   */
  calculateRequestMetrics(startTime, endTime) {
    const allRequests = [];
    
    for (const [endpoint, requests] of this.metrics.requests) {
      const filteredRequests = requests.filter(r => 
        r.timestamp >= startTime && r.timestamp <= endTime
      );
      allRequests.push(...filteredRequests);
    }

    if (allRequests.length === 0) {
      return {
        total: 0,
        averageResponseTime: 0,
        maxResponseTime: 0,
        minResponseTime: 0,
        successRate: 0,
        requestsPerSecond: 0
      };
    }

    const responseTimes = allRequests.map(r => r.responseTime);
    const successfulRequests = allRequests.filter(r => r.statusCode < 400);
    const duration = (endTime - startTime) / 1000; // Convert to seconds

    return {
      total: allRequests.length,
      averageResponseTime: this.average(responseTimes),
      maxResponseTime: Math.max(...responseTimes),
      minResponseTime: Math.min(...responseTimes),
      p95ResponseTime: this.percentile(responseTimes, 95),
      p99ResponseTime: this.percentile(responseTimes, 99),
      successRate: successfulRequests.length / allRequests.length,
      requestsPerSecond: duration > 0 ? allRequests.length / duration : 0,
      byStatusCode: this.groupByStatusCode(allRequests),
      byEndpoint: this.groupByEndpoint(allRequests)
    };
  }

  /**
   * Calculate database metrics
   */
  calculateDatabaseMetrics(startTime, endTime) {
    const allQueries = [];
    
    for (const [collection, queries] of this.metrics.database) {
      const filteredQueries = queries.filter(q => 
        q.timestamp >= startTime && q.timestamp <= endTime
      );
      allQueries.push(...filteredQueries);
    }

    if (allQueries.length === 0) {
      return {
        totalQueries: 0,
        averageQueryTime: 0,
        slowQueries: 0,
        queriesPerSecond: 0
      };
    }

    const queryTimes = allQueries.map(q => q.duration);
    const slowQueries = allQueries.filter(q => q.slow);
    const duration = (endTime - startTime) / 1000;

    return {
      totalQueries: allQueries.length,
      averageQueryTime: this.average(queryTimes),
      maxQueryTime: Math.max(...queryTimes),
      minQueryTime: Math.min(...queryTimes),
      slowQueries: slowQueries.length,
      slowQueryRate: slowQueries.length / allQueries.length,
      queriesPerSecond: duration > 0 ? allQueries.length / duration : 0,
      byCollection: this.groupByCollection(allQueries)
    };
  }

  /**
   * Calculate error metrics
   */
  calculateErrorMetrics(startTime, endTime) {
    const filteredErrors = this.metrics.errors.filter(e => 
      e.timestamp >= startTime && e.timestamp <= endTime
    );

    return {
      totalErrors: filteredErrors.length,
      bySeverity: this.groupBySeverity(filteredErrors),
      byType: this.groupByErrorType(filteredErrors),
      errorRate: filteredErrors.length // This would be calculated against total requests
    };
  }

  /**
   * Calculate health score
   */
  calculateHealthScore() {
    let score = 100;
    const penalties = [];

    // Check response time
    const currentRequests = this.getRecentRequests(300000); // Last 5 minutes
    if (currentRequests.length > 0) {
      const avgResponseTime = this.average(currentRequests.map(r => r.responseTime));
      if (avgResponseTime > this.thresholds.responseTime) {
        const penalty = Math.min(20, (avgResponseTime / this.thresholds.responseTime - 1) * 20);
        score -= penalty;
        penalties.push(`High response time: ${avgResponseTime.toFixed(2)}ms`);
      }
    }

    // Check memory usage
    const currentMemory = cache.get('current_memory_metrics');
    if (currentMemory) {
      const memoryPercentage = currentMemory.heapUsed / currentMemory.heapTotal;
      if (memoryPercentage > this.thresholds.memoryUsage) {
        const penalty = (memoryPercentage - this.thresholds.memoryUsage) * 50;
        score -= penalty;
        penalties.push(`High memory usage: ${(memoryPercentage * 100).toFixed(1)}%`);
      }
    }

    // Check error rate
    const recentErrors = this.getRecentErrors(300000);
    const totalRecent = currentRequests.length + recentErrors.length;
    if (totalRecent > 0) {
      const errorRate = recentErrors.length / totalRecent;
      if (errorRate > this.thresholds.errorRate) {
        const penalty = (errorRate - this.thresholds.errorRate) * 100;
        score -= penalty;
        penalties.push(`High error rate: ${(errorRate * 100).toFixed(1)}%`);
      }
    }

    // Check active alerts
    if (this.alerts.size > 0) {
      score -= this.alerts.size * 5;
      penalties.push(`Active alerts: ${this.alerts.size}`);
    }

    return {
      score: Math.max(0, Math.round(score)),
      status: this.getHealthStatus(score),
      penalties
    };
  }

  /**
   * Get health status based on score
   */
  getHealthStatus(score) {
    if (score >= 90) return 'excellent';
    if (score >= 75) return 'good';
    if (score >= 60) return 'fair';
    if (score >= 40) return 'poor';
    return 'critical';
  }

  /**
   * Check and trigger alerts
   */
  checkResponseTimeAlert(endpoint, responseTime) {
    if (responseTime > this.thresholds.responseTime) {
      const alertKey = `slow_response_${endpoint}`;
      if (!this.alerts.has(alertKey)) {
        this.alerts.add(alertKey);
        this.triggerAlert('slow_response', {
          endpoint,
          responseTime,
          threshold: this.thresholds.responseTime
        });
      }
    }
  }

  checkMemoryAlert(memoryMetric) {
    const percentage = memoryMetric.heapUsed / memoryMetric.heapTotal;
    if (percentage > this.thresholds.memoryUsage) {
      const alertKey = 'high_memory_usage';
      if (!this.alerts.has(alertKey)) {
        this.alerts.add(alertKey);
        this.triggerAlert('high_memory', {
          percentage: percentage * 100,
          used: memoryMetric.heapUsedMB,
          total: memoryMetric.heapTotalMB
        });
      }
    }
  }

  checkSystemAlert(systemMetric) {
    if (systemMetric.cpu.loadAverage > this.thresholds.cpuUsage) {
      const alertKey = 'high_cpu_usage';
      if (!this.alerts.has(alertKey)) {
        this.alerts.add(alertKey);
        this.triggerAlert('high_cpu', {
          loadAverage: systemMetric.cpu.loadAverage,
          threshold: this.thresholds.cpuUsage
        });
      }
    }
  }

  checkSlowQueryAlert(queryMetric) {
    const alertKey = `slow_query_${queryMetric.collection}`;
    this.triggerAlert('slow_query', queryMetric);
  }

  checkErrorRateAlert() {
    const recentErrors = this.getRecentErrors(300000); // Last 5 minutes
    const recentRequests = this.getRecentRequests(300000);
    const total = recentErrors.length + recentRequests.length;
    
    if (total > 0) {
      const errorRate = recentErrors.length / total;
      if (errorRate > this.thresholds.errorRate) {
        const alertKey = 'high_error_rate';
        if (!this.alerts.has(alertKey)) {
          this.alerts.add(alertKey);
          this.triggerAlert('high_error_rate', {
            errorRate: errorRate * 100,
            threshold: this.thresholds.errorRate * 100
          });
        }
      }
    }
  }

  /**
   * Trigger alert
   */
  triggerAlert(type, data) {
    logger.warn(`Performance alert: ${type}`, data);
    
    // Here you could integrate with external alerting systems
    // like Slack, PagerDuty, email, etc.
  }

  /**
   * Clear alert
   */
  clearAlert(alertKey) {
    this.alerts.delete(alertKey);
    logger.info(`Performance alert cleared: ${alertKey}`);
  }

  /**
   * Clean old metrics
   */
  cleanOldMetrics() {
    const cutoffTime = Date.now() - 24 * 60 * 60 * 1000; // 24 hours ago

    // Clean request metrics
    for (const [endpoint, requests] of this.metrics.requests) {
      const filtered = requests.filter(r => r.timestamp > cutoffTime);
      this.metrics.requests.set(endpoint, filtered);
    }

    // Clean database metrics
    for (const [collection, queries] of this.metrics.database) {
      const filtered = queries.filter(q => q.timestamp > cutoffTime);
      this.metrics.database.set(collection, filtered);
    }

    // Clean error metrics
    this.metrics.errors = this.metrics.errors.filter(e => e.timestamp > cutoffTime);
    
    // Clean system metrics
    this.metrics.cpu = this.metrics.cpu.filter(m => m.timestamp > cutoffTime);
    this.metrics.memory = this.metrics.memory.filter(m => m.timestamp > cutoffTime);
    
    // Clean slow queries
    this.metrics.slowQueries = this.metrics.slowQueries.filter(q => q.timestamp > cutoffTime);
  }

  /**
   * Generate performance report
   */
  generatePerformanceReport() {
    try {
      const summary = this.getPerformanceSummary();
      const reportData = {
        timestamp: new Date(),
        summary,
        recommendations: this.generateRecommendations(summary)
      };

      // Store report in cache
      cache.set('latest_performance_report', reportData, 3600);

      logger.info('Performance report generated', {
        healthScore: summary.health.score,
        totalRequests: summary.requests.total,
        averageResponseTime: summary.requests.averageResponseTime,
        totalErrors: summary.errors.totalErrors
      });

      return reportData;
    } catch (error) {
      logger.error('Error generating performance report:', error);
    }
  }

  /**
   * Generate performance recommendations
   */
  generateRecommendations(summary) {
    const recommendations = [];

    // Response time recommendations
    if (summary.requests.averageResponseTime > this.thresholds.responseTime) {
      recommendations.push({
        type: 'performance',
        priority: 'high',
        title: 'High Response Time',
        description: `Average response time is ${summary.requests.averageResponseTime.toFixed(2)}ms, which exceeds the threshold of ${this.thresholds.responseTime}ms.`,
        actions: [
          'Optimize database queries',
          'Implement caching strategies',
          'Review slow endpoints',
          'Consider load balancing'
        ]
      });
    }

    // Memory recommendations
    if (summary.memory.heapUsedMB > summary.memory.heapTotalMB * 0.8) {
      recommendations.push({
        type: 'memory',
        priority: 'medium',
        title: 'High Memory Usage',
        description: `Memory usage is at ${((summary.memory.heapUsedMB / summary.memory.heapTotalMB) * 100).toFixed(1)}% of available heap.`,
        actions: [
          'Review memory leaks',
          'Optimize data structures',
          'Implement garbage collection tuning',
          'Consider increasing heap size'
        ]
      });
    }

    // Error rate recommendations
    if (summary.errors.totalErrors > 0) {
      recommendations.push({
        type: 'errors',
        priority: 'high',
        title: 'Error Occurrences',
        description: `${summary.errors.totalErrors} errors occurred in the monitored period.`,
        actions: [
          'Review error logs',
          'Implement better error handling',
          'Add input validation',
          'Monitor third-party dependencies'
        ]
      });
    }

    // Database recommendations
    if (summary.database.slowQueries > 0) {
      recommendations.push({
        type: 'database',
        priority: 'medium',
        title: 'Slow Database Queries',
        description: `${summary.database.slowQueries} slow queries detected.`,
        actions: [
          'Add database indexes',
          'Optimize query patterns',
          'Implement query caching',
          'Review database schema'
        ]
      });
    }

    return recommendations;
  }

  // Utility methods
  average(numbers) {
    return numbers.length > 0 ? numbers.reduce((a, b) => a + b, 0) / numbers.length : 0;
  }

  percentile(numbers, percentile) {
    const sorted = numbers.sort((a, b) => a - b);
    const index = Math.ceil(sorted.length * percentile / 100) - 1;
    return sorted[index] || 0;
  }

  sanitizeQuery(query) {
    if (typeof query === 'string') {
      return query.substring(0, 200); // Limit length
    }
    return JSON.stringify(query).substring(0, 200);
  }

  getErrorSeverity(error) {
    if (error.statusCode >= 500) return 'critical';
    if (error.statusCode >= 400) return 'warning';
    return 'info';
  }

  getRecentRequests(timeRange) {
    const cutoff = Date.now() - timeRange;
    const recent = [];
    
    for (const requests of this.metrics.requests.values()) {
      recent.push(...requests.filter(r => r.timestamp > cutoff));
    }
    
    return recent;
  }

  getRecentErrors(timeRange) {
    const cutoff = Date.now() - timeRange;
    return this.metrics.errors.filter(e => e.timestamp > cutoff);
  }

  groupByStatusCode(requests) {
    return requests.reduce((acc, req) => {
      const code = req.statusCode;
      acc[code] = (acc[code] || 0) + 1;
      return acc;
    }, {});
  }

  groupByEndpoint(requests) {
    return requests.reduce((acc, req) => {
      const endpoint = req.endpoint;
      if (!acc[endpoint]) {
        acc[endpoint] = { count: 0, totalTime: 0 };
      }
      acc[endpoint].count++;
      acc[endpoint].totalTime += req.responseTime;
      acc[endpoint].averageTime = acc[endpoint].totalTime / acc[endpoint].count;
      return acc;
    }, {});
  }

  groupByCollection(queries) {
    return queries.reduce((acc, query) => {
      const collection = query.collection;
      if (!acc[collection]) {
        acc[collection] = { count: 0, totalTime: 0, slowCount: 0 };
      }
      acc[collection].count++;
      acc[collection].totalTime += query.duration;
      if (query.slow) acc[collection].slowCount++;
      acc[collection].averageTime = acc[collection].totalTime / acc[collection].count;
      return acc;
    }, {});
  }

  groupBySeverity(errors) {
    return errors.reduce((acc, error) => {
      const severity = error.severity;
      acc[severity] = (acc[severity] || 0) + 1;
      return acc;
    }, {});
  }

  groupByErrorType(errors) {
    return errors.reduce((acc, error) => {
      const type = error.code || 'unknown';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});
  }
}

// Export singleton instance
const performanceService = new PerformanceService();

module.exports = performanceService;
