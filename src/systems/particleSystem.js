// Particle system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Particle types
 */
const PARTICLE_TYPES = {
  FIRE: 'fire',
  SMOKE: 'smoke',
  SPARK: 'spark',
  EXPLOSION: 'explosion',
  MAGIC: 'magic',
  WATER: 'water',
  SNOW: 'snow',
  RAIN: 'rain',
  DUST: 'dust',
  BLOOD: 'blood'
};

/**
 * Particle states
 */
const PARTICLE_STATES = {
  ALIVE: 'alive',
  DYING: 'dying',
  DEAD: 'dead'
};

/**
 * Particle behaviors
 */
const PARTICLE_BEHAVIORS = {
  GRAVITY: 'gravity',
  WIND: 'wind',
  BOUNCE: 'bounce',
  FADE: 'fade',
  SHRINK: 'shrink',
  ROTATE: 'rotate',
  FOLLOW: 'follow',
  ATTRACT: 'attract',
  REPEL: 'repel'
};

/**
 * Particle system class
 */
class ParticleSystem {
  constructor() {
    this.particles = new Map();
    this.emitters = new Map();
    this.particleConfigs = new Map();
    this.particleBehaviors = new Map();
    this.particleHistory = [];
    this.initializeDefaultConfigs();
  }

  /**
   * Initialize default particle configurations
   */
  initializeDefaultConfigs() {
    // Fire particle configuration
    this.addParticleConfig('fire', {
      name: 'Fire Particles',
      description: 'Configuration for fire particles',
      type: PARTICLE_TYPES.FIRE,
      enabled: true,
      maxParticles: 1000,
      emissionRate: 50,
      lifetime: 2.0,
      lifetimeVariation: 0.5,
      size: 0.1,
      sizeVariation: 0.05,
      speed: 2.0,
      speedVariation: 1.0,
      direction: { x: 0, y: 1, z: 0 },
      directionVariation: 0.3,
      color: { r: 1.0, g: 0.3, b: 0.0, a: 1.0 },
      colorVariation: { r: 0.2, g: 0.2, b: 0.0, a: 0.3 },
      gravity: { x: 0, y: -0.5, z: 0 },
      behaviors: [PARTICLE_BEHAVIORS.GRAVITY, PARTICLE_BEHAVIORS.FADE, PARTICLE_BEHAVIORS.SHRINK]
    });

    // Smoke particle configuration
    this.addParticleConfig('smoke', {
      name: 'Smoke Particles',
      description: 'Configuration for smoke particles',
      type: PARTICLE_TYPES.SMOKE,
      enabled: true,
      maxParticles: 500,
      emissionRate: 30,
      lifetime: 5.0,
      lifetimeVariation: 1.0,
      size: 0.2,
      sizeVariation: 0.1,
      speed: 1.0,
      speedVariation: 0.5,
      direction: { x: 0, y: 1, z: 0 },
      directionVariation: 0.5,
      color: { r: 0.5, g: 0.5, b: 0.5, a: 0.8 },
      colorVariation: { r: 0.2, g: 0.2, b: 0.2, a: 0.2 },
      gravity: { x: 0, y: -0.2, z: 0 },
      behaviors: [PARTICLE_BEHAVIORS.GRAVITY, PARTICLE_BEHAVIORS.FADE, PARTICLE_BEHAVIORS.SHRINK]
    });

    // Spark particle configuration
    this.addParticleConfig('spark', {
      name: 'Spark Particles',
      description: 'Configuration for spark particles',
      type: PARTICLE_TYPES.SPARK,
      enabled: true,
      maxParticles: 200,
      emissionRate: 100,
      lifetime: 0.5,
      lifetimeVariation: 0.2,
      size: 0.05,
      sizeVariation: 0.02,
      speed: 5.0,
      speedVariation: 2.0,
      direction: { x: 0, y: 0, z: 0 },
      directionVariation: 1.0,
      color: { r: 1.0, g: 1.0, b: 0.0, a: 1.0 },
      colorVariation: { r: 0.3, g: 0.3, b: 0.0, a: 0.2 },
      gravity: { x: 0, y: -2.0, z: 0 },
      behaviors: [PARTICLE_BEHAVIORS.GRAVITY, PARTICLE_BEHAVIORS.FADE, PARTICLE_BEHAVIORS.BOUNCE]
    });

    // Explosion particle configuration
    this.addParticleConfig('explosion', {
      name: 'Explosion Particles',
      description: 'Configuration for explosion particles',
      type: PARTICLE_TYPES.EXPLOSION,
      enabled: true,
      maxParticles: 500,
      emissionRate: 200,
      lifetime: 1.0,
      lifetimeVariation: 0.3,
      size: 0.15,
      sizeVariation: 0.1,
      speed: 8.0,
      speedVariation: 4.0,
      direction: { x: 0, y: 0, z: 0 },
      directionVariation: 1.0,
      color: { r: 1.0, g: 0.5, b: 0.0, a: 1.0 },
      colorVariation: { r: 0.3, g: 0.3, b: 0.0, a: 0.3 },
      gravity: { x: 0, y: -1.0, z: 0 },
      behaviors: [PARTICLE_BEHAVIORS.GRAVITY, PARTICLE_BEHAVIORS.FADE, PARTICLE_BEHAVIORS.SHRINK]
    });

    // Magic particle configuration
    this.addParticleConfig('magic', {
      name: 'Magic Particles',
      description: 'Configuration for magic particles',
      type: PARTICLE_TYPES.MAGIC,
      enabled: true,
      maxParticles: 300,
      emissionRate: 40,
      lifetime: 3.0,
      lifetimeVariation: 1.0,
      size: 0.08,
      sizeVariation: 0.04,
      speed: 1.5,
      speedVariation: 0.8,
      direction: { x: 0, y: 0, z: 0 },
      directionVariation: 0.8,
      color: { r: 0.5, g: 0.0, b: 1.0, a: 0.8 },
      colorVariation: { r: 0.2, g: 0.2, b: 0.2, a: 0.2 },
      gravity: { x: 0, y: 0, z: 0 },
      behaviors: [PARTICLE_BEHAVIORS.ROTATE, PARTICLE_BEHAVIORS.FADE, PARTICLE_BEHAVIORS.ATTRACT]
    });

    // Water particle configuration
    this.addParticleConfig('water', {
      name: 'Water Particles',
      description: 'Configuration for water particles',
      type: PARTICLE_TYPES.WATER,
      enabled: true,
      maxParticles: 800,
      emissionRate: 60,
      lifetime: 2.0,
      lifetimeVariation: 0.5,
      size: 0.06,
      sizeVariation: 0.03,
      speed: 3.0,
      speedVariation: 1.5,
      direction: { x: 0, y: -1, z: 0 },
      directionVariation: 0.2,
      color: { r: 0.0, g: 0.5, b: 1.0, a: 0.7 },
      colorVariation: { r: 0.1, g: 0.1, b: 0.1, a: 0.2 },
      gravity: { x: 0, y: -3.0, z: 0 },
      behaviors: [PARTICLE_BEHAVIORS.GRAVITY, PARTICLE_BEHAVIORS.FADE]
    });

    // Snow particle configuration
    this.addParticleConfig('snow', {
      name: 'Snow Particles',
      description: 'Configuration for snow particles',
      type: PARTICLE_TYPES.SNOW,
      enabled: true,
      maxParticles: 1000,
      emissionRate: 80,
      lifetime: 10.0,
      lifetimeVariation: 2.0,
      size: 0.04,
      sizeVariation: 0.02,
      speed: 0.5,
      speedVariation: 0.3,
      direction: { x: 0, y: -1, z: 0 },
      directionVariation: 0.5,
      color: { r: 1.0, g: 1.0, b: 1.0, a: 0.8 },
      colorVariation: { r: 0.1, g: 0.1, b: 0.1, a: 0.2 },
      gravity: { x: 0, y: -0.5, z: 0 },
      behaviors: [PARTICLE_BEHAVIORS.GRAVITY, PARTICLE_BEHAVIORS.WIND, PARTICLE_BEHAVIORS.ROTATE]
    });

    // Rain particle configuration
    this.addParticleConfig('rain', {
      name: 'Rain Particles',
      description: 'Configuration for rain particles',
      type: PARTICLE_TYPES.RAIN,
      enabled: true,
      maxParticles: 2000,
      emissionRate: 150,
      lifetime: 3.0,
      lifetimeVariation: 0.5,
      size: 0.02,
      sizeVariation: 0.01,
      speed: 6.0,
      speedVariation: 2.0,
      direction: { x: 0, y: -1, z: 0 },
      directionVariation: 0.1,
      color: { r: 0.7, g: 0.7, b: 1.0, a: 0.6 },
      colorVariation: { r: 0.1, g: 0.1, b: 0.1, a: 0.2 },
      gravity: { x: 0, y: -5.0, z: 0 },
      behaviors: [PARTICLE_BEHAVIORS.GRAVITY, PARTICLE_BEHAVIORS.WIND]
    });

    // Dust particle configuration
    this.addParticleConfig('dust', {
      name: 'Dust Particles',
      description: 'Configuration for dust particles',
      type: PARTICLE_TYPES.DUST,
      enabled: true,
      maxParticles: 400,
      emissionRate: 25,
      lifetime: 8.0,
      lifetimeVariation: 2.0,
      size: 0.03,
      sizeVariation: 0.02,
      speed: 0.8,
      speedVariation: 0.4,
      direction: { x: 0, y: 0, z: 0 },
      directionVariation: 0.8,
      color: { r: 0.8, g: 0.6, b: 0.4, a: 0.5 },
      colorVariation: { r: 0.2, g: 0.2, b: 0.2, a: 0.2 },
      gravity: { x: 0, y: -0.1, z: 0 },
      behaviors: [PARTICLE_BEHAVIORS.GRAVITY, PARTICLE_BEHAVIORS.WIND, PARTICLE_BEHAVIORS.FADE]
    });

    // Blood particle configuration
    this.addParticleConfig('blood', {
      name: 'Blood Particles',
      description: 'Configuration for blood particles',
      type: PARTICLE_TYPES.BLOOD,
      enabled: true,
      maxParticles: 150,
      emissionRate: 80,
      lifetime: 1.5,
      lifetimeVariation: 0.5,
      size: 0.08,
      sizeVariation: 0.04,
      speed: 4.0,
      speedVariation: 2.0,
      direction: { x: 0, y: 0, z: 0 },
      directionVariation: 0.6,
      color: { r: 0.8, g: 0.0, b: 0.0, a: 0.9 },
      colorVariation: { r: 0.2, g: 0.1, b: 0.1, a: 0.2 },
      gravity: { x: 0, y: -2.0, z: 0 },
      behaviors: [PARTICLE_BEHAVIORS.GRAVITY, PARTICLE_BEHAVIORS.FADE, PARTICLE_BEHAVIORS.BOUNCE]
    });

    logger.info('Particle system initialized with default configurations');
  }

