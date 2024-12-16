// Animation system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager } = require('../utils/events');

/**
 * Animation types
 */
const ANIMATION_TYPES = {
  TRANSFORM: 'transform',
  COLOR: 'color',
  SCALE: 'scale',
  ROTATION: 'rotation',
  OPACITY: 'opacity',
  SPRITE: 'sprite'
};

/**
 * Easing functions
 */
const EASING_TYPES = {
  LINEAR: 'linear',
  EASE_IN: 'ease_in',
  EASE_OUT: 'ease_out',
  EASE_IN_OUT: 'ease_in_out',
  BOUNCE: 'bounce',
  ELASTIC: 'elastic'
};

/**
 * Animation states
 */
const ANIMATION_STATES = {
  IDLE: 'idle',
  PLAYING: 'playing',
  PAUSED: 'paused',
  COMPLETED: 'completed',
  STOPPED: 'stopped'
};

/**
 * Loop types
 */
const LOOP_TYPES = {
  NONE: 'none',
  REPEAT: 'repeat',
  PING_PONG: 'ping_pong',
  INFINITE: 'infinite'
};

/**
 * Animation system class
 */
class AnimationSystem {
  constructor() {
    this.animations = new Map();
    this.animationClips = new Map();
    this.animatedObjects = new Map();
    this.animationSettings = {
      defaultDuration: 1000,
      defaultEasing: EASING_TYPES.LINEAR,
      enableBlending: true,
      maxAnimationsPerObject: 10,
      updateInterval: 16 // 60 FPS
    };
    this.animationCounter = 0;
    this.clipCounter = 0;
    this.lastUpdate = Date.now();
    this.initializeDefaultClips();
    logger.info('Animation system initialized');
  }

  /**
   * Initialize default animation clips
   */
  initializeDefaultClips() {
    // Fade in animation
    this.createAnimationClip('fade_in', {
      name: 'Fade In',
      type: ANIMATION_TYPES.OPACITY,
      duration: 500,
      easing: EASING_TYPES.EASE_OUT,
      keyframes: [
        { time: 0, value: 0 },
        { time: 1, value: 1 }
      ]
    });

    // Fade out animation
    this.createAnimationClip('fade_out', {
      name: 'Fade Out',
      type: ANIMATION_TYPES.OPACITY,
      duration: 500,
      easing: EASING_TYPES.EASE_IN,
      keyframes: [
        { time: 0, value: 1 },
        { time: 1, value: 0 }
      ]
    });

    // Scale up animation
    this.createAnimationClip('scale_up', {
      name: 'Scale Up',
      type: ANIMATION_TYPES.SCALE,
      duration: 300,
      easing: EASING_TYPES.EASE_OUT,
      keyframes: [
        { time: 0, value: { x: 0, y: 0, z: 0 } },
        { time: 1, value: { x: 1, y: 1, z: 1 } }
      ]
    });

    // Bounce animation
    this.createAnimationClip('bounce', {
      name: 'Bounce',
      type: ANIMATION_TYPES.TRANSFORM,
      duration: 1000,
      easing: EASING_TYPES.BOUNCE,
      loop: LOOP_TYPES.PING_PONG,
      keyframes: [
        { time: 0, value: { x: 0, y: 0, z: 0 } },
        { time: 0.5, value: { x: 0, y: 50, z: 0 } },
        { time: 1, value: { x: 0, y: 0, z: 0 } }
      ]
    });

    // Rotate animation
    this.createAnimationClip('rotate_360', {
      name: 'Rotate 360',
      type: ANIMATION_TYPES.ROTATION,
      duration: 2000,
      easing: EASING_TYPES.LINEAR,
      loop: LOOP_TYPES.INFINITE,
      keyframes: [
        { time: 0, value: { x: 0, y: 0, z: 0 } },
        { time: 1, value: { x: 0, y: 360, z: 0 } }
      ]
    });

    logger.info('Default animation clips initialized');
  }

  /**
   * Create animation clip
   */
  createAnimationClip(clipId, options = {}) {
    if (!clipId) {
      clipId = `clip_${++this.clipCounter}`;
    }

    const clip = {
      clipId,
      name: options.name || `Animation Clip ${clipId}`,
      type: options.type || ANIMATION_TYPES.TRANSFORM,
      duration: options.duration || this.animationSettings.defaultDuration,
      easing: options.easing || this.animationSettings.defaultEasing,
      loop: options.loop || LOOP_TYPES.NONE,
      loopCount: options.loopCount || -1,
      delay: options.delay || 0,
      speed: options.speed || 1.0,
      keyframes: options.keyframes || [],
      events: options.events || [],
      blendMode: options.blendMode || 'replace',
      weight: options.weight || 1.0,
      enabled: options.enabled !== false,
      metadata: options.metadata || {},
      createdAt: Date.now()
    };

    this.animationClips.set(clipId, clip);

    eventManager.emit('animation.clip_created', { 
      clipId, 
      name: clip.name, 
      type: clip.type 
    });

    logger.info('Animation clip created', { 
      clipId, 
      name: clip.name, 
      type: clip.type 
    });

    return clip;
  }

