#!/usr/bin/env node

// Startup script for the Noodles RPG game

const { configManager } = require('../src/utils/config');
const { dbManager } = require('../src/utils/database');
const { logger } = require('../src/utils/logger');
const { eventManager } = require('../src/utils/events');
const { performanceMonitor } = require('../src/utils/performance');

/**
 * Initialize the application
 */
async function initializeApp() {
  try {
    logger.info('Starting Noodles RPG application...');
    
    // Validate configuration
    configManager.validate();
    logger.info('Configuration validated successfully');
    
    // Connect to database
    const mongoUri = configManager.get('database.mongodb.uri');
    if (mongoUri) {
      await dbManager.connect(mongoUri);
      logger.info('Database connected successfully');
    }
    
    // Initialize event system
    eventManager.emit('server.started', {
      timestamp: new Date(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development'
    });
    
    // Start performance monitoring
    logger.info('Performance monitoring started');
    
    // Create database indexes
    if (mongoUri) {
      const { databaseUtils } = require('../src/utils/database');
      await databaseUtils.createIndexes();
      logger.info('Database indexes created successfully');
    }
    
    logger.info('Application initialized successfully');
    
  } catch (error) {
    logger.error('Failed to initialize application', { error: error.message });
    process.exit(1);
  }
}

/**
 * Graceful shutdown
 */
async function gracefulShutdown(signal) {
  logger.info(`Received ${signal}, shutting down gracefully...`);
  
  try {
    // Emit shutdown event
    eventManager.emit('server.stopped', {
      timestamp: new Date(),
      signal
    });
    
    // Stop performance monitoring
    performanceMonitor.stopMonitoring();
    
    // Disconnect from database
    await dbManager.disconnect();
    
    logger.info('Application shut down successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Error during shutdown', { error: error.message });
    process.exit(1);
  }
}

/**
 * Handle uncaught exceptions
 */
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', { error: error.message, stack: error.stack });
  process.exit(1);
});

/**
 * Handle unhandled promise rejections
 */
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled promise rejection', { reason, promise });
  process.exit(1);
});

/**
 * Handle termination signals
 */
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

/**
 * Start the application
 */
if (require.main === module) {
  initializeApp().then(() => {
    // Start the server
    require('../src/index.js');
  });
}

module.exports = {
  initializeApp,
  gracefulShutdown
};