  /**
   * Add particle configuration
   */
  addParticleConfig(configId, configData) {
    const config = {
      configId,
      name: configData.name,
      description: configData.description,
      type: configData.type,
      enabled: configData.enabled !== false,
      maxParticles: configData.maxParticles || 100,
      emissionRate: configData.emissionRate || 10,
      lifetime: configData.lifetime || 1.0,
      lifetimeVariation: configData.lifetimeVariation || 0.0,
      size: configData.size || 0.1,
      sizeVariation: configData.sizeVariation || 0.0,
      speed: configData.speed || 1.0,
      speedVariation: configData.speedVariation || 0.0,
      direction: configData.direction || { x: 0, y: 0, z: 0 },
      directionVariation: configData.directionVariation || 0.0,
      color: configData.color || { r: 1.0, g: 1.0, b: 1.0, a: 1.0 },
      colorVariation: configData.colorVariation || { r: 0.0, g: 0.0, b: 0.0, a: 0.0 },
      gravity: configData.gravity || { x: 0, y: 0, z: 0 },
      behaviors: configData.behaviors || [],
      createdAt: Date.now()
    };

    this.particleConfigs.set(configId, config);
    logger.info('Particle configuration added', { configId, name: config.name });
  }

  /**
   * Create particle emitter
   */
  createParticleEmitter(emitterId, configId, options = {}) {
    const config = this.particleConfigs.get(configId);
    if (!config) {
      throw new Error('Particle configuration not found');
    }

    if (!config.enabled) {
      throw new Error('Particle configuration is disabled');
    }

    const emitter = {
      emitterId,
      configId,
      type: config.type,
      enabled: options.enabled !== false,
      position: options.position || { x: 0, y: 0, z: 0 },
      rotation: options.rotation || { x: 0, y: 0, z: 0 },
      scale: options.scale || { x: 1, y: 1, z: 1 },
      maxParticles: options.maxParticles || config.maxParticles,
      emissionRate: options.emissionRate || config.emissionRate,
      lifetime: options.lifetime || config.lifetime,
      lifetimeVariation: options.lifetimeVariation || config.lifetimeVariation,
      size: options.size || config.size,
      sizeVariation: options.sizeVariation || config.sizeVariation,
      speed: options.speed || config.speed,
      speedVariation: options.speedVariation || config.speedVariation,
      direction: options.direction || { ...config.direction },
      directionVariation: options.directionVariation || config.directionVariation,
      color: options.color || { ...config.color },
      colorVariation: options.colorVariation || { ...config.colorVariation },
      gravity: options.gravity || { ...config.gravity },
      behaviors: options.behaviors || [...config.behaviors],
      particles: [],
      emissionTimer: 0,
      emissionInterval: 1000 / (options.emissionRate || config.emissionRate),
      createdAt: Date.now(),
      lastUpdate: Date.now()
    };

    this.emitters.set(emitterId, emitter);

    // Emit particle emitter created event
    eventManager.emit('particle.emitter_created', {
      emitterId,
      configId,
      type: config.type
    });

    logger.info('Particle emitter created', {
      emitterId,
      configId,
      type: config.type
    });

    return emitter;
  }