  /**
   * Create animation
   */
  createAnimation(animationId, targetId, clipId, options = {}) {
    if (!animationId) {
      animationId = `animation_${++this.animationCounter}`;
    }

    const clip = this.animationClips.get(clipId);
    if (!clip) {
      throw new Error('Animation clip not found');
    }

    if (!clip.enabled) {
      throw new Error('Animation clip is disabled');
    }

    const animation = {
      animationId,
      targetId,
      clipId,
      clip,
      state: ANIMATION_STATES.IDLE,
      currentTime: 0,
      normalizedTime: 0,
      playbackSpeed: options.playbackSpeed || 1.0,
      weight: options.weight || 1.0,
      startDelay: options.startDelay || clip.delay,
      duration: options.duration || clip.duration,
      loop: options.loop !== undefined ? options.loop : clip.loop,
      loopCount: options.loopCount !== undefined ? options.loopCount : clip.loopCount,
      currentLoop: 0,
      pingPongDirection: 1,
      autoDestroy: options.autoDestroy !== false,
      blendMode: options.blendMode || clip.blendMode,
      easing: options.easing || clip.easing,
      startValue: null,
      endValue: null,
      currentValue: null,
      previousValue: null,
      callbacks: {
        onStart: options.onStart || null,
        onUpdate: options.onUpdate || null,
        onComplete: options.onComplete || null,
        onLoop: options.onLoop || null,
        onStop: options.onStop || null
      },
      enabled: options.enabled !== false,
      metadata: options.metadata || {},
      createdAt: Date.now(),
      startedAt: 0,
      lastUpdate: Date.now()
    };

    this.animations.set(animationId, animation);

    // Track animated object
    if (!this.animatedObjects.has(targetId)) {
      this.animatedObjects.set(targetId, []);
    }
    this.animatedObjects.get(targetId).push(animationId);

    eventManager.emit('animation.animation_created', { 
      animationId, 
      targetId, 
      clipId 
    });

    logger.info('Animation created', { 
      animationId, 
      targetId, 
      clipId 
    });

    return animation;
  }

  /**
   * Play animation
   */
  playAnimation(animationId, fromStart = true) {
    const animation = this.animations.get(animationId);
    if (!animation) {
      throw new Error('Animation not found');
    }

    if (!animation.enabled) {
      throw new Error('Animation is disabled');
    }

    if (fromStart) {
      animation.currentTime = 0;
      animation.normalizedTime = 0;
      animation.currentLoop = 0;
      animation.pingPongDirection = 1;
    }

    animation.state = ANIMATION_STATES.PLAYING;
    animation.startedAt = Date.now();

    // Execute start callback
    if (animation.callbacks.onStart) {
      try {
        animation.callbacks.onStart(animation);
      } catch (error) {
        logger.error('Animation start callback error', { 
          animationId, 
          error: error.message 
        });
      }
    }

    eventManager.emit('animation.animation_started', { 
      animationId, 
      targetId: animation.targetId, 
      clipId: animation.clipId 
    });

    logger.info('Animation started', { 
      animationId, 
      targetId: animation.targetId, 
      clipId: animation.clipId 
    });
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

      eventManager.emit('animation.animation_paused', { 
        animationId, 
        targetId: animation.targetId 
      });

      logger.info('Animation paused', { 
        animationId, 
        targetId: animation.targetId 
      });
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

      eventManager.emit('animation.animation_resumed', { 
        animationId, 
        targetId: animation.targetId 
      });

      logger.info('Animation resumed', { 
        animationId, 
        targetId: animation.targetId 
      });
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

    // Execute stop callback
    if (animation.callbacks.onStop) {
      try {
        animation.callbacks.onStop(animation);
      } catch (error) {
        logger.error('Animation stop callback error', { 
          animationId, 
          error: error.message 
        });
      }
    }

    eventManager.emit('animation.animation_stopped', { 
      animationId, 
      targetId: animation.targetId 
    });

    logger.info('Animation stopped', { 
      animationId, 
      targetId: animation.targetId 
    });

    if (animation.autoDestroy) {
      this.removeAnimation(animationId);
    }
  }

  /**
   * Update animations
   */
  updateAnimations(deltaTime) {
    const currentTime = Date.now();
    
    for (const animation of this.animations.values()) {
      if (!animation.enabled || animation.state !== ANIMATION_STATES.PLAYING) {
        continue;
      }

      this.updateAnimation(animation, deltaTime);
    }

    this.lastUpdate = currentTime;
  }

