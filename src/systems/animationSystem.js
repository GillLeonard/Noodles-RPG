// Animation system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Animation types
 */
const ANIMATION_TYPES = {
  SPRITE: 'sprite',
  BONE: 'bone',
  PROPERTY: 'property',
  CAMERA: 'camera',
  UI: 'ui',
  PARTICLE: 'particle',
  SOUND: 'sound',
  LIGHT: 'light'
};

/**
 * Animation states
 */
const ANIMATION_STATES = {
  STOPPED: 'stopped',
  PLAYING: 'playing',
  PAUSED: 'paused',
  FINISHED: 'finished'
};

/**
 * Animation directions
 */
const ANIMATION_DIRECTIONS = {
  FORWARD: 'forward',
  BACKWARD: 'backward',
  PING_PONG: 'ping_pong'
};

/**
 * Easing functions
 */
const EASING_FUNCTIONS = {
  LINEAR: 'linear',
  EASE_IN: 'ease_in',
  EASE_OUT: 'ease_out',
  EASE_IN_OUT: 'ease_in_out',
  EASE_IN_QUAD: 'ease_in_quad',
  EASE_OUT_QUAD: 'ease_out_quad',
  EASE_IN_OUT_QUAD: 'ease_in_out_quad',
  EASE_IN_CUBIC: 'ease_in_cubic',
  EASE_OUT_CUBIC: 'ease_out_cubic',
  EASE_IN_OUT_CUBIC: 'ease_in_out_cubic',
  EASE_IN_SINE: 'ease_in_sine',
  EASE_OUT_SINE: 'ease_out_sine',
  EASE_IN_OUT_SINE: 'ease_in_out_sine',
  EASE_IN_EXPO: 'ease_in_expo',
  EASE_OUT_EXPO: 'ease_out_expo',
  EASE_IN_OUT_EXPO: 'ease_in_out_expo',
  EASE_IN_CIRC: 'ease_in_circ',
  EASE_OUT_CIRC: 'ease_out_circ',
  EASE_IN_OUT_CIRC: 'ease_in_out_circ',
  EASE_IN_BACK: 'ease_in_back',
  EASE_OUT_BACK: 'ease_out_back',
  EASE_IN_OUT_BACK: 'ease_in_out_back',
  EASE_IN_ELASTIC: 'ease_in_elastic',
  EASE_OUT_ELASTIC: 'ease_out_elastic',
  EASE_IN_OUT_ELASTIC: 'ease_in_out_elastic',
  EASE_IN_BOUNCE: 'ease_in_bounce',
  EASE_OUT_BOUNCE: 'ease_out_bounce',
  EASE_IN_OUT_BOUNCE: 'ease_in_out_bounce'
};

/**
 * Animation system class
 */
class AnimationSystem {
  constructor() {
    this.animations = new Map();
    this.animationClips = new Map();
    this.animationConfigs = new Map();
    this.animationTracks = new Map();
    this.animationHistory = [];
    this.initializeDefaultConfigs();
  }

