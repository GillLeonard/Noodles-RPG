// Rendering system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Render types
 */
const RENDER_TYPES = {
  SPRITE: 'sprite',
  MESH: 'mesh',
  PARTICLE: 'particle',
  TEXT: 'text',
  UI: 'ui',
  LIGHT: 'light',
  SHADOW: 'shadow',
  POST_PROCESS: 'post_process'
};

/**
 * Render layers
 */
const RENDER_LAYERS = {
  BACKGROUND: 'background',
  WORLD: 'world',
  CHARACTERS: 'characters',
  EFFECTS: 'effects',
  UI: 'ui',
  OVERLAY: 'overlay'
};

/**
 * Render quality
 */
const RENDER_QUALITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  ULTRA: 'ultra'
};

/**
 * Render system class
 */
class RenderSystem {
  constructor() {
    this.renderObjects = new Map();
    this.renderLayers = new Map();
    this.renderConfigs = new Map();
    this.renderQueue = [];
    this.renderStats = {
      framesRendered: 0,
      objectsRendered: 0,
      drawCalls: 0,
      triangles: 0,
      vertices: 0,
      textures: 0,
      shaders: 0
    };
    this.initializeDefaultConfigs();
  }

  /**
   * Initialize default render configurations
   */
  initializeDefaultConfigs() {
    // Sprite render configuration
    this.addRenderConfig('sprite', {
      name: 'Sprite Rendering',
      description: 'Configuration for sprite rendering',
      type: RENDER_TYPES.SPRITE,
      enabled: true,
      quality: RENDER_QUALITY.HIGH,
      maxSprites: 10000,
      batchSize: 1000,
      culling: true,
      sorting: true,
      blending: 'alpha'
    });

    // Mesh render configuration
    this.addRenderConfig('mesh', {
      name: 'Mesh Rendering',
      description: 'Configuration for 3D mesh rendering',
      type: RENDER_TYPES.MESH,
      enabled: true,
      quality: RENDER_QUALITY.HIGH,
      maxMeshes: 5000,
      batchSize: 100,
      culling: true,
      sorting: true,
      lighting: true,
      shadows: true
    });

    // Particle render configuration
    this.addRenderConfig('particle', {
      name: 'Particle Rendering',
      description: 'Configuration for particle rendering',
      type: RENDER_TYPES.PARTICLE,
      enabled: true,
      quality: RENDER_QUALITY.MEDIUM,
      maxParticles: 50000,
      batchSize: 5000,
      culling: false,
      sorting: true,
      blending: 'additive'
    });

    // Text render configuration
    this.addRenderConfig('text', {
      name: 'Text Rendering',
      description: 'Configuration for text rendering',
      type: RENDER_TYPES.TEXT,
      enabled: true,
      quality: RENDER_QUALITY.HIGH,
      maxTexts: 1000,
      batchSize: 100,
      culling: false,
      sorting: true,
      antialiasing: true
    });

    // UI render configuration
    this.addRenderConfig('ui', {
      name: 'UI Rendering',
      description: 'Configuration for UI rendering',
      type: RENDER_TYPES.UI,
      enabled: true,
      quality: RENDER_QUALITY.HIGH,
      maxUIElements: 2000,
      batchSize: 200,
      culling: false,
      sorting: true,
      blending: 'alpha'
    });

    // Light render configuration
    this.addRenderConfig('light', {
      name: 'Light Rendering',
      description: 'Configuration for light rendering',
      type: RENDER_TYPES.LIGHT,
      enabled: true,
      quality: RENDER_QUALITY.HIGH,
      maxLights: 100,
      shadowMapSize: 2048,
      shadowBias: 0.001,
      shadowRadius: 1.0
    });

    logger.info('Render system initialized with default configurations');
  }

  /**
   * Add render configuration
   */
  addRenderConfig(configId, configData) {
    const config = {
      configId,
      name: configData.name,
      description: configData.description,
      type: configData.type,
      enabled: configData.enabled !== false,
      quality: configData.quality || RENDER_QUALITY.MEDIUM,
      maxObjects: configData.maxObjects || 1000,
      batchSize: configData.batchSize || 100,
      culling: configData.culling !== false,
      sorting: configData.sorting !== false,
      blending: configData.blending || 'alpha',
      lighting: configData.lighting || false,
      shadows: configData.shadows || false,
      antialiasing: configData.antialiasing || false,
      createdAt: Date.now()
    };

    this.renderConfigs.set(configId, config);
    logger.info('Render configuration added', { configId, name: config.name });
  }

