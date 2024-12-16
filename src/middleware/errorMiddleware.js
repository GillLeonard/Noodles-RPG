// Enhanced error handling middleware for the Noodles RPG game

const logger = require('../utils/logger');
const { RESPONSE_CODES, ERROR_MESSAGES } = require('../constants/gameConstants');

/**
 * Custom error classes
 */
class AppError extends Error {
  constructor(message, statusCode = 500, code = null) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.code = code;

    Error.captureStackTrace(this, this.constructor);
  }
}

class ValidationError extends AppError {
  constructor(message, field = null) {
    super(message, RESPONSE_CODES.BAD_REQUEST, 'VALIDATION_ERROR');
    this.field = field;
  }
}

class AuthenticationError extends AppError {
  constructor(message = ERROR_MESSAGES.UNAUTHORIZED) {
    super(message, RESPONSE_CODES.UNAUTHORIZED, 'AUTHENTICATION_ERROR');
  }
}

class AuthorizationError extends AppError {
  constructor(message = ERROR_MESSAGES.PERMISSION_DENIED) {
    super(message, RESPONSE_CODES.FORBIDDEN, 'AUTHORIZATION_ERROR');
  }
}

class NotFoundError extends AppError {
  constructor(message = ERROR_MESSAGES.NOT_FOUND, resource = null) {
    super(message, RESPONSE_CODES.NOT_FOUND, 'NOT_FOUND');
    this.resource = resource;
  }
}

class ConflictError extends AppError {
  constructor(message = ERROR_MESSAGES.ALREADY_EXISTS, field = null) {
    super(message, RESPONSE_CODES.CONFLICT, 'CONFLICT_ERROR');
    this.field = field;
  }
}

class InsufficientFundsError extends AppError {
  constructor(message = ERROR_MESSAGES.INSUFFICIENT_FUNDS, required = null, available = null) {
    super(message, RESPONSE_CODES.BAD_REQUEST, 'INSUFFICIENT_FUNDS');
    this.required = required;
    this.available = available;
  }
}

class RateLimitError extends AppError {
  constructor(message = ERROR_MESSAGES.RATE_LIMIT_EXCEEDED, retryAfter = null) {
    super(message, 429, 'RATE_LIMIT_EXCEEDED');
    this.retryAfter = retryAfter;
  }
}

class BlockchainError extends AppError {
  constructor(message, txHash = null, blockNumber = null) {
    super(message, RESPONSE_CODES.BAD_REQUEST, 'BLOCKCHAIN_ERROR');
    this.txHash = txHash;
    this.blockNumber = blockNumber;
  }
}

class GameError extends AppError {
  constructor(message, gameCode = null, context = null) {
    super(message, RESPONSE_CODES.BAD_REQUEST, 'GAME_ERROR');
    this.gameCode = gameCode;
    this.context = context;
  }
}

/**
 * Handle different types of errors
 */
const handleCastErrorDB = (err) => {
  const message = `Invalid ${err.path}: ${err.value}`;
  return new ValidationError(message, err.path);
};

