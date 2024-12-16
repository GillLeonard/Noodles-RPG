// Particle system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager } = require('../utils/events');

/**
 * Particle types
 */
const PARTICLE_TYPES = {
  SPRITE: 'sprite',
  POINT: 'point',
  MESH: 'mesh',
  TRAIL: 'trail',
  RIBBON: 'ribbon'
};

/**
 * Emission shapes
 */
const EMISSION_SHAPES = {
  POINT: 'point',
  SPHERE: 'sphere',
  BOX: 'box',
  CIRCLE: 'circle',
  CONE: 'cone',
  LINE: 'line'
};

/**
 * Particle system class
 */
class ParticleSystem {
  constructor() {
    this.emitters = new Map();
    this.particles = new Map();
    this.particleGroups = new Map();
    this.particleSettings = {
      maxParticles: 10000,
      updateInterval: 16, // 60 FPS
      enableCollision: false,
      enablePhysics: true,
      gravity: { x: 0, y: -9.81, z: 0 },
      worldBounds: {
        min: { x: -1000, y: -1000, z: -1000 },
        max: { x: 1000, y: 1000, z: 1000 }
      }
    };
    this.particleCounter = 0;
    this.emitterCounter = 0;
    this.lastUpdate = Date.now();
    this.initializeDefaultPresets();
    logger.info('Particle system initialized');
  }

  /**
   * Initialize default particle presets
   */
  initializeDefaultPresets() {
    // Fire effect
    this.createEmitter('fire', {
      name: 'Fire Effect',
      type: PARTICLE_TYPES.SPRITE,
      emissionShape: EMISSION_SHAPES.CIRCLE,
      emissionRate: 50,
      lifetime: 2000,
      startSize: 0.5,
      endSize: 1.5,
      startColor: { r: 1.0, g: 0.5, b: 0.0, a: 1.0 },
      endColor: { r: 1.0, g: 0.0, b: 0.0, a: 0.0 },
      velocity: { x: 0, y: 2, z: 0 },
      velocityRandomness: { x: 1, y: 1, z: 1 },
      acceleration: { x: 0, y: 1, z: 0 },
      rotation: 0,
      rotationSpeed: 2,
      texture: 'fire_particle'
    });

    // Smoke effect
    this.createEmitter('smoke', {
      name: 'Smoke Effect',
      type: PARTICLE_TYPES.SPRITE,
      emissionShape: EMISSION_SHAPES.CIRCLE,
      emissionRate: 30,
      lifetime: 3000,
      startSize: 0.3,
      endSize: 2.0,
      startColor: { r: 0.8, g: 0.8, b: 0.8, a: 0.8 },
      endColor: { r: 0.5, g: 0.5, b: 0.5, a: 0.0 },
      velocity: { x: 0, y: 1, z: 0 },
      velocityRandomness: { x: 0.5, y: 0.5, z: 0.5 },
      acceleration: { x: 0, y: 0.5, z: 0 },
      rotation: 0,
      rotationSpeed: 1,
      texture: 'smoke_particle'
    });

    // Magic sparkles
    this.createEmitter('sparkles', {
      name: 'Magic Sparkles',
      type: PARTICLE_TYPES.SPRITE,
      emissionShape: EMISSION_SHAPES.SPHERE,
      emissionRate: 100,
      lifetime: 1500,
      startSize: 0.1,
      endSize: 0.3,
      startColor: { r: 1.0, g: 1.0, b: 0.5, a: 1.0 },
      endColor: { r: 0.5, g: 0.5, b: 1.0, a: 0.0 },
      velocity: { x: 0, y: 0, z: 0 },
      velocityRandomness: { x: 2, y: 2, z: 2 },
      acceleration: { x: 0, y: 0, z: 0 },
      rotation: 0,
      rotationSpeed: 5,
      texture: 'sparkle_particle'
    });

    // Rain effect
    this.createEmitter('rain', {
      name: 'Rain Effect',
      type: PARTICLE_TYPES.SPRITE,
      emissionShape: EMISSION_SHAPES.BOX,
      emissionRate: 200,
      lifetime: 2000,
      startSize: 0.1,
      endSize: 0.1,
      startColor: { r: 0.6, g: 0.8, b: 1.0, a: 0.8 },
      endColor: { r: 0.6, g: 0.8, b: 1.0, a: 0.0 },
      velocity: { x: 0, y: -10, z: 0 },
      velocityRandomness: { x: 1, y: 2, z: 1 },
      acceleration: { x: 0, y: -2, z: 0 },
      rotation: 0,
      rotationSpeed: 0,
      texture: 'rain_particle'
    });

    logger.info('Default particle presets initialized');
  }