  /**
   * Update particle emitter
   */
  updateParticleEmitter(emitterId, deltaTime) {
    const emitter = this.emitters.get(emitterId);
    if (!emitter || !emitter.enabled) {
      return;
    }

    // Update emission timer
    emitter.emissionTimer += deltaTime;

    // Emit new particles
    if (emitter.emissionTimer >= emitter.emissionInterval) {
      this.emitParticles(emitter);
      emitter.emissionTimer = 0;
    }

    // Update existing particles
    this.updateParticles(emitter, deltaTime);

    // Remove dead particles
    this.removeDeadParticles(emitter);

    emitter.lastUpdate = Date.now();
  }

  /**
   * Emit particles
   */
  emitParticles(emitter) {
    const particlesToEmit = Math.floor(emitter.emissionRate * (emitter.emissionInterval / 1000));
    
    for (let i = 0; i < particlesToEmit && emitter.particles.length < emitter.maxParticles; i++) {
      const particle = this.createParticle(emitter);
      emitter.particles.push(particle);
    }
  }

  /**
   * Create particle
   */
  createParticle(emitter) {
    const particle = {
      particleId: this.generateParticleId(),
      emitterId: emitter.emitterId,
      type: emitter.type,
      state: PARTICLE_STATES.ALIVE,
      position: { ...emitter.position },
      velocity: this.calculateInitialVelocity(emitter),
      acceleration: { ...emitter.gravity },
      size: this.calculateInitialSize(emitter),
      color: this.calculateInitialColor(emitter),
      lifetime: this.calculateInitialLifetime(emitter),
      maxLifetime: this.calculateInitialLifetime(emitter),
      rotation: 0,
      angularVelocity: 0,
      createdAt: Date.now(),
      lastUpdate: Date.now()
    };

    return particle;
  }

