// Performance optimization system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');
const os = require('os');
const process = require('process');

/**
 * Performance metrics
 */
const PERFORMANCE_METRICS = {
  CPU_USAGE: 'cpu_usage',
  MEMORY_USAGE: 'memory_usage',
  DISK_USAGE: 'disk_usage',
  NETWORK_LATENCY: 'network_latency',
  RESPONSE_TIME: 'response_time',
  THROUGHPUT: 'throughput',
  ERROR_RATE: 'error_rate',
  CACHE_HIT_RATE: 'cache_hit_rate',
  DATABASE_QUERY_TIME: 'database_query_time',
  API_RESPONSE_TIME: 'api_response_time'
};

/**
 * Optimization strategies
 */
const OPTIMIZATION_STRATEGIES = {
  CACHE_OPTIMIZATION: 'cache_optimization',
  DATABASE_OPTIMIZATION: 'database_optimization',
  MEMORY_OPTIMIZATION: 'memory_optimization',
  CPU_OPTIMIZATION: 'cpu_optimization',
  NETWORK_OPTIMIZATION: 'network_optimization',
  CODE_OPTIMIZATION: 'code_optimization',
  RESOURCE_OPTIMIZATION: 'resource_optimization',
  CONFIGURATION_OPTIMIZATION: 'configuration_optimization'
};

/**
 * Performance levels
 */
const PERFORMANCE_LEVELS = {
  EXCELLENT: 'excellent',
  GOOD: 'good',
  AVERAGE: 'average',
  POOR: 'poor',
  CRITICAL: 'critical'
};

/**
 * Performance system class
 */
class PerformanceSystem {
  constructor() {
    this.metrics = new Map();
    this.optimizations = new Map();
    this.performanceHistory = [];
    this.optimizationHistory = [];
    this.initializeDefaultOptimizations();
  }

  /**
   * Initialize default optimizations
   */
  initializeDefaultOptimizations() {
    // Cache optimization
    this.addOptimization('cache_optimization', {
      name: 'Cache Optimization',
      description: 'Optimize cache usage and hit rates',
      strategy: OPTIMIZATION_STRATEGIES.CACHE_OPTIMIZATION,
      enabled: true,
      priority: 'high',
      conditions: {
        cacheHitRate: 0.8, // Trigger if cache hit rate < 80%
        memoryUsage: 0.7 // Trigger if memory usage > 70%
      },
      actions: [
        'increase_cache_size',
        'optimize_cache_keys',
        'implement_cache_warming',
        'adjust_cache_ttl'
      ]
    });

    // Database optimization
    this.addOptimization('database_optimization', {
      name: 'Database Optimization',
      description: 'Optimize database queries and connections',
      strategy: OPTIMIZATION_STRATEGIES.DATABASE_OPTIMIZATION,
      enabled: true,
      priority: 'high',
      conditions: {
        queryTime: 1000, // Trigger if query time > 1000ms
        connectionPool: 0.8 // Trigger if connection pool > 80%
      },
      actions: [
        'optimize_queries',
        'add_database_indexes',
        'adjust_connection_pool',
        'implement_query_caching'
      ]
    });

    // Memory optimization
    this.addOptimization('memory_optimization', {
      name: 'Memory Optimization',
      description: 'Optimize memory usage and garbage collection',
      strategy: OPTIMIZATION_STRATEGIES.MEMORY_OPTIMIZATION,
      enabled: true,
      priority: 'medium',
      conditions: {
        memoryUsage: 0.8, // Trigger if memory usage > 80%
        gcFrequency: 0.1 // Trigger if GC frequency > 10%
      },
      actions: [
        'optimize_memory_allocation',
        'implement_memory_pooling',
        'adjust_gc_settings',
        'cleanup_unused_objects'
      ]
    });

    // CPU optimization
    this.addOptimization('cpu_optimization', {
      name: 'CPU Optimization',
      description: 'Optimize CPU usage and processing',
      strategy: OPTIMIZATION_STRATEGIES.CPU_OPTIMIZATION,
      enabled: true,
      priority: 'medium',
      conditions: {
        cpuUsage: 0.8, // Trigger if CPU usage > 80%
        loadAverage: 2.0 // Trigger if load average > 2.0
      },
      actions: [
        'optimize_algorithms',
        'implement_async_processing',
        'adjust_thread_pool',
        'optimize_loops'
      ]
    });

    // Network optimization
    this.addOptimization('network_optimization', {
      name: 'Network Optimization',
      description: 'Optimize network performance and latency',
      strategy: OPTIMIZATION_STRATEGIES.NETWORK_OPTIMIZATION,
      enabled: true,
      priority: 'medium',
      conditions: {
        latency: 500, // Trigger if latency > 500ms
        packetLoss: 0.01 // Trigger if packet loss > 1%
      },
      actions: [
        'optimize_network_config',
        'implement_compression',
        'adjust_timeout_settings',
        'optimize_connection_pooling'
      ]
    });

    logger.info('Performance system initialized with default optimizations');
  }

