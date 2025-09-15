// Scene system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Scene types
 */
const SCENE_TYPES = {
  MENU: 'menu',
  GAME: 'game',
  BATTLE: 'battle',
  INVENTORY: 'inventory',
  SHOP: 'shop',
  DUNGEON: 'dungeon',
  CUTSCENE: 'cutscene',
  LOADING: 'loading',
  PAUSE: 'pause',
  SETTINGS: 'settings'
};

/**
 * Scene states
 */
const SCENE_STATES = {
  LOADING: 'loading',
  ACTIVE: 'active',
  PAUSED: 'paused',
  TRANSITIONING: 'transitioning',
  DESTROYED: 'destroyed'
};

/**
 * Transition types
 */
const TRANSITION_TYPES = {
  FADE: 'fade',
  SLIDE: 'slide',
  ZOOM: 'zoom',
  WIPE: 'wipe',
  CUT: 'cut',
  CROSSFADE: 'crossfade'
};

/**
 * Scene system class
 */
class SceneSystem {
  constructor() {
    this.scenes = new Map();
    this.sceneStack = [];
    this.currentScene = null;
    this.sceneConfigs = new Map();
    this.transitions = new Map();
    this.sceneHistory = [];
    this.initializeDefaultConfigs();
  }

  /**
   * Initialize default scene configurations
   */
  initializeDefaultConfigs() {
    // Menu scene configuration
    this.addSceneConfig('menu', {
      name: 'Main Menu',
      description: 'Main menu scene',
      type: SCENE_TYPES.MENU,
      enabled: true,
      persistent: false,
      preload: true,
      background: 'menu_bg.jpg',
      music: 'menu_music.mp3',
      ui: ['main_menu_ui'],
      scripts: ['menu_controller.js']
    });

    // Game scene configuration
    this.addSceneConfig('game', {
      name: 'Game World',
      description: 'Main game world scene',
      type: SCENE_TYPES.GAME,
      enabled: true,
      persistent: true,
      preload: true,
      background: 'game_bg.jpg',
      music: 'game_music.mp3',
      ui: ['game_ui', 'hud'],
      scripts: ['game_controller.js', 'player_controller.js']
    });

    // Battle scene configuration
    this.addSceneConfig('battle', {
      name: 'Battle Scene',
      description: 'Combat battle scene',
      type: SCENE_TYPES.BATTLE,
      enabled: true,
      persistent: false,
      preload: true,
      background: 'battle_bg.jpg',
      music: 'battle_music.mp3',
      ui: ['battle_ui', 'combat_hud'],
      scripts: ['battle_controller.js', 'combat_system.js']
    });

    // Inventory scene configuration
    this.addSceneConfig('inventory', {
      name: 'Inventory',
      description: 'Player inventory scene',
      type: SCENE_TYPES.INVENTORY,
      enabled: true,
      persistent: false,
      preload: false,
      background: 'inventory_bg.jpg',
      music: null,
      ui: ['inventory_ui'],
      scripts: ['inventory_controller.js']
    });

    // Shop scene configuration
    this.addSceneConfig('shop', {
      name: 'Shop',
      description: 'Item shop scene',
      type: SCENE_TYPES.SHOP,
      enabled: true,
      persistent: false,
      preload: false,
      background: 'shop_bg.jpg',
      music: 'shop_music.mp3',
      ui: ['shop_ui'],
      scripts: ['shop_controller.js']
    });

    // Dungeon scene configuration
    this.addSceneConfig('dungeon', {
      name: 'Dungeon',
      description: 'Dungeon exploration scene',
      type: SCENE_TYPES.DUNGEON,
      enabled: true,
      persistent: false,
      preload: true,
      background: 'dungeon_bg.jpg',
      music: 'dungeon_music.mp3',
      ui: ['dungeon_ui', 'hud'],
      scripts: ['dungeon_controller.js']
    });

    // Cutscene configuration
    this.addSceneConfig('cutscene', {
      name: 'Cutscene',
      description: 'Story cutscene',
      type: SCENE_TYPES.CUTSCENE,
      enabled: true,
      persistent: false,
      preload: true,
      background: null,
      music: 'cutscene_music.mp3',
      ui: ['cutscene_ui'],
      scripts: ['cutscene_controller.js']
    });

    // Loading scene configuration
    this.addSceneConfig('loading', {
      name: 'Loading',
      description: 'Loading screen scene',
      type: SCENE_TYPES.LOADING,
      enabled: true,
      persistent: false,
      preload: false,
      background: 'loading_bg.jpg',
      music: null,
      ui: ['loading_ui'],
      scripts: ['loading_controller.js']
    });

    logger.info('Scene system initialized with default configurations');
  }