  /**
   * Calculate initial velocity
   */
  calculateInitialVelocity(emitter) {
    const baseDirection = { ...emitter.direction };
    const variation = emitter.directionVariation;
    
    const direction = {
      x: baseDirection.x + (Math.random() - 0.5) * variation * 2,
      y: baseDirection.y + (Math.random() - 0.5) * variation * 2,
      z: baseDirection.z + (Math.random() - 0.5) * variation * 2
    };

    const speed = emitter.speed + (Math.random() - 0.5) * emitter.speedVariation * 2;
    const magnitude = Math.sqrt(direction.x * direction.x + direction.y * direction.y + direction.z * direction.z);
    
    if (magnitude > 0) {
      direction.x = (direction.x / magnitude) * speed;
      direction.y = (direction.y / magnitude) * speed;
      direction.z = (direction.z / magnitude) * speed;
    }

    return direction;
  }

  /**
   * Calculate initial size
   */
  calculateInitialSize(emitter) {
    return emitter.size + (Math.random() - 0.5) * emitter.sizeVariation * 2;
  }

  /**
   * Calculate initial color
   */
  calculateInitialColor(emitter) {
    const baseColor = { ...emitter.color };
    const variation = { ...emitter.colorVariation };
    
    return {
      r: Math.max(0, Math.min(1, baseColor.r + (Math.random() - 0.5) * variation.r * 2)),
      g: Math.max(0, Math.min(1, baseColor.g + (Math.random() - 0.5) * variation.g * 2)),
      b: Math.max(0, Math.min(1, baseColor.b + (Math.random() - 0.5) * variation.b * 2)),
      a: Math.max(0, Math.min(1, baseColor.a + (Math.random() - 0.5) * variation.a * 2))
    };
  }