const handleDuplicateFieldsDB = (err) => {
  const value = err.errmsg ? err.errmsg.match(/(["'])(\\?.)*?\\1/)[0] : 'unknown';
  const message = `Duplicate field value: ${value}. Please use another value!`;
  const field = Object.keys(err.keyValue)[0];
  return new ConflictError(message, field);
};

const handleValidationErrorDB = (err) => {
  const errors = Object.values(err.errors).map(el => el.message);
  const message = `Invalid input data. ${errors.join('. ')}`;
  return new ValidationError(message);
};

const handleJWTError = () =>
  new AuthenticationError('Invalid token. Please log in again!');

const handleJWTExpiredError = () =>
  new AuthenticationError('Your token has expired! Please log in again.');

const handleMongoNetworkError = () =>
  new AppError('Database connection failed. Please try again later.', RESPONSE_CODES.INTERNAL_SERVER_ERROR, 'DATABASE_ERROR');

const handleMongoTimeoutError = () =>
  new AppError('Database operation timed out. Please try again.', RESPONSE_CODES.INTERNAL_SERVER_ERROR, 'DATABASE_TIMEOUT');

/**
 * Send error response in development
 */
const sendErrorDev = (err, req, res) => {
  // A) API errors
  if (req.originalUrl.startsWith('/api')) {
    return res.status(err.statusCode).json({
      status: err.status,
      error: err,
      message: err.message,
      stack: err.stack,
      code: err.code,
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
      method: req.method
    });
  }

  // B) Rendered website errors (if we have a frontend)
  console.error('ERROR 💥', err);
  return res.status(err.statusCode).json({
    status: err.status,
    message: err.message
  });
};

/**
 * Send error response in production
 */
const sendErrorProd = (err, req, res) => {
  // A) API errors
  if (req.originalUrl.startsWith('/api')) {
    // Operational, trusted error: send message to client
    if (err.isOperational) {
      const response = {
        status: err.status,
        message: err.message,
        code: err.code,
        timestamp: new Date().toISOString()
      };

      // Add additional error-specific fields
      if (err instanceof ValidationError && err.field) {
        response.field = err.field;
      }
      
      if (err instanceof NotFoundError && err.resource) {
        response.resource = err.resource;
      }
      
      if (err instanceof InsufficientFundsError) {
        if (err.required !== null) response.required = err.required;
        if (err.available !== null) response.available = err.available;
      }
      
      if (err instanceof RateLimitError && err.retryAfter) {
        response.retryAfter = err.retryAfter;
        res.set('Retry-After', err.retryAfter);
      }
      
      if (err instanceof BlockchainError) {
        if (err.txHash) response.txHash = err.txHash;
        if (err.blockNumber) response.blockNumber = err.blockNumber;
      }
      
      if (err instanceof GameError) {
        if (err.gameCode) response.gameCode = err.gameCode;
        if (err.context) response.context = err.context;
      }

      return res.status(err.statusCode).json(response);
    }

    // Programming or other unknown error: don't leak error details
    console.error('ERROR 💥', err);
    return res.status(RESPONSE_CODES.INTERNAL_SERVER_ERROR).json({
      status: 'error',
      message: ERROR_MESSAGES.SERVER_ERROR,
      code: 'INTERNAL_ERROR',
      timestamp: new Date().toISOString()
    });
  }

  // B) Rendered website errors
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      status: err.status,
      message: err.message
    });
  }

  // Programming or other unknown error
  console.error('ERROR 💥', err);
  return res.status(RESPONSE_CODES.INTERNAL_SERVER_ERROR).json({
    status: 'error',
    message: ERROR_MESSAGES.SERVER_ERROR
  });
};

/**
 * Global error handling middleware
 */
const globalErrorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || RESPONSE_CODES.INTERNAL_SERVER_ERROR;
  err.status = err.status || 'error';

  // Log error details
  logger.error('Error occurred:', {
    message: err.message,
    statusCode: err.statusCode,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user?.id,
    timestamp: new Date().toISOString()
  });

  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(err, req, res);
  } else if (process.env.NODE_ENV === 'production') {
    let error = { ...err };
    error.message = err.message;

    // Handle specific error types
    if (error.name === 'CastError') error = handleCastErrorDB(error);
    if (error.code === 11000) error = handleDuplicateFieldsDB(error);
    if (error.name === 'ValidationError') error = handleValidationErrorDB(error);
    if (error.name === 'JsonWebTokenError') error = handleJWTError();
    if (error.name === 'TokenExpiredError') error = handleJWTExpiredError();
    if (error.name === 'MongoNetworkError') error = handleMongoNetworkError();
    if (error.name === 'MongoTimeoutError') error = handleMongoTimeoutError();

    sendErrorProd(error, req, res);
  }
};

/**
 * Catch async errors wrapper
 */
const catchAsync = (fn) => {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
};

/**
 * Handle unhandled routes
 */
const handleNotFound = (req, res, next) => {
  const err = new NotFoundError(`Can't find ${req.originalUrl} on this server!`, 'route');
  next(err);
};

/**
 * Validation error helper
 */
const createValidationError = (errors) => {
  if (Array.isArray(errors)) {
    const message = errors.map(err => err.message || err).join('. ');
    return new ValidationError(message);
  }
  
  if (typeof errors === 'object') {
    const message = Object.values(errors).map(err => err.message || err).join('. ');
    return new ValidationError(message);
  }
  
  return new ValidationError(errors);
};

/**
 * Async error wrapper for route handlers
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Rate limiting error handler
 */
const handleRateLimit = (req, res, next) => {
  const error = new RateLimitError(
    'Too many requests from this IP, please try again later.',
    Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000)
  );
  next(error);
};

/**
 * Request timeout handler
 */
const handleTimeout = (timeout = 30000) => {
  return (req, res, next) => {
    req.setTimeout(timeout, () => {
      const error = new AppError(
        'Request timeout. The server took too long to respond.',
        408,
        'REQUEST_TIMEOUT'
      );
      next(error);
    });
    next();
  };
};

/**
 * Error recovery middleware
 */
const errorRecovery = (err, req, res, next) => {
  // Attempt to recover from certain types of errors
  if (err.code === 'ECONNRESET' || err.code === 'EPIPE') {
    logger.warn('Connection error, attempting recovery:', err.message);
    return res.status(RESPONSE_CODES.BAD_REQUEST).json({
      status: 'error',
      message: 'Connection error. Please try again.',
      code: 'CONNECTION_ERROR',
      timestamp: new Date().toISOString()
    });
  }

  // Pass to global error handler
  next(err);
};

