// Configuration management utilities for the Noodles RPG game

const fs = require('fs');
const path = require('path');
const { logger } = require('./logger');

/**
 * Configuration manager class
 */
class ConfigManager {
  constructor() {
    this.config = {};
    this.configPath = process.env.CONFIG_PATH || './config';
    this.loadConfig();
  }

  /**
   * Load configuration from files
   */
  loadConfig() {
    try {
      // Load default configuration
      this.config = this.getDefaultConfig();
      
      // Load environment-specific configuration
      const env = process.env.NODE_ENV || 'development';
      const envConfigPath = path.join(this.configPath, `${env}.json`);
      
      if (fs.existsSync(envConfigPath)) {
        const envConfig = JSON.parse(fs.readFileSync(envConfigPath, 'utf8'));
        this.config = this.mergeConfig(this.config, envConfig);
      }
      
      // Load local configuration (overrides)
      const localConfigPath = path.join(this.configPath, 'local.json');
      if (fs.existsSync(localConfigPath)) {
        const localConfig = JSON.parse(fs.readFileSync(localConfigPath, 'utf8'));
        this.config = this.mergeConfig(this.config, localConfig);
      }
      
      // Override with environment variables
      this.overrideWithEnvVars();
      
      logger.info('Configuration loaded successfully');
    } catch (error) {
      logger.error('Failed to load configuration', { error: error.message });
      throw error;
    }
  }

  /**
   * Get default configuration
   */
  getDefaultConfig() {
    return {
      // Server configuration
      server: {
        port: 3000,
        host: '0.0.0.0',
        cors: {
          origin: ['http://localhost:3000', 'http://localhost:3001'],
          credentials: true
        },
        rateLimit: {
          windowMs: 15 * 60 * 1000, // 15 minutes
          max: 100
        }
      },
      
      // Database configuration
      database: {
        mongodb: {
          uri: 'mongodb://localhost:27017/noodles-rpg',
          options: {
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000
          }
        }
      },
      
      // Authentication configuration
      auth: {
        jwt: {
          secret: 'your-secret-key',
          expiresIn: '24h',
          refreshExpiresIn: '7d'
        },
        bcrypt: {
          saltRounds: 12
        }
      },
      
      // Blockchain configuration
      blockchain: {
        network: 'testnet',
        rpcUrls: {
          mainnet: 'https://mainnet.infura.io/v3/YOUR_PROJECT_ID',
          polygon: 'https://polygon-rpc.com',
          bsc: 'https://bsc-dataseed.binance.org',
          testnet: 'http://localhost:8545'
        },
        contracts: {
          nft: '0x0000000000000000000000000000000000000000',
          token: '0x0000000000000000000000000000000000000000',
          marketplace: '0x0000000000000000000000000000000000000000'
        },
        gas: {
          defaultLimit: 300000,
          maxPrice: '100000000000'
        }
      },
      
      // Game configuration
      game: {
        maxLevel: 100,
        maxGuildMembers: 200,
        maxInventorySize: 100,
        maxFriends: 500,
        experience: {
          baseMultiplier: 100,
          levelMultiplier: 1.2
        },
        combat: {
          maxRounds: 50,
          timeout: 300000 // 5 minutes
        },
        economy: {
          startingGold: 1000,
          startingTokens: 100,
          maxGold: 999999999
        }
      },
      
      // NFT configuration
      nft: {
        maxDurability: 100,
        enhancementLevels: 20,
        repairCostMultiplier: 0.1,
        enhancementSuccessRate: 0.8,
        enhancementFailureRate: 0.2
      },
      
      // Logging configuration
      logging: {
        level: 'info',
        enableConsole: true,
        enableFile: false,
        logDir: './logs',
        maxFileSize: 10 * 1024 * 1024, // 10MB
        maxFiles: 5
      },
      
      // Cache configuration
      cache: {
        enabled: true,
        ttl: 300, // 5 minutes
        maxKeys: 1000,
        checkPeriod: 120
      },
      
      // Security configuration
      security: {
        password: {
          minLength: 8,
          requireUppercase: true,
          requireLowercase: true,
          requireNumbers: true,
          requireSymbols: true
        },
        rateLimit: {
          windowMs: 15 * 60 * 1000,
          max: 100,
          strictMax: 5
        }
      },
      
      // API configuration
      api: {
        version: 'v1',
        basePath: '/api',
        timeout: 30000,
        retries: 3
      }
    };
  }

  /**
   * Merge configuration objects
   */
  mergeConfig(target, source) {
    const result = { ...target };
    
    for (const key in source) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = this.mergeConfig(target[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }
    
    return result;
  }

  /**
   * Override configuration with environment variables
   */
  overrideWithEnvVars() {
    const envMappings = {
      'PORT': 'server.port',
      'HOST': 'server.host',
      'MONGODB_URI': 'database.mongodb.uri',
      'JWT_SECRET': 'auth.jwt.secret',
      'JWT_EXPIRES_IN': 'auth.jwt.expiresIn',
      'BLOCKCHAIN_NETWORK': 'blockchain.network',
      'LOG_LEVEL': 'logging.level',
      'NODE_ENV': 'environment'
    };
    
    for (const [envVar, configPath] of Object.entries(envMappings)) {
      if (process.env[envVar]) {
        this.setConfigValue(configPath, process.env[envVar]);
      }
    }
  }

  /**
   * Set configuration value by path
   */
  setConfigValue(path, value) {
    const keys = path.split('.');
    let current = this.config;
    
    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) {
        current[keys[i]] = {};
      }
      current = current[keys[i]];
    }
    
    // Convert string values to appropriate types
    if (value === 'true') value = true;
    else if (value === 'false') value = false;
    else if (!isNaN(value) && !isNaN(parseFloat(value))) value = parseFloat(value);
    
    current[keys[keys.length - 1]] = value;
  }

  /**
   * Get configuration value by path
   */
  get(path, defaultValue = null) {
    const keys = path.split('.');
    let current = this.config;
    
    for (const key of keys) {
      if (current[key] === undefined) {
        return defaultValue;
      }
      current = current[key];
    }
    
    return current;
  }

  /**
   * Set configuration value
   */
  set(path, value) {
    this.setConfigValue(path, value);
  }

  /**
   * Get entire configuration
   */
  getAll() {
    return { ...this.config };
  }

  /**
   * Reload configuration
   */
  reload() {
    this.loadConfig();
  }

  /**
   * Save configuration to file
   */
  save(configPath = null) {
    try {
      const targetPath = configPath || path.join(this.configPath, 'local.json');
      
      // Ensure directory exists
      const dir = path.dirname(targetPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      fs.writeFileSync(targetPath, JSON.stringify(this.config, null, 2));
      logger.info(`Configuration saved to ${targetPath}`);
    } catch (error) {
      logger.error('Failed to save configuration', { error: error.message });
      throw error;
    }
  }

  /**
   * Validate configuration
   */
  validate() {
    const errors = [];
    
    // Validate required fields
    const requiredFields = [
      'server.port',
      'database.mongodb.uri',
      'auth.jwt.secret'
    ];
    
    for (const field of requiredFields) {
      if (this.get(field) === null) {
        errors.push(`Missing required configuration: ${field}`);
      }
    }
    
    // Validate port number
    const port = this.get('server.port');
    if (port && (isNaN(port) || port < 1 || port > 65535)) {
      errors.push('Invalid port number');
    }
    
    // Validate MongoDB URI
    const mongoUri = this.get('database.mongodb.uri');
    if (mongoUri && !mongoUri.startsWith('mongodb://') && !mongoUri.startsWith('mongodb+srv://')) {
      errors.push('Invalid MongoDB URI');
    }
    
    // Validate JWT secret
    const jwtSecret = this.get('auth.jwt.secret');
    if (jwtSecret && jwtSecret.length < 32) {
      errors.push('JWT secret must be at least 32 characters long');
    }
    
    if (errors.length > 0) {
      throw new Error(`Configuration validation failed: ${errors.join(', ')}`);
    }
    
    logger.info('Configuration validation passed');
    return true;
  }

  /**
   * Get environment-specific configuration
   */
  getEnvironmentConfig() {
    const env = process.env.NODE_ENV || 'development';
    return {
      environment: env,
      isDevelopment: env === 'development',
      isProduction: env === 'production',
      isTest: env === 'test'
    };
  }

  /**
   * Get database configuration
   */
  getDatabaseConfig() {
    return this.get('database', {});
  }

  /**
   * Get server configuration
   */
  getServerConfig() {
    return this.get('server', {});
  }

  /**
   * Get authentication configuration
   */
  getAuthConfig() {
    return this.get('auth', {});
  }

  /**
   * Get blockchain configuration
   */
  getBlockchainConfig() {
    return this.get('blockchain', {});
  }

  /**
   * Get game configuration
   */
  getGameConfig() {
    return this.get('game', {});
  }

  /**
   * Get logging configuration
   */
  getLoggingConfig() {
    return this.get('logging', {});
  }

  /**
   * Get security configuration
   */
  getSecurityConfig() {
    return this.get('security', {});
  }
}

/**
 * Create configuration manager instance
 */
const configManager = new ConfigManager();

/**
 * Configuration middleware for Express
 */
const configMiddleware = (req, res, next) => {
  req.config = configManager;
  next();
};

/**
 * Configuration utilities
 */
const configUtils = {
  /**
   * Get configuration value with fallback
   */
  get: (path, defaultValue = null) => {
    return configManager.get(path, defaultValue);
  },

  /**
   * Set configuration value
   */
  set: (path, value) => {
    configManager.set(path, value);
  },

  /**
   * Check if configuration exists
   */
  has: (path) => {
    return configManager.get(path) !== null;
  },

  /**
   * Get all configuration
   */
  getAll: () => {
    return configManager.getAll();
  },

  /**
   * Reload configuration
   */
  reload: () => {
    configManager.reload();
  },

  /**
   * Validate configuration
   */
  validate: () => {
    return configManager.validate();
  }
};

module.exports = {
  ConfigManager,
  configManager,
  configMiddleware,
  configUtils
};