  /**
   * Calculate initial lifetime
   */
  calculateInitialLifetime(emitter) {
    return emitter.lifetime + (Math.random() - 0.5) * emitter.lifetimeVariation * 2;
  }

  /**
   * Update particles
   */
  updateParticles(emitter, deltaTime) {
    for (const particle of emitter.particles) {
      if (particle.state === PARTICLE_STATES.DEAD) continue;

      // Update particle lifetime
      particle.lifetime -= deltaTime;
      if (particle.lifetime <= 0) {
        particle.state = PARTICLE_STATES.DEAD;
        continue;
      }

      // Update particle position
      particle.position.x += particle.velocity.x * deltaTime;
      particle.position.y += particle.velocity.y * deltaTime;
      particle.position.z += particle.velocity.z * deltaTime;

      // Update particle velocity
      particle.velocity.x += particle.acceleration.x * deltaTime;
      particle.velocity.y += particle.acceleration.y * deltaTime;
      particle.velocity.z += particle.acceleration.z * deltaTime;

      // Update particle rotation
      particle.rotation += particle.angularVelocity * deltaTime;

      // Apply particle behaviors
      this.applyParticleBehaviors(particle, emitter, deltaTime);

      particle.lastUpdate = Date.now();
    }
  }

  /**
   * Apply particle behaviors
   */
  applyParticleBehaviors(particle, emitter, deltaTime) {
    for (const behavior of emitter.behaviors) {
      switch (behavior) {
        case PARTICLE_BEHAVIORS.GRAVITY:
          this.applyGravityBehavior(particle, emitter, deltaTime);
          break;
        case PARTICLE_BEHAVIORS.WIND:
          this.applyWindBehavior(particle, emitter, deltaTime);
          break;
        case PARTICLE_BEHAVIORS.BOUNCE:
          this.applyBounceBehavior(particle, emitter, deltaTime);
          break;
        case PARTICLE_BEHAVIORS.FADE:
          this.applyFadeBehavior(particle, emitter, deltaTime);
          break;
        case PARTICLE_BEHAVIORS.SHRINK:
          this.applyShrinkBehavior(particle, emitter, deltaTime);
          break;
        case PARTICLE_BEHAVIORS.ROTATE:
          this.applyRotateBehavior(particle, emitter, deltaTime);
          break;
        case PARTICLE_BEHAVIORS.FOLLOW:
          this.applyFollowBehavior(particle, emitter, deltaTime);
          break;
        case PARTICLE_BEHAVIORS.ATTRACT:
          this.applyAttractBehavior(particle, emitter, deltaTime);
          break;
        case PARTICLE_BEHAVIORS.REPEL:
          this.applyRepelBehavior(particle, emitter, deltaTime);
          break;
      }
    }
  }