  /**
   * Add scene configuration
   */
  addSceneConfig(configId, configData) {
    const config = {
      configId,
      name: configData.name,
      description: configData.description,
      type: configData.type,
      enabled: configData.enabled !== false,
      persistent: configData.persistent || false,
      preload: configData.preload || false,
      background: configData.background,
      music: configData.music,
      ui: configData.ui || [],
      scripts: configData.scripts || [],
      createdAt: Date.now()
    };

    this.sceneConfigs.set(configId, config);
    logger.info('Scene configuration added', { configId, name: config.name });
  }

  /**
   * Create scene
   */
  createScene(sceneId, configId, options = {}) {
    const config = this.sceneConfigs.get(configId);
    if (!config) {
      throw new Error('Scene configuration not found');
    }

    if (!config.enabled) {
      throw new Error('Scene configuration is disabled');
    }

    const scene = {
      sceneId,
      configId,
      name: options.name || config.name,
      type: config.type,
      state: SCENE_STATES.LOADING,
      persistent: config.persistent,
      preload: config.preload,
      background: options.background || config.background,
      music: options.music || config.music,
      ui: options.ui || [...config.ui],
      scripts: options.scripts || [...config.scripts],
      objects: [],
      entities: [],
      cameras: [],
      lights: [],
      audio: [],
      metadata: options.metadata || {},
      createdAt: Date.now(),
      lastUpdate: Date.now()
    };

    this.scenes.set(sceneId, scene);

    // Emit scene created event
    eventManager.emit('scene.created', {
      sceneId,
      configId,
      type: config.type,
      name: scene.name
    });

    logger.info('Scene created', {
      sceneId,
      configId,
      type: config.type,
      name: scene.name
    });

    return scene;
  }

  /**
   * Load scene
   */
  async loadScene(sceneId, options = {}) {
    const scene = this.scenes.get(sceneId);
    if (!scene) {
      throw new Error('Scene not found');
    }

    scene.state = SCENE_STATES.LOADING;

    // Emit scene loading event
    eventManager.emit('scene.loading', {
      sceneId,
      type: scene.type,
      name: scene.name
    });

    logger.info('Scene loading started', {
      sceneId,
      type: scene.type,
      name: scene.name
    });

    try {
      // Load scene resources
      await this.loadSceneResources(scene);

      // Initialize scene
      await this.initializeScene(scene);

      // Set scene as active
      scene.state = SCENE_STATES.ACTIVE;
      this.currentScene = scene;

      // Add to scene stack
      this.sceneStack.push(scene);

      // Emit scene loaded event
      eventManager.emit('scene.loaded', {
        sceneId,
        type: scene.type,
        name: scene.name
      });

      logger.info('Scene loaded', {
        sceneId,
        type: scene.type,
        name: scene.name
      });

    } catch (error) {
      scene.state = SCENE_STATES.DESTROYED;
      scene.error = error.message;

      // Emit scene failed event
      eventManager.emit('scene.failed', {
        sceneId,
        type: scene.type,
        name: scene.name,
        error: error.message
      });

      logger.error('Scene loading failed', {
        sceneId,
        type: scene.type,
        name: scene.name,
        error: error.message
      });

      throw error;
    }
  }