  /**
   * Create render object
   */
  createRenderObject(objectId, configId, options = {}) {
    const config = this.renderConfigs.get(configId);
    if (!config) {
      throw new Error('Render configuration not found');
    }

    if (!config.enabled) {
      throw new Error('Render configuration is disabled');
    }

    const renderObject = {
      objectId,
      configId,
      type: config.type,
      layer: options.layer || RENDER_LAYERS.WORLD,
      visible: options.visible !== false,
      position: options.position || { x: 0, y: 0, z: 0 },
      rotation: options.rotation || { x: 0, y: 0, z: 0 },
      scale: options.scale || { x: 1, y: 1, z: 1 },
      color: options.color || { r: 1, g: 1, b: 1, a: 1 },
      texture: options.texture || null,
      shader: options.shader || null,
      material: options.material || null,
      geometry: options.geometry || null,
      animation: options.animation || null,
      metadata: options.metadata || {},
      createdAt: Date.now(),
      lastUpdate: Date.now()
    };

    this.renderObjects.set(objectId, renderObject);

    // Emit render object created event
    eventManager.emit('render.object_created', {
      objectId,
      configId,
      type: config.type,
      layer: renderObject.layer
    });

    logger.info('Render object created', {
      objectId,
      configId,
      type: config.type,
      layer: renderObject.layer
    });

    return renderObject;
  }

  /**
   * Update render object
   */
  updateRenderObject(objectId, updates) {
    const renderObject = this.renderObjects.get(objectId);
    if (!renderObject) {
      throw new Error('Render object not found');
    }

    // Update properties
    Object.assign(renderObject, updates);
    renderObject.lastUpdate = Date.now();

    // Emit render object updated event
    eventManager.emit('render.object_updated', {
      objectId,
      type: renderObject.type,
      layer: renderObject.layer
    });

    logger.debug('Render object updated', {
      objectId,
      type: renderObject.type
    });
  }

  /**
   * Render frame
   */
  async renderFrame(camera, deltaTime) {
    const startTime = Date.now();

    // Clear render queue
    this.renderQueue = [];

    // Cull objects
    const visibleObjects = this.cullObjects(camera);

    // Sort objects by layer and depth
    const sortedObjects = this.sortObjects(visibleObjects);

    // Batch objects
    const batches = this.batchObjects(sortedObjects);

    // Render batches
    for (const batch of batches) {
      await this.renderBatch(batch, camera, deltaTime);
    }

    // Update render stats
    this.updateRenderStats(deltaTime);

    const renderTime = Date.now() - startTime;

    // Emit frame rendered event
    eventManager.emit('render.frame_rendered', {
      frameTime: renderTime,
      objectsRendered: visibleObjects.length,
      batches: batches.length
    });

    logger.debug('Frame rendered', {
      frameTime: renderTime,
      objectsRendered: visibleObjects.length,
      batches: batches.length
    });
  }

  /**
   * Cull objects
   */
  cullObjects(camera) {
    const visibleObjects = [];

    for (const renderObject of this.renderObjects.values()) {
      if (!renderObject.visible) continue;

      // Simple frustum culling
      if (this.isObjectInFrustum(renderObject, camera)) {
        visibleObjects.push(renderObject);
      }
    }

    return visibleObjects;
  }

  /**
   * Check if object is in frustum
   */
  isObjectInFrustum(renderObject, camera) {
    // Simplified frustum culling
    const distance = this.calculateDistance(renderObject.position, camera.position);
    return distance < camera.farPlane;
  }

  /**
   * Sort objects
   */
  sortObjects(objects) {
    return objects.sort((a, b) => {
      // Sort by layer first
      const layerOrder = {
        [RENDER_LAYERS.BACKGROUND]: 0,
        [RENDER_LAYERS.WORLD]: 1,
        [RENDER_LAYERS.CHARACTERS]: 2,
        [RENDER_LAYERS.EFFECTS]: 3,
        [RENDER_LAYERS.UI]: 4,
        [RENDER_LAYERS.OVERLAY]: 5
      };

      const layerDiff = layerOrder[a.layer] - layerOrder[b.layer];
      if (layerDiff !== 0) return layerDiff;

      // Sort by depth
      return a.position.z - b.position.z;
    });
  }