  /**
   * Initialize default animation configurations
   */
  initializeDefaultConfigs() {
    // Sprite animation configuration
    this.addAnimationConfig('sprite', {
      name: 'Sprite Animation',
      description: 'Configuration for sprite animations',
      type: ANIMATION_TYPES.SPRITE,
      enabled: true,
      defaultDuration: 1.0,
      defaultLoop: true,
      defaultDirection: ANIMATION_DIRECTIONS.FORWARD,
      defaultEasing: EASING_FUNCTIONS.LINEAR,
      frameRate: 30,
      interpolation: 'linear'
    });

    // Bone animation configuration
    this.addAnimationConfig('bone', {
      name: 'Bone Animation',
      description: 'Configuration for bone animations',
      type: ANIMATION_TYPES.BONE,
      enabled: true,
      defaultDuration: 2.0,
      defaultLoop: false,
      defaultDirection: ANIMATION_DIRECTIONS.FORWARD,
      defaultEasing: EASING_FUNCTIONS.EASE_IN_OUT,
      frameRate: 60,
      interpolation: 'cubic'
    });

    // Property animation configuration
    this.addAnimationConfig('property', {
      name: 'Property Animation',
      description: 'Configuration for property animations',
      type: ANIMATION_TYPES.PROPERTY,
      enabled: true,
      defaultDuration: 0.5,
      defaultLoop: false,
      defaultDirection: ANIMATION_DIRECTIONS.FORWARD,
      defaultEasing: EASING_FUNCTIONS.EASE_OUT,
      frameRate: 60,
      interpolation: 'cubic'
    });

    // Camera animation configuration
    this.addAnimationConfig('camera', {
      name: 'Camera Animation',
      description: 'Configuration for camera animations',
      type: ANIMATION_TYPES.CAMERA,
      enabled: true,
      defaultDuration: 3.0,
      defaultLoop: false,
      defaultDirection: ANIMATION_DIRECTIONS.FORWARD,
      defaultEasing: EASING_FUNCTIONS.EASE_IN_OUT,
      frameRate: 60,
      interpolation: 'cubic'
    });

    // UI animation configuration
    this.addAnimationConfig('ui', {
      name: 'UI Animation',
      description: 'Configuration for UI animations',
      type: ANIMATION_TYPES.UI,
      enabled: true,
      defaultDuration: 0.3,
      defaultLoop: false,
      defaultDirection: ANIMATION_DIRECTIONS.FORWARD,
      defaultEasing: EASING_FUNCTIONS.EASE_OUT,
      frameRate: 60,
      interpolation: 'cubic'
    });

    // Particle animation configuration
    this.addAnimationConfig('particle', {
      name: 'Particle Animation',
      description: 'Configuration for particle animations',
      type: ANIMATION_TYPES.PARTICLE,
      enabled: true,
      defaultDuration: 1.0,
      defaultLoop: true,
      defaultDirection: ANIMATION_DIRECTIONS.FORWARD,
      defaultEasing: EASING_FUNCTIONS.LINEAR,
      frameRate: 30,
      interpolation: 'linear'
    });

    // Sound animation configuration
    this.addAnimationConfig('sound', {
      name: 'Sound Animation',
      description: 'Configuration for sound animations',
      type: ANIMATION_TYPES.SOUND,
      enabled: true,
      defaultDuration: 1.0,
      defaultLoop: false,
      defaultDirection: ANIMATION_DIRECTIONS.FORWARD,
      defaultEasing: EASING_FUNCTIONS.LINEAR,
      frameRate: 60,
      interpolation: 'linear'
    });

    // Light animation configuration
    this.addAnimationConfig('light', {
      name: 'Light Animation',
      description: 'Configuration for light animations',
      type: ANIMATION_TYPES.LIGHT,
      enabled: true,
      defaultDuration: 2.0,
      defaultLoop: true,
      defaultDirection: ANIMATION_DIRECTIONS.FORWARD,
      defaultEasing: EASING_FUNCTIONS.EASE_IN_OUT,
      frameRate: 60,
      interpolation: 'cubic'
    });

    logger.info('Animation system initialized with default configurations');
  }

  /**
   * Add animation configuration
   */
  addAnimationConfig(configId, configData) {
    const config = {
      configId,
      name: configData.name,
      description: configData.description,
      type: configData.type,
      enabled: configData.enabled !== false,
      defaultDuration: configData.defaultDuration || 1.0,
      defaultLoop: configData.defaultLoop || false,
      defaultDirection: configData.defaultDirection || ANIMATION_DIRECTIONS.FORWARD,
      defaultEasing: configData.defaultEasing || EASING_FUNCTIONS.LINEAR,
      frameRate: configData.frameRate || 30,
      interpolation: configData.interpolation || 'linear',
      createdAt: Date.now()
    };

    this.animationConfigs.set(configId, config);
    logger.info('Animation configuration added', { configId, name: config.name });
  }

  /**
   * Create animation clip
   */
  createAnimationClip(clipId, configId, options = {}) {
    const config = this.animationConfigs.get(configId);
    if (!config) {
      throw new Error('Animation configuration not found');
    }

    if (!config.enabled) {
      throw new Error('Animation configuration is disabled');
    }

    const clip = {
      clipId,
      configId,
      type: config.type,
      name: options.name || `Animation Clip ${clipId}`,
      duration: options.duration || config.defaultDuration,
      loop: options.loop || config.defaultLoop,
      direction: options.direction || config.defaultDirection,
      easing: options.easing || config.defaultEasing,
      frameRate: options.frameRate || config.frameRate,
      interpolation: options.interpolation || config.interpolation,
      tracks: options.tracks || [],
      events: options.events || [],
      metadata: options.metadata || {},
      createdAt: Date.now()
    };

    this.animationClips.set(clipId, clip);

    // Emit animation clip created event
    eventManager.emit('animation.clip_created', {
      clipId,
      configId,
      type: config.type,
      name: clip.name
    });

    logger.info('Animation clip created', {
      clipId,
      configId,
      type: config.type,
      name: clip.name
    });

    return clip;
  }

