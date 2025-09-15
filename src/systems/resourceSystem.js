// Resource management system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');
const fs = require('fs').promises;
const path = require('path');

/**
 * Resource types
 */
const RESOURCE_TYPES = {
  TEXTURE: 'texture',
  MODEL: 'model',
  SOUND: 'sound',
  MUSIC: 'music',
  ANIMATION: 'animation',
  SCRIPT: 'script',
  DATA: 'data',
  CONFIG: 'config',
  ASSET: 'asset',
  CACHE: 'cache'
};

/**
 * Resource status
 */
const RESOURCE_STATUS = {
  LOADING: 'loading',
  LOADED: 'loaded',
  FAILED: 'failed',
  UNLOADED: 'unloaded',
  CACHED: 'cached',
  EXPIRED: 'expired'
};

/**
 * Resource priorities
 */
const RESOURCE_PRIORITIES = {
  CRITICAL: 'critical',
  HIGH: 'high',
  NORMAL: 'normal',
  LOW: 'low',
  BACKGROUND: 'background'
};

/**
 * Resource system class
 */
class ResourceSystem {
  constructor() {
    this.resources = new Map();
    this.resourceCache = new Map();
    this.loadingQueue = [];
    this.loadingPromises = new Map();
    this.resourceConfigs = new Map();
    this.initializeDefaultConfigs();
  }

  /**
   * Initialize default resource configurations
   */
  initializeDefaultConfigs() {
    // Texture resource configuration
    this.addResourceConfig('texture', {
      name: 'Texture Resources',
      description: 'Configuration for texture resources',
      type: RESOURCE_TYPES.TEXTURE,
      priority: RESOURCE_PRIORITIES.HIGH,
      cacheSize: 100 * 1024 * 1024, // 100MB
      maxAge: 60 * 60 * 1000, // 1 hour
      compression: true,
      formats: ['png', 'jpg', 'jpeg', 'webp'],
      enabled: true
    });

    // Model resource configuration
    this.addResourceConfig('model', {
      name: 'Model Resources',
      description: 'Configuration for 3D model resources',
      type: RESOURCE_TYPES.MODEL,
      priority: RESOURCE_PRIORITIES.HIGH,
      cacheSize: 200 * 1024 * 1024, // 200MB
      maxAge: 2 * 60 * 60 * 1000, // 2 hours
      compression: true,
      formats: ['obj', 'fbx', 'gltf', 'glb'],
      enabled: true
    });

    // Sound resource configuration
    this.addResourceConfig('sound', {
      name: 'Sound Resources',
      description: 'Configuration for sound resources',
      type: RESOURCE_TYPES.SOUND,
      priority: RESOURCE_PRIORITIES.NORMAL,
      cacheSize: 50 * 1024 * 1024, // 50MB
      maxAge: 30 * 60 * 1000, // 30 minutes
      compression: true,
      formats: ['mp3', 'wav', 'ogg', 'm4a'],
      enabled: true
    });

    // Music resource configuration
    this.addResourceConfig('music', {
      name: 'Music Resources',
      description: 'Configuration for music resources',
      type: RESOURCE_TYPES.MUSIC,
      priority: RESOURCE_PRIORITIES.LOW,
      cacheSize: 100 * 1024 * 1024, // 100MB
      maxAge: 60 * 60 * 1000, // 1 hour
      compression: true,
      formats: ['mp3', 'wav', 'ogg', 'm4a'],
      enabled: true
    });

    // Animation resource configuration
    this.addResourceConfig('animation', {
      name: 'Animation Resources',
      description: 'Configuration for animation resources',
      type: RESOURCE_TYPES.ANIMATION,
      priority: RESOURCE_PRIORITIES.HIGH,
      cacheSize: 150 * 1024 * 1024, // 150MB
      maxAge: 2 * 60 * 60 * 1000, // 2 hours
      compression: true,
      formats: ['json', 'fbx', 'gltf'],
      enabled: true
    });

    // Script resource configuration
    this.addResourceConfig('script', {
      name: 'Script Resources',
      description: 'Configuration for script resources',
      type: RESOURCE_TYPES.SCRIPT,
      priority: RESOURCE_PRIORITIES.CRITICAL,
      cacheSize: 10 * 1024 * 1024, // 10MB
      maxAge: 5 * 60 * 1000, // 5 minutes
      compression: false,
      formats: ['js', 'ts', 'json'],
      enabled: true
    });

    // Data resource configuration
    this.addResourceConfig('data', {
      name: 'Data Resources',
      description: 'Configuration for data resources',
      type: RESOURCE_TYPES.DATA,
      priority: RESOURCE_PRIORITIES.HIGH,
      cacheSize: 50 * 1024 * 1024, // 50MB
      maxAge: 10 * 60 * 1000, // 10 minutes
      compression: true,
      formats: ['json', 'xml', 'csv'],
      enabled: true
    });

    logger.info('Resource system initialized with default configurations');
  }

