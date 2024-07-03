// Monitoring system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Monitoring system class
 */
class MonitoringSystem {
  constructor() {
    this.metrics = new Map();
    this.alerts = new Map();
    this.thresholds = new Map();
    this.healthChecks = new Map();
    this.initializeDefaultThresholds();
    this.setupEventHandlers();
  }

  /**
   * Initialize default thresholds
   */
  initializeDefaultThresholds() {
    // Performance thresholds
    this.setThreshold('response_time', {
      warning: 1000, // 1 second
      critical: 5000, // 5 seconds
      unit: 'ms'
    });

    this.setThreshold('memory_usage', {
      warning: 80, // 80%
      critical: 95, // 95%
      unit: '%'
    });

    this.setThreshold('cpu_usage', {
      warning: 80, // 80%
      critical: 95, // 95%
      unit: '%'
    });

    // Game-specific thresholds
    this.setThreshold('active_players', {
      warning: 8000, // 8000 players
      critical: 9500, // 9500 players
      unit: 'count'
    });

    this.setThreshold('active_battles', {
      warning: 500, // 500 battles
      critical: 1000, // 1000 battles
      unit: 'count'
    });

    this.setThreshold('error_rate', {
      warning: 5, // 5%
      critical: 10, // 10%
      unit: '%'
    });

    // Database thresholds
    this.setThreshold('database_connections', {
      warning: 80, // 80%
      critical: 95, // 95%
      unit: '%'
    });

    this.setThreshold('database_query_time', {
      warning: 1000, // 1 second
      critical: 5000, // 5 seconds
      unit: 'ms'
    });

    logger.info('Monitoring system initialized with default thresholds');
  }

  /**
   * Setup event handlers
   */
  setupEventHandlers() {
    // System events
    eventManager.registerHandler(EVENT_TYPES.SERVER_STARTED, this.handleServerStarted.bind(this));
    eventManager.registerHandler(EVENT_TYPES.SERVER_STOPPED, this.handleServerStopped.bind(this));
    
    // Error events
    eventManager.registerHandler(EVENT_TYPES.ERROR_OCCURRED, this.handleErrorOccurred.bind(this));
    
    // Performance events
    eventManager.registerHandler('performance.metric', this.handlePerformanceMetric.bind(this));
  }

  /**
   * Set monitoring threshold
   */
  setThreshold(metricName, threshold) {
    this.thresholds.set(metricName, {
      ...threshold,
      lastUpdated: Date.now()
    });

    logger.info('Threshold set', { metricName, threshold });
  }

  /**
   * Get threshold
   */
  getThreshold(metricName) {
    return this.thresholds.get(metricName);
  }

  /**
   * Record metric
   */
  recordMetric(metricName, value, metadata = {}) {
    const timestamp = Date.now();
    const metric = {
      name: metricName,
      value,
      metadata,
      timestamp
    };

    if (!this.metrics.has(metricName)) {
      this.metrics.set(metricName, []);
    }

    this.metrics.get(metricName).push(metric);

    // Keep only last 1000 metrics per type
    const metrics = this.metrics.get(metricName);
    if (metrics.length > 1000) {
      metrics.splice(0, metrics.length - 1000);
    }

    // Check thresholds
    this.checkThresholds(metricName, value);

    logger.debug('Metric recorded', { metricName, value, metadata });
  }

  /**
   * Check thresholds
   */
  checkThresholds(metricName, value) {
    const threshold = this.thresholds.get(metricName);
    if (!threshold) {
      return;
    }

    let level = 'ok';
    if (value >= threshold.critical) {
      level = 'critical';
    } else if (value >= threshold.warning) {
      level = 'warning';
    }

    if (level !== 'ok') {
      this.createAlert(metricName, level, value, threshold);
    }
  }