  /**
   * Load scene resources
   */
  async loadSceneResources(scene) {
    // Simulate resource loading
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Load background
    if (scene.background) {
      scene.backgroundLoaded = true;
      logger.debug('Background loaded', { sceneId: scene.sceneId, background: scene.background });
    }

    // Load music
    if (scene.music) {
      scene.musicLoaded = true;
      logger.debug('Music loaded', { sceneId: scene.sceneId, music: scene.music });
    }

    // Load UI elements
    for (const uiElement of scene.ui) {
      scene.uiLoaded = scene.uiLoaded || [];
      scene.uiLoaded.push(uiElement);
      logger.debug('UI element loaded', { sceneId: scene.sceneId, ui: uiElement });
    }

    // Load scripts
    for (const script of scene.scripts) {
      scene.scriptsLoaded = scene.scriptsLoaded || [];
      scene.scriptsLoaded.push(script);
      logger.debug('Script loaded', { sceneId: scene.sceneId, script });
    }
  }

  /**
   * Initialize scene
   */
  async initializeScene(scene) {
    // Simulate scene initialization
    await new Promise(resolve => setTimeout(resolve, 500));

    // Initialize scene objects
    scene.objects = this.createSceneObjects(scene);

    // Initialize scene entities
    scene.entities = this.createSceneEntities(scene);

    // Initialize scene cameras
    scene.cameras = this.createSceneCameras(scene);

    // Initialize scene lights
    scene.lights = this.createSceneLights(scene);

    // Initialize scene audio
    scene.audio = this.createSceneAudio(scene);

    logger.debug('Scene initialized', {
      sceneId: scene.sceneId,
      objects: scene.objects.length,
      entities: scene.entities.length,
      cameras: scene.cameras.length,
      lights: scene.lights.length
    });
  }

  /**
   * Create scene objects
   */
  createSceneObjects(scene) {
    // Simulate object creation
    const objects = [];
    
    switch (scene.type) {
      case SCENE_TYPES.GAME:
        objects.push(
          { id: 'player', type: 'character', position: { x: 0, y: 0, z: 0 } },
          { id: 'npc1', type: 'npc', position: { x: 100, y: 0, z: 0 } },
          { id: 'npc2', type: 'npc', position: { x: -100, y: 0, z: 0 } }
        );
        break;
      case SCENE_TYPES.BATTLE:
        objects.push(
          { id: 'player', type: 'character', position: { x: -200, y: 0, z: 0 } },
          { id: 'enemy', type: 'enemy', position: { x: 200, y: 0, z: 0 } }
        );
        break;
      case SCENE_TYPES.DUNGEON:
        objects.push(
          { id: 'player', type: 'character', position: { x: 0, y: 0, z: 0 } },
          { id: 'chest1', type: 'chest', position: { x: 150, y: 0, z: 0 } },
          { id: 'chest2', type: 'chest', position: { x: -150, y: 0, z: 0 } }
        );
        break;
    }

    return objects;
  }

  /**
   * Create scene entities
   */
  createSceneEntities(scene) {
    // Simulate entity creation
    const entities = [];
    
    switch (scene.type) {
      case SCENE_TYPES.GAME:
        entities.push(
          { id: 'world', type: 'environment', active: true },
          { id: 'weather', type: 'weather', active: true },
          { id: 'particles', type: 'particle_system', active: true }
        );
        break;
      case SCENE_TYPES.BATTLE:
        entities.push(
          { id: 'combat', type: 'combat_system', active: true },
          { id: 'effects', type: 'effect_system', active: true }
        );
        break;
    }

    return entities;
  }

  /**
   * Create scene cameras
   */
  createSceneCameras(scene) {
    // Simulate camera creation
    const cameras = [];
    
    switch (scene.type) {
      case SCENE_TYPES.GAME:
        cameras.push({
          id: 'main_camera',
          type: 'perspective',
          position: { x: 0, y: 100, z: 200 },
          target: { x: 0, y: 0, z: 0 },
          fov: 60,
          near: 0.1,
          far: 1000
        });
        break;
      case SCENE_TYPES.BATTLE:
        cameras.push({
          id: 'battle_camera',
          type: 'perspective',
          position: { x: 0, y: 50, z: 100 },
          target: { x: 0, y: 0, z: 0 },
          fov: 45,
          near: 0.1,
          far: 500
        });
        break;
    }

    return cameras;
  }