  /**
   * Add resource configuration
   */
  addResourceConfig(configId, configData) {
    const config = {
      configId,
      name: configData.name,
      description: configData.description,
      type: configData.type,
      priority: configData.priority || RESOURCE_PRIORITIES.NORMAL,
      cacheSize: configData.cacheSize || 0,
      maxAge: configData.maxAge || 0,
      compression: configData.compression || false,
      formats: configData.formats || [],
      enabled: configData.enabled !== false,
      createdAt: Date.now()
    };

    this.resourceConfigs.set(configId, config);
    logger.info('Resource configuration added', { configId, name: config.name });
  }

  /**
   * Load resource
   */
  async loadResource(resourceId, resourcePath, options = {}) {
    // Check if resource is already loaded
    if (this.resources.has(resourceId)) {
      const resource = this.resources.get(resourceId);
      if (resource.status === RESOURCE_STATUS.LOADED) {
        return resource;
      }
    }

    // Check if resource is currently loading
    if (this.loadingPromises.has(resourceId)) {
      return this.loadingPromises.get(resourceId);
    }

    // Create loading promise
    const loadingPromise = this.performResourceLoad(resourceId, resourcePath, options);
    this.loadingPromises.set(resourceId, loadingPromise);

    try {
      const resource = await loadingPromise;
      this.loadingPromises.delete(resourceId);
      return resource;
    } catch (error) {
      this.loadingPromises.delete(resourceId);
      throw error;
    }
  }

  /**
   * Perform resource load
   */
  async performResourceLoad(resourceId, resourcePath, options) {
    const resource = {
      resourceId,
      resourcePath,
      type: options.type || this.detectResourceType(resourcePath),
      status: RESOURCE_STATUS.LOADING,
      priority: options.priority || RESOURCE_PRIORITIES.NORMAL,
      size: 0,
      data: null,
      metadata: {},
      createdAt: Date.now(),
      lastAccessed: Date.now(),
      accessCount: 0,
      error: null
    };

    this.resources.set(resourceId, resource);

    // Emit resource loading event
    eventManager.emit('resource.loading', {
      resourceId,
      resourcePath,
      type: resource.type
    });

    logger.info('Resource loading started', {
      resourceId,
      resourcePath,
      type: resource.type
    });

    try {
      // Load resource based on type
      resource.data = await this.loadResourceByType(resourcePath, resource.type, options);
      resource.size = this.calculateResourceSize(resource.data);
      resource.status = RESOURCE_STATUS.LOADED;

      // Cache resource if enabled
      if (this.shouldCacheResource(resource)) {
        this.cacheResource(resource);
      }

      // Emit resource loaded event
      eventManager.emit('resource.loaded', {
        resourceId,
        resourcePath,
        type: resource.type,
        size: resource.size
      });

      logger.info('Resource loaded', {
        resourceId,
        resourcePath,
        type: resource.type,
        size: resource.size
      });

    } catch (error) {
      resource.status = RESOURCE_STATUS.FAILED;
      resource.error = error.message;

      // Emit resource failed event
      eventManager.emit('resource.failed', {
        resourceId,
        resourcePath,
        type: resource.type,
        error: error.message
      });

      logger.error('Resource loading failed', {
        resourceId,
        resourcePath,
        type: resource.type,
        error: error.message
      });
    }

    return resource;
  }

  /**
   * Load resource by type
   */
  async loadResourceByType(resourcePath, type, options) {
    switch (type) {
      case RESOURCE_TYPES.TEXTURE:
        return await this.loadTextureResource(resourcePath, options);
      case RESOURCE_TYPES.MODEL:
        return await this.loadModelResource(resourcePath, options);
      case RESOURCE_TYPES.SOUND:
        return await this.loadSoundResource(resourcePath, options);
      case RESOURCE_TYPES.MUSIC:
        return await this.loadMusicResource(resourcePath, options);
      case RESOURCE_TYPES.ANIMATION:
        return await this.loadAnimationResource(resourcePath, options);
      case RESOURCE_TYPES.SCRIPT:
        return await this.loadScriptResource(resourcePath, options);
      case RESOURCE_TYPES.DATA:
        return await this.loadDataResource(resourcePath, options);
      case RESOURCE_TYPES.CONFIG:
        return await this.loadConfigResource(resourcePath, options);
      case RESOURCE_TYPES.ASSET:
        return await this.loadAssetResource(resourcePath, options);
      case RESOURCE_TYPES.CACHE:
        return await this.loadCacheResource(resourcePath, options);
      default:
        throw new Error(`Unknown resource type: ${type}`);
    }
  }

