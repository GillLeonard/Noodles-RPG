#!/usr/bin/env node

// Test script for the Noodles RPG game

const { configManager } = require('../src/utils/config');
const { dbManager } = require('../src/utils/database');
const { logger } = require('../src/utils/logger');
const { performanceMonitor } = require('../src/utils/performance');

/**
 * Run all tests
 */
async function runTests() {
  try {
    logger.info('Starting test suite...');
    
    // Test configuration
    await testConfiguration();
    
    // Test database connection
    await testDatabase();
    
    // Test utilities
    await testUtilities();
    
    // Test performance monitoring
    await testPerformanceMonitoring();
    
    logger.info('All tests passed successfully');
    process.exit(0);
    
  } catch (error) {
    logger.error('Test suite failed', { error: error.message });
    process.exit(1);
  }
}

/**
 * Test configuration
 */
async function testConfiguration() {
  logger.info('Testing configuration...');
  
  try {
    configManager.validate();
    logger.info('Configuration test passed');
  } catch (error) {
    throw new Error(`Configuration test failed: ${error.message}`);
  }
}

/**
 * Test database connection
 */
async function testDatabase() {
  logger.info('Testing database connection...');
  
  try {
    const mongoUri = configManager.get('database.mongodb.uri');
    if (mongoUri) {
      await dbManager.connect(mongoUri);
      const health = await dbManager.healthCheck();
      
      if (health.status !== 'healthy') {
        throw new Error(`Database health check failed: ${health.message}`);
      }
      
      await dbManager.disconnect();
      logger.info('Database test passed');
    } else {
      logger.warn('No database URI configured, skipping database test');
    }
  } catch (error) {
    throw new Error(`Database test failed: ${error.message}`);
  }
}

/**
 * Test utilities
 */
async function testUtilities() {
  logger.info('Testing utilities...');
  
  try {
    // Test logger
    logger.info('Logger test');
    logger.warn('Logger warning test');
    logger.error('Logger error test');
    
    // Test performance monitor
    performanceMonitor.recordRequest(100, true);
    performanceMonitor.recordQuery(50, false);
    
    const metrics = performanceMonitor.getMetrics();
    if (!metrics) {
      throw new Error('Performance monitor test failed');
    }
    
    logger.info('Utilities test passed');
  } catch (error) {
    throw new Error(`Utilities test failed: ${error.message}`);
  }
}

/**
 * Test performance monitoring
 */
async function testPerformanceMonitoring() {
  logger.info('Testing performance monitoring...');
  
  try {
    // Record some test metrics
    performanceMonitor.recordRequest(100, true);
    performanceMonitor.recordRequest(200, false);
    performanceMonitor.recordQuery(50, false);
    performanceMonitor.recordQuery(1500, true); // Slow query
    
    // Check for performance issues
    const issues = performanceMonitor.checkPerformanceIssues();
    if (issues.length > 0) {
      logger.warn('Performance issues detected', { issues });
    }
    
    // Get performance summary
    const summary = performanceMonitor.getPerformanceSummary();
    if (!summary) {
      throw new Error('Performance summary test failed');
    }
    
    logger.info('Performance monitoring test passed');
  } catch (error) {
    throw new Error(`Performance monitoring test failed: ${error.message}`);
  }
}

/**
 * Run specific test
 */
async function runSpecificTest(testName) {
  try {
    switch (testName) {
      case 'config':
        await testConfiguration();
        break;
      case 'database':
        await testDatabase();
        break;
      case 'utilities':
        await testUtilities();
        break;
      case 'performance':
        await testPerformanceMonitoring();
        break;
      default:
        throw new Error(`Unknown test: ${testName}`);
    }
    
    logger.info(`Test '${testName}' passed`);
    process.exit(0);
  } catch (error) {
    logger.error(`Test '${testName}' failed`, { error: error.message });
    process.exit(1);
  }
}

/**
 * Main execution
 */
if (require.main === module) {
  const testName = process.argv[2];
  
  if (testName) {
    runSpecificTest(testName);
  } else {
    runTests();
  }
}

module.exports = {
  runTests,
  testConfiguration,
  testDatabase,
  testUtilities,
  testPerformanceMonitoring
};