  /**
   * Create animation
   */
  createAnimation(animationId, clipId, options = {}) {
    const clip = this.animationClips.get(clipId);
    if (!clip) {
      throw new Error('Animation clip not found');
    }

    const animation = {
      animationId,
      clipId,
      type: clip.type,
      state: ANIMATION_STATES.STOPPED,
      currentTime: 0,
      speed: options.speed || 1.0,
      weight: options.weight || 1.0,
      blendMode: options.blendMode || 'replace',
      target: options.target || null,
      properties: options.properties || {},
      events: options.events || [],
      metadata: options.metadata || {},
      createdAt: Date.now(),
      lastUpdate: Date.now()
    };

    this.animations.set(animationId, animation);

    // Emit animation created event
    eventManager.emit('animation.created', {
      animationId,
      clipId,
      type: clip.type
    });

    logger.info('Animation created', {
      animationId,
      clipId,
      type: clip.type
    });

    return animation;
  }

  /**
   * Play animation
   */
  playAnimation(animationId) {
    const animation = this.animations.get(animationId);
    if (!animation) {
      throw new Error('Animation not found');
    }

    animation.state = ANIMATION_STATES.PLAYING;
    animation.currentTime = 0;

    // Emit animation playing event
    eventManager.emit('animation.playing', {
      animationId,
      clipId: animation.clipId
    });

    logger.info('Animation playing', { animationId, clipId: animation.clipId });
  }

  /**
   * Pause animation
   */
  pauseAnimation(animationId) {
    const animation = this.animations.get(animationId);
    if (!animation) {
      throw new Error('Animation not found');
    }

    if (animation.state === ANIMATION_STATES.PLAYING) {
      animation.state = ANIMATION_STATES.PAUSED;

      // Emit animation paused event
      eventManager.emit('animation.paused', {
        animationId,
        clipId: animation.clipId
      });

      logger.info('Animation paused', { animationId, clipId: animation.clipId });
    }
  }

  /**
   * Resume animation
   */
  resumeAnimation(animationId) {
    const animation = this.animations.get(animationId);
    if (!animation) {
      throw new Error('Animation not found');
    }

    if (animation.state === ANIMATION_STATES.PAUSED) {
      animation.state = ANIMATION_STATES.PLAYING;

      // Emit animation resumed event
      eventManager.emit('animation.resumed', {
        animationId,
        clipId: animation.clipId
      });

      logger.info('Animation resumed', { animationId, clipId: animation.clipId });
    }
  }

  /**
   * Stop animation
   */
  stopAnimation(animationId) {
    const animation = this.animations.get(animationId);
    if (!animation) {
      throw new Error('Animation not found');
    }

    animation.state = ANIMATION_STATES.STOPPED;
    animation.currentTime = 0;

    // Emit animation stopped event
    eventManager.emit('animation.stopped', {
      animationId,
      clipId: animation.clipId
    });

    logger.info('Animation stopped', { animationId, clipId: animation.clipId });
  }

  /**
   * Update animation
   */
  updateAnimation(animationId, deltaTime) {
    const animation = this.animations.get(animationId);
    if (!animation || animation.state !== ANIMATION_STATES.PLAYING) {
      return;
    }

    const clip = this.animationClips.get(animation.clipId);
    if (!clip) {
      return;
    }

    // Update animation time
    animation.currentTime += deltaTime * animation.speed;

    // Check if animation is finished
    if (animation.currentTime >= clip.duration) {
      if (clip.loop) {
        animation.currentTime = 0;
      } else {
        animation.state = ANIMATION_STATES.FINISHED;
        animation.currentTime = clip.duration;

        // Emit animation finished event
        eventManager.emit('animation.finished', {
          animationId,
          clipId: animation.clipId
        });

        logger.info('Animation finished', { animationId, clipId: animation.clipId });
        return;
      }
    }

    // Update animation properties
    this.updateAnimationProperties(animation, clip);

    // Check for animation events
    this.checkAnimationEvents(animation, clip);

    animation.lastUpdate = Date.now();
  }