  /**
   * Batch objects
   */
  batchObjects(objects) {
    const batches = new Map();

    for (const renderObject of objects) {
      const config = this.renderConfigs.get(renderObject.configId);
      if (!config) continue;

      const batchKey = `${renderObject.type}_${renderObject.layer}`;
      if (!batches.has(batchKey)) {
        batches.set(batchKey, {
          type: renderObject.type,
          layer: renderObject.layer,
          objects: [],
          config
        });
      }

      const batch = batches.get(batchKey);
      batch.objects.push(renderObject);

      // Split batch if it exceeds batch size
      if (batch.objects.length >= config.batchSize) {
        const newBatch = {
          type: renderObject.type,
          layer: renderObject.layer,
          objects: batch.objects.splice(0, config.batchSize),
          config
        };
        batches.set(`${batchKey}_${Date.now()}`, newBatch);
      }
    }

    return Array.from(batches.values());
  }

  /**
   * Render batch
   */
  async renderBatch(batch, camera, deltaTime) {
    const config = batch.config;

    // Set render state
    this.setRenderState(config);

    // Render objects in batch
    for (const renderObject of batch.objects) {
      await this.renderObject(renderObject, camera, deltaTime);
    }

    // Update stats
    this.renderStats.drawCalls++;
    this.renderStats.objectsRendered += batch.objects.length;
  }

  /**
   * Set render state
   */
  setRenderState(config) {
    // Simulate render state setting
    logger.debug('Render state set', {
      type: config.type,
      quality: config.quality,
      blending: config.blending
    });
  }

  /**
   * Render object
   */
  async renderObject(renderObject, camera, deltaTime) {
    // Simulate object rendering
    await new Promise(resolve => setTimeout(resolve, 1));

    // Update animation if present
    if (renderObject.animation) {
      this.updateAnimation(renderObject, deltaTime);
    }

    // Apply transformations
    this.applyTransformations(renderObject);

    // Update stats
    this.renderStats.triangles += this.getObjectTriangleCount(renderObject);
    this.renderStats.vertices += this.getObjectVertexCount(renderObject);

    logger.debug('Object rendered', {
      objectId: renderObject.objectId,
      type: renderObject.type
    });
  }

  /**
   * Update animation
   */
  updateAnimation(renderObject, deltaTime) {
    if (!renderObject.animation) return;

    // Simulate animation update
    renderObject.animation.currentTime += deltaTime;
    
    if (renderObject.animation.currentTime >= renderObject.animation.duration) {
      renderObject.animation.currentTime = 0;
    }

    // Update animation properties
    const progress = renderObject.animation.currentTime / renderObject.animation.duration;
    renderObject.position = this.interpolatePosition(renderObject.animation, progress);
    renderObject.rotation = this.interpolateRotation(renderObject.animation, progress);
    renderObject.scale = this.interpolateScale(renderObject.animation, progress);
  }

  /**
   * Apply transformations
   */
  applyTransformations(renderObject) {
    // Simulate transformation application
    logger.debug('Transformations applied', {
      objectId: renderObject.objectId,
      position: renderObject.position,
      rotation: renderObject.rotation,
      scale: renderObject.scale
    });
  }

  /**
   * Get object triangle count
   */
  getObjectTriangleCount(renderObject) {
    // Simulate triangle count calculation
    switch (renderObject.type) {
      case RENDER_TYPES.SPRITE:
        return 2;
      case RENDER_TYPES.MESH:
        return 100;
      case RENDER_TYPES.PARTICLE:
        return 1;
      case RENDER_TYPES.TEXT:
        return 2;
      case RENDER_TYPES.UI:
        return 2;
      default:
        return 1;
    }
  }

  /**
   * Get object vertex count
   */
  getObjectVertexCount(renderObject) {
    // Simulate vertex count calculation
    switch (renderObject.type) {
      case RENDER_TYPES.SPRITE:
        return 4;
      case RENDER_TYPES.MESH:
        return 300;
      case RENDER_TYPES.PARTICLE:
        return 3;
      case RENDER_TYPES.TEXT:
        return 4;
      case RENDER_TYPES.UI:
        return 4;
      default:
        return 3;
    }
  }

  /**
   * Interpolate position
   */
  interpolatePosition(animation, progress) {
    if (!animation.keyframes || animation.keyframes.length < 2) {
      return animation.initialPosition || { x: 0, y: 0, z: 0 };
    }

    // Simple linear interpolation
    const keyframe1 = animation.keyframes[0];
    const keyframe2 = animation.keyframes[1];

    return {
      x: keyframe1.position.x + (keyframe2.position.x - keyframe1.position.x) * progress,
      y: keyframe1.position.y + (keyframe2.position.y - keyframe1.position.y) * progress,
      z: keyframe1.position.z + (keyframe2.position.z - keyframe1.position.z) * progress
    };
  }