  /**
   * Apply gravity behavior
   */
  applyGravityBehavior(particle, emitter, deltaTime) {
    particle.velocity.y += emitter.gravity.y * deltaTime;
  }

  /**
   * Apply wind behavior
   */
  applyWindBehavior(particle, emitter, deltaTime) {
    const windStrength = 0.5;
    particle.velocity.x += windStrength * deltaTime;
  }

  /**
   * Apply bounce behavior
   */
  applyBounceBehavior(particle, emitter, deltaTime) {
    if (particle.position.y <= 0) {
      particle.position.y = 0;
      particle.velocity.y = -particle.velocity.y * 0.8;
    }
  }

  /**
   * Apply fade behavior
   */
  applyFadeBehavior(particle, emitter, deltaTime) {
    const lifeRatio = particle.lifetime / particle.maxLifetime;
    particle.color.a = lifeRatio;
  }

  /**
   * Apply shrink behavior
   */
  applyShrinkBehavior(particle, emitter, deltaTime) {
    const lifeRatio = particle.lifetime / particle.maxLifetime;
    particle.size = particle.size * lifeRatio;
  }

  /**
   * Apply rotate behavior
   */
  applyRotateBehavior(particle, emitter, deltaTime) {
    particle.angularVelocity = 2.0;
  }

  /**
   * Apply follow behavior
   */
  applyFollowBehavior(particle, emitter, deltaTime) {
    const followStrength = 0.1;
    const target = { x: 0, y: 0, z: 0 };
    
    particle.velocity.x += (target.x - particle.position.x) * followStrength * deltaTime;
    particle.velocity.y += (target.y - particle.position.y) * followStrength * deltaTime;
    particle.velocity.z += (target.z - particle.position.z) * followStrength * deltaTime;
  }

  /**
   * Apply attract behavior
   */
  applyAttractBehavior(particle, emitter, deltaTime) {
    const attractStrength = 0.2;
    const target = { x: 0, y: 0, z: 0 };
    
    particle.velocity.x += (target.x - particle.position.x) * attractStrength * deltaTime;
    particle.velocity.y += (target.y - particle.position.y) * attractStrength * deltaTime;
    particle.velocity.z += (target.z - particle.position.z) * attractStrength * deltaTime;
  }

  /**
   * Apply repel behavior
   */
  applyRepelBehavior(particle, emitter, deltaTime) {
    const repelStrength = 0.1;
    const target = { x: 0, y: 0, z: 0 };
    
    particle.velocity.x -= (target.x - particle.position.x) * repelStrength * deltaTime;
    particle.velocity.y -= (target.y - particle.position.y) * repelStrength * deltaTime;
    particle.velocity.z -= (target.z - particle.position.z) * repelStrength * deltaTime;
  }