  /**
   * Update animation properties
   */
  updateAnimationProperties(animation, clip) {
    const progress = animation.currentTime / clip.duration;
    const easedProgress = this.applyEasing(progress, animation.easing);

    for (const track of clip.tracks) {
      const value = this.interpolateTrack(track, easedProgress, clip.interpolation);
      this.applyTrackValue(animation, track, value);
    }
  }

  /**
   * Interpolate track
   */
  interpolateTrack(track, progress, interpolation) {
    if (track.keyframes.length === 0) {
      return track.defaultValue;
    }

    if (track.keyframes.length === 1) {
      return track.keyframes[0].value;
    }

    // Find surrounding keyframes
    let keyframe1 = null;
    let keyframe2 = null;

    for (let i = 0; i < track.keyframes.length - 1; i++) {
      if (progress >= track.keyframes[i].time && progress <= track.keyframes[i + 1].time) {
        keyframe1 = track.keyframes[i];
        keyframe2 = track.keyframes[i + 1];
        break;
      }
    }

    if (!keyframe1 || !keyframe2) {
      return track.keyframes[track.keyframes.length - 1].value;
    }

    // Calculate interpolation factor
    const factor = (progress - keyframe1.time) / (keyframe2.time - keyframe1.time);

    // Interpolate based on type
    switch (interpolation) {
      case 'linear':
        return this.linearInterpolation(keyframe1.value, keyframe2.value, factor);
      case 'cubic':
        return this.cubicInterpolation(keyframe1, keyframe2, factor);
      case 'step':
        return keyframe1.value;
      default:
        return this.linearInterpolation(keyframe1.value, keyframe2.value, factor);
    }
  }

  /**
   * Linear interpolation
   */
  linearInterpolation(value1, value2, factor) {
    if (typeof value1 === 'number' && typeof value2 === 'number') {
      return value1 + (value2 - value1) * factor;
    } else if (typeof value1 === 'object' && typeof value2 === 'object') {
      const result = {};
      for (const key in value1) {
        if (value2[key] !== undefined) {
          result[key] = value1[key] + (value2[key] - value1[key]) * factor;
        }
      }
      return result;
    }
    return value1;
  }

  /**
   * Cubic interpolation
   */
  cubicInterpolation(keyframe1, keyframe2, factor) {
    // Simplified cubic interpolation
    const t = factor;
    const t2 = t * t;
    const t3 = t2 * t;
    
    if (typeof keyframe1.value === 'number' && typeof keyframe2.value === 'number') {
      return keyframe1.value + (keyframe2.value - keyframe1.value) * (3 * t2 - 2 * t3);
    } else if (typeof keyframe1.value === 'object' && typeof keyframe2.value === 'object') {
      const result = {};
      for (const key in keyframe1.value) {
        if (keyframe2.value[key] !== undefined) {
          const v1 = keyframe1.value[key];
          const v2 = keyframe2.value[key];
          result[key] = v1 + (v2 - v1) * (3 * t2 - 2 * t3);
        }
      }
      return result;
    }
    return keyframe1.value;
  }

  /**
   * Apply track value
   */
  applyTrackValue(animation, track, value) {
    if (animation.target && track.property) {
      // Apply to target object
      this.setPropertyValue(animation.target, track.property, value);
    } else if (animation.properties[track.property] !== undefined) {
      // Apply to animation properties
      animation.properties[track.property] = value;
    }
  }

  /**
   * Set property value
   */
  setPropertyValue(target, property, value) {
    const keys = property.split('.');
    let current = target;
    
    for (let i = 0; i < keys.length - 1; i++) {
      if (current[keys[i]] === undefined) {
        current[keys[i]] = {};
      }
      current = current[keys[i]];
    }
    
    current[keys[keys.length - 1]] = value;
  }

  /**
   * Check animation events
   */
  checkAnimationEvents(animation, clip) {
    for (const event of clip.events) {
      if (animation.currentTime >= event.time && !event.triggered) {
        event.triggered = true;
        
        // Emit animation event
        eventManager.emit('animation.event', {
          animationId,
          clipId: animation.clipId,
          eventType: event.type,
          eventData: event.data
        });

        logger.debug('Animation event triggered', {
          animationId,
          eventType: event.type,
          time: event.time
        });
      }
    }
  }