  /**
   * Create particle emitter
   */
  createEmitter(emitterId, options = {}) {
    if (!emitterId) {
      emitterId = `emitter_${++this.emitterCounter}`;
    }

    const emitter = {
      emitterId,
      name: options.name || `Emitter ${emitterId}`,
      type: options.type || PARTICLE_TYPES.SPRITE,
      position: options.position || { x: 0, y: 0, z: 0 },
      rotation: options.rotation || { x: 0, y: 0, z: 0 },
      scale: options.scale || { x: 1, y: 1, z: 1 },
      emissionShape: options.emissionShape || EMISSION_SHAPES.POINT,
      emissionShapeSize: options.emissionShapeSize || { x: 1, y: 1, z: 1 },
      emissionRate: options.emissionRate || 10,
      emissionBurst: options.emissionBurst || 0,
      maxParticles: options.maxParticles || 1000,
      lifetime: options.lifetime || 1000,
      lifetimeRandomness: options.lifetimeRandomness || 0,
      startSize: options.startSize || 1.0,
      endSize: options.endSize || 1.0,
      sizeRandomness: options.sizeRandomness || 0,
      startColor: options.startColor || { r: 1.0, g: 1.0, b: 1.0, a: 1.0 },
      endColor: options.endColor || { r: 1.0, g: 1.0, b: 1.0, a: 0.0 },
      colorRandomness: options.colorRandomness || 0,
      velocity: options.velocity || { x: 0, y: 1, z: 0 },
      velocityRandomness: options.velocityRandomness || { x: 0, y: 0, z: 0 },
      acceleration: options.acceleration || { x: 0, y: 0, z: 0 },
      drag: options.drag || 0,
      rotation: options.rotation || 0,
      rotationSpeed: options.rotationSpeed || 0,
      rotationRandomness: options.rotationRandomness || 0,
      texture: options.texture || 'default_particle',
      material: options.material || 'default',
      blendMode: options.blendMode || 'additive',
      sortMode: options.sortMode || 'distance',
      worldSpace: options.worldSpace !== false,
      loop: options.loop !== false,
      autoStart: options.autoStart !== false,
      prewarm: options.prewarm || false,
      enabled: options.enabled !== false,
      playing: false,
      particles: [],
      emissionTimer: 0,
      emissionAccumulator: 0,
      totalEmitted: 0,
      metadata: options.metadata || {},
      createdAt: Date.now(),
      lastUpdate: Date.now()
    };

    this.emitters.set(emitterId, emitter);

    if (emitter.autoStart) {
      this.startEmitter(emitterId);
    }

    eventManager.emit('particle.emitter_created', { 
      emitterId, 
      name: emitter.name, 
      type: emitter.type 
    });

    logger.info('Particle emitter created', { 
      emitterId, 
      name: emitter.name, 
      type: emitter.type 
    });

    return emitter;
  }

  /**
   * Start emitter
   */
  startEmitter(emitterId) {
    const emitter = this.emitters.get(emitterId);
    if (!emitter) {
      throw new Error('Particle emitter not found');
    }

    if (!emitter.enabled) {
      throw new Error('Particle emitter is disabled');
    }

    emitter.playing = true;
    emitter.emissionTimer = 0;
    emitter.emissionAccumulator = 0;

    // Prewarm if enabled
    if (emitter.prewarm) {
      this.prewarmEmitter(emitterId);
    }

    eventManager.emit('particle.emitter_started', { 
      emitterId, 
      name: emitter.name 
    });

    logger.info('Particle emitter started', { 
      emitterId, 
      name: emitter.name 
    });
  }

  /**
   * Stop emitter
   */
  stopEmitter(emitterId, clearParticles = false) {
    const emitter = this.emitters.get(emitterId);
    if (!emitter) {
      throw new Error('Particle emitter not found');
    }

    emitter.playing = false;

    if (clearParticles) {
      this.clearEmitterParticles(emitterId);
    }

    eventManager.emit('particle.emitter_stopped', { 
      emitterId, 
      name: emitter.name, 
      clearParticles 
    });

    logger.info('Particle emitter stopped', { 
      emitterId, 
      name: emitter.name, 
      clearParticles 
    });
  }

  /**
   * Pause emitter
   */
  pauseEmitter(emitterId) {
    const emitter = this.emitters.get(emitterId);
    if (!emitter) {
      throw new Error('Particle emitter not found');
    }

    emitter.playing = false;

    eventManager.emit('particle.emitter_paused', { 
      emitterId, 
      name: emitter.name 
    });

    logger.info('Particle emitter paused', { 
      emitterId, 
      name: emitter.name 
    });
  }