  /**
   * Create alert
   */
  createAlert(metricName, level, value, threshold) {
    const alertId = this.generateAlertId();
    const alert = {
      alertId,
      metricName,
      level,
      value,
      threshold,
      message: `${metricName} is ${level}: ${value}${threshold.unit}`,
      timestamp: Date.now(),
      acknowledged: false,
      resolved: false
    };

    this.alerts.set(alertId, alert);

    // Emit alert event
    eventManager.emit('monitoring.alert', {
      alertId,
      metricName,
      level,
      value,
      threshold
    });

    logger.warn('Alert created', {
      alertId,
      metricName,
      level,
      value,
      threshold: threshold[level]
    });

    return alert;
  }

  /**
   * Acknowledge alert
   */
  acknowledgeAlert(alertId, acknowledgedBy) {
    const alert = this.alerts.get(alertId);
    if (!alert) {
      throw new Error('Alert not found');
    }

    alert.acknowledged = true;
    alert.acknowledgedBy = acknowledgedBy;
    alert.acknowledgedAt = Date.now();

    logger.info('Alert acknowledged', { alertId, acknowledgedBy });
  }

  /**
   * Resolve alert
   */
  resolveAlert(alertId, resolvedBy) {
    const alert = this.alerts.get(alertId);
    if (!alert) {
      throw new Error('Alert not found');
    }

    alert.resolved = true;
    alert.resolvedBy = resolvedBy;
    alert.resolvedAt = Date.now();

    logger.info('Alert resolved', { alertId, resolvedBy });
  }

  /**
   * Get active alerts
   */
  getActiveAlerts(level = null) {
    let alerts = Array.from(this.alerts.values())
      .filter(alert => !alert.resolved);

    if (level) {
      alerts = alerts.filter(alert => alert.level === level);
    }

    return alerts.sort((a, b) => b.timestamp - a.timestamp);
  }

  /**
   * Get alert statistics
   */
  getAlertStatistics() {
    const alerts = Array.from(this.alerts.values());
    const stats = {
      total: alerts.length,
      active: alerts.filter(a => !a.resolved).length,
      acknowledged: alerts.filter(a => a.acknowledged && !a.resolved).length,
      resolved: alerts.filter(a => a.resolved).length,
      byLevel: {
        warning: alerts.filter(a => a.level === 'warning').length,
        critical: alerts.filter(a => a.level === 'critical').length
      }
    };

    return stats;
  }

  /**
   * Add health check
   */
  addHealthCheck(name, checkFunction, interval = 60000) {
    const healthCheck = {
      name,
      checkFunction,
      interval,
      lastCheck: 0,
      lastResult: null,
      enabled: true
    };

    this.healthChecks.set(name, healthCheck);

    // Start health check
    this.startHealthCheck(name);

    logger.info('Health check added', { name, interval });
  }

  /**
   * Start health check
   */
  startHealthCheck(name) {
    const healthCheck = this.healthChecks.get(name);
    if (!healthCheck) {
      throw new Error('Health check not found');
    }

    const runCheck = async () => {
      if (!healthCheck.enabled) {
        return;
      }

      try {
        const result = await healthCheck.checkFunction();
        healthCheck.lastResult = result;
        healthCheck.lastCheck = Date.now();

        // Record metric
        this.recordMetric(`health_check.${name}`, result.success ? 1 : 0, {
          name,
          result: result.message
        });

        // Create alert if health check fails
        if (!result.success) {
          this.createAlert(`health_check.${name}`, 'critical', 0, {
            warning: 0.5,
            critical: 0,
            unit: 'status'
          });
        }

      } catch (error) {
        logger.error('Health check failed', { name, error: error.message });
        
        this.recordMetric(`health_check.${name}`, 0, {
          name,
          error: error.message
        });
      }

      // Schedule next check
      setTimeout(runCheck, healthCheck.interval);
    };

    // Start first check
    runCheck();
  }

  /**
   * Get health check status
   */
  getHealthCheckStatus(name) {
    const healthCheck = this.healthChecks.get(name);
    if (!healthCheck) {
      return null;
    }

    return {
      name: healthCheck.name,
      lastCheck: healthCheck.lastCheck,
      lastResult: healthCheck.lastResult,
      enabled: healthCheck.enabled,
      interval: healthCheck.interval
    };
  }