  /**
   * Add optimization
   */
  addOptimization(optimizationId, optimizationData) {
    const optimization = {
      optimizationId,
      name: optimizationData.name,
      description: optimizationData.description,
      strategy: optimizationData.strategy,
      enabled: optimizationData.enabled !== false,
      priority: optimizationData.priority || 'medium',
      conditions: optimizationData.conditions,
      actions: optimizationData.actions,
      createdAt: Date.now()
    };

    this.optimizations.set(optimizationId, optimization);
    logger.info('Optimization added', { optimizationId, name: optimization.name });
  }

  /**
   * Collect performance metrics
   */
  async collectMetrics() {
    const metrics = {
      timestamp: Date.now(),
      cpu: await this.getCPUUsage(),
      memory: await this.getMemoryUsage(),
      disk: await this.getDiskUsage(),
      network: await this.getNetworkMetrics(),
      application: await this.getApplicationMetrics()
    };

    this.metrics.set(metrics.timestamp, metrics);
    this.performanceHistory.push(metrics);

    // Keep only last 1000 metrics
    if (this.performanceHistory.length > 1000) {
      this.performanceHistory = this.performanceHistory.slice(-1000);
    }

    // Emit metrics collected event
    eventManager.emit('performance.metrics_collected', {
      timestamp: metrics.timestamp,
      metrics
    });

    logger.debug('Performance metrics collected', { timestamp: metrics.timestamp });
    return metrics;
  }

  /**
   * Get CPU usage
   */
  async getCPUUsage() {
    const cpus = os.cpus();
    let totalIdle = 0;
    let totalTick = 0;

    for (const cpu of cpus) {
      for (const type in cpu.times) {
        totalTick += cpu.times[type];
      }
      totalIdle += cpu.times.idle;
    }

    const idle = totalIdle / cpus.length;
    const total = totalTick / cpus.length;
    const usage = 100 - Math.floor(100 * idle / total);

    return {
      usage: Math.max(0, Math.min(100, usage)),
      loadAverage: os.loadavg(),
      cores: cpus.length
    };
  }

  /**
   * Get memory usage
   */
  async getMemoryUsage() {
    const total = os.totalmem();
    const free = os.freemem();
    const used = total - free;

    return {
      total,
      used,
      free,
      usage: (used / total) * 100
    };
  }

  /**
   * Get disk usage
   */
  async getDiskUsage() {
    // Simulate disk usage calculation
    const total = 100 * 1024 * 1024 * 1024; // 100GB
    const used = Math.floor(Math.random() * total * 0.8);
    const free = total - used;

    return {
      total,
      used,
      free,
      usage: (used / total) * 100
    };
  }

  /**
   * Get network metrics
   */
  async getNetworkMetrics() {
    // Simulate network metrics
    return {
      latency: Math.floor(Math.random() * 100) + 50, // 50-150ms
      packetLoss: Math.random() * 0.01, // 0-1%
      bandwidth: Math.floor(Math.random() * 1000) + 100 // 100-1100 Mbps
    };
  }

  /**
   * Get application metrics
   */
  async getApplicationMetrics() {
    const memUsage = process.memoryUsage();
    
    return {
      responseTime: Math.floor(Math.random() * 200) + 100, // 100-300ms
      throughput: Math.floor(Math.random() * 1000) + 500, // 500-1500 req/s
      errorRate: Math.random() * 0.05, // 0-5%
      cacheHitRate: Math.random() * 0.3 + 0.7, // 70-100%
      databaseQueryTime: Math.floor(Math.random() * 100) + 10, // 10-110ms
      apiResponseTime: Math.floor(Math.random() * 150) + 50, // 50-200ms
      memoryUsage: {
        rss: memUsage.rss,
        heapTotal: memUsage.heapTotal,
        heapUsed: memUsage.heapUsed,
        external: memUsage.external
      }
    };
  }