  /**
   * Update individual animation
   */
  updateAnimation(animation, deltaTime) {
    // Apply playback speed
    const adjustedDelta = deltaTime * animation.playbackSpeed;
    
    // Update current time
    animation.currentTime += adjustedDelta;
    
    // Handle delay
    if (animation.currentTime < animation.startDelay) {
      return;
    }

    const effectiveTime = animation.currentTime - animation.startDelay;
    
    // Calculate normalized time
    let normalizedTime = effectiveTime / animation.duration;
    
    // Handle looping
    if (normalizedTime >= 1.0) {
      switch (animation.loop) {
        case LOOP_TYPES.NONE:
          normalizedTime = 1.0;
          this.completeAnimation(animation);
          break;
          
        case LOOP_TYPES.REPEAT:
          animation.currentLoop++;
          if (animation.loopCount > 0 && animation.currentLoop >= animation.loopCount) {
            normalizedTime = 1.0;
            this.completeAnimation(animation);
          } else {
            normalizedTime = normalizedTime - Math.floor(normalizedTime);
            animation.currentTime = animation.startDelay + normalizedTime * animation.duration;
            this.triggerLoopCallback(animation);
          }
          break;
          
        case LOOP_TYPES.PING_PONG:
          animation.currentLoop++;
          if (animation.loopCount > 0 && animation.currentLoop >= animation.loopCount * 2) {
            normalizedTime = animation.pingPongDirection > 0 ? 1.0 : 0.0;
            this.completeAnimation(animation);
          } else {
            animation.pingPongDirection *= -1;
            normalizedTime = 1.0 - (normalizedTime - Math.floor(normalizedTime));
            animation.currentTime = animation.startDelay + normalizedTime * animation.duration;
            this.triggerLoopCallback(animation);
          }
          break;
          
        case LOOP_TYPES.INFINITE:
          normalizedTime = normalizedTime - Math.floor(normalizedTime);
          animation.currentTime = animation.startDelay + normalizedTime * animation.duration;
          this.triggerLoopCallback(animation);
          break;
      }
    }

    // Apply ping pong direction
    if (animation.loop === LOOP_TYPES.PING_PONG && animation.pingPongDirection < 0) {
      normalizedTime = 1.0 - normalizedTime;
    }

    animation.normalizedTime = normalizedTime;

    // Calculate current value using easing
    const easedTime = this.applyEasing(normalizedTime, animation.easing);
    const currentValue = this.interpolateKeyframes(animation.clip.keyframes, easedTime);
    
    animation.previousValue = animation.currentValue;
    animation.currentValue = currentValue;

    // Execute update callback
    if (animation.callbacks.onUpdate) {
      try {
        animation.callbacks.onUpdate(animation, currentValue);
      } catch (error) {
        logger.error('Animation update callback error', { 
          animationId: animation.animationId, 
          error: error.message 
        });
      }
    }

    animation.lastUpdate = Date.now();
  }

  /**
   * Complete animation
   */
  completeAnimation(animation) {
    animation.state = ANIMATION_STATES.COMPLETED;

    // Execute complete callback
    if (animation.callbacks.onComplete) {
      try {
        animation.callbacks.onComplete(animation);
      } catch (error) {
        logger.error('Animation complete callback error', { 
          animationId: animation.animationId, 
          error: error.message 
        });
      }
    }

    eventManager.emit('animation.animation_completed', { 
      animationId: animation.animationId, 
      targetId: animation.targetId 
    });

    logger.info('Animation completed', { 
      animationId: animation.animationId, 
      targetId: animation.targetId 
    });

    if (animation.autoDestroy) {
      setTimeout(() => {
        this.removeAnimation(animation.animationId);
      }, 100);
    }
  }

  /**
   * Trigger loop callback
   */
  triggerLoopCallback(animation) {
    if (animation.callbacks.onLoop) {
      try {
        animation.callbacks.onLoop(animation, animation.currentLoop);
      } catch (error) {
        logger.error('Animation loop callback error', { 
          animationId: animation.animationId, 
          error: error.message 
        });
      }
    }

    eventManager.emit('animation.animation_looped', { 
      animationId: animation.animationId, 
      targetId: animation.targetId, 
      loopCount: animation.currentLoop 
    });
  }