  /**
   * Load texture resource
   */
  async loadTextureResource(resourcePath, options) {
    // Simulate texture loading
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return {
      width: 1024,
      height: 1024,
      format: 'png',
      data: Buffer.from('texture_data'),
      metadata: {
        channels: 4,
        bitDepth: 8,
        compression: 'png'
      }
    };
  }

  /**
   * Load model resource
   */
  async loadModelResource(resourcePath, options) {
    // Simulate model loading
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    return {
      vertices: [],
      faces: [],
      materials: [],
      animations: [],
      metadata: {
        vertexCount: 1000,
        faceCount: 500,
        materialCount: 5
      }
    };
  }

  /**
   * Load sound resource
   */
  async loadSoundResource(resourcePath, options) {
    // Simulate sound loading
    await new Promise(resolve => setTimeout(resolve, 500));
    
    return {
      data: Buffer.from('sound_data'),
      format: 'mp3',
      duration: 5.0,
      sampleRate: 44100,
      channels: 2,
      metadata: {
        bitRate: 128,
        compression: 'mp3'
      }
    };
  }

  /**
   * Load music resource
   */
  async loadMusicResource(resourcePath, options) {
    // Simulate music loading
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    return {
      data: Buffer.from('music_data'),
      format: 'mp3',
      duration: 180.0,
      sampleRate: 44100,
      channels: 2,
      metadata: {
        bitRate: 320,
        compression: 'mp3'
      }
    };
  }

  /**
   * Load animation resource
   */
  async loadAnimationResource(resourcePath, options) {
    // Simulate animation loading
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return {
      frames: [],
      duration: 2.0,
      fps: 30,
      metadata: {
        frameCount: 60,
        keyframes: 10
      }
    };
  }

  /**
   * Load script resource
   */
  async loadScriptResource(resourcePath, options) {
    // Simulate script loading
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const scriptContent = await fs.readFile(resourcePath, 'utf8');
    return {
      content: scriptContent,
      format: 'js',
      size: scriptContent.length,
      metadata: {
        lines: scriptContent.split('\n').length,
        functions: (scriptContent.match(/function\s+\w+/g) || []).length
      }
    };
  }

  /**
   * Load data resource
   */
  async loadDataResource(resourcePath, options) {
    // Simulate data loading
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const dataContent = await fs.readFile(resourcePath, 'utf8');
    return {
      content: dataContent,
      format: 'json',
      size: dataContent.length,
      metadata: {
        lines: dataContent.split('\n').length,
        records: 0
      }
    };
  }

  /**
   * Load config resource
   */
  async loadConfigResource(resourcePath, options) {
    // Simulate config loading
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const configContent = await fs.readFile(resourcePath, 'utf8');
    return {
      content: configContent,
      format: 'json',
      size: configContent.length,
      metadata: {
        lines: configContent.split('\n').length,
        settings: 0
      }
    };
  }

  /**
   * Load asset resource
   */
  async loadAssetResource(resourcePath, options) {
    // Simulate asset loading
    await new Promise(resolve => setTimeout(resolve, 800));
    
    return {
      data: Buffer.from('asset_data'),
      format: 'bin',
      size: 1024,
      metadata: {
        type: 'asset',
        version: '1.0.0'
      }
    };
  }

  /**
   * Load cache resource
   */
  async loadCacheResource(resourcePath, options) {
    // Simulate cache loading
    await new Promise(resolve => setTimeout(resolve, 100));
    
    return {
      data: Buffer.from('cache_data'),
      format: 'cache',
      size: 512,
      metadata: {
        type: 'cache',
        expires: Date.now() + 3600000
      }
    };
  }

  /**
   * Detect resource type from path
   */
  detectResourceType(resourcePath) {
    const extension = path.extname(resourcePath).toLowerCase();
    
    const typeMap = {
      '.png': RESOURCE_TYPES.TEXTURE,
      '.jpg': RESOURCE_TYPES.TEXTURE,
      '.jpeg': RESOURCE_TYPES.TEXTURE,
      '.webp': RESOURCE_TYPES.TEXTURE,
      '.obj': RESOURCE_TYPES.MODEL,
      '.fbx': RESOURCE_TYPES.MODEL,
      '.gltf': RESOURCE_TYPES.MODEL,
      '.glb': RESOURCE_TYPES.MODEL,
      '.mp3': RESOURCE_TYPES.SOUND,
      '.wav': RESOURCE_TYPES.SOUND,
      '.ogg': RESOURCE_TYPES.SOUND,
      '.m4a': RESOURCE_TYPES.SOUND,
      '.js': RESOURCE_TYPES.SCRIPT,
      '.ts': RESOURCE_TYPES.SCRIPT,
      '.json': RESOURCE_TYPES.DATA,
      '.xml': RESOURCE_TYPES.DATA,
      '.csv': RESOURCE_TYPES.DATA
    };

    return typeMap[extension] || RESOURCE_TYPES.ASSET;
  }