  /**
   * Create scene lights
   */
  createSceneLights(scene) {
    // Simulate light creation
    const lights = [];
    
    switch (scene.type) {
      case SCENE_TYPES.GAME:
        lights.push(
          { id: 'sun', type: 'directional', color: { r: 1, g: 1, b: 1 }, intensity: 1.0 },
          { id: 'ambient', type: 'ambient', color: { r: 0.3, g: 0.3, b: 0.3 }, intensity: 0.5 }
        );
        break;
      case SCENE_TYPES.BATTLE:
        lights.push(
          { id: 'battle_light', type: 'point', color: { r: 1, g: 1, b: 1 }, intensity: 0.8 },
          { id: 'ambient', type: 'ambient', color: { r: 0.2, g: 0.2, b: 0.2 }, intensity: 0.3 }
        );
        break;
    }

    return lights;
  }

  /**
   * Create scene audio
   */
  createSceneAudio(scene) {
    // Simulate audio creation
    const audio = [];
    
    if (scene.music) {
      audio.push({
        id: 'background_music',
        type: 'music',
        file: scene.music,
        loop: true,
        volume: 0.6
      });
    }

    return audio;
  }

  /**
   * Update scene
   */
  updateScene(sceneId, deltaTime) {
    const scene = this.scenes.get(sceneId);
    if (!scene || scene.state !== SCENE_STATES.ACTIVE) {
      return;
    }

    // Update scene objects
    this.updateSceneObjects(scene, deltaTime);

    // Update scene entities
    this.updateSceneEntities(scene, deltaTime);

    // Update scene cameras
    this.updateSceneCameras(scene, deltaTime);

    // Update scene lights
    this.updateSceneLights(scene, deltaTime);

    // Update scene audio
    this.updateSceneAudio(scene, deltaTime);

    scene.lastUpdate = Date.now();
  }

  /**
   * Update scene objects
   */
  updateSceneObjects(scene, deltaTime) {
    for (const object of scene.objects) {
      // Simulate object update
      logger.debug('Object updated', { sceneId: scene.sceneId, objectId: object.id });
    }
  }

  /**
   * Update scene entities
   */
  updateSceneEntities(scene, deltaTime) {
    for (const entity of scene.entities) {
      if (entity.active) {
        // Simulate entity update
        logger.debug('Entity updated', { sceneId: scene.sceneId, entityId: entity.id });
      }
    }
  }

  /**
   * Update scene cameras
   */
  updateSceneCameras(scene, deltaTime) {
    for (const camera of scene.cameras) {
      // Simulate camera update
      logger.debug('Camera updated', { sceneId: scene.sceneId, cameraId: camera.id });
    }
  }

  /**
   * Update scene lights
   */
  updateSceneLights(scene, deltaTime) {
    for (const light of scene.lights) {
      // Simulate light update
      logger.debug('Light updated', { sceneId: scene.sceneId, lightId: light.id });
    }
  }

  /**
   * Update scene audio
   */
  updateSceneAudio(scene, deltaTime) {
    for (const audio of scene.audio) {
      // Simulate audio update
      logger.debug('Audio updated', { sceneId: scene.sceneId, audioId: audio.id });
    }
  }