  /**
   * Apply easing
   */
  applyEasing(progress, easing) {
    switch (easing) {
      case EASING_FUNCTIONS.LINEAR:
        return progress;
      case EASING_FUNCTIONS.EASE_IN:
        return progress * progress;
      case EASING_FUNCTIONS.EASE_OUT:
        return 1 - Math.pow(1 - progress, 2);
      case EASING_FUNCTIONS.EASE_IN_OUT:
        return progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      case EASING_FUNCTIONS.EASE_IN_QUAD:
        return progress * progress;
      case EASING_FUNCTIONS.EASE_OUT_QUAD:
        return 1 - (1 - progress) * (1 - progress);
      case EASING_FUNCTIONS.EASE_IN_OUT_QUAD:
        return progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      case EASING_FUNCTIONS.EASE_IN_CUBIC:
        return progress * progress * progress;
      case EASING_FUNCTIONS.EASE_OUT_CUBIC:
        return 1 - Math.pow(1 - progress, 3);
      case EASING_FUNCTIONS.EASE_IN_OUT_CUBIC:
        return progress < 0.5 ? 4 * progress * progress * progress : 1 - Math.pow(-2 * progress + 2, 3) / 2;
      case EASING_FUNCTIONS.EASE_IN_SINE:
        return 1 - Math.cos((progress * Math.PI) / 2);
      case EASING_FUNCTIONS.EASE_OUT_SINE:
        return Math.sin((progress * Math.PI) / 2);
      case EASING_FUNCTIONS.EASE_IN_OUT_SINE:
        return -(Math.cos(Math.PI * progress) - 1) / 2;
      case EASING_FUNCTIONS.EASE_IN_EXPO:
        return progress === 0 ? 0 : Math.pow(2, 10 * (progress - 1));
      case EASING_FUNCTIONS.EASE_OUT_EXPO:
        return progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      case EASING_FUNCTIONS.EASE_IN_OUT_EXPO:
        return progress === 0 ? 0 : progress === 1 ? 1 : progress < 0.5 ? Math.pow(2, 20 * progress - 10) / 2 : (2 - Math.pow(2, -20 * progress + 10)) / 2;
      case EASING_FUNCTIONS.EASE_IN_CIRC:
        return 1 - Math.sqrt(1 - Math.pow(progress, 2));
      case EASING_FUNCTIONS.EASE_OUT_CIRC:
        return Math.sqrt(1 - Math.pow(progress - 1, 2));
      case EASING_FUNCTIONS.EASE_IN_OUT_CIRC:
        return progress < 0.5 ? (1 - Math.sqrt(1 - Math.pow(2 * progress, 2))) / 2 : (Math.sqrt(1 - Math.pow(-2 * progress + 2, 2)) + 1) / 2;
      case EASING_FUNCTIONS.EASE_IN_BACK:
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return c3 * progress * progress * progress - c1 * progress * progress;
      case EASING_FUNCTIONS.EASE_OUT_BACK:
        const c1_out = 1.70158;
        const c3_out = c1_out + 1;
        return 1 + c3_out * Math.pow(progress - 1, 3) + c1_out * Math.pow(progress - 1, 2);
      case EASING_FUNCTIONS.EASE_IN_OUT_BACK:
        const c1_io = 1.70158;
        const c2_io = c1_io * 1.525;
        return progress < 0.5 ? (Math.pow(2 * progress, 2) * ((c2_io + 1) * 2 * progress - c2_io)) / 2 : (Math.pow(2 * progress - 2, 2) * ((c2_io + 1) * (progress * 2 - 2) + c2_io) + 2) / 2;
      case EASING_FUNCTIONS.EASE_IN_ELASTIC:
        const c4 = (2 * Math.PI) / 3;
        return progress === 0 ? 0 : progress === 1 ? 1 : -Math.pow(2, 10 * progress - 10) * Math.sin((progress * 10 - 10.75) * c4);
      case EASING_FUNCTIONS.EASE_OUT_ELASTIC:
        const c4_out = (2 * Math.PI) / 3;
        return progress === 0 ? 0 : progress === 1 ? 1 : Math.pow(2, -10 * progress) * Math.sin((progress * 10 - 0.75) * c4_out) + 1;
      case EASING_FUNCTIONS.EASE_IN_OUT_ELASTIC:
        const c5 = (2 * Math.PI) / 4.5;
        return progress === 0 ? 0 : progress === 1 ? 1 : progress < 0.5 ? -(Math.pow(2, 20 * progress - 10) * Math.sin((20 * progress - 11.125) * c5)) / 2 : (Math.pow(2, -20 * progress + 10) * Math.sin((20 * progress - 11.125) * c5)) / 2 + 1;
      case EASING_FUNCTIONS.EASE_IN_BOUNCE:
        return 1 - this.easeOutBounce(1 - progress);
      case EASING_FUNCTIONS.EASE_OUT_BOUNCE:
        return this.easeOutBounce(progress);
      case EASING_FUNCTIONS.EASE_IN_OUT_BOUNCE:
        return progress < 0.5 ? (1 - this.easeOutBounce(1 - 2 * progress)) / 2 : (1 + this.easeOutBounce(2 * progress - 1)) / 2;
      default:
        return progress;
    }
  }