  /**
   * Analyze performance
   */
  async analyzePerformance() {
    const metrics = await this.collectMetrics();
    const analysis = {
      timestamp: metrics.timestamp,
      overallScore: 0,
      issues: [],
      recommendations: [],
      optimizations: []
    };

    // Analyze CPU performance
    const cpuScore = this.analyzeCPUPerformance(metrics.cpu);
    analysis.overallScore += cpuScore.score;
    if (cpuScore.issues.length > 0) {
      analysis.issues.push(...cpuScore.issues);
    }
    if (cpuScore.recommendations.length > 0) {
      analysis.recommendations.push(...cpuScore.recommendations);
    }

    // Analyze memory performance
    const memoryScore = this.analyzeMemoryPerformance(metrics.memory);
    analysis.overallScore += memoryScore.score;
    if (memoryScore.issues.length > 0) {
      analysis.issues.push(...memoryScore.issues);
    }
    if (memoryScore.recommendations.length > 0) {
      analysis.recommendations.push(...memoryScore.recommendations);
    }

    // Analyze application performance
    const appScore = this.analyzeApplicationPerformance(metrics.application);
    analysis.overallScore += appScore.score;
    if (appScore.issues.length > 0) {
      analysis.issues.push(...appScore.issues);
    }
    if (appScore.recommendations.length > 0) {
      analysis.recommendations.push(...appScore.recommendations);
    }

    // Calculate overall score (0-100)
    analysis.overallScore = Math.max(0, Math.min(100, analysis.overallScore / 3));

    // Determine performance level
    analysis.level = this.getPerformanceLevel(analysis.overallScore);

    // Check for optimizations
    analysis.optimizations = await this.checkOptimizations(metrics);

    // Emit performance analysis event
    eventManager.emit('performance.analysis_completed', {
      timestamp: analysis.timestamp,
      score: analysis.overallScore,
      level: analysis.level,
      issues: analysis.issues.length,
      recommendations: analysis.recommendations.length
    });

    logger.info('Performance analysis completed', {
      score: analysis.overallScore,
      level: analysis.level,
      issues: analysis.issues.length
    });

    return analysis;
  }

  /**
   * Analyze CPU performance
   */
  analyzeCPUPerformance(cpu) {
    const score = 100;
    const issues = [];
    const recommendations = [];

    if (cpu.usage > 80) {
      issues.push({
        type: 'cpu_usage',
        severity: 'high',
        message: `CPU usage is high: ${cpu.usage.toFixed(1)}%`,
        value: cpu.usage
      });
      recommendations.push('Consider optimizing CPU-intensive operations');
    } else if (cpu.usage > 60) {
      issues.push({
        type: 'cpu_usage',
        severity: 'medium',
        message: `CPU usage is moderate: ${cpu.usage.toFixed(1)}%`,
        value: cpu.usage
      });
    }

    if (cpu.loadAverage[0] > 2.0) {
      issues.push({
        type: 'load_average',
        severity: 'high',
        message: `Load average is high: ${cpu.loadAverage[0].toFixed(2)}`,
        value: cpu.loadAverage[0]
      });
      recommendations.push('Consider load balancing or scaling');
    }

    return { score, issues, recommendations };
  }

  /**
   * Analyze memory performance
   */
  analyzeMemoryPerformance(memory) {
    const score = 100;
    const issues = [];
    const recommendations = [];

    if (memory.usage > 90) {
      issues.push({
        type: 'memory_usage',
        severity: 'critical',
        message: `Memory usage is critical: ${memory.usage.toFixed(1)}%`,
        value: memory.usage
      });
      recommendations.push('Immediate memory optimization required');
    } else if (memory.usage > 80) {
      issues.push({
        type: 'memory_usage',
        severity: 'high',
        message: `Memory usage is high: ${memory.usage.toFixed(1)}%`,
        value: memory.usage
      });
      recommendations.push('Consider memory optimization');
    } else if (memory.usage > 70) {
      issues.push({
        type: 'memory_usage',
        severity: 'medium',
        message: `Memory usage is moderate: ${memory.usage.toFixed(1)}%`,
        value: memory.usage
      });
    }

    return { score, issues, recommendations };
  }