  /**
   * Resume emitter
   */
  resumeEmitter(emitterId) {
    const emitter = this.emitters.get(emitterId);
    if (!emitter) {
      throw new Error('Particle emitter not found');
    }

    if (emitter.enabled) {
      emitter.playing = true;
    }

    eventManager.emit('particle.emitter_resumed', { 
      emitterId, 
      name: emitter.name 
    });

    logger.info('Particle emitter resumed', { 
      emitterId, 
      name: emitter.name 
    });
  }

  /**
   * Emit particles
   */
  emitParticles(emitterId, count = 1) {
    const emitter = this.emitters.get(emitterId);
    if (!emitter) {
      throw new Error('Particle emitter not found');
    }

    for (let i = 0; i < count; i++) {
      if (emitter.particles.length >= emitter.maxParticles) {
        break;
      }

      const particle = this.createParticle(emitter);
      emitter.particles.push(particle.particleId);
      emitter.totalEmitted++;
    }

    logger.debug('Particles emitted', { 
      emitterId, 
      count, 
      totalActive: emitter.particles.length 
    });
  }

  /**
   * Create particle
   */
  createParticle(emitter) {
    const particleId = `particle_${++this.particleCounter}`;
    const currentTime = Date.now();

    // Calculate emission position
    const emissionPos = this.calculateEmissionPosition(emitter);
    
    // Calculate initial velocity
    const velocity = {
      x: emitter.velocity.x + (Math.random() - 0.5) * emitter.velocityRandomness.x,
      y: emitter.velocity.y + (Math.random() - 0.5) * emitter.velocityRandomness.y,
      z: emitter.velocity.z + (Math.random() - 0.5) * emitter.velocityRandomness.z
    };

    // Calculate lifetime
    const lifetime = emitter.lifetime + (Math.random() - 0.5) * emitter.lifetimeRandomness;

    // Calculate size
    const startSize = emitter.startSize + (Math.random() - 0.5) * emitter.sizeRandomness;
    const endSize = emitter.endSize + (Math.random() - 0.5) * emitter.sizeRandomness;

    // Calculate color
    const startColor = {
      r: Math.max(0, Math.min(1, emitter.startColor.r + (Math.random() - 0.5) * emitter.colorRandomness)),
      g: Math.max(0, Math.min(1, emitter.startColor.g + (Math.random() - 0.5) * emitter.colorRandomness)),
      b: Math.max(0, Math.min(1, emitter.startColor.b + (Math.random() - 0.5) * emitter.colorRandomness)),
      a: emitter.startColor.a
    };

    const endColor = {
      r: Math.max(0, Math.min(1, emitter.endColor.r + (Math.random() - 0.5) * emitter.colorRandomness)),
      g: Math.max(0, Math.min(1, emitter.endColor.g + (Math.random() - 0.5) * emitter.colorRandomness)),
      b: Math.max(0, Math.min(1, emitter.endColor.b + (Math.random() - 0.5) * emitter.colorRandomness)),
      a: emitter.endColor.a
    };

    // Calculate rotation
    const rotation = emitter.rotation + (Math.random() - 0.5) * emitter.rotationRandomness;
    const rotationSpeed = emitter.rotationSpeed;

    const particle = {
      particleId,
      emitterId: emitter.emitterId,
      type: emitter.type,
      position: { ...emissionPos },
      velocity: { ...velocity },
      acceleration: { ...emitter.acceleration },
      size: startSize,
      startSize,
      endSize,
      color: { ...startColor },
      startColor,
      endColor,
      rotation,
      rotationSpeed,
      age: 0,
      lifetime,
      normalizedAge: 0,
      texture: emitter.texture,
      material: emitter.material,
      blendMode: emitter.blendMode,
      alive: true,
      visible: true,
      createdAt: currentTime
    };

    this.particles.set(particleId, particle);

    eventManager.emit('particle.particle_created', { 
      particleId, 
      emitterId: emitter.emitterId 
    });

    return particle;
  }