  /**
   * Remove dead particles
   */
  removeDeadParticles(emitter) {
    emitter.particles = emitter.particles.filter(particle => particle.state !== PARTICLE_STATES.DEAD);
  }

  /**
   * Get particle emitter
   */
  getParticleEmitter(emitterId) {
    return this.emitters.get(emitterId);
  }

  /**
   * Get all particle emitters
   */
  getAllParticleEmitters() {
    return Array.from(this.emitters.values());
  }

  /**
   * Get particle emitters by type
   */
  getParticleEmittersByType(type) {
    return Array.from(this.emitters.values())
      .filter(emitter => emitter.type === type);
  }

  /**
   * Get particle statistics
   */
  getParticleStatistics() {
    const emitters = this.getAllParticleEmitters();
    const configs = Array.from(this.particleConfigs.values());
    
    const stats = {
      totalEmitters: emitters.length,
      activeEmitters: emitters.filter(e => e.enabled).length,
      totalParticles: 0,
      aliveParticles: 0,
      deadParticles: 0,
      totalConfigs: configs.length,
      enabledConfigs: configs.filter(c => c.enabled).length,
      byType: {},
      averageParticlesPerEmitter: 0,
      totalEmissionRate: 0
    };

    // Group by type
    for (const emitter of emitters) {
      const type = emitter.type;
      if (!stats.byType[type]) {
        stats.byType[type] = 0;
      }
      stats.byType[type]++;
    }

    // Calculate particle counts
    for (const emitter of emitters) {
      stats.totalParticles += emitter.particles.length;
      stats.aliveParticles += emitter.particles.filter(p => p.state === PARTICLE_STATES.ALIVE).length;
      stats.deadParticles += emitter.particles.filter(p => p.state === PARTICLE_STATES.DEAD).length;
      stats.totalEmissionRate += emitter.emissionRate;
    }

    // Calculate averages
    if (emitters.length > 0) {
      stats.averageParticlesPerEmitter = stats.totalParticles / emitters.length;
    }

    return stats;
  }

  /**
   * Generate particle ID
   */
  generateParticleId() {
    return `particle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Remove particle emitter
   */
  removeParticleEmitter(emitterId) {
    const emitter = this.emitters.get(emitterId);
    if (emitter) {
      this.emitters.delete(emitterId);
      
      // Emit particle emitter removed event
      eventManager.emit('particle.emitter_removed', {
        emitterId,
        type: emitter.type
      });

      logger.info('Particle emitter removed', { emitterId, type: emitter.type });
    }
  }

  /**
   * Update all particle emitters
   */
  updateAllParticleEmitters(deltaTime) {
    for (const emitter of this.emitters.values()) {
      this.updateParticleEmitter(emitter.emitterId, deltaTime);
    }
  }

  /**
   * Clear all particles
   */
  clearAllParticles() {
    for (const emitter of this.emitters.values()) {
      emitter.particles = [];
    }
    logger.info('All particles cleared');
  }

  /**
   * Pause particle emitter
   */
  pauseParticleEmitter(emitterId) {
    const emitter = this.emitters.get(emitterId);
    if (emitter) {
      emitter.enabled = false;
      logger.info('Particle emitter paused', { emitterId });
    }
  }

  /**
   * Resume particle emitter
   */
  resumeParticleEmitter(emitterId) {
    const emitter = this.emitters.get(emitterId);
    if (emitter) {
      emitter.enabled = true;
      logger.info('Particle emitter resumed', { emitterId });
    }
  }
}

/**
 * Create particle system instance
 */
const particleSystem = new ParticleSystem();

module.exports = {
  ParticleSystem,
  particleSystem,
  PARTICLE_TYPES,
  PARTICLE_STATES,
  PARTICLE_BEHAVIORS
};