  /**
   * Transition to scene
   */
  async transitionToScene(sceneId, transitionType = TRANSITION_TYPES.FADE, duration = 1000) {
    const scene = this.scenes.get(sceneId);
    if (!scene) {
      throw new Error('Scene not found');
    }

    // Create transition
    const transition = {
      transitionId: this.generateTransitionId(),
      fromScene: this.currentScene ? this.currentScene.sceneId : null,
      toScene: sceneId,
      type: transitionType,
      duration,
      startTime: Date.now(),
      progress: 0,
      completed: false
    };

    this.transitions.set(transition.transitionId, transition);

    // Emit transition started event
    eventManager.emit('scene.transition_started', {
      transitionId: transition.transitionId,
      fromScene: transition.fromScene,
      toScene: transition.toScene,
      type: transitionType
    });

    logger.info('Scene transition started', {
      transitionId: transition.transitionId,
      fromScene: transition.fromScene,
      toScene: transition.toScene,
      type: transitionType
    });

    // Start transition
    await this.performTransition(transition);

    return transition;
  }

  /**
   * Perform transition
   */
  async performTransition(transition) {
    const startTime = Date.now();
    const duration = transition.duration;

    while (Date.now() - startTime < duration) {
      const elapsed = Date.now() - startTime;
      transition.progress = elapsed / duration;

      // Update transition based on type
      this.updateTransition(transition);

      // Emit transition progress event
      eventManager.emit('scene.transition_progress', {
        transitionId: transition.transitionId,
        progress: transition.progress
      });

      await new Promise(resolve => setTimeout(resolve, 16)); // 60 FPS
    }

    transition.progress = 1.0;
    transition.completed = true;

    // Load target scene
    await this.loadScene(transition.toScene);

    // Emit transition completed event
    eventManager.emit('scene.transition_completed', {
      transitionId: transition.transitionId,
      fromScene: transition.fromScene,
      toScene: transition.toScene
    });

    logger.info('Scene transition completed', {
      transitionId: transition.transitionId,
      fromScene: transition.fromScene,
      toScene: transition.toScene
    });
  }

  /**
   * Update transition
   */
  updateTransition(transition) {
    switch (transition.type) {
      case TRANSITION_TYPES.FADE:
        this.updateFadeTransition(transition);
        break;
      case TRANSITION_TYPES.SLIDE:
        this.updateSlideTransition(transition);
        break;
      case TRANSITION_TYPES.ZOOM:
        this.updateZoomTransition(transition);
        break;
      case TRANSITION_TYPES.WIPE:
        this.updateWipeTransition(transition);
        break;
      case TRANSITION_TYPES.CROSSFADE:
        this.updateCrossfadeTransition(transition);
        break;
    }
  }

  /**
   * Update fade transition
   */
  updateFadeTransition(transition) {
    // Simulate fade transition
    logger.debug('Fade transition updated', { progress: transition.progress });
  }

  /**
   * Update slide transition
   */
  updateSlideTransition(transition) {
    // Simulate slide transition
    logger.debug('Slide transition updated', { progress: transition.progress });
  }

  /**
   * Update zoom transition
   */
  updateZoomTransition(transition) {
    // Simulate zoom transition
    logger.debug('Zoom transition updated', { progress: transition.progress });
  }

  /**
   * Update wipe transition
   */
  updateWipeTransition(transition) {
    // Simulate wipe transition
    logger.debug('Wipe transition updated', { progress: transition.progress });
  }

  /**
   * Update crossfade transition
   */
  updateCrossfadeTransition(transition) {
    // Simulate crossfade transition
    logger.debug('Crossfade transition updated', { progress: transition.progress });
  }

  /**
   * Pause scene
   */
  pauseScene(sceneId) {
    const scene = this.scenes.get(sceneId);
    if (scene && scene.state === SCENE_STATES.ACTIVE) {
      scene.state = SCENE_STATES.PAUSED;
      
      // Emit scene paused event
      eventManager.emit('scene.paused', {
        sceneId,
        type: scene.type,
        name: scene.name
      });

      logger.info('Scene paused', { sceneId, type: scene.type });
    }
  }

  /**
   * Resume scene
   */
  resumeScene(sceneId) {
    const scene = this.scenes.get(sceneId);
    if (scene && scene.state === SCENE_STATES.PAUSED) {
      scene.state = SCENE_STATES.ACTIVE;
      
      // Emit scene resumed event
      eventManager.emit('scene.resumed', {
        sceneId,
        type: scene.type,
        name: scene.name
      });

      logger.info('Scene resumed', { sceneId, type: scene.type });
    }
  }