  /**
   * Calculate emission position
   */
  calculateEmissionPosition(emitter) {
    const pos = { ...emitter.position };
    const shapeSize = emitter.emissionShapeSize;

    switch (emitter.emissionShape) {
      case EMISSION_SHAPES.POINT:
        // No offset
        break;

      case EMISSION_SHAPES.SPHERE:
        const radius = shapeSize.x;
        const theta = Math.random() * 2 * Math.PI;
        const phi = Math.random() * Math.PI;
        const r = Math.random() * radius;
        
        pos.x += r * Math.sin(phi) * Math.cos(theta);
        pos.y += r * Math.sin(phi) * Math.sin(theta);
        pos.z += r * Math.cos(phi);
        break;

      case EMISSION_SHAPES.BOX:
        pos.x += (Math.random() - 0.5) * shapeSize.x;
        pos.y += (Math.random() - 0.5) * shapeSize.y;
        pos.z += (Math.random() - 0.5) * shapeSize.z;
        break;

      case EMISSION_SHAPES.CIRCLE:
        const angle = Math.random() * 2 * Math.PI;
        const distance = Math.random() * shapeSize.x;
        
        pos.x += distance * Math.cos(angle);
        pos.z += distance * Math.sin(angle);
        break;

      case EMISSION_SHAPES.CONE:
        const coneAngle = Math.random() * 2 * Math.PI;
        const coneRadius = Math.random() * shapeSize.x;
        const coneHeight = Math.random() * shapeSize.y;
        
        pos.x += coneRadius * Math.cos(coneAngle);
        pos.y += coneHeight;
        pos.z += coneRadius * Math.sin(coneAngle);
        break;

      case EMISSION_SHAPES.LINE:
        const t = Math.random();
        pos.x += t * shapeSize.x;
        pos.y += t * shapeSize.y;
        pos.z += t * shapeSize.z;
        break;
    }

    return pos;
  }

  /**
   * Update particles
   */
  updateParticles(deltaTime) {
    const currentTime = Date.now();
    
    // Update all emitters
    for (const emitter of this.emitters.values()) {
      if (!emitter.enabled) {
        continue;
      }

      // Update emission
      if (emitter.playing) {
        this.updateEmission(emitter, deltaTime);
      }

      // Update emitter particles
      for (let i = emitter.particles.length - 1; i >= 0; i--) {
        const particleId = emitter.particles[i];
        const particle = this.particles.get(particleId);
        
        if (!particle || !particle.alive) {
          emitter.particles.splice(i, 1);
          if (particle) {
            this.particles.delete(particleId);
          }
          continue;
        }

        this.updateParticle(particle, deltaTime);

        // Remove dead particles
        if (particle.age >= particle.lifetime || !particle.alive) {
          particle.alive = false;
          emitter.particles.splice(i, 1);
          this.particles.delete(particleId);
          
          eventManager.emit('particle.particle_died', { 
            particleId, 
            emitterId: emitter.emitterId 
          });
        }
      }

      emitter.lastUpdate = currentTime;
    }

    this.lastUpdate = currentTime;
  }

  /**
   * Update emission
   */
  updateEmission(emitter, deltaTime) {
    if (emitter.emissionRate <= 0) {
      return;
    }

    emitter.emissionTimer += deltaTime;
    
    const emissionInterval = 1000 / emitter.emissionRate; // ms between emissions
    emitter.emissionAccumulator += deltaTime;

    while (emitter.emissionAccumulator >= emissionInterval) {
      this.emitParticles(emitter.emitterId, 1);
      emitter.emissionAccumulator -= emissionInterval;
    }
  }

  /**
   * Update individual particle
   */
  updateParticle(particle, deltaTime) {
    if (!particle.alive) {
      return;
    }

    const dt = deltaTime / 1000; // Convert to seconds

    // Update age
    particle.age += deltaTime;
    particle.normalizedAge = Math.min(particle.age / particle.lifetime, 1.0);

    // Update velocity with acceleration
    particle.velocity.x += particle.acceleration.x * dt;
    particle.velocity.y += particle.acceleration.y * dt;
    particle.velocity.z += particle.acceleration.z * dt;

    // Apply gravity if physics enabled
    if (this.particleSettings.enablePhysics) {
      particle.velocity.x += this.particleSettings.gravity.x * dt;
      particle.velocity.y += this.particleSettings.gravity.y * dt;
      particle.velocity.z += this.particleSettings.gravity.z * dt;
    }

    // Update position
    particle.position.x += particle.velocity.x * dt;
    particle.position.y += particle.velocity.y * dt;
    particle.position.z += particle.velocity.z * dt;

    // Update rotation
    particle.rotation += particle.rotationSpeed * dt;

    // Interpolate size
    particle.size = this.lerp(particle.startSize, particle.endSize, particle.normalizedAge);

    // Interpolate color
    particle.color.r = this.lerp(particle.startColor.r, particle.endColor.r, particle.normalizedAge);
    particle.color.g = this.lerp(particle.startColor.g, particle.endColor.g, particle.normalizedAge);
    particle.color.b = this.lerp(particle.startColor.b, particle.endColor.b, particle.normalizedAge);
    particle.color.a = this.lerp(particle.startColor.a, particle.endColor.a, particle.normalizedAge);

    // Check world bounds
    if (this.particleSettings.enableCollision) {
      this.checkWorldBounds(particle);
    }
  }

