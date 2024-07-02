// Logging utilities for the Noodles RPG game

const fs = require('fs');
const path = require('path');

/**
 * Log levels
 */
const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3,
  TRACE: 4
};

/**
 * Log colors for console output
 */
const LOG_COLORS = {
  ERROR: '\x1b[31m', // Red
  WARN: '\x1b[33m',  // Yellow
  INFO: '\x1b[36m',  // Cyan
  DEBUG: '\x1b[35m', // Magenta
  TRACE: '\x1b[90m', // Gray
  RESET: '\x1b[0m'   // Reset
};

/**
 * Logger class
 */
class Logger {
  constructor(options = {}) {
    this.level = options.level || process.env.LOG_LEVEL || 'INFO';
    this.enableConsole = options.enableConsole !== false;
    this.enableFile = options.enableFile || false;
    this.logDir = options.logDir || './logs';
    this.maxFileSize = options.maxFileSize || 10 * 1024 * 1024; // 10MB
    this.maxFiles = options.maxFiles || 5;
    this.dateFormat = options.dateFormat || 'YYYY-MM-DD HH:mm:ss.SSS';
    
    // Create log directory if it doesn't exist
    if (this.enableFile && !fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  /**
   * Format timestamp
   */
  formatTimestamp() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const milliseconds = String(now.getMilliseconds()).padStart(3, '0');
    
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}.${milliseconds}`;
  }

  /**
   * Format log message
   */
  formatMessage(level, message, meta = {}) {
    const timestamp = this.formatTimestamp();
    const levelStr = level.padEnd(5);
    const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
    
    return `[${timestamp}] ${levelStr} ${message}${metaStr}`;
  }

  /**
   * Write to console with colors
   */
  writeToConsole(level, message, meta = {}) {
    if (!this.enableConsole) return;
    
    const color = LOG_COLORS[level] || LOG_COLORS.RESET;
    const reset = LOG_COLORS.RESET;
    const formattedMessage = this.formatMessage(level, message, meta);
    
    console.log(`${color}${formattedMessage}${reset}`);
  }

  /**
   * Write to file
   */
  writeToFile(level, message, meta = {}) {
    if (!this.enableFile) return;
    
    const formattedMessage = this.formatMessage(level, message, meta);
    const logFile = path.join(this.logDir, `${level.toLowerCase()}.log`);
    
    try {
      fs.appendFileSync(logFile, formattedMessage + '\n');
      
      // Check file size and rotate if necessary
      this.rotateLogFile(logFile);
    } catch (error) {
      console.error('Failed to write to log file:', error);
    }
  }

  /**
   * Rotate log file if it exceeds max size
   */
  rotateLogFile(logFile) {
    try {
      const stats = fs.statSync(logFile);
      if (stats.size > this.maxFileSize) {
        // Rotate existing files
        for (let i = this.maxFiles - 1; i > 0; i--) {
          const oldFile = `${logFile}.${i}`;
          const newFile = `${logFile}.${i + 1}`;
          
          if (fs.existsSync(oldFile)) {
            if (i === this.maxFiles - 1) {
              fs.unlinkSync(oldFile); // Delete oldest file
            } else {
              fs.renameSync(oldFile, newFile);
            }
          }
        }
        
        // Move current file to .1
        fs.renameSync(logFile, `${logFile}.1`);
      }
    } catch (error) {
      console.error('Failed to rotate log file:', error);
    }
  }

  /**
   * Check if level should be logged
   */
  shouldLog(level) {
    return LOG_LEVELS[level] <= LOG_LEVELS[this.level];
  }

  /**
   * Log message
   */
  log(level, message, meta = {}) {
    if (!this.shouldLog(level)) return;
    
    this.writeToConsole(level, message, meta);
    this.writeToFile(level, message, meta);
  }

  /**
   * Error level logging
   */
  error(message, meta = {}) {
    this.log('ERROR', message, meta);
  }

  /**
   * Warning level logging
   */
  warn(message, meta = {}) {
    this.log('WARN', message, meta);
  }

  /**
   * Info level logging
   */
  info(message, meta = {}) {
    this.log('INFO', message, meta);
  }

  /**
   * Debug level logging
   */
  debug(message, meta = {}) {
    this.log('DEBUG', message, meta);
  }

  /**
   * Trace level logging
   */
  trace(message, meta = {}) {
    this.log('TRACE', message, meta);
  }

  /**
   * Log HTTP request
   */
  logRequest(req, res, responseTime) {
    const meta = {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      responseTime: `${responseTime}ms`,
      userAgent: req.get('User-Agent'),
      ip: req.ip || req.connection.remoteAddress
    };
    
    const level = res.statusCode >= 400 ? 'ERROR' : 'INFO';
    this.log(level, `${req.method} ${req.url}`, meta);
  }

  /**
   * Log database operation
   */
  logDatabase(operation, collection, duration, success = true) {
    const level = success ? 'DEBUG' : 'ERROR';
    const message = `Database ${operation} on ${collection}`;
    const meta = {
      operation,
      collection,
      duration: `${duration}ms`,
      success
    };
    
    this.log(level, message, meta);
  }

  /**
   * Log game event
   */
  logGameEvent(event, playerId, details = {}) {
    const meta = {
      event,
      playerId,
      ...details
    };
    
    this.info(`Game event: ${event}`, meta);
  }

  /**
   * Log battle event
   */
  logBattle(battleId, event, details = {}) {
    const meta = {
      battleId,
      event,
      ...details
    };
    
    this.info(`Battle event: ${event}`, meta);
  }

  /**
   * Log NFT transaction
   */
  logNFT(nftId, action, details = {}) {
    const meta = {
      nftId,
      action,
      ...details
    };
    
    this.info(`NFT ${action}`, meta);
  }

  /**
   * Log token transaction
   */
  logToken(tokenId, action, amount, details = {}) {
    const meta = {
      tokenId,
      action,
      amount,
      ...details
    };
    
    this.info(`Token ${action}`, meta);
  }

  /**
   * Log guild event
   */
  logGuild(guildId, event, details = {}) {
    const meta = {
      guildId,
      event,
      ...details
    };
    
    this.info(`Guild event: ${event}`, meta);
  }

  /**
   * Log performance metrics
   */
  logPerformance(operation, duration, details = {}) {
    const meta = {
      operation,
      duration: `${duration}ms`,
      ...details
    };
    
    this.debug(`Performance: ${operation}`, meta);
  }

  /**
   * Log security event
   */
  logSecurity(event, details = {}) {
    const meta = {
      securityEvent: event,
      ...details
    };
    
    this.warn(`Security event: ${event}`, meta);
  }

  /**
   * Log system event
   */
  logSystem(event, details = {}) {
    const meta = {
      systemEvent: event,
      ...details
    };
    
    this.info(`System event: ${event}`, meta);
  }

  /**
   * Create child logger with additional context
   */
  child(context) {
    const childLogger = new Logger({
      level: this.level,
      enableConsole: this.enableConsole,
      enableFile: this.enableFile,
      logDir: this.logDir,
      maxFileSize: this.maxFileSize,
      maxFiles: this.maxFiles
    });
    
    // Override log method to include context
    const originalLog = childLogger.log.bind(childLogger);
    childLogger.log = (level, message, meta = {}) => {
      originalLog(level, message, { ...context, ...meta });
    };
    
    return childLogger;
  }
}

/**
 * Create default logger instance
 */
const logger = new Logger({
  level: process.env.LOG_LEVEL || 'INFO',
  enableConsole: true,
  enableFile: process.env.NODE_ENV === 'production',
  logDir: './logs'
});

/**
 * Express middleware for request logging
 */
const requestLogger = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.logRequest(req, res, duration);
  });
  
  next();
};

/**
 * Error logging middleware
 */
const errorLogger = (err, req, res, next) => {
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip
  });
  
  next(err);
};

/**
 * Performance monitoring decorator
 */
const logPerformance = (operationName) => {
  return (target, propertyName, descriptor) => {
    const method = descriptor.value;
    
    descriptor.value = async function(...args) {
      const start = Date.now();
      
      try {
        const result = await method.apply(this, args);
        const duration = Date.now() - start;
        
        logger.logPerformance(operationName, duration, {
          success: true,
          method: propertyName
        });
        
        return result;
      } catch (error) {
        const duration = Date.now() - start;
        
        logger.logPerformance(operationName, duration, {
          success: false,
          error: error.message,
          method: propertyName
        });
        
        throw error;
      }
    };
  };
};

module.exports = {
  Logger,
  logger,
  requestLogger,
  errorLogger,
  logPerformance,
  LOG_LEVELS
};