  /**
   * Apply easing function
   */
  applyEasing(t, easingType) {
    switch (easingType) {
      case EASING_TYPES.LINEAR:
        return t;
        
      case EASING_TYPES.EASE_IN:
        return t * t;
        
      case EASING_TYPES.EASE_OUT:
        return 1 - (1 - t) * (1 - t);
        
      case EASING_TYPES.EASE_IN_OUT:
        return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        
      case EASING_TYPES.BOUNCE:
        if (t < 1 / 2.75) {
          return 7.5625 * t * t;
        } else if (t < 2 / 2.75) {
          return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
        } else if (t < 2.5 / 2.75) {
          return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
        } else {
          return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
        }
        
      case EASING_TYPES.ELASTIC:
        if (t === 0) return 0;
        if (t === 1) return 1;
        return -Math.pow(2, 10 * (t - 1)) * Math.sin((t - 1.1) * 5 * Math.PI);
        
      default:
        return t;
    }
  }

  /**
   * Interpolate keyframes
   */
  interpolateKeyframes(keyframes, time) {
    if (keyframes.length === 0) {
      return null;
    }

    if (keyframes.length === 1) {
      return keyframes[0].value;
    }

    // Find surrounding keyframes
    let startFrame = keyframes[0];
    let endFrame = keyframes[keyframes.length - 1];

    for (let i = 0; i < keyframes.length - 1; i++) {
      if (time >= keyframes[i].time && time <= keyframes[i + 1].time) {
        startFrame = keyframes[i];
        endFrame = keyframes[i + 1];
        break;
      }
    }

    // Calculate interpolation factor
    const frameDuration = endFrame.time - startFrame.time;
    const t = frameDuration > 0 ? (time - startFrame.time) / frameDuration : 0;

    // Interpolate values
    return this.interpolateValues(startFrame.value, endFrame.value, t);
  }

  /**
   * Interpolate values
   */
  interpolateValues(start, end, t) {
    if (typeof start === 'number' && typeof end === 'number') {
      return start + (end - start) * t;
    }

    if (typeof start === 'object' && typeof end === 'object') {
      const result = {};
      for (const key in start) {
        if (end.hasOwnProperty(key)) {
          result[key] = this.interpolateValues(start[key], end[key], t);
        } else {
          result[key] = start[key];
        }
      }
      return result;
    }

    return t < 0.5 ? start : end;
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
   * Get animations by target
   */
  getAnimationsByTarget(targetId) {
    const animationIds = this.animatedObjects.get(targetId) || [];
    return animationIds.map(id => this.animations.get(id)).filter(anim => anim);
  }

  /**
   * Get animation statistics
   */
  getAnimationStatistics() {
    const animations = this.getAllAnimations();
    const clips = Array.from(this.animationClips.values());
    
    const stats = {
      totalAnimations: animations.length,
      playingAnimations: animations.filter(a => a.state === ANIMATION_STATES.PLAYING).length,
      pausedAnimations: animations.filter(a => a.state === ANIMATION_STATES.PAUSED).length,
      completedAnimations: animations.filter(a => a.state === ANIMATION_STATES.COMPLETED).length,
      totalClips: clips.length,
      enabledClips: clips.filter(c => c.enabled).length,
      animatedObjects: this.animatedObjects.size,
      byType: {},
      byState: {},
      byLoop: {}
    };

    // Group by type
    for (const animation of animations) {
      const type = animation.clip.type;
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

    // Group by loop type
    for (const animation of animations) {
      const loop = animation.loop;
      if (!stats.byLoop[loop]) {
        stats.byLoop[loop] = 0;
      }
      stats.byLoop[loop]++;
    }

    return stats;
  }

  /**
   * Stop all animations for target
   */
  stopAnimationsForTarget(targetId) {
    const animationIds = this.animatedObjects.get(targetId) || [];
    
    for (const animationId of animationIds) {
      this.stopAnimation(animationId);
    }

    logger.info('All animations stopped for target', { targetId, count: animationIds.length });
  }

  /**
   * Remove animation
   */
  removeAnimation(animationId) {
    const animation = this.animations.get(animationId);
    if (!animation) {
      return;
    }

    // Remove from animated objects
    const targetAnimations = this.animatedObjects.get(animation.targetId);
    if (targetAnimations) {
      const index = targetAnimations.indexOf(animationId);
      if (index !== -1) {
        targetAnimations.splice(index, 1);
        
        if (targetAnimations.length === 0) {
          this.animatedObjects.delete(animation.targetId);
        }
      }
    }

    this.animations.delete(animationId);

    eventManager.emit('animation.animation_removed', { 
      animationId, 
      targetId: animation.targetId 
    });

    logger.info('Animation removed', { 
      animationId, 
      targetId: animation.targetId 
    });
  }

  /**
   * Clear all animations
   */
  clearAllAnimations() {
    this.animations.clear();
    this.animatedObjects.clear();

    eventManager.emit('animation.all_animations_cleared');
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
  EASING_TYPES,
  ANIMATION_STATES,
  LOOP_TYPES
};