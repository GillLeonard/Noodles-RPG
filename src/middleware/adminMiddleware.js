// Admin middleware for the Noodles RPG game

const { AuthorizationError, NotFoundError } = require('./errorMiddleware');
const Player = require('../models/Player');
const logger = require('../utils/logger');

/**
 * Check if user has admin role
 */
const requireAdmin = async (req, res, next) => {
  try {
    // Check if user is authenticated
    if (!req.user || !req.user.playerId) {
      throw new AuthorizationError('Authentication required');
    }

    // Get player details
    const player = await Player.findOne({ playerId: req.user.playerId });
    
    if (!player) {
      throw new NotFoundError('Player not found');
    }

    // Check if player has admin role
    if (!player.roles || !player.roles.includes('admin')) {
      logger.warn(`Unauthorized admin access attempt by player ${req.user.playerId}`, {
        playerId: req.user.playerId,
        username: player.username,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        path: req.originalUrl,
        method: req.method,
        timestamp: new Date().toISOString()
      });
      
      throw new AuthorizationError('Admin access required');
    }

    // Log admin action
    logger.info(`Admin action performed by ${player.username}`, {
      playerId: req.user.playerId,
      username: player.username,
      action: req.method,
      path: req.originalUrl,
      ip: req.ip,
      timestamp: new Date().toISOString()
    });

    // Add admin info to request for potential use in controllers
    req.admin = {
      playerId: player.playerId,
      username: player.username,
      roles: player.roles
    };

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Check if user has moderator role (admin or moderator)
 */
const requireModerator = async (req, res, next) => {
  try {
    // Check if user is authenticated
    if (!req.user || !req.user.playerId) {
      throw new AuthorizationError('Authentication required');
    }

    // Get player details
    const player = await Player.findOne({ playerId: req.user.playerId });
    
    if (!player) {
      throw new NotFoundError('Player not found');
    }

    // Check if player has admin or moderator role
    const hasModeratorRole = player.roles && (
      player.roles.includes('admin') || 
      player.roles.includes('moderator')
    );

    if (!hasModeratorRole) {
      logger.warn(`Unauthorized moderator access attempt by player ${req.user.playerId}`, {
        playerId: req.user.playerId,
        username: player.username,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        path: req.originalUrl,
        method: req.method,
        timestamp: new Date().toISOString()
      });
      
      throw new AuthorizationError('Moderator access required');
    }

    // Log moderator action
    logger.info(`Moderator action performed by ${player.username}`, {
      playerId: req.user.playerId,
      username: player.username,
      roles: player.roles,
      action: req.method,
      path: req.originalUrl,
      ip: req.ip,
      timestamp: new Date().toISOString()
    });

    // Add moderator info to request
    req.moderator = {
      playerId: player.playerId,
      username: player.username,
      roles: player.roles
    };

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Check if user has specific role
 */
const requireRole = (role) => {
  return async (req, res, next) => {
    try {
      // Check if user is authenticated
      if (!req.user || !req.user.playerId) {
        throw new AuthorizationError('Authentication required');
      }

      // Get player details
      const player = await Player.findOne({ playerId: req.user.playerId });
      
      if (!player) {
        throw new NotFoundError('Player not found');
      }

      // Check if player has the required role
      if (!player.roles || !player.roles.includes(role)) {
        logger.warn(`Unauthorized access attempt by player ${req.user.playerId}`, {
          playerId: req.user.playerId,
          username: player.username,
          requiredRole: role,
          userRoles: player.roles,
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          path: req.originalUrl,
          method: req.method,
          timestamp: new Date().toISOString()
        });
        
        throw new AuthorizationError(`Role '${role}' required`);
      }

      // Log role-based action
      logger.info(`Role-based action performed by ${player.username}`, {
        playerId: req.user.playerId,
        username: player.username,
        role: role,
        action: req.method,
        path: req.originalUrl,
        ip: req.ip,
        timestamp: new Date().toISOString()
      });

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Check if user has any of the specified roles
 */
const requireAnyRole = (roles) => {
  return async (req, res, next) => {
    try {
      // Check if user is authenticated
      if (!req.user || !req.user.playerId) {
        throw new AuthorizationError('Authentication required');
      }

      // Get player details
      const player = await Player.findOne({ playerId: req.user.playerId });
      
      if (!player) {
        throw new NotFoundError('Player not found');
      }

      // Check if player has any of the required roles
      const hasRequiredRole = player.roles && roles.some(role => player.roles.includes(role));

      if (!hasRequiredRole) {
        logger.warn(`Unauthorized access attempt by player ${req.user.playerId}`, {
          playerId: req.user.playerId,
          username: player.username,
          requiredRoles: roles,
          userRoles: player.roles,
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          path: req.originalUrl,
          method: req.method,
          timestamp: new Date().toISOString()
        });
        
        throw new AuthorizationError(`One of the following roles required: ${roles.join(', ')}`);
      }

      // Log role-based action
      logger.info(`Multi-role action performed by ${player.username}`, {
        playerId: req.user.playerId,
        username: player.username,
        availableRoles: roles,
        userRoles: player.roles,
        action: req.method,
        path: req.originalUrl,
        ip: req.ip,
        timestamp: new Date().toISOString()
      });

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Check if user owns the resource or has admin rights
 */
const requireOwnershipOrAdmin = (resourceIdParam = 'playerId') => {
  return async (req, res, next) => {
    try {
      // Check if user is authenticated
      if (!req.user || !req.user.playerId) {
        throw new AuthorizationError('Authentication required');
      }

      // Get the resource ID from request parameters
      const resourceId = req.params[resourceIdParam];
      
      if (!resourceId) {
        throw new AuthorizationError('Resource ID required');
      }

      // If user owns the resource, allow access
      if (req.user.playerId === resourceId) {
        next();
        return;
      }

      // Otherwise, check if user has admin role
      const player = await Player.findOne({ playerId: req.user.playerId });
      
      if (!player) {
        throw new NotFoundError('Player not found');
      }

      if (!player.roles || !player.roles.includes('admin')) {
        logger.warn(`Unauthorized ownership access attempt by player ${req.user.playerId}`, {
          playerId: req.user.playerId,
          username: player.username,
          resourceId: resourceId,
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          path: req.originalUrl,
          method: req.method,
          timestamp: new Date().toISOString()
        });
        
        throw new AuthorizationError('Access denied: not resource owner or admin');
      }

      // Log admin override
      logger.info(`Admin override access by ${player.username}`, {
        playerId: req.user.playerId,
        username: player.username,
        resourceId: resourceId,
        action: req.method,
        path: req.originalUrl,
        ip: req.ip,
        timestamp: new Date().toISOString()
      });

      req.admin = {
        playerId: player.playerId,
        username: player.username,
        roles: player.roles
      };

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Rate limiting for admin actions
 */
const adminRateLimit = {
  windowMs: 60 * 1000, // 1 minute
  max: 100, // Limit each IP to 100 admin requests per windowMs
  message: 'Too many admin requests, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) => {
    logger.warn('Admin rate limit exceeded', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      path: req.originalUrl,
      method: req.method,
      timestamp: new Date().toISOString()
    });
    
    const error = new RateLimitError('Too many admin requests, please try again later.');
    next(error);
  }
};

/**
 * Audit logging middleware for admin actions
 */
const auditLog = (action) => {
  return (req, res, next) => {
    // Store original json method
    const originalJson = res.json;
    
    // Override json method to capture response
    res.json = function(body) {
      // Log the audit trail
      logger.info('Admin audit log', {
        action: action,
        playerId: req.user?.playerId,
        username: req.admin?.username || req.moderator?.username,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        path: req.originalUrl,
        method: req.method,
        requestBody: req.body,
        responseStatus: res.statusCode,
        timestamp: new Date().toISOString()
      });
      
      // Call original json method
      originalJson.call(this, body);
    };
    
    next();
  };
};

/**
 * Check if user can perform specific admin action
 */
const canPerformAction = (action) => {
  return async (req, res, next) => {
    try {
      // Admin action permissions
      const actionPermissions = {
        'create_quest': ['admin', 'quest_manager'],
        'delete_quest': ['admin'],
        'create_event': ['admin', 'event_manager'],
        'ban_player': ['admin', 'moderator'],
        'manage_economy': ['admin', 'economy_manager'],
        'manage_guilds': ['admin', 'guild_manager'],
        'system_maintenance': ['admin'],
        'view_logs': ['admin', 'support'],
        'manage_nfts': ['admin', 'nft_manager']
      };

      const requiredRoles = actionPermissions[action];
      
      if (!requiredRoles) {
        throw new AuthorizationError('Unknown admin action');
      }

      // Get player details
      const player = await Player.findOne({ playerId: req.user.playerId });
      
      if (!player) {
        throw new NotFoundError('Player not found');
      }

      // Check if player has any of the required roles for this action
      const hasPermission = player.roles && requiredRoles.some(role => player.roles.includes(role));

      if (!hasPermission) {
        logger.warn(`Unauthorized admin action attempt: ${action}`, {
          playerId: req.user.playerId,
          username: player.username,
          action: action,
          requiredRoles: requiredRoles,
          userRoles: player.roles,
          ip: req.ip,
          timestamp: new Date().toISOString()
        });
        
        throw new AuthorizationError(`Insufficient permissions for action: ${action}`);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

module.exports = {
  requireAdmin,
  requireModerator,
  requireRole,
  requireAnyRole,
  requireOwnershipOrAdmin,
  adminRateLimit,
  auditLog,
  canPerformAction
};