  /**
   * Calculate resource size
   */
  calculateResourceSize(data) {
    if (Buffer.isBuffer(data)) {
      return data.length;
    } else if (typeof data === 'string') {
      return Buffer.byteLength(data, 'utf8');
    } else if (typeof data === 'object') {
      return Buffer.byteLength(JSON.stringify(data), 'utf8');
    }
    return 0;
  }

  /**
   * Check if resource should be cached
   */
  shouldCacheResource(resource) {
    const config = this.resourceConfigs.get(resource.type);
    if (!config || !config.enabled) return false;

    return resource.size <= config.cacheSize;
  }

  /**
   * Cache resource
   */
  cacheResource(resource) {
    this.resourceCache.set(resource.resourceId, {
      ...resource,
      status: RESOURCE_STATUS.CACHED,
      cachedAt: Date.now()
    });

    logger.debug('Resource cached', {
      resourceId: resource.resourceId,
      type: resource.type,
      size: resource.size
    });
  }

  /**
   * Get resource
   */
  getResource(resourceId) {
    const resource = this.resources.get(resourceId);
    if (resource) {
      resource.lastAccessed = Date.now();
      resource.accessCount++;
    }
    return resource;
  }

  /**
   * Get all resources
   */
  getAllResources() {
    return Array.from(this.resources.values());
  }

  /**
   * Get resources by type
   */
  getResourcesByType(type) {
    return Array.from(this.resources.values())
      .filter(resource => resource.type === type);
  }

  /**
   * Unload resource
   */
  unloadResource(resourceId) {
    const resource = this.resources.get(resourceId);
    if (resource) {
      resource.status = RESOURCE_STATUS.UNLOADED;
      resource.data = null;
      
      // Remove from cache
      this.resourceCache.delete(resourceId);

      // Emit resource unloaded event
      eventManager.emit('resource.unloaded', {
        resourceId,
        type: resource.type
      });

      logger.info('Resource unloaded', {
        resourceId,
        type: resource.type
      });
    }
  }

  /**
   * Clear resource cache
   */
  clearResourceCache() {
    const cacheSize = this.resourceCache.size;
    this.resourceCache.clear();

    logger.info('Resource cache cleared', { cacheSize });
  }

  /**
   * Get resource statistics
   */
  getResourceStatistics() {
    const resources = this.getAllResources();
    const configs = Array.from(this.resourceConfigs.values());
    
    const stats = {
      totalResources: resources.length,
      loadedResources: resources.filter(r => r.status === RESOURCE_STATUS.LOADED).length,
      failedResources: resources.filter(r => r.status === RESOURCE_STATUS.FAILED).length,
      cachedResources: resources.filter(r => r.status === RESOURCE_STATUS.CACHED).length,
      totalConfigs: configs.length,
      enabledConfigs: configs.filter(c => c.enabled).length,
      byType: {},
      byStatus: {},
      totalSize: 0,
      cacheSize: 0,
      averageLoadTime: 0
    };

    // Group by type
    for (const resource of resources) {
      const type = resource.type;
      if (!stats.byType[type]) {
        stats.byType[type] = 0;
      }
      stats.byType[type]++;
    }

    // Group by status
    for (const resource of resources) {
      const status = resource.status;
      if (!stats.byStatus[status]) {
        stats.byStatus[status] = 0;
      }
      stats.byStatus[status]++;
    }

    // Calculate totals
    for (const resource of resources) {
      stats.totalSize += resource.size;
      if (resource.status === RESOURCE_STATUS.CACHED) {
        stats.cacheSize += resource.size;
      }
    }

    return stats;
  }

  /**
   * Preload resources
   */
  async preloadResources(resourceList) {
    const preloadPromises = resourceList.map(resource => 
      this.loadResource(resource.id, resource.path, resource.options)
    );

    try {
      const resources = await Promise.all(preloadPromises);
      logger.info('Resources preloaded', { count: resources.length });
      return resources;
    } catch (error) {
      logger.error('Resource preloading failed', { error: error.message });
      throw error;
    }
  }

  /**
   * Get resource by path
   */
  getResourceByPath(resourcePath) {
    return Array.from(this.resources.values())
      .find(resource => resource.resourcePath === resourcePath);
  }

  /**
   * Update resource metadata
   */
  updateResourceMetadata(resourceId, metadata) {
    const resource = this.resources.get(resourceId);
    if (resource) {
      resource.metadata = { ...resource.metadata, ...metadata };
      logger.debug('Resource metadata updated', { resourceId, metadata });
    }
  }
}

/**
 * Create resource system instance
 */
const resourceSystem = new ResourceSystem();

module.exports = {
  ResourceSystem,
  resourceSystem,
  RESOURCE_TYPES,
  RESOURCE_STATUS,
  RESOURCE_PRIORITIES
};
