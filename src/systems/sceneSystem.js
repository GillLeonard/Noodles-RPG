// Scene system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager } = require('../utils/events');

/**
 * Scene types
 */
const SCENE_TYPES = {
  MENU: 'menu',
  GAME: 'game',
  LOADING: 'loading',
  CUTSCENE: 'cutscene',
  INVENTORY: 'inventory',
  BATTLE: 'battle',
  SHOP: 'shop',
  DIALOGUE: 'dialogue'
};

/**
 * Scene states
 */
const SCENE_STATES = {
  LOADING: 'loading',
  LOADED: 'loaded',
  ACTIVE: 'active',
  PAUSED: 'paused',
  TRANSITIONING: 'transitioning',
  UNLOADING: 'unloading',
  UNLOADED: 'unloaded'
};

/**
 * Transition types
 */
const TRANSITION_TYPES = {
  NONE: 'none',
  FADE: 'fade',
  SLIDE: 'slide',
  SCALE: 'scale',
  ROTATE: 'rotate',
  WIPE: 'wipe',
  DISSOLVE: 'dissolve'
};

/**
 * Scene system class
 */
class SceneSystem {
  constructor() {
    this.scenes = new Map();
    this.sceneStack = [];
    this.currentScene = null;
    this.previousScene = null;
    this.transitionQueue = [];
    this.sceneSettings = {
      defaultTransition: TRANSITION_TYPES.FADE,
      defaultTransitionDuration: 1000,
      enableHistory: true,
      maxHistorySize: 10,
      preloadScenes: true,
      unloadTimeout: 5000
    };
    this.sceneHistory = [];
    this.isTransitioning = false;
    this.initializeDefaultScenes();
    logger.info('Scene system initialized');
  }

  /**
   * Initialize default scenes
   */
  initializeDefaultScenes() {
    // Main menu scene
    this.createScene('main_menu', {
      name: 'Main Menu',
      type: SCENE_TYPES.MENU,
      preload: true,
      persistent: false,
      data: {
        backgroundMusic: 'menu_music',
        ui: 'main_menu_ui'
      }
    });

    // Game scene
    this.createScene('game', {
      name: 'Game World',
      type: SCENE_TYPES.GAME,
      preload: false,
      persistent: true,
      data: {
        world: 'overworld',
        player: null,
        camera: 'main_camera'
      }
    });

    // Loading scene
    this.createScene('loading', {
      name: 'Loading Screen',
      type: SCENE_TYPES.LOADING,
      preload: true,
      persistent: false,
      data: {
        loadingBar: true,
        tips: true
      }
    });

    // Inventory scene
    this.createScene('inventory', {
      name: 'Inventory',
      type: SCENE_TYPES.INVENTORY,
      preload: true,
      persistent: false,
      overlay: true,
      data: {
        ui: 'inventory_ui',
        sortOptions: true
      }
    });

    // Battle scene
    this.createScene('battle', {
      name: 'Battle Arena',
      type: SCENE_TYPES.BATTLE,
      preload: false,
      persistent: false,
      data: {
        arena: null,
        participants: [],
        battleUI: 'battle_ui'
      }
    });

    logger.info('Default scenes initialized');
  }

  /**
   * Create scene
   */
  createScene(sceneId, options = {}) {
    const scene = {
      sceneId,
      name: options.name || `Scene ${sceneId}`,
      type: options.type || SCENE_TYPES.GAME,
      state: SCENE_STATES.UNLOADED,
      preload: options.preload || false,
      persistent: options.persistent || false,
      overlay: options.overlay || false,
      data: options.data || {},
      resources: options.resources || [],
      dependencies: options.dependencies || [],
      loadProgress: 0,
      loadStartTime: 0,
      loadDuration: 0,
      unloadTimer: null,
      enabled: options.enabled !== false,
      metadata: options.metadata || {},
      createdAt: Date.now(),
      lastUpdate: Date.now()
    };

    this.scenes.set(sceneId, scene);

    // Preload if enabled
    if (scene.preload && this.sceneSettings.preloadScenes) {
      this.loadScene(sceneId);
    }

    eventManager.emit('scene.scene_created', { 
      sceneId, 
      name: scene.name, 
      type: scene.type 
    });

    logger.info('Scene created', { 
      sceneId, 
      name: scene.name, 
      type: scene.type 
    });

    return scene;
  }