/**
 * Game-specific error handlers
 */
const handleGameErrors = {
  invalidLevel: (level) => new GameError(`Invalid character level: ${level}`, 'INVALID_LEVEL'),
  insufficientExperience: (required, current) => new GameError(
    `Insufficient experience. Required: ${required}, Current: ${current}`,
    'INSUFFICIENT_EXPERIENCE',
    { required, current }
  ),
  invalidClass: (characterClass) => new GameError(`Invalid character class: ${characterClass}`, 'INVALID_CLASS'),
  itemNotFound: (itemId) => new NotFoundError(`Item not found: ${itemId}`, 'item'),
  characterNotFound: (characterId) => new NotFoundError(`Character not found: ${characterId}`, 'character'),
  guildNotFound: (guildId) => new NotFoundError(`Guild not found: ${guildId}`, 'guild'),
  battleNotFound: (battleId) => new NotFoundError(`Battle not found: ${battleId}`, 'battle'),
  alreadyInBattle: () => new ConflictError('Character is already in battle', 'battleStatus'),
  notInBattle: () => new GameError('Character is not in battle', 'NOT_IN_BATTLE'),
  battleEnded: () => new GameError('Battle has already ended', 'BATTLE_ENDED'),
  invalidBattleAction: (action) => new GameError(`Invalid battle action: ${action}`, 'INVALID_ACTION'),
  equipmentSlotOccupied: (slot) => new ConflictError(`Equipment slot already occupied: ${slot}`, 'equipmentSlot'),
  itemNotEquippable: (itemType) => new GameError(`Item is not equippable: ${itemType}`, 'NOT_EQUIPPABLE'),
  levelRequirementNotMet: (required, current) => new GameError(
    `Level requirement not met. Required: ${required}, Current: ${current}`,
    'LEVEL_REQUIREMENT_NOT_MET',
    { required, current }
  ),
  marketListingNotFound: (listingId) => new NotFoundError(`Market listing not found: ${listingId}`, 'listing'),
  cannotBuyOwnListing: () => new GameError('Cannot buy your own listing', 'CANNOT_BUY_OWN_LISTING'),
  listingExpired: () => new GameError('Market listing has expired', 'LISTING_EXPIRED'),
  guildFull: () => new GameError('Guild is at maximum capacity', 'GUILD_FULL'),
  alreadyInGuild: () => new ConflictError('Character is already in a guild', 'guildMembership'),
  notGuildMember: () => new GameError('Character is not a member of this guild', 'NOT_GUILD_MEMBER'),
  insufficientGuildRank: () => new AuthorizationError('Insufficient guild rank for this action'),
  friendRequestExists: () => new ConflictError('Friend request already exists', 'friendRequest'),
  alreadyFriends: () => new ConflictError('Players are already friends', 'friendship'),
  cannotAddSelf: () => new GameError('Cannot add yourself as a friend', 'CANNOT_ADD_SELF'),
  questNotAvailable: () => new GameError('Quest is not available', 'QUEST_NOT_AVAILABLE'),
  questAlreadyActive: () => new ConflictError('Quest is already active', 'questStatus'),
  questRequirementNotMet: (requirement) => new GameError(
    `Quest requirement not met: ${requirement}`,
    'QUEST_REQUIREMENT_NOT_MET'
  ),
  achievementAlreadyUnlocked: () => new ConflictError('Achievement already unlocked', 'achievement'),
  invalidTokenAmount: (amount) => new ValidationError(`Invalid token amount: ${amount}`, 'amount'),
  stakingNotFound: (stakingId) => new NotFoundError(`Staking record not found: ${stakingId}`, 'staking'),
  stakingLocked: (unlockTime) => new GameError(
    `Staking is still locked until ${new Date(unlockTime).toISOString()}`,
    'STAKING_LOCKED',
    { unlockTime }
  ),
  proposalNotFound: (proposalId) => new NotFoundError(`Proposal not found: ${proposalId}`, 'proposal'),
  proposalExpired: () => new GameError('Proposal voting period has expired', 'PROPOSAL_EXPIRED'),
  alreadyVoted: () => new ConflictError('Already voted on this proposal', 'vote'),
  insufficientVotingPower: (required, current) => new GameError(
    `Insufficient voting power. Required: ${required}, Current: ${current}`,
    'INSUFFICIENT_VOTING_POWER',
    { required, current }
  )
};

module.exports = {
  // Error classes
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  InsufficientFundsError,
  RateLimitError,
  BlockchainError,
  GameError,
  
  // Middleware functions
  globalErrorHandler,
  catchAsync,
  handleNotFound,
  asyncHandler,
  handleRateLimit,
  handleTimeout,
  errorRecovery,
  
  // Helper functions
  createValidationError,
  handleGameErrors
};