  /**
   * Ease out bounce helper
   */
  easeOutBounce(progress) {
    const n1 = 7.5625;
    const d1 = 2.75;
    
    if (progress < 1 / d1) {
      return n1 * progress * progress;
    } else if (progress < 2 / d1) {
      return n1 * (progress -= 1.5 / d1) * progress + 0.75;
    } else if (progress < 2.5 / d1) {
      return n1 * (progress -= 2.25 / d1) * progress + 0.9375;
    } else {
      return n1 * (progress -= 2.625 / d1) * progress + 0.984375;
    }
  }

  /**
   * Get animation
   */
  getAnimation(animationId) {
    return this.animations.get(animationId);
  }

  /**
   * Get all animations
   */
  getAllAnimations() {
    return Array.from(this.animations.values());
  }

  /**
   * Get animations by type
   */
  getAnimationsByType(type) {
    return Array.from(this.animations.values())
      .filter(animation => animation.type === type);
  }

  /**
   * Get animations by state
   */
  getAnimationsByState(state) {
    return Array.from(this.animations.values())
      .filter(animation => animation.state === state);
  }

  /**
   * Get animation statistics
   */
  getAnimationStatistics() {
    const animations = this.getAllAnimations();
    const clips = Array.from(this.animationClips.values());
    const configs = Array.from(this.animationConfigs.values());
    
    const stats = {
      totalAnimations: animations.length,
      playingAnimations: animations.filter(a => a.state === ANIMATION_STATES.PLAYING).length,
      pausedAnimations: animations.filter(a => a.state === ANIMATION_STATES.PAUSED).length,
      stoppedAnimations: animations.filter(a => a.state === ANIMATION_STATES.STOPPED).length,
      finishedAnimations: animations.filter(a => a.state === ANIMATION_STATES.FINISHED).length,
      totalClips: clips.length,
      totalConfigs: configs.length,
      enabledConfigs: configs.filter(c => c.enabled).length,
      byType: {},
      byState: {},
      averageDuration: 0,
      totalPlayTime: 0
    };

    // Group by type
    for (const animation of animations) {
      const type = animation.type;
      if (!stats.byType[type]) {
        stats.byType[type] = 0;
      }
      stats.byType[type]++;
    }

    // Group by state
    for (const animation of animations) {
      const state = animation.state;
      if (!stats.byState[state]) {
        stats.byState[state] = 0;
      }
      stats.byState[state]++;
    }

    // Calculate averages
    if (animations.length > 0) {
      const totalDuration = animations.reduce((sum, a) => {
        const clip = this.animationClips.get(a.clipId);
        return sum + (clip ? clip.duration : 0);
      }, 0);
      stats.averageDuration = totalDuration / animations.length;
    }

    return stats;
  }

  /**
   * Remove animation
   */
  removeAnimation(animationId) {
    const animation = this.animations.get(animationId);
    if (animation) {
      this.animations.delete(animationId);
      
      // Emit animation removed event
      eventManager.emit('animation.removed', {
        animationId,
        clipId: animation.clipId
      });

      logger.info('Animation removed', { animationId, clipId: animation.clipId });
    }
  }

  /**
   * Update all animations
   */
  updateAllAnimations(deltaTime) {
    for (const animation of this.animations.values()) {
      this.updateAnimation(animation.animationId, deltaTime);
    }
  }

  /**
   * Clear all animations
   */
  clearAllAnimations() {
    this.animations.clear();
    logger.info('All animations cleared');
  }
}

/**
 * Create animation system instance
 */
const animationSystem = new AnimationSystem();

module.exports = {
  AnimationSystem,
  animationSystem,
  ANIMATION_TYPES,
  ANIMATION_STATES,
  ANIMATION_DIRECTIONS,
  EASING_FUNCTIONS
};