  /**
   * Interpolate rotation
   */
  interpolateRotation(animation, progress) {
    if (!animation.keyframes || animation.keyframes.length < 2) {
      return animation.initialRotation || { x: 0, y: 0, z: 0 };
    }

    // Simple linear interpolation
    const keyframe1 = animation.keyframes[0];
    const keyframe2 = animation.keyframes[1];

    return {
      x: keyframe1.rotation.x + (keyframe2.rotation.x - keyframe1.rotation.x) * progress,
      y: keyframe1.rotation.y + (keyframe2.rotation.y - keyframe1.rotation.y) * progress,
      z: keyframe1.rotation.z + (keyframe2.rotation.z - keyframe1.rotation.z) * progress
    };
  }

  /**
   * Interpolate scale
   */
  interpolateScale(animation, progress) {
    if (!animation.keyframes || animation.keyframes.length < 2) {
      return animation.initialScale || { x: 1, y: 1, z: 1 };
    }

    // Simple linear interpolation
    const keyframe1 = animation.keyframes[0];
    const keyframe2 = animation.keyframes[1];

    return {
      x: keyframe1.scale.x + (keyframe2.scale.x - keyframe1.scale.x) * progress,
      y: keyframe1.scale.y + (keyframe2.scale.y - keyframe1.scale.y) * progress,
      z: keyframe1.scale.z + (keyframe2.scale.z - keyframe1.scale.z) * progress
    };
  }

  /**
   * Calculate distance between two points
   */
  calculateDistance(pos1, pos2) {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    const dz = pos1.z - pos2.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  /**
   * Update render stats
   */
  updateRenderStats(deltaTime) {
    this.renderStats.framesRendered++;
  }

  /**
   * Get render object
   */
  getRenderObject(objectId) {
    return this.renderObjects.get(objectId);
  }

  /**
   * Get all render objects
   */
  getAllRenderObjects() {
    return Array.from(this.renderObjects.values());
  }

  /**
   * Get render objects by type
   */
  getRenderObjectsByType(type) {
    return Array.from(this.renderObjects.values())
      .filter(object => object.type === type);
  }

  /**
   * Get render objects by layer
   */
  getRenderObjectsByLayer(layer) {
    return Array.from(this.renderObjects.values())
      .filter(object => object.layer === layer);
  }

  /**
   * Get render statistics
   */
  getRenderStatistics() {
    const objects = this.getAllRenderObjects();
    const configs = Array.from(this.renderConfigs.values());
    
    const stats = {
      totalObjects: objects.length,
      visibleObjects: objects.filter(o => o.visible).length,
      totalConfigs: configs.length,
      enabledConfigs: configs.filter(c => c.enabled).length,
      byType: {},
      byLayer: {},
      framesRendered: this.renderStats.framesRendered,
      objectsRendered: this.renderStats.objectsRendered,
      drawCalls: this.renderStats.drawCalls,
      triangles: this.renderStats.triangles,
      vertices: this.renderStats.vertices,
      averageFPS: 0
    };

    // Group by type
    for (const object of objects) {
      const type = object.type;
      if (!stats.byType[type]) {
        stats.byType[type] = 0;
      }
      stats.byType[type]++;
    }

    // Group by layer
    for (const object of objects) {
      const layer = object.layer;
      if (!stats.byLayer[layer]) {
        stats.byLayer[layer] = 0;
      }
      stats.byLayer[layer]++;
    }

    return stats;
  }

  /**
   * Set render quality
   */
  setRenderQuality(quality) {
    for (const config of this.renderConfigs.values()) {
      config.quality = quality;
    }

    logger.info('Render quality set', { quality });
  }

  /**
   * Remove render object
   */
  removeRenderObject(objectId) {
    const renderObject = this.renderObjects.get(objectId);
    if (renderObject) {
      this.renderObjects.delete(objectId);
      
      // Emit render object removed event
      eventManager.emit('render.object_removed', {
        objectId,
        type: renderObject.type,
        layer: renderObject.layer
      });

      logger.info('Render object removed', {
        objectId,
        type: renderObject.type
      });
    }
  }

  /**
   * Clear render queue
   */
  clearRenderQueue() {
    this.renderQueue = [];
    logger.info('Render queue cleared');
  }

  /**
   * Reset render stats
   */
  resetRenderStats() {
    this.renderStats = {
      framesRendered: 0,
      objectsRendered: 0,
      drawCalls: 0,
      triangles: 0,
      vertices: 0,
      textures: 0,
      shaders: 0
    };

    logger.info('Render stats reset');
  }
}

/**
 * Create render system instance
 */
const renderSystem = new RenderSystem();

module.exports = {
  RenderSystem,
  renderSystem,
  RENDER_TYPES,
  RENDER_LAYERS,
  RENDER_QUALITY
};
