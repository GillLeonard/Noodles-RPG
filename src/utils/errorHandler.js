// Error handling utilities for the Noodles RPG game

/**
 * Custom error classes for different types of game errors
 */
class GameError extends Error {
  constructor(message, code = 'GAME_ERROR', statusCode = 500) {
    super(message);
    this.name = 'GameError';
    this.code = code;
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

class ValidationError extends GameError {
  constructor(message, field = null) {
    super(message, 'VALIDATION_ERROR', 400);
    this.field = field;
  }
}

class AuthenticationError extends GameError {
  constructor(message = 'Authentication failed') {
    super(message, 'AUTHENTICATION_ERROR', 401);
  }
}

class AuthorizationError extends GameError {
  constructor(message = 'Access denied') {
    super(message, 'AUTHORIZATION_ERROR', 403);
  }
}

class NotFoundError extends GameError {
  constructor(message = 'Resource not found') {
    super(message, 'NOT_FOUND_ERROR', 404);
  }
}

class ConflictError extends GameError {
  constructor(message = 'Resource conflict') {
    super(message, 'CONFLICT_ERROR', 409);
  }
}

class RateLimitError extends GameError {
  constructor(message = 'Rate limit exceeded') {
    super(message, 'RATE_LIMIT_ERROR', 429);
  }
}

class BlockchainError extends GameError {
  constructor(message = 'Blockchain operation failed') {
    super(message, 'BLOCKCHAIN_ERROR', 502);
  }
}

/**
 * Error handler middleware for Express
 */
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error
  console.error('Error:', err);

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = 'Resource not found';
    error = new NotFoundError(message);
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const message = `${field} already exists`;
    error = new ConflictError(message);
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(val => val.message).join(', ');
    error = new ValidationError(message);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    const message = 'Invalid token';
    error = new AuthenticationError(message);
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'Token expired';
    error = new AuthenticationError(message);
  }

  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || 'Server Error',
    code: error.code || 'INTERNAL_ERROR',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

/**
 * Async error handler wrapper
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Create standardized error response
 */
const createErrorResponse = (message, code = 'ERROR', statusCode = 500, details = null) => {
  return {
    success: false,
    error: message,
    code,
    statusCode,
    ...(details && { details })
  };
};

/**
 * Validation error creator
 */
const createValidationError = (field, message) => {
  return new ValidationError(`${field}: ${message}`, field);
};

/**
 * Not found error creator
 */
const createNotFoundError = (resource = 'Resource') => {
  return new NotFoundError(`${resource} not found`);
};

/**
 * Conflict error creator
 */
const createConflictError = (resource = 'Resource') => {
  return new ConflictError(`${resource} already exists`);
};

/**
 * Authentication error creator
 */
const createAuthError = (message = 'Authentication required') => {
  return new AuthenticationError(message);
};

/**
 * Authorization error creator
 */
const createAuthzError = (message = 'Insufficient permissions') => {
  return new AuthorizationError(message);
};

/**
 * Rate limit error creator
 */
const createRateLimitError = (retryAfter = null) => {
  const message = 'Too many requests. Please try again later.';
  const error = new RateLimitError(message);
  if (retryAfter) {
    error.retryAfter = retryAfter;
  }
  return error;
};

/**
 * Blockchain error creator
 */
const createBlockchainError = (operation, details = null) => {
  const message = `Blockchain ${operation} failed`;
  const error = new BlockchainError(message);
  if (details) {
    error.details = details;
  }
  return error;
};

/**
 * Error logging utility
 */
const logError = (error, context = {}) => {
  const errorLog = {
    timestamp: new Date().toISOString(),
    message: error.message,
    code: error.code,
    statusCode: error.statusCode,
    stack: error.stack,
    context
  };

  console.error('Error Log:', JSON.stringify(errorLog, null, 2));
};

/**
 * Error metrics collection
 */
const errorMetrics = {
  counts: {},
  increment: (errorCode) => {
    errorMetrics.counts[errorCode] = (errorMetrics.counts[errorCode] || 0) + 1;
  },
  getCounts: () => ({ ...errorMetrics.counts }),
  reset: () => {
    errorMetrics.counts = {};
  }
};

/**
 * Error recovery strategies
 */
const recoveryStrategies = {
  retry: (fn, maxRetries = 3, delay = 1000) => {
    return async (...args) => {
      let lastError;
      for (let i = 0; i < maxRetries; i++) {
        try {
          return await fn(...args);
        } catch (error) {
          lastError = error;
          if (i < maxRetries - 1) {
            await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, i)));
          }
        }
      }
      throw lastError;
    };
  },
  
  fallback: (fn, fallbackFn) => {
    return async (...args) => {
      try {
        return await fn(...args);
      } catch (error) {
        console.warn('Primary function failed, using fallback:', error.message);
        return await fallbackFn(...args);
      }
    };
  }
};

module.exports = {
  // Error classes
  GameError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  BlockchainError,
  
  // Error handlers
  errorHandler,
  asyncHandler,
  
  // Error creators
  createErrorResponse,
  createValidationError,
  createNotFoundError,
  createConflictError,
  createAuthError,
  createAuthzError,
  createRateLimitError,
  createBlockchainError,
  
  // Utilities
  logError,
  errorMetrics,
  recoveryStrategies
};