  /**
   * Load scene
   */
  async loadScene(sceneId) {
    const scene = this.scenes.get(sceneId);
    if (!scene) {
      throw new Error('Scene not found');
    }

    if (scene.state === SCENE_STATES.LOADED || scene.state === SCENE_STATES.LOADING) {
      return scene;
    }

    scene.state = SCENE_STATES.LOADING;
    scene.loadStartTime = Date.now();
    scene.loadProgress = 0;

    eventManager.emit('scene.scene_loading_started', { 
      sceneId, 
      name: scene.name 
    });

    logger.info('Scene loading started', { sceneId, name: scene.name });

    try {
      // Load dependencies first
      for (const depId of scene.dependencies) {
        await this.loadScene(depId);
      }

      // Simulate loading progress
      const loadSteps = scene.resources.length || 1;
      for (let i = 0; i < loadSteps; i++) {
        scene.loadProgress = (i + 1) / loadSteps;
        
        eventManager.emit('scene.scene_loading_progress', { 
          sceneId, 
          name: scene.name, 
          progress: scene.loadProgress 
        });

        // Simulate async loading
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      scene.state = SCENE_STATES.LOADED;
      scene.loadDuration = Date.now() - scene.loadStartTime;
      scene.lastUpdate = Date.now();

      // Clear unload timer if exists
      if (scene.unloadTimer) {
        clearTimeout(scene.unloadTimer);
        scene.unloadTimer = null;
      }

      eventManager.emit('scene.scene_loaded', { 
        sceneId, 
        name: scene.name, 
        duration: scene.loadDuration 
      });

      logger.info('Scene loaded', { 
        sceneId, 
        name: scene.name, 
        duration: scene.loadDuration 
      });

    } catch (error) {
      scene.state = SCENE_STATES.UNLOADED;
      
      eventManager.emit('scene.scene_load_failed', { 
        sceneId, 
        name: scene.name, 
        error: error.message 
      });

      logger.error('Scene load failed', { 
        sceneId, 
        name: scene.name, 
        error: error.message 
      });

      throw error;
    }

    return scene;
  }

  /**
   * Unload scene
   */
  async unloadScene(sceneId, force = false) {
    const scene = this.scenes.get(sceneId);
    if (!scene) {
      throw new Error('Scene not found');
    }

    if (scene.persistent && !force) {
      logger.warn('Cannot unload persistent scene', { sceneId, name: scene.name });
      return;
    }

    if (scene.state === SCENE_STATES.UNLOADED || scene.state === SCENE_STATES.UNLOADING) {
      return;
    }

    scene.state = SCENE_STATES.UNLOADING;

    eventManager.emit('scene.scene_unloading_started', { 
      sceneId, 
      name: scene.name 
    });

    logger.info('Scene unloading started', { sceneId, name: scene.name });

    try {
      // Simulate unloading
      await new Promise(resolve => setTimeout(resolve, 100));

      scene.state = SCENE_STATES.UNLOADED;
      scene.loadProgress = 0;
      scene.lastUpdate = Date.now();

      // Clear unload timer
      if (scene.unloadTimer) {
        clearTimeout(scene.unloadTimer);
        scene.unloadTimer = null;
      }

      eventManager.emit('scene.scene_unloaded', { 
        sceneId, 
        name: scene.name 
      });

      logger.info('Scene unloaded', { sceneId, name: scene.name });

    } catch (error) {
      scene.state = SCENE_STATES.LOADED;
      
      eventManager.emit('scene.scene_unload_failed', { 
        sceneId, 
        name: scene.name, 
        error: error.message 
      });

      logger.error('Scene unload failed', { 
        sceneId, 
        name: scene.name, 
        error: error.message 
      });

      throw error;
    }
  }

  /**
   * Activate scene
   */
  async activateScene(sceneId, options = {}) {
    const scene = this.scenes.get(sceneId);
    if (!scene) {
      throw new Error('Scene not found');
    }

    if (!scene.enabled) {
      throw new Error('Scene is disabled');
    }

    // Load scene if not loaded
    if (scene.state === SCENE_STATES.UNLOADED) {
      await this.loadScene(sceneId);
    }

    // Handle current scene
    if (this.currentScene && this.currentScene !== sceneId) {
      const currentSceneObj = this.scenes.get(this.currentScene);
      if (currentSceneObj) {
        // Pause or deactivate current scene
        if (scene.overlay) {
          currentSceneObj.state = SCENE_STATES.PAUSED;
          this.sceneStack.push(this.currentScene);
        } else {
          currentSceneObj.state = SCENE_STATES.LOADED;
          
          // Schedule unload for non-persistent scenes
          if (!currentSceneObj.persistent) {
            this.scheduleUnload(this.currentScene);
          }
        }
      }
    }

    // Update scene state
    scene.state = SCENE_STATES.ACTIVE;
    scene.lastUpdate = Date.now();

    // Update current scene
    this.previousScene = this.currentScene;
    this.currentScene = sceneId;

    // Add to history
    if (this.sceneSettings.enableHistory) {
      this.addToHistory(sceneId);
    }

    eventManager.emit('scene.scene_activated', { 
      sceneId, 
      name: scene.name, 
      previousScene: this.previousScene 
    });

    logger.info('Scene activated', { 
      sceneId, 
      name: scene.name, 
      previousScene: this.previousScene 
    });

    return scene;
  }

  /**
   * Deactivate scene
   */
  deactivateScene(sceneId) {
    const scene = this.scenes.get(sceneId);
    if (!scene) {
      throw new Error('Scene not found');
    }

    if (scene.state !== SCENE_STATES.ACTIVE) {
      return;
    }

    scene.state = SCENE_STATES.LOADED;
    scene.lastUpdate = Date.now();

    // If this was current scene, update current scene
    if (this.currentScene === sceneId) {
      // Restore from stack if overlay
      if (this.sceneStack.length > 0) {
        const previousSceneId = this.sceneStack.pop();
        const previousSceneObj = this.scenes.get(previousSceneId);
        if (previousSceneObj) {
          previousSceneObj.state = SCENE_STATES.ACTIVE;
          this.currentScene = previousSceneId;
        }
      } else {
        this.currentScene = null;
      }
    }

    eventManager.emit('scene.scene_deactivated', { 
      sceneId, 
      name: scene.name 
    });

    logger.info('Scene deactivated', { sceneId, name: scene.name });
  }

  /**
   * Transition to scene
   */
  async transitionToScene(sceneId, options = {}) {
    if (this.isTransitioning) {
      this.transitionQueue.push({ sceneId, options });
      return;
    }

    this.isTransitioning = true;

    const transitionType = options.transitionType || this.sceneSettings.defaultTransition;
    const duration = options.duration || this.sceneSettings.defaultTransitionDuration;

    eventManager.emit('scene.transition_started', { 
      sceneId, 
      transitionType, 
      duration 
    });

    logger.info('Scene transition started', { 
      sceneId, 
      transitionType, 
      duration 
    });

    try {
      // Start transition
      await this.executeTransition(transitionType, duration / 2, 'out');

      // Activate new scene
      await this.activateScene(sceneId, options);

      // Complete transition
      await this.executeTransition(transitionType, duration / 2, 'in');

      eventManager.emit('scene.transition_completed', { 
        sceneId, 
        transitionType, 
        duration 
      });

      logger.info('Scene transition completed', { 
        sceneId, 
        transitionType, 
        duration 
      });

    } catch (error) {
      eventManager.emit('scene.transition_failed', { 
        sceneId, 
        transitionType, 
        error: error.message 
      });

      logger.error('Scene transition failed', { 
        sceneId, 
        transitionType, 
        error: error.message 
      });

      throw error;
    } finally {
      this.isTransitioning = false;

      // Process queued transitions
      if (this.transitionQueue.length > 0) {
        const nextTransition = this.transitionQueue.shift();
        setTimeout(() => {
          this.transitionToScene(nextTransition.sceneId, nextTransition.options);
        }, 100);
      }
    }
  }

  /**
   * Execute transition effect
   */
  async executeTransition(type, duration, phase) {
    switch (type) {
      case TRANSITION_TYPES.FADE:
        await this.fadeTransition(duration, phase);
        break;
      case TRANSITION_TYPES.SLIDE:
        await this.slideTransition(duration, phase);
        break;
      case TRANSITION_TYPES.SCALE:
        await this.scaleTransition(duration, phase);
        break;
      case TRANSITION_TYPES.ROTATE:
        await this.rotateTransition(duration, phase);
        break;
      case TRANSITION_TYPES.WIPE:
        await this.wipeTransition(duration, phase);
        break;
      case TRANSITION_TYPES.DISSOLVE:
        await this.dissolveTransition(duration, phase);
        break;
      default:
        await new Promise(resolve => setTimeout(resolve, duration));
        break;
    }
  }

  /**
   * Fade transition
   */
  async fadeTransition(duration, phase) {
    const steps = 20;
    const stepDuration = duration / steps;

    for (let i = 0; i < steps; i++) {
      const progress = i / (steps - 1);
      const alpha = phase === 'out' ? 1 - progress : progress;
      
      eventManager.emit('scene.transition_update', { 
        type: TRANSITION_TYPES.FADE, 
        phase, 
        progress, 
        alpha 
      });

      await new Promise(resolve => setTimeout(resolve, stepDuration));
    }
  }

  /**
   * Slide transition
   */
  async slideTransition(duration, phase) {
    const steps = 20;
    const stepDuration = duration / steps;

    for (let i = 0; i < steps; i++) {
      const progress = i / (steps - 1);
      const offset = phase === 'out' ? progress : 1 - progress;
      
      eventManager.emit('scene.transition_update', { 
        type: TRANSITION_TYPES.SLIDE, 
        phase, 
        progress, 
        offset 
      });

      await new Promise(resolve => setTimeout(resolve, stepDuration));
    }
  }

  /**
   * Scale transition
   */
  async scaleTransition(duration, phase) {
    const steps = 20;
    const stepDuration = duration / steps;

    for (let i = 0; i < steps; i++) {
      const progress = i / (steps - 1);
      const scale = phase === 'out' ? 1 - progress : progress;
      
      eventManager.emit('scene.transition_update', { 
        type: TRANSITION_TYPES.SCALE, 
        phase, 
        progress, 
        scale 
      });

      await new Promise(resolve => setTimeout(resolve, stepDuration));
    }
  }

  /**
   * Rotate transition
   */
  async rotateTransition(duration, phase) {
    const steps = 20;
    const stepDuration = duration / steps;

    for (let i = 0; i < steps; i++) {
      const progress = i / (steps - 1);
      const rotation = phase === 'out' ? progress * 360 : (1 - progress) * 360;
      
      eventManager.emit('scene.transition_update', { 
        type: TRANSITION_TYPES.ROTATE, 
        phase, 
        progress, 
        rotation 
      });

      await new Promise(resolve => setTimeout(resolve, stepDuration));
    }
  }

  /**
   * Wipe transition
   */
  async wipeTransition(duration, phase) {
    const steps = 20;
    const stepDuration = duration / steps;

    for (let i = 0; i < steps; i++) {
      const progress = i / (steps - 1);
      const wipePosition = phase === 'out' ? progress : 1 - progress;
      
      eventManager.emit('scene.transition_update', { 
        type: TRANSITION_TYPES.WIPE, 
        phase, 
        progress, 
        wipePosition 
      });

      await new Promise(resolve => setTimeout(resolve, stepDuration));
    }
  }

  /**
   * Dissolve transition
   */
  async dissolveTransition(duration, phase) {
    const steps = 20;
    const stepDuration = duration / steps;

    for (let i = 0; i < steps; i++) {
      const progress = i / (steps - 1);
      const dissolve = phase === 'out' ? 1 - progress : progress;
      
      eventManager.emit('scene.transition_update', { 
        type: TRANSITION_TYPES.DISSOLVE, 
        phase, 
        progress, 
        dissolve 
      });

      await new Promise(resolve => setTimeout(resolve, stepDuration));
    }
  }

  /**
   * Schedule scene unload
   */
  scheduleUnload(sceneId) {
    const scene = this.scenes.get(sceneId);
    if (!scene || scene.persistent) {
      return;
    }

    // Clear existing timer
    if (scene.unloadTimer) {
      clearTimeout(scene.unloadTimer);
    }

    scene.unloadTimer = setTimeout(() => {
      this.unloadScene(sceneId);
    }, this.sceneSettings.unloadTimeout);
  }

  /**
   * Add to scene history
   */
  addToHistory(sceneId) {
    this.sceneHistory.push({
      sceneId,
      timestamp: Date.now()
    });

    // Keep only recent history
    if (this.sceneHistory.length > this.sceneSettings.maxHistorySize) {
      this.sceneHistory = this.sceneHistory.slice(-this.sceneSettings.maxHistorySize);
    }
  }

  /**
   * Go back to previous scene
   */
  goBack() {
    if (this.sceneHistory.length < 2) {
      logger.warn('No previous scene in history');
      return;
    }

    // Get previous scene (skip current)
    const previousEntry = this.sceneHistory[this.sceneHistory.length - 2];
    this.transitionToScene(previousEntry.sceneId);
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
   * Get scenes by state
   */
  getScenesByState(state) {
    return Array.from(this.scenes.values())
      .filter(scene => scene.state === state);
  }

  /**
   * Get scene statistics
   */
  getSceneStatistics() {
    const scenes = this.getAllScenes();
    
    const stats = {
      totalScenes: scenes.length,
      loadedScenes: scenes.filter(s => s.state === SCENE_STATES.LOADED).length,
      activeScenes: scenes.filter(s => s.state === SCENE_STATES.ACTIVE).length,
      unloadedScenes: scenes.filter(s => s.state === SCENE_STATES.UNLOADED).length,
      persistentScenes: scenes.filter(s => s.persistent).length,
      preloadedScenes: scenes.filter(s => s.preload).length,
      overlayScenes: scenes.filter(s => s.overlay).length,
      currentScene: this.currentScene,
      previousScene: this.previousScene,
      isTransitioning: this.isTransitioning,
      sceneStackSize: this.sceneStack.length,
      historySize: this.sceneHistory.length,
      queuedTransitions: this.transitionQueue.length,
      byType: {},
      byState: {}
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
   * Clear scene history
   */
  clearHistory() {
    this.sceneHistory = [];
    eventManager.emit('scene.history_cleared');
    logger.info('Scene history cleared');
  }

  /**
   * Remove scene
   */
  async removeScene(sceneId) {
    const scene = this.scenes.get(sceneId);
    if (!scene) {
      return;
    }

    // Deactivate if active
    if (scene.state === SCENE_STATES.ACTIVE) {
      this.deactivateScene(sceneId);
    }

    // Unload if loaded
    if (scene.state !== SCENE_STATES.UNLOADED) {
      await this.unloadScene(sceneId, true);
    }

    // Clear from current/previous
    if (this.currentScene === sceneId) {
      this.currentScene = null;
    }
    if (this.previousScene === sceneId) {
      this.previousScene = null;
    }

    // Remove from stack
    const stackIndex = this.sceneStack.indexOf(sceneId);
    if (stackIndex !== -1) {
      this.sceneStack.splice(stackIndex, 1);
    }

    // Clear timers
    if (scene.unloadTimer) {
      clearTimeout(scene.unloadTimer);
    }

    this.scenes.delete(sceneId);

    eventManager.emit('scene.scene_removed', { sceneId, name: scene.name });
    logger.info('Scene removed', { sceneId, name: scene.name });
  }

  /**
   * Clear all scenes
   */
  async clearAllScenes() {
    for (const sceneId of this.scenes.keys()) {
      await this.removeScene(sceneId);
    }

    this.sceneStack = [];
    this.transitionQueue = [];
    this.sceneHistory = [];
    this.currentScene = null;
    this.previousScene = null;
    this.isTransitioning = false;

    eventManager.emit('scene.all_scenes_cleared');
    logger.info('All scenes cleared');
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