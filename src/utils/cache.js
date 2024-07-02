// Caching utilities for the Noodles RPG game

const NodeCache = require('node-cache');

/**
 * Cache configuration
 */
const cacheConfig = {
  stdTTL: 300, // 5 minutes default TTL
  checkperiod: 120, // Check for expired keys every 2 minutes
  useClones: false, // Don't clone objects for better performance
  deleteOnExpire: true, // Delete expired keys
  maxKeys: 1000 // Maximum number of keys
};

// Create cache instances for different data types
const gameCache = new NodeCache(cacheConfig);
const userCache = new NodeCache({ ...cacheConfig, stdTTL: 600 }); // 10 minutes for user data
const battleCache = new NodeCache({ ...cacheConfig, stdTTL: 60 }); // 1 minute for battle data
const nftCache = new NodeCache({ ...cacheConfig, stdTTL: 1800 }); // 30 minutes for NFT data

/**
 * Cache manager class
 */
class CacheManager {
  constructor(cacheInstance, prefix = '') {
    this.cache = cacheInstance;
    this.prefix = prefix;
  }

  /**
   * Generate cache key with prefix
   */
  getKey(key) {
    return this.prefix ? `${this.prefix}:${key}` : key;
  }

  /**
   * Get value from cache
   */
  get(key) {
    const fullKey = this.getKey(key);
    return this.cache.get(fullKey);
  }

  /**
   * Set value in cache
   */
  set(key, value, ttl = null) {
    const fullKey = this.getKey(key);
    if (ttl) {
      return this.cache.set(fullKey, value, ttl);
    }
    return this.cache.set(fullKey, value);
  }

  /**
   * Delete value from cache
   */
  del(key) {
    const fullKey = this.getKey(key);
    return this.cache.del(fullKey);
  }

  /**
   * Check if key exists in cache
   */
  has(key) {
    const fullKey = this.getKey(key);
    return this.cache.has(fullKey);
  }

  /**
   * Get multiple values from cache
   */
  mget(keys) {
    const fullKeys = keys.map(key => this.getKey(key));
    return this.cache.mget(fullKeys);
  }

  /**
   * Set multiple values in cache
   */
  mset(keyValuePairs, ttl = null) {
    const fullPairs = keyValuePairs.map(([key, value]) => [this.getKey(key), value]);
    if (ttl) {
      return this.cache.mset(fullPairs, ttl);
    }
    return this.cache.mset(fullPairs);
  }

  /**
   * Clear all keys with prefix
   */
  flush() {
    if (this.prefix) {
      const keys = this.cache.keys();
      const prefixedKeys = keys.filter(key => key.startsWith(this.prefix + ':'));
      this.cache.del(prefixedKeys);
    } else {
      this.cache.flushAll();
    }
  }

  /**
   * Get cache statistics
   */
  getStats() {
    return this.cache.getStats();
  }

  /**
   * Get all keys
   */
  keys() {
    return this.cache.keys();
  }
}

// Create cache managers for different data types
const gameCacheManager = new CacheManager(gameCache, 'game');
const userCacheManager = new CacheManager(userCache, 'user');
const battleCacheManager = new CacheManager(battleCache, 'battle');
const nftCacheManager = new CacheManager(nftCache, 'nft');

/**
 * Cache decorator for functions
 */
const cacheable = (cacheManager, keyGenerator, ttl = null) => {
  return (target, propertyName, descriptor) => {
    const method = descriptor.value;

    descriptor.value = async function(...args) {
      const cacheKey = keyGenerator(...args);
      
      // Try to get from cache first
      const cached = cacheManager.get(cacheKey);
      if (cached !== undefined) {
        return cached;
      }

      // Execute original method
      const result = await method.apply(this, args);
      
      // Store result in cache
      if (result !== undefined && result !== null) {
        cacheManager.set(cacheKey, result, ttl);
      }

      return result;
    };
  };
};

/**
 * Cache middleware for Express routes
 */
const cacheMiddleware = (cacheManager, keyGenerator, ttl = null) => {
  return (req, res, next) => {
    const cacheKey = keyGenerator(req);
    
    // Try to get from cache
    const cached = cacheManager.get(cacheKey);
    if (cached !== undefined) {
      return res.json(cached);
    }

    // Store original json method
    const originalJson = res.json;
    
    // Override json method to cache response
    res.json = function(data) {
      // Store in cache
      if (data && data.success !== false) {
        cacheManager.set(cacheKey, data, ttl);
      }
      
      // Call original json method
      return originalJson.call(this, data);
    };

    next();
  };
};

