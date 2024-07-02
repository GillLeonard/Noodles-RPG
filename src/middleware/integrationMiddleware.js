// Integration middleware for the Noodles RPG game

const { logger } = require('../utils/logger');
const { performanceMonitor } = require('../utils/performance');
const { eventManager } = require('../utils/events');
const { configManager } = require('../utils/config');
const { securityMiddleware } = require('../utils/security');

/**
 * Initialize all utilities and middleware
 */
const initializeUtilities = (app) => {
  try {
    // Initialize logger
    logger.info('Initializing utilities...');
    
    // Initialize performance monitoring
    app.use((req, res, next) => {
      req.startTime = Date.now();
      next();
    });
    
    // Initialize event system
    app.use((req, res, next) => {
      req.eventManager = eventManager;
      next();
    });
    
    // Initialize configuration
    app.use((req, res, next) => {
      req.config = configManager;
      next();
    });
    
    // Initialize security middleware
    app.use(securityMiddleware.sanitizeRequest);
    
    // Initialize performance monitoring
    app.use((req, res, next) => {
      const startTime = Date.now();
      
      res.on('finish', () => {
        const responseTime = Date.now() - startTime;
        const success = res.statusCode < 400;
        
        performanceMonitor.recordRequest(responseTime, success);
        
        // Emit request event
        if (eventManager) {
          eventManager.emit('request.completed', {
            method: req.method,
            url: req.url,
            statusCode: res.statusCode,
            responseTime,
            success
          });
        }
      });
      
      next();
    });
    
    logger.info('Utilities initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize utilities', { error: error.message });
    throw error;
  }
};

/**
 * Error handling middleware
 */
const errorHandlingMiddleware = (err, req, res, next) => {
  // Log error
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip
  });
  
  // Emit error event
  if (eventManager) {
    eventManager.emit('error.occurred', {
      error: err.message,
      stack: err.stack,
      url: req.url,
      method: req.method,
      ip: req.ip
    });
  }
  
  // Send error response
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

/**
 * Request logging middleware
 */
const requestLoggingMiddleware = (req, res, next) => {
  const startTime = Date.now();
  
  // Log request start
  logger.info('Request started', {
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });
  
  // Override res.json to log response
  const originalJson = res.json;
  res.json = function(data) {
    const responseTime = Date.now() - startTime;
    
    logger.info('Request completed', {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      responseTime: `${responseTime}ms`
    });
    
    return originalJson.call(this, data);
  };
  
  next();
};

/**
 * CORS middleware
 */
const corsMiddleware = (req, res, next) => {
  const allowedOrigins = configManager.get('server.cors.origin', ['http://localhost:3000']);
  const origin = req.headers.origin;
  
  if (allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
};

/**
 * Rate limiting middleware
 */
const rateLimitingMiddleware = (req, res, next) => {
  // Simple rate limiting implementation
  const clientId = req.ip;
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15 minutes
  const maxRequests = 100;
  
  if (!global.rateLimitStore) {
    global.rateLimitStore = new Map();
  }
  
  const clientData = global.rateLimitStore.get(clientId) || { count: 0, resetTime: now + windowMs };
  
  if (now > clientData.resetTime) {
    clientData.count = 0;
    clientData.resetTime = now + windowMs;
  }
  
  clientData.count++;
  global.rateLimitStore.set(clientId, clientData);
  
  if (clientData.count > maxRequests) {
    return res.status(429).json({
      success: false,
      error: 'Too many requests',
      retryAfter: Math.ceil((clientData.resetTime - now) / 1000)
    });
  }
  
  next();
};

/**
 * Security headers middleware
 */
const securityHeadersMiddleware = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  
  next();
};

/**
 * API versioning middleware
 */
const apiVersioningMiddleware = (req, res, next) => {
  const apiVersion = req.headers['api-version'] || 'v1';
  req.apiVersion = apiVersion;
  
  // Add version to response headers
  res.setHeader('API-Version', apiVersion);
  
  next();
};

/**
 * Request ID middleware
 */
const requestIdMiddleware = (req, res, next) => {
  const requestId = req.headers['x-request-id'] || `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);
  
  next();
};

/**
 * Response time middleware
 */
const responseTimeMiddleware = (req, res, next) => {
  const startTime = Date.now();
  
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    res.setHeader('X-Response-Time', `${responseTime}ms`);
  });
  
  next();
};

/**
 * Compression middleware (if needed)
 */
const compressionMiddleware = (req, res, next) => {
  const acceptEncoding = req.headers['accept-encoding'];
  
  if (acceptEncoding && acceptEncoding.includes('gzip')) {
    res.setHeader('Content-Encoding', 'gzip');
  }
  
  next();
};

/**
 * Apply all middleware to app
 */
const applyMiddleware = (app) => {
  try {
    // Apply utility initialization
    initializeUtilities(app);
    
    // Apply middleware in order
    app.use(requestIdMiddleware);
    app.use(responseTimeMiddleware);
    app.use(securityHeadersMiddleware);
    app.use(corsMiddleware);
    app.use(rateLimitingMiddleware);
    app.use(apiVersioningMiddleware);
    app.use(compressionMiddleware);
    app.use(requestLoggingMiddleware);
    
    // Apply error handling last
    app.use(errorHandlingMiddleware);
    
    logger.info('All middleware applied successfully');
  } catch (error) {
    logger.error('Failed to apply middleware', { error: error.message });
    throw error;
  }
};

module.exports = {
  initializeUtilities,
  errorHandlingMiddleware,
  requestLoggingMiddleware,
  corsMiddleware,
  rateLimitingMiddleware,
  securityHeadersMiddleware,
  apiVersioningMiddleware,
  requestIdMiddleware,
  responseTimeMiddleware,
  compressionMiddleware,
  applyMiddleware
};
