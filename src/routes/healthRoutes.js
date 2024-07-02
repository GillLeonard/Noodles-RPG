// Health check routes for the Noodles RPG game

const express = require('express');
const router = express.Router();
const { dbManager } = require('../utils/database');
const { performanceMonitor } = require('../utils/performance');
const { logger } = require('../utils/logger');

/**
 * Health check endpoint
 */
router.get('/health', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development'
    };

    res.json({
      success: true,
      data: health
    });
  } catch (error) {
    logger.error('Health check failed', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Health check failed'
    });
  }
});

/**
 * Detailed health check endpoint
 */
router.get('/health/detailed', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      services: {}
    };

    // Check database health
    try {
      const dbHealth = await dbManager.healthCheck();
      health.services.database = dbHealth;
    } catch (error) {
      health.services.database = {
        status: 'unhealthy',
        error: error.message
      };
      health.status = 'degraded';
    }

    // Check performance metrics
    try {
      const performance = performanceMonitor.getPerformanceSummary();
      health.services.performance = performance;
    } catch (error) {
      health.services.performance = {
        status: 'unhealthy',
        error: error.message
      };
    }

    // Check memory usage
    const memUsage = process.memoryUsage();
    health.services.memory = {
      status: 'healthy',
      used: Math.round(memUsage.heapUsed / 1024 / 1024), // MB
      total: Math.round(memUsage.heapTotal / 1024 / 1024), // MB
      percentage: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100)
    };

    // Check CPU usage
    const cpuUsage = process.cpuUsage();
    health.services.cpu = {
      status: 'healthy',
      user: cpuUsage.user,
      system: cpuUsage.system
    };

    // Determine overall status
    const serviceStatuses = Object.values(health.services).map(service => service.status);
    if (serviceStatuses.includes('unhealthy')) {
      health.status = 'unhealthy';
    } else if (serviceStatuses.includes('degraded')) {
      health.status = 'degraded';
    }

    const statusCode = health.status === 'healthy' ? 200 : 503;
    res.status(statusCode).json({
      success: health.status === 'healthy',
      data: health
    });
  } catch (error) {
    logger.error('Detailed health check failed', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Detailed health check failed'
    });
  }
});

/**
 * Readiness check endpoint
 */
router.get('/ready', async (req, res) => {
  try {
    // Check if database is connected
    const dbStatus = dbManager.getStatus();
    
    if (!dbStatus.isConnected) {
      return res.status(503).json({
        success: false,
        error: 'Database not connected'
      });
    }

    res.json({
      success: true,
      data: {
        status: 'ready',
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('Readiness check failed', { error: error.message });
    res.status(503).json({
      success: false,
      error: 'Readiness check failed'
    });
  }
});

/**
 * Liveness check endpoint
 */
router.get('/live', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'alive',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    }
  });
});

/**
 * Metrics endpoint
 */
router.get('/metrics', (req, res) => {
  try {
    const metrics = performanceMonitor.getMetrics();
    
    res.json({
      success: true,
      data: metrics
    });
  } catch (error) {
    logger.error('Failed to get metrics', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to get metrics'
    });
  }
});

/**
 * Performance summary endpoint
 */
router.get('/performance', (req, res) => {
  try {
    const summary = performanceMonitor.getPerformanceSummary();
    const issues = performanceMonitor.checkPerformanceIssues();
    
    res.json({
      success: true,
      data: {
        summary,
        issues,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('Failed to get performance summary', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Failed to get performance summary'
    });
  }
});

module.exports = router;