  /**
   * Analyze application performance
   */
  analyzeApplicationPerformance(app) {
    const score = 100;
    const issues = [];
    const recommendations = [];

    if (app.responseTime > 1000) {
      issues.push({
        type: 'response_time',
        severity: 'high',
        message: `Response time is slow: ${app.responseTime}ms`,
        value: app.responseTime
      });
      recommendations.push('Optimize response time');
    }

    if (app.errorRate > 0.05) {
      issues.push({
        type: 'error_rate',
        severity: 'high',
        message: `Error rate is high: ${(app.errorRate * 100).toFixed(2)}%`,
        value: app.errorRate
      });
      recommendations.push('Investigate and fix errors');
    }

    if (app.cacheHitRate < 0.8) {
      issues.push({
        type: 'cache_hit_rate',
        severity: 'medium',
        message: `Cache hit rate is low: ${(app.cacheHitRate * 100).toFixed(1)}%`,
        value: app.cacheHitRate
      });
      recommendations.push('Optimize cache strategy');
    }

    if (app.databaseQueryTime > 500) {
      issues.push({
        type: 'database_query_time',
        severity: 'medium',
        message: `Database query time is slow: ${app.databaseQueryTime}ms`,
        value: app.databaseQueryTime
      });
      recommendations.push('Optimize database queries');
    }

    return { score, issues, recommendations };
  }

  /**
   * Get performance level
   */
  getPerformanceLevel(score) {
    if (score >= 90) return PERFORMANCE_LEVELS.EXCELLENT;
    if (score >= 80) return PERFORMANCE_LEVELS.GOOD;
    if (score >= 60) return PERFORMANCE_LEVELS.AVERAGE;
    if (score >= 40) return PERFORMANCE_LEVELS.POOR;
    return PERFORMANCE_LEVELS.CRITICAL;
  }

  /**
   * Check optimizations
   */
  async checkOptimizations(metrics) {
    const optimizations = [];
    const optimizationConfigs = Array.from(this.optimizations.values()).filter(opt => opt.enabled);

    for (const config of optimizationConfigs) {
      const shouldOptimize = this.shouldOptimize(config, metrics);
      if (shouldOptimize) {
        optimizations.push({
          optimizationId: config.optimizationId,
          name: config.name,
          strategy: config.strategy,
          priority: config.priority,
          actions: config.actions
        });
      }
    }

    return optimizations;
  }

  /**
   * Check if optimization should be applied
   */
  shouldOptimize(config, metrics) {
    const conditions = config.conditions;

    switch (config.strategy) {
      case OPTIMIZATION_STRATEGIES.CACHE_OPTIMIZATION:
        return metrics.application.cacheHitRate < conditions.cacheHitRate ||
               metrics.memory.usage > conditions.memoryUsage;

      case OPTIMIZATION_STRATEGIES.DATABASE_OPTIMIZATION:
        return metrics.application.databaseQueryTime > conditions.queryTime ||
               metrics.application.connectionPool > conditions.connectionPool;

      case OPTIMIZATION_STRATEGIES.MEMORY_OPTIMIZATION:
        return metrics.memory.usage > conditions.memoryUsage ||
               metrics.application.gcFrequency > conditions.gcFrequency;

      case OPTIMIZATION_STRATEGIES.CPU_OPTIMIZATION:
        return metrics.cpu.usage > conditions.cpuUsage ||
               metrics.cpu.loadAverage[0] > conditions.loadAverage;

      case OPTIMIZATION_STRATEGIES.NETWORK_OPTIMIZATION:
        return metrics.network.latency > conditions.latency ||
               metrics.network.packetLoss > conditions.packetLoss;

      default:
        return false;
    }
  }

  /**
   * Apply optimization
   */
  async applyOptimization(optimizationId, metrics) {
    const optimization = this.optimizations.get(optimizationId);
    if (!optimization) {
      throw new Error('Optimization not found');
    }

    logger.info('Applying optimization', {
      optimizationId,
      name: optimization.name,
      strategy: optimization.strategy
    });

    // Simulate optimization application
    await new Promise(resolve => setTimeout(resolve, 1000));

    const result = {
      optimizationId,
      name: optimization.name,
      strategy: optimization.strategy,
      appliedAt: Date.now(),
      success: true,
      improvements: []
    };

    // Simulate improvements
    switch (optimization.strategy) {
      case OPTIMIZATION_STRATEGIES.CACHE_OPTIMIZATION:
        result.improvements.push('Cache hit rate improved by 15%');
        result.improvements.push('Memory usage reduced by 10%');
        break;
      case OPTIMIZATION_STRATEGIES.DATABASE_OPTIMIZATION:
        result.improvements.push('Query time reduced by 25%');
        result.improvements.push('Connection pool optimized');
        break;
      case OPTIMIZATION_STRATEGIES.MEMORY_OPTIMIZATION:
        result.improvements.push('Memory usage reduced by 20%');
        result.improvements.push('GC frequency optimized');
        break;
      case OPTIMIZATION_STRATEGIES.CPU_OPTIMIZATION:
        result.improvements.push('CPU usage reduced by 15%');
        result.improvements.push('Load average improved');
        break;
      case OPTIMIZATION_STRATEGIES.NETWORK_OPTIMIZATION:
        result.improvements.push('Latency reduced by 30%');
        result.improvements.push('Packet loss minimized');
        break;
    }

    this.optimizationHistory.push(result);

    // Emit optimization applied event
    eventManager.emit('performance.optimization_applied', {
      optimizationId,
      name: optimization.name,
      strategy: optimization.strategy,
      improvements: result.improvements
    });

    logger.info('Optimization applied', {
      optimizationId,
      name: optimization.name,
      improvements: result.improvements.length
    });

    return result;
  }

  /**
   * Get performance statistics
   */
  getPerformanceStatistics() {
    const metrics = Array.from(this.metrics.values());
    const optimizations = this.optimizationHistory;
    
    const stats = {
      totalMetrics: metrics.length,
      totalOptimizations: optimizations.length,
      averageScore: 0,
      performanceLevels: {},
      topIssues: [],
      recentOptimizations: optimizations
        .sort((a, b) => b.appliedAt - a.appliedAt)
        .slice(0, 10)
    };

    // Calculate average score
    if (metrics.length > 0) {
      const scores = metrics.map(m => this.calculateScore(m));
      stats.averageScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    }

    // Group by performance level
    for (const metric of metrics) {
      const score = this.calculateScore(metric);
      const level = this.getPerformanceLevel(score);
      if (!stats.performanceLevels[level]) {
        stats.performanceLevels[level] = 0;
      }
      stats.performanceLevels[level]++;
    }

    return stats;
  }

  /**
   * Calculate performance score
   */
  calculateScore(metrics) {
    let score = 100;

    // CPU score
    if (metrics.cpu.usage > 80) score -= 20;
    else if (metrics.cpu.usage > 60) score -= 10;

    // Memory score
    if (metrics.memory.usage > 90) score -= 30;
    else if (metrics.memory.usage > 80) score -= 20;
    else if (metrics.memory.usage > 70) score -= 10;

    // Application score
    if (metrics.application.responseTime > 1000) score -= 15;
    else if (metrics.application.responseTime > 500) score -= 10;

    if (metrics.application.errorRate > 0.05) score -= 20;
    else if (metrics.application.errorRate > 0.01) score -= 10;

    if (metrics.application.cacheHitRate < 0.8) score -= 10;
    else if (metrics.application.cacheHitRate < 0.9) score -= 5;

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Get performance history
   */
  getPerformanceHistory(limit = 100) {
    return this.performanceHistory
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }

  /**
   * Get optimization history
   */
  getOptimizationHistory(limit = 100) {
    return this.optimizationHistory
      .sort((a, b) => b.appliedAt - a.appliedAt)
      .slice(0, limit);
  }
}

/**
 * Create performance system instance
 */
const performanceSystem = new PerformanceSystem();

module.exports = {
  PerformanceSystem,
  performanceSystem,
  PERFORMANCE_METRICS,
  OPTIMIZATION_STRATEGIES,
  PERFORMANCE_LEVELS
};