  /**
   * Linear interpolation
   */
  lerp(start, end, t) {
    return start + (end - start) * t;
  }

  /**
   * Check world bounds
   */
  checkWorldBounds(particle) {
    const bounds = this.particleSettings.worldBounds;
    
    if (particle.position.x < bounds.min.x || particle.position.x > bounds.max.x ||
        particle.position.y < bounds.min.y || particle.position.y > bounds.max.y ||
        particle.position.z < bounds.min.z || particle.position.z > bounds.max.z) {
      particle.alive = false;
    }
  }

  /**
   * Prewarm emitter
   */
  prewarmEmitter(emitterId) {
    const emitter = this.emitters.get(emitterId);
    if (!emitter) {
      return;
    }

    const prewarmTime = emitter.lifetime;
    const prewarmSteps = 10;
    const stepTime = prewarmTime / prewarmSteps;

    for (let i = 0; i < prewarmSteps; i++) {
      this.updateEmission(emitter, stepTime);
      
      // Update existing particles
      for (const particleId of emitter.particles) {
        const particle = this.particles.get(particleId);
        if (particle) {
          this.updateParticle(particle, stepTime);
        }
      }
    }

    logger.debug('Emitter prewarmed', { 
      emitterId, 
      prewarmTime, 
      particleCount: emitter.particles.length 
    });
  }

  /**
   * Clear emitter particles
   */
  clearEmitterParticles(emitterId) {
    const emitter = this.emitters.get(emitterId);
    if (!emitter) {
      return;
    }

    for (const particleId of emitter.particles) {
      this.particles.delete(particleId);
    }

    emitter.particles = [];
    emitter.totalEmitted = 0;

    eventManager.emit('particle.emitter_particles_cleared', { 
      emitterId, 
      name: emitter.name 
    });

    logger.debug('Emitter particles cleared', { 
      emitterId, 
      name: emitter.name 
    });
  }

  /**
   * Set emitter position
   */
  setEmitterPosition(emitterId, position) {
    const emitter = this.emitters.get(emitterId);
    if (!emitter) {
      throw new Error('Particle emitter not found');
    }

    emitter.position = { ...position };
    emitter.lastUpdate = Date.now();

    eventManager.emit('particle.emitter_position_changed', { 
      emitterId, 
      name: emitter.name, 
      position 
    });

    logger.debug('Emitter position changed', { 
      emitterId, 
      name: emitter.name, 
      position 
    });
  }

  /**
   * Get emitter
   */
  getEmitter(emitterId) {
    return this.emitters.get(emitterId);
  }

  /**
   * Get all emitters
   */
  getAllEmitters() {
    return Array.from(this.emitters.values());
  }

  /**
   * Get all particles
   */
  getAllParticles() {
    return Array.from(this.particles.values());
  }

  /**
   * Get particle statistics
   */
  getParticleStatistics() {
    const emitters = this.getAllEmitters();
    const particles = this.getAllParticles();
    
    const stats = {
      totalEmitters: emitters.length,
      activeEmitters: emitters.filter(e => e.playing).length,
      totalParticles: particles.length,
      aliveParticles: particles.filter(p => p.alive).length,
      maxParticles: this.particleSettings.maxParticles,
      enablePhysics: this.particleSettings.enablePhysics,
      enableCollision: this.particleSettings.enableCollision,
      byType: {},
      byEmitter: {}
    };

    // Group by type
    for (const particle of particles) {
      const type = particle.type;
      if (!stats.byType[type]) {
        stats.byType[type] = 0;
      }
      stats.byType[type]++;
    }

    // Group by emitter
    for (const emitter of emitters) {
      stats.byEmitter[emitter.emitterId] = emitter.particles.length;
    }

    return stats;
  }

  /**
   * Remove emitter
   */
  removeEmitter(emitterId) {
    const emitter = this.emitters.get(emitterId);
    if (!emitter) {
      return;
    }

    // Clear particles
    this.clearEmitterParticles(emitterId);
    
    this.emitters.delete(emitterId);

    eventManager.emit('particle.emitter_removed', { 
      emitterId, 
      name: emitter.name 
    });

    logger.info('Particle emitter removed', { 
      emitterId, 
      name: emitter.name 
    });
  }

  /**
   * Clear all emitters and particles
   */
  clearAll() {
    this.emitters.clear();
    this.particles.clear();
    this.particleGroups.clear();

    eventManager.emit('particle.all_cleared');
    logger.info('All particles and emitters cleared');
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
  EMISSION_SHAPES
};