  /**
   * Get all health checks
   */
  getAllHealthChecks() {
    const healthChecks = [];
    for (const [name, healthCheck] of this.healthChecks) {
      healthChecks.push({
        name: healthCheck.name,
        lastCheck: healthCheck.lastCheck,
        lastResult: healthCheck.lastResult,
        enabled: healthCheck.enabled,
        interval: healthCheck.interval
      });
    }
    return healthChecks;
  }

  /**
   * Get metric data
   */
  getMetricData(metricName, timeRange = null) {
    const metrics = this.metrics.get(metricName) || [];
    
    if (timeRange) {
      const cutoff = Date.now() - timeRange;
      return metrics.filter(metric => metric.timestamp >= cutoff);
    }
    
    return metrics;
  }

  /**
   * Get metric statistics
   */
  getMetricStatistics(metricName, timeRange = null) {
    const metrics = this.getMetricData(metricName, timeRange);
    
    if (metrics.length === 0) {
      return {
        count: 0,
        sum: 0,
        average: 0,
        min: 0,
        max: 0,
        lastValue: 0
      };
    }

    const values = metrics.map(m => m.value);
    const sum = values.reduce((a, b) => a + b, 0);
    const lastValue = values[values.length - 1];
    
    return {
      count: metrics.length,
      sum,
      average: sum / metrics.length,
      min: Math.min(...values),
      max: Math.max(...values),
      lastValue
    };
  }

  /**
   * Get monitoring dashboard data
   */
  getDashboardData() {
    const dashboard = {
      timestamp: Date.now(),
      metrics: {},
      alerts: this.getActiveAlerts(),
      healthChecks: this.getAllHealthChecks(),
      statistics: this.getAlertStatistics()
    };

    // Get key metrics
    const keyMetrics = [
      'response_time',
      'memory_usage',
      'cpu_usage',
      'active_players',
      'active_battles',
      'error_rate'
    ];

    for (const metricName of keyMetrics) {
      dashboard.metrics[metricName] = this.getMetricStatistics(metricName, 5 * 60 * 1000); // Last 5 minutes
    }

    return dashboard;
  }

  /**
   * Generate alert ID
   */
  generateAlertId() {
    return `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Handle server started event
   */
  handleServerStarted(eventData) {
    this.recordMetric('server.status', 1, { status: 'started' });
    logger.info('Server started - monitoring active');
  }

  /**
   * Handle server stopped event
   */
  handleServerStopped(eventData) {
    this.recordMetric('server.status', 0, { status: 'stopped' });
    logger.info('Server stopped - monitoring inactive');
  }

  /**
   * Handle error occurred event
   */
  handleErrorOccurred(eventData) {
    const { error, method, url } = eventData.data;
    
    this.recordMetric('error.count', 1, {
      error: error.message,
      method,
      url
    });
  }

  /**
   * Handle performance metric event
   */
  handlePerformanceMetric(eventData) {
    const { metricName, value, metadata } = eventData.data;
    
    this.recordMetric(metricName, value, metadata);
  }

  /**
   * Get monitoring report
   */
  getMonitoringReport() {
    const report = {
      timestamp: new Date(),
      summary: {
        totalMetrics: this.metrics.size,
        totalAlerts: this.alerts.size,
        activeAlerts: this.getActiveAlerts().length,
        healthChecks: this.healthChecks.size
      },
      metrics: {},
      alerts: this.getActiveAlerts(),
      healthChecks: this.getAllHealthChecks()
    };

    // Get metrics summary
    for (const [metricName, metrics] of this.metrics) {
      report.metrics[metricName] = {
        count: metrics.length,
        lastValue: metrics.length > 0 ? metrics[metrics.length - 1].value : 0,
        threshold: this.thresholds.get(metricName)
      };
    }

    return report;
  }
}

/**
 * Create monitoring system instance
 */
const monitoringSystem = new MonitoringSystem();

module.exports = {
  MonitoringSystem,
  monitoringSystem
};
