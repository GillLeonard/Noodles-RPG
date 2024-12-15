// Render system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager } = require('../utils/events');

/**
 * Render types
 */
const RENDER_TYPES = {
  FORWARD: 'forward',
  DEFERRED: 'deferred'
};

/**
 * Simple render system class
 */
class RenderSystem {
  constructor() {
    this.renderers = new Map();
    this.shaders = new Map();
    this.textures = new Map();
    this.materials = new Map();
    this.meshes = new Map();
    this.cameras = new Map();
    this.renderSettings = {
      type: RENDER_TYPES.FORWARD,
      resolution: { width: 1920, height: 1080 },
      fov: 75,
      enableShadows: true
    };
    logger.info('Render system initialized');
  }

  /**
   * Create renderer
   */
  createRenderer(rendererId, options = {}) {
    const renderer = {
      rendererId,
      type: options.type || RENDER_TYPES.FORWARD,
      resolution: options.resolution || { width: 1920, height: 1080 },
      fov: options.fov || 75,
      enabled: options.enabled !== false,
      createdAt: Date.now()
    };

    this.renderers.set(rendererId, renderer);
    eventManager.emit('render.renderer_created', { rendererId, type: renderer.type });
    logger.info('Renderer created', { rendererId, type: renderer.type });
    return renderer;
  }

  /**
   * Create texture
   */
  createTexture(textureId, options = {}) {
    const texture = {
      textureId,
      width: options.width || 512,
      height: options.height || 512,
      format: options.format || 'RGBA',
      enabled: options.enabled !== false,
      createdAt: Date.now()
    };

    this.textures.set(textureId, texture);
    eventManager.emit('render.texture_created', { textureId });
    logger.info('Texture created', { textureId });
    return texture;
  }

  /**
   * Create material
   */
  createMaterial(materialId, options = {}) {
    const material = {
      materialId,
      name: options.name || `Material ${materialId}`,
      shader: options.shader || 'basic',
      color: options.color || { r: 1.0, g: 1.0, b: 1.0 },
      opacity: options.opacity || 1.0,
      enabled: options.enabled !== false,
      createdAt: Date.now()
    };

    this.materials.set(materialId, material);
    eventManager.emit('render.material_created', { materialId, name: material.name });
    logger.info('Material created', { materialId, name: material.name });
    return material;
  }

  /**
   * Create mesh
   */
  createMesh(meshId, options = {}) {
    const mesh = {
      meshId,
      name: options.name || `Mesh ${meshId}`,
      vertices: options.vertices || [],
      normals: options.normals || [],
      uvs: options.uvs || [],
      indices: options.indices || [],
      material: options.material || 'default',
      enabled: options.enabled !== false,
      createdAt: Date.now()
    };

    this.meshes.set(meshId, mesh);
    eventManager.emit('render.mesh_created', { meshId, name: mesh.name });
    logger.info('Mesh created', { meshId, name: mesh.name });
    return mesh;
  }

  /**
   * Create camera
   */
  createCamera(cameraId, options = {}) {
    const camera = {
      cameraId,
      name: options.name || `Camera ${cameraId}`,
      type: options.type || 'perspective',
      position: options.position || { x: 0, y: 0, z: 0 },
      target: options.target || { x: 0, y: 0, z: -1 },
      fov: options.fov || 75,
      enabled: options.enabled !== false,
      createdAt: Date.now()
    };

    this.cameras.set(cameraId, camera);
    eventManager.emit('render.camera_created', { cameraId, name: camera.name });
    logger.info('Camera created', { cameraId, name: camera.name });
    return camera;
  }

  /**
   * Get renderer statistics
   */
  getStatistics() {
    return {
      totalRenderers: this.renderers.size,
      totalTextures: this.textures.size,
      totalMaterials: this.materials.size,
      totalMeshes: this.meshes.size,
      totalCameras: this.cameras.size
    };
  }

  /**
   * Clear all
   */
  clear() {
    this.renderers.clear();
    this.textures.clear();
    this.materials.clear();
    this.meshes.clear();
    this.cameras.clear();
    logger.info('Render system cleared');
  }
}

/**
 * Create render system instance
 */
const renderSystem = new RenderSystem();

module.exports = {
  RenderSystem,
  renderSystem,
  RENDER_TYPES
};