  /**
   * Destroy scene
   */
  destroyScene(sceneId) {
    const scene = this.scenes.get(sceneId);
    if (scene) {
      scene.state = SCENE_STATES.DESTROYED;
      
      // Remove from scene stack
      const index = this.sceneStack.findIndex(s => s.sceneId === sceneId);
      if (index !== -1) {
        this.sceneStack.splice(index, 1);
      }

      // Set current scene to previous scene
      if (this.currentScene && this.currentScene.sceneId === sceneId) {
        this.currentScene = this.sceneStack.length > 0 ? this.sceneStack[this.sceneStack.length - 1] : null;
      }

      // Emit scene destroyed event
      eventManager.emit('scene.destroyed', {
        sceneId,
        type: scene.type,
        name: scene.name
      });

      logger.info('Scene destroyed', { sceneId, type: scene.type });
    }
  }

  /**
   * Get scene
   */
  getScene(sceneId) {
    return this.scenes.get(sceneId);
  }

  /**
   * Get all scenes
   */
  getAllScenes() {
    return Array.from(this.scenes.values());
  }

  /**
   * Get scenes by type
   */
  getScenesByType(type) {
    return Array.from(this.scenes.values())
      .filter(scene => scene.type === type);
  }

  /**
   * Get current scene
   */
  getCurrentScene() {
    return this.currentScene;
  }

  /**
   * Get scene stack
   */
  getSceneStack() {
    return [...this.sceneStack];
  }

  /**
   * Get scene statistics
   */
  getSceneStatistics() {
    const scenes = this.getAllScenes();
    const configs = Array.from(this.sceneConfigs.values());
    
    const stats = {
      totalScenes: scenes.length,
      activeScenes: scenes.filter(s => s.state === SCENE_STATES.ACTIVE).length,
      pausedScenes: scenes.filter(s => s.state === SCENE_STATES.PAUSED).length,
      loadingScenes: scenes.filter(s => s.state === SCENE_STATES.LOADING).length,
      destroyedScenes: scenes.filter(s => s.state === SCENE_STATES.DESTROYED).length,
      totalConfigs: configs.length,
      enabledConfigs: configs.filter(c => c.enabled).length,
      byType: {},
      byState: {},
      currentScene: this.currentScene ? this.currentScene.sceneId : null,
      sceneStackDepth: this.sceneStack.length
    };

    // Group by type
    for (const scene of scenes) {
      const type = scene.type;
      if (!stats.byType[type]) {
        stats.byType[type] = 0;
      }
      stats.byType[type]++;
    }

    // Group by state
    for (const scene of scenes) {
      const state = scene.state;
      if (!stats.byState[state]) {
        stats.byState[state] = 0;
      }
      stats.byState[state]++;
    }

    return stats;
  }

  /**
   * Generate transition ID
   */
  generateTransitionId() {
    return `transition_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Remove scene
   */
  removeScene(sceneId) {
    const scene = this.scenes.get(sceneId);
    if (scene) {
      this.scenes.delete(sceneId);
      
      // Emit scene removed event
      eventManager.emit('scene.removed', {
        sceneId,
        type: scene.type,
        name: scene.name
      });

      logger.info('Scene removed', { sceneId, type: scene.type });
    }
  }

  /**
   * Clear scene stack
   */
  clearSceneStack() {
    this.sceneStack = [];
    this.currentScene = null;
    logger.info('Scene stack cleared');
  }

  /**
   * Update all scenes
   */
  updateAllScenes(deltaTime) {
    for (const scene of this.scenes.values()) {
      this.updateScene(scene.sceneId, deltaTime);
    }
  }
}

/**
 * Create scene system instance
 */
const sceneSystem = new SceneSystem();

module.exports = {
  SceneSystem,
  sceneSystem,
  SCENE_TYPES,
  SCENE_STATES,
  TRANSITION_TYPES
};