/**
 * Cache invalidation patterns
 */
const cacheInvalidation = {
  // Invalidate user-related caches
  invalidateUser: (userId) => {
    const patterns = [
      `user:${userId}`,
      `user:${userId}:*`,
      `character:*:${userId}`,
      `battle:*:${userId}`
    ];
    
    patterns.forEach(pattern => {
      const keys = userCache.keys().filter(key => 
        pattern.includes('*') ? key.includes(pattern.replace('*', '')) : key === pattern
      );
      userCache.del(keys);
    });
  },

  // Invalidate guild-related caches
  invalidateGuild: (guildId) => {
    const patterns = [
      `guild:${guildId}`,
      `guild:${guildId}:*`,
      `guild:members:${guildId}`
    ];
    
    patterns.forEach(pattern => {
      const keys = gameCache.keys().filter(key => 
        pattern.includes('*') ? key.includes(pattern.replace('*', '')) : key === pattern
      );
      gameCache.del(keys);
    });
  },

  // Invalidate NFT-related caches
  invalidateNFT: (nftId) => {
    const patterns = [
      `nft:${nftId}`,
      `nft:${nftId}:*`,
      `marketplace:*`
    ];
    
    patterns.forEach(pattern => {
      const keys = nftCache.keys().filter(key => 
        pattern.includes('*') ? key.includes(pattern.replace('*', '')) : key === pattern
      );
      nftCache.del(keys);
    });
  },

  // Invalidate battle-related caches
  invalidateBattle: (battleId) => {
    const patterns = [
      `battle:${battleId}`,
      `battle:${battleId}:*`
    ];
    
    patterns.forEach(pattern => {
      const keys = battleCache.keys().filter(key => 
        pattern.includes('*') ? key.includes(pattern.replace('*', '')) : key === pattern
      );
      battleCache.del(keys);
    });
  }
};

/**
 * Cache warming utilities
 */
const cacheWarming = {
  // Warm up frequently accessed data
  warmUp: async () => {
    console.log('Starting cache warming...');
    
    try {
      // Warm up game configuration
      gameCacheManager.set('config:version', '1.0.0');
      gameCacheManager.set('config:maxLevel', 100);
      gameCacheManager.set('config:maxGuildMembers', 200);
      
      // Warm up token information
      nftCacheManager.set('tokens:list', []);
      nftCacheManager.set('marketplace:stats', {
        totalListings: 0,
        totalVolume: 0,
        averagePrice: 0
      });
      
      console.log('Cache warming completed');
    } catch (error) {
      console.error('Cache warming failed:', error);
    }
  },

  // Warm up user-specific data
  warmUpUser: async (userId) => {
    try {
      // This would typically fetch user data from database
      // and store in cache for faster access
      console.log(`Warming up cache for user: ${userId}`);
    } catch (error) {
      console.error(`Failed to warm up cache for user ${userId}:`, error);
    }
  }
};

/**
 * Cache monitoring and metrics
 */
const cacheMetrics = {
  stats: {
    hits: 0,
    misses: 0,
    sets: 0,
    deletes: 0
  },

  increment: (metric) => {
    cacheMetrics.stats[metric] = (cacheMetrics.stats[metric] || 0) + 1;
  },

  getStats: () => {
    const gameStats = gameCache.getStats();
    const userStats = userCache.getStats();
    const battleStats = battleCache.getStats();
    const nftStats = nftCache.getStats();

    return {
      game: gameStats,
      user: userStats,
      battle: battleStats,
      nft: nftStats,
      custom: cacheMetrics.stats
    };
  },

  reset: () => {
    cacheMetrics.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0
    };
  }
};

module.exports = {
  // Cache managers
  gameCacheManager,
  userCacheManager,
  battleCacheManager,
  nftCacheManager,
  
  // Cache utilities
  cacheable,
  cacheMiddleware,
  cacheInvalidation,
  cacheWarming,
  cacheMetrics,
  
  // Cache instances (for direct access if needed)
  gameCache,
  userCache,
  battleCache,
  nftCache
};
