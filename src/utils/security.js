// Security utilities for the Noodles RPG game

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const validator = require('validator');

/**
 * Security configuration
 */
const SECURITY_CONFIG = {
  // Password requirements
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_REQUIRE_UPPERCASE: true,
  PASSWORD_REQUIRE_LOWERCASE: true,
  PASSWORD_REQUIRE_NUMBERS: true,
  PASSWORD_REQUIRE_SYMBOLS: true,
  
  // JWT configuration
  JWT_SECRET: process.env.JWT_SECRET || 'your-secret-key',
  JWT_EXPIRES_IN: '24h',
  JWT_REFRESH_EXPIRES_IN: '7d',
  
  // Rate limiting
  RATE_LIMIT_WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  RATE_LIMIT_MAX_REQUESTS: 100,
  
  // Session security
  SESSION_SECURE: process.env.NODE_ENV === 'production',
  SESSION_HTTP_ONLY: true,
  SESSION_SAME_SITE: 'strict',
  
  // Encryption
  ENCRYPTION_ALGORITHM: 'aes-256-gcm',
  ENCRYPTION_KEY_LENGTH: 32,
  IV_LENGTH: 16,
  TAG_LENGTH: 16
};

/**
 * Password utilities
 */
const passwordUtils = {
  /**
   * Validate password strength
   */
  validatePassword: (password) => {
    const errors = [];
    
    if (password.length < SECURITY_CONFIG.PASSWORD_MIN_LENGTH) {
      errors.push(`Password must be at least ${SECURITY_CONFIG.PASSWORD_MIN_LENGTH} characters long`);
    }
    
    if (SECURITY_CONFIG.PASSWORD_REQUIRE_UPPERCASE && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    
    if (SECURITY_CONFIG.PASSWORD_REQUIRE_LOWERCASE && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    
    if (SECURITY_CONFIG.PASSWORD_REQUIRE_NUMBERS && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }
    
    if (SECURITY_CONFIG.PASSWORD_REQUIRE_SYMBOLS && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  },

  /**
   * Hash password
   */
  hashPassword: async (password) => {
    const saltRounds = 12;
    return await bcrypt.hash(password, saltRounds);
  },

  /**
   * Compare password with hash
   */
  comparePassword: async (password, hash) => {
    return await bcrypt.compare(password, hash);
  },

  /**
   * Generate secure random password
   */
  generateSecurePassword: (length = 16) => {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    
    return password;
  }
};

/**
 * JWT utilities
 */
const jwtUtils = {
  /**
   * Generate access token
   */
  generateAccessToken: (payload) => {
    return jwt.sign(payload, SECURITY_CONFIG.JWT_SECRET, {
      expiresIn: SECURITY_CONFIG.JWT_EXPIRES_IN,
      issuer: 'noodles-rpg',
      audience: 'noodles-rpg-users'
    });
  },

  /**
   * Generate refresh token
   */
  generateRefreshToken: (payload) => {
    return jwt.sign(payload, SECURITY_CONFIG.JWT_SECRET, {
      expiresIn: SECURITY_CONFIG.JWT_REFRESH_EXPIRES_IN,
      issuer: 'noodles-rpg',
      audience: 'noodles-rpg-refresh'
    });
  },

  /**
   * Verify token
   */
  verifyToken: (token, audience = 'noodles-rpg-users') => {
    try {
      return jwt.verify(token, SECURITY_CONFIG.JWT_SECRET, {
        issuer: 'noodles-rpg',
        audience
      });
    } catch (error) {
      throw new Error('Invalid token');
    }
  },

  /**
   * Decode token without verification
   */
  decodeToken: (token) => {
    return jwt.decode(token);
  },

  /**
   * Generate token pair
   */
  generateTokenPair: (payload) => {
    return {
      accessToken: jwtUtils.generateAccessToken(payload),
      refreshToken: jwtUtils.generateRefreshToken(payload)
    };
  }
};

/**
 * Encryption utilities
 */
const encryptionUtils = {
  /**
   * Generate encryption key
   */
  generateKey: () => {
    return crypto.randomBytes(SECURITY_CONFIG.ENCRYPTION_KEY_LENGTH);
  },

  /**
   * Encrypt data
   */
  encrypt: (text, key) => {
    const iv = crypto.randomBytes(SECURITY_CONFIG.IV_LENGTH);
    const cipher = crypto.createCipher(SECURITY_CONFIG.ENCRYPTION_ALGORITHM, key);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const tag = cipher.getAuthTag();
    
    return {
      encrypted,
      iv: iv.toString('hex'),
      tag: tag.toString('hex')
    };
  },

  /**
   * Decrypt data
   */
  decrypt: (encryptedData, key) => {
    const decipher = crypto.createDecipher(SECURITY_CONFIG.ENCRYPTION_ALGORITHM, key);
    
    decipher.setAuthTag(Buffer.from(encryptedData.tag, 'hex'));
    
    let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  },

  /**
   * Hash data with salt
   */
  hashWithSalt: (data, salt) => {
    return crypto.pbkdf2Sync(data, salt, 100000, 64, 'sha512').toString('hex');
  }
};

/**
 * Input validation and sanitization
 */
const inputValidation = {
  /**
   * Sanitize string input
   */
  sanitizeString: (input) => {
    if (typeof input !== 'string') return '';
    
    return input
      .trim()
      .replace(/[<>]/g, '') // Remove potential HTML tags
      .replace(/['"]/g, '') // Remove quotes
      .substring(0, 1000); // Limit length
  },

  /**
   * Validate email
   */
  validateEmail: (email) => {
    return validator.isEmail(email) && email.length <= 254;
  },

  /**
   * Validate username
   */
  validateUsername: (username) => {
    const minLength = 3;
    const maxLength = 20;
    const allowedChars = /^[a-zA-Z0-9_-]+$/;
    
    return username.length >= minLength && 
           username.length <= maxLength && 
           allowedChars.test(username);
  },

  /**
   * Validate MongoDB ObjectId
   */
  validateObjectId: (id) => {
    return validator.isMongoId(id);
  },

  /**
   * Validate numeric input
   */
  validateNumber: (input, min = 0, max = Number.MAX_SAFE_INTEGER) => {
    const num = Number(input);
    return !isNaN(num) && num >= min && num <= max;
  },

  /**
   * Validate array input
   */
  validateArray: (input, maxLength = 100) => {
    return Array.isArray(input) && input.length <= maxLength;
  },

  /**
   * Validate JSON input
   */
  validateJSON: (input) => {
    try {
      JSON.parse(input);
      return true;
    } catch {
      return false;
    }
  }
};

/**
 * Rate limiting utilities
 */
const rateLimitUtils = {
  /**
   * Create rate limiter
   */
  createRateLimiter: (windowMs, max, message = 'Too many requests') => {
    return rateLimit({
      windowMs,
      max,
      message: { error: message },
      standardHeaders: true,
      legacyHeaders: false,
      handler: (req, res) => {
        res.status(429).json({
          success: false,
          error: message,
          retryAfter: Math.ceil(windowMs / 1000)
        });
      }
    });
  },

  /**
   * Create strict rate limiter for sensitive operations
   */
  createStrictRateLimiter: () => {
    return rateLimitUtils.createRateLimiter(
      15 * 60 * 1000, // 15 minutes
      5, // 5 requests
      'Too many attempts, please try again later'
    );
  },

  /**
   * Create general rate limiter
   */
  createGeneralRateLimiter: () => {
    return rateLimitUtils.createRateLimiter(
      SECURITY_CONFIG.RATE_LIMIT_WINDOW_MS,
      SECURITY_CONFIG.RATE_LIMIT_MAX_REQUESTS,
      'Too many requests from this IP'
    );
  }
};

/**
 * Security headers middleware
 */
const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"]
    }
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
});

/**
 * CORS configuration
 */
const corsConfig = {
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:3001',
      'https://noodles-rpg.com',
      'https://www.noodles-rpg.com'
    ];
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};

/**
 * Security middleware
 */
const securityMiddleware = {
  /**
   * Request sanitization middleware
   */
  sanitizeRequest: (req, res, next) => {
    // Sanitize query parameters
    if (req.query) {
      for (const key in req.query) {
        if (typeof req.query[key] === 'string') {
          req.query[key] = inputValidation.sanitizeString(req.query[key]);
        }
      }
    }
    
    // Sanitize body parameters
    if (req.body) {
      for (const key in req.body) {
        if (typeof req.body[key] === 'string') {
          req.body[key] = inputValidation.sanitizeString(req.body[key]);
        }
      }
    }
    
    next();
  },

  /**
   * IP whitelist middleware
   */
  ipWhitelist: (allowedIPs) => {
    return (req, res, next) => {
      const clientIP = req.ip || req.connection.remoteAddress;
      
      if (allowedIPs.includes(clientIP)) {
        next();
      } else {
        res.status(403).json({
          success: false,
          error: 'Access denied'
        });
      }
    };
  },

  /**
   * API key validation middleware
   */
  apiKeyValidation: (validKeys) => {
    return (req, res, next) => {
      const apiKey = req.headers['x-api-key'];
      
      if (!apiKey || !validKeys.includes(apiKey)) {
        return res.status(401).json({
          success: false,
          error: 'Invalid API key'
        });
      }
      
      next();
    };
  }
};

/**
 * Security monitoring
 */
const securityMonitoring = {
  /**
   * Track failed login attempts
   */
  trackFailedLogin: (ip, username, timestamp = new Date()) => {
    // This would typically store in a database or cache
    console.log(`Failed login attempt: IP=${ip}, Username=${username}, Time=${timestamp}`);
  },

  /**
   * Track suspicious activity
   */
  trackSuspiciousActivity: (ip, activity, details = {}) => {
    console.log(`Suspicious activity: IP=${ip}, Activity=${activity}`, details);
  },

  /**
   * Check for brute force attempts
   */
  checkBruteForce: (ip, maxAttempts = 5, windowMs = 15 * 60 * 1000) => {
    // This would typically check against a database or cache
    // For now, just return false (no brute force detected)
    return false;
  }
};

/**
 * Security utilities
 */
const securityUtils = {
  /**
   * Generate secure random string
   */
  generateSecureString: (length = 32) => {
    return crypto.randomBytes(length).toString('hex');
  },

  /**
   * Generate CSRF token
   */
  generateCSRFToken: () => {
    return crypto.randomBytes(32).toString('hex');
  },

  /**
   * Verify CSRF token
   */
  verifyCSRFToken: (token, sessionToken) => {
    return token === sessionToken;
  },

  /**
   * Generate API key
   */
  generateAPIKey: () => {
    return `noodles_${crypto.randomBytes(32).toString('hex')}`;
  },

  /**
   * Hash API key for storage
   */
  hashAPIKey: (apiKey) => {
    return crypto.createHash('sha256').update(apiKey).digest('hex');
  }
};

module.exports = {
  SECURITY_CONFIG,
  passwordUtils,
  jwtUtils,
  encryptionUtils,
  inputValidation,
  rateLimitUtils,
  securityHeaders,
  corsConfig,
  securityMiddleware,
  securityMonitoring,
  securityUtils
};
