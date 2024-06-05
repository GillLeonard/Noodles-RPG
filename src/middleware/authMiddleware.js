const jwt = require('jsonwebtoken');
const Player = require('../models/Player');

// Authenticate JWT token
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        error: 'Access denied. No token provided or invalid format.' 
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    if (!token) {
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check if player still exists and is active
    const player = await Player.findById(decoded.id).select('status');
    if (!player) {
      return res.status(401).json({ error: 'Invalid token. Player not found.' });
    }

    if (player.status !== 'active') {
      return res.status(401).json({ error: 'Account is not active.' });
    }

    // Add player info to request
    req.user = {
      id: decoded.id,
      username: decoded.username,
      wallet: decoded.wallet
    };

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token.' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired.' });
    }
    
    console.error('Authentication error:', error);
    res.status(500).json({ error: 'Authentication failed.' });
  }
};

// Optional authentication (for public endpoints that can benefit from user context)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const token = authHeader.substring(7);
    
    if (!token) {
      req.user = null;
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const player = await Player.findById(decoded.id).select('status');
    
    if (player && player.status === 'active') {
      req.user = {
        id: decoded.id,
        username: decoded.username,
        wallet: decoded.wallet
      };
    } else {
      req.user = null;
    }

    next();
  } catch (error) {
    req.user = null;
    next();
  }
};

// Check if user has specific role (for guild operations)
const requireRole = (requiredRole) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    // This would typically check guild role or admin status
    // For now, we'll implement a simple version
    if (req.user.role && req.user.role !== requiredRole) {
      return res.status(403).json({ 
        error: `Access denied. Required role: ${requiredRole}` 
      });
    }

    next();
  };
};

// Check if user owns the resource
const requireOwnership = (resourceType) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required.' });
      }

      const resourceId = req.params[`${resourceType}Id`] || req.params.id;
      
      // This would typically check ownership in the database
      // For now, we'll assume the resource belongs to the user
      // In a real implementation, you'd query the database to verify ownership
      
      next();
    } catch (error) {
      console.error('Ownership check error:', error);
      res.status(500).json({ error: 'Ownership verification failed.' });
    }
  };
};

// Rate limiting middleware (simple implementation)
const rateLimit = (maxRequests = 100, windowMs = 15 * 60 * 1000) => {
  const requests = new Map();

  return (req, res, next) => {
    const clientId = req.user?.id || req.ip;
    const now = Date.now();
    const windowStart = now - windowMs;

    // Clean up old entries
    for (const [key, value] of requests.entries()) {
      if (value.timestamp < windowStart) {
        requests.delete(key);
      }
    }

    const clientRequests = requests.get(clientId) || { count: 0, timestamp: now };
    
    if (clientRequests.timestamp < windowStart) {
      clientRequests.count = 1;
      clientRequests.timestamp = now;
    } else {
      clientRequests.count++;
    }

    requests.set(clientId, clientRequests);

    if (clientRequests.count > maxRequests) {
      return res.status(429).json({
        error: 'Too many requests. Please try again later.',
        retryAfter: Math.ceil((clientRequests.timestamp + windowMs - now) / 1000)
      });
    }

    next();
  };
};

module.exports = {
  authenticate,
  optionalAuth,
  requireRole,
  requireOwnership,
  rateLimit
};
