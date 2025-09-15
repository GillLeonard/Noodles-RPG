// Physics system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Physics types
 */
const PHYSICS_TYPES = {
  RIGID_BODY: 'rigid_body',
  SOFT_BODY: 'soft_body',
  PARTICLE: 'particle',
  FLUID: 'fluid',
  CLOTH: 'cloth',
  ROPE: 'rope',
  CHAIN: 'chain'
};

/**
 * Collision types
 */
const COLLISION_TYPES = {
  SPHERE: 'sphere',
  BOX: 'box',
  PLANE: 'plane',
  MESH: 'mesh',
  CAPSULE: 'capsule',
  CYLINDER: 'cylinder',
  CONE: 'cone'
};

/**
 * Physics states
 */
const PHYSICS_STATES = {
  STATIC: 'static',
  DYNAMIC: 'dynamic',
  KINEMATIC: 'kinematic',
  SLEEPING: 'sleeping',
  FROZEN: 'frozen'
};

/**
 * Physics system class
 */
class PhysicsSystem {
  constructor() {
    this.bodies = new Map();
    this.collisions = new Map();
    this.constraints = new Map();
    this.forces = new Map();
    this.physicsConfigs = new Map();
    this.initializeDefaultConfigs();
  }

  /**
   * Initialize default physics configurations
   */
  initializeDefaultConfigs() {
    // Rigid body configuration
    this.addPhysicsConfig('rigid_body', {
      name: 'Rigid Body Physics',
      description: 'Configuration for rigid body physics',
      type: PHYSICS_TYPES.RIGID_BODY,
      enabled: true,
      gravity: { x: 0, y: -9.81, z: 0 },
      damping: 0.99,
      restitution: 0.6,
      friction: 0.5,
      mass: 1.0,
      inertia: { x: 1, y: 1, z: 1 }
    });

    // Particle system configuration
    this.addPhysicsConfig('particle', {
      name: 'Particle Physics',
      description: 'Configuration for particle physics',
      type: PHYSICS_TYPES.PARTICLE,
      enabled: true,
      gravity: { x: 0, y: -9.81, z: 0 },
      damping: 0.98,
      restitution: 0.3,
      friction: 0.2,
      mass: 0.1,
      lifetime: 5.0,
      emissionRate: 100
    });

    // Soft body configuration
    this.addPhysicsConfig('soft_body', {
      name: 'Soft Body Physics',
      description: 'Configuration for soft body physics',
      type: PHYSICS_TYPES.SOFT_BODY,
      enabled: true,
      gravity: { x: 0, y: -9.81, z: 0 },
      damping: 0.95,
      restitution: 0.4,
      friction: 0.7,
      mass: 0.5,
      stiffness: 0.8,
      damping: 0.1
    });

    // Fluid configuration
    this.addPhysicsConfig('fluid', {
      name: 'Fluid Physics',
      description: 'Configuration for fluid physics',
      type: PHYSICS_TYPES.FLUID,
      enabled: true,
      gravity: { x: 0, y: -9.81, z: 0 },
      viscosity: 0.1,
      density: 1000,
      pressure: 101325,
      temperature: 293.15
    });

    logger.info('Physics system initialized with default configurations');
  }

  /**
   * Add physics configuration
   */
  addPhysicsConfig(configId, configData) {
    const config = {
      configId,
      name: configData.name,
      description: configData.description,
      type: configData.type,
      enabled: configData.enabled !== false,
      gravity: configData.gravity || { x: 0, y: -9.81, z: 0 },
      damping: configData.damping || 0.99,
      restitution: configData.restitution || 0.6,
      friction: configData.friction || 0.5,
      mass: configData.mass || 1.0,
      inertia: configData.inertia || { x: 1, y: 1, z: 1 },
      createdAt: Date.now()
    };

    this.physicsConfigs.set(configId, config);
    logger.info('Physics configuration added', { configId, name: config.name });
  }

  /**
   * Create physics body
   */
  createPhysicsBody(bodyId, configId, options = {}) {
    const config = this.physicsConfigs.get(configId);
    if (!config) {
      throw new Error('Physics configuration not found');
    }

    if (!config.enabled) {
      throw new Error('Physics configuration is disabled');
    }

    const body = {
      bodyId,
      configId,
      type: config.type,
      state: PHYSICS_STATES.DYNAMIC,
      position: options.position || { x: 0, y: 0, z: 0 },
      rotation: options.rotation || { x: 0, y: 0, z: 0 },
      velocity: options.velocity || { x: 0, y: 0, z: 0 },
      angularVelocity: options.angularVelocity || { x: 0, y: 0, z: 0 },
      acceleration: { x: 0, y: 0, z: 0 },
      angularAcceleration: { x: 0, y: 0, z: 0 },
      mass: options.mass || config.mass,
      inertia: options.inertia || config.inertia,
      damping: options.damping || config.damping,
      restitution: options.restitution || config.restitution,
      friction: options.friction || config.friction,
      collisionType: options.collisionType || COLLISION_TYPES.SPHERE,
      collisionData: options.collisionData || {},
      forces: [],
      constraints: [],
      createdAt: Date.now(),
      lastUpdate: Date.now()
    };

    this.bodies.set(bodyId, body);

    // Emit body created event
    eventManager.emit('physics.body_created', {
      bodyId,
      configId,
      type: config.type
    });

    logger.info('Physics body created', {
      bodyId,
      configId,
      type: config.type
    });

    return body;
  }

  /**
   * Update physics body
   */
  updatePhysicsBody(bodyId, deltaTime) {
    const body = this.bodies.get(bodyId);
    if (!body) return;

    if (body.state === PHYSICS_STATES.STATIC || body.state === PHYSICS_STATES.SLEEPING) {
      return;
    }

    // Apply forces
    this.applyForces(body, deltaTime);

    // Update position and velocity
    this.updatePosition(body, deltaTime);
    this.updateRotation(body, deltaTime);

    // Check for collisions
    this.checkCollisions(body);

    // Apply damping
    this.applyDamping(body, deltaTime);

    body.lastUpdate = Date.now();
  }

  /**
   * Apply forces to body
   */
  applyForces(body, deltaTime) {
    const config = this.physicsConfigs.get(body.configId);
    if (!config) return;

    // Apply gravity
    if (config.gravity) {
      body.acceleration.x += config.gravity.x;
      body.acceleration.y += config.gravity.y;
      body.acceleration.z += config.gravity.z;
    }

    // Apply external forces
    for (const force of body.forces) {
      body.acceleration.x += force.x / body.mass;
      body.acceleration.y += force.y / body.mass;
      body.acceleration.z += force.z / body.mass;
    }

    // Clear forces
    body.forces = [];
  }

  /**
   * Update position
   */
  updatePosition(body, deltaTime) {
    // Update velocity
    body.velocity.x += body.acceleration.x * deltaTime;
    body.velocity.y += body.acceleration.y * deltaTime;
    body.velocity.z += body.acceleration.z * deltaTime;

    // Update position
    body.position.x += body.velocity.x * deltaTime;
    body.position.y += body.velocity.y * deltaTime;
    body.position.z += body.velocity.z * deltaTime;

    // Reset acceleration
    body.acceleration.x = 0;
    body.acceleration.y = 0;
    body.acceleration.z = 0;
  }

  /**
   * Update rotation
   */
  updateRotation(body, deltaTime) {
    // Update angular velocity
    body.angularVelocity.x += body.angularAcceleration.x * deltaTime;
    body.angularVelocity.y += body.angularAcceleration.y * deltaTime;
    body.angularVelocity.z += body.angularAcceleration.z * deltaTime;

    // Update rotation
    body.rotation.x += body.angularVelocity.x * deltaTime;
    body.rotation.y += body.angularVelocity.y * deltaTime;
    body.rotation.z += body.angularVelocity.z * deltaTime;

    // Reset angular acceleration
    body.angularAcceleration.x = 0;
    body.angularAcceleration.y = 0;
    body.angularAcceleration.z = 0;
  }

  /**
   * Check collisions
   */
  checkCollisions(body) {
    for (const otherBody of this.bodies.values()) {
      if (otherBody.bodyId === body.bodyId) continue;

      const collision = this.detectCollision(body, otherBody);
      if (collision) {
        this.handleCollision(body, otherBody, collision);
      }
    }
  }

  /**
   * Detect collision between two bodies
   */
  detectCollision(body1, body2) {
    const distance = this.calculateDistance(body1.position, body2.position);
    const minDistance = this.getMinDistance(body1, body2);

    if (distance < minDistance) {
      return {
        body1: body1.bodyId,
        body2: body2.bodyId,
        distance,
        minDistance,
        normal: this.calculateCollisionNormal(body1.position, body2.position),
        point: this.calculateCollisionPoint(body1.position, body2.position)
      };
    }

    return null;
  }

  /**
   * Handle collision
   */
  handleCollision(body1, body2, collision) {
    // Calculate collision response
    const response = this.calculateCollisionResponse(body1, body2, collision);

    // Apply collision response
    this.applyCollisionResponse(body1, body2, response);

    // Emit collision event
    eventManager.emit('physics.collision', {
      body1: body1.bodyId,
      body2: body2.bodyId,
      collision,
      response
    });

    logger.debug('Collision detected', {
      body1: body1.bodyId,
      body2: body2.bodyId,
      distance: collision.distance
    });
  }

  /**
   * Calculate collision response
   */
  calculateCollisionResponse(body1, body2, collision) {
    const relativeVelocity = {
      x: body1.velocity.x - body2.velocity.x,
      y: body1.velocity.y - body2.velocity.y,
      z: body1.velocity.z - body2.velocity.z
    };

    const velocityAlongNormal = this.dotProduct(relativeVelocity, collision.normal);

    if (velocityAlongNormal > 0) {
      return null; // Objects are separating
    }

    const restitution = Math.min(body1.restitution, body2.restitution);
    const impulse = -(1 + restitution) * velocityAlongNormal;
    const totalMass = body1.mass + body2.mass;

    return {
      impulse: impulse / totalMass,
      normal: collision.normal
    };
  }

  /**
   * Apply collision response
   */
  applyCollisionResponse(body1, body2, response) {
    if (!response) return;

    const impulse1 = {
      x: response.impulse * response.normal.x * body1.mass,
      y: response.impulse * response.normal.y * body1.mass,
      z: response.impulse * response.normal.z * body1.mass
    };

    const impulse2 = {
      x: -response.impulse * response.normal.x * body2.mass,
      y: -response.impulse * response.normal.y * body2.mass,
      z: -response.impulse * response.normal.z * body2.mass
    };

    // Apply impulses
    body1.velocity.x += impulse1.x / body1.mass;
    body1.velocity.y += impulse1.y / body1.mass;
    body1.velocity.z += impulse1.z / body1.mass;

    body2.velocity.x += impulse2.x / body2.mass;
    body2.velocity.y += impulse2.y / body2.mass;
    body2.velocity.z += impulse2.z / body2.mass;
  }

  /**
   * Apply damping
   */
  applyDamping(body, deltaTime) {
    const damping = Math.pow(body.damping, deltaTime);
    
    body.velocity.x *= damping;
    body.velocity.y *= damping;
    body.velocity.z *= damping;

    body.angularVelocity.x *= damping;
    body.angularVelocity.y *= damping;
    body.angularVelocity.z *= damping;
  }

  /**
   * Add force to body
   */
  addForce(bodyId, force) {
    const body = this.bodies.get(bodyId);
    if (body) {
      body.forces.push(force);
      logger.debug('Force added to body', { bodyId, force });
    }
  }

  /**
   * Set body position
   */
  setBodyPosition(bodyId, position) {
    const body = this.bodies.get(bodyId);
    if (body) {
      body.position = { ...position };
      logger.debug('Body position set', { bodyId, position });
    }
  }

  /**
   * Set body velocity
   */
  setBodyVelocity(bodyId, velocity) {
    const body = this.bodies.get(bodyId);
    if (body) {
      body.velocity = { ...velocity };
      logger.debug('Body velocity set', { bodyId, velocity });
    }
  }

  /**
   * Set body state
   */
  setBodyState(bodyId, state) {
    const body = this.bodies.get(bodyId);
    if (body) {
      body.state = state;
      logger.debug('Body state set', { bodyId, state });
    }
  }

  /**
   * Get physics body
   */
  getPhysicsBody(bodyId) {
    return this.bodies.get(bodyId);
  }

  /**
   * Get all physics bodies
   */
  getAllPhysicsBodies() {
    return Array.from(this.bodies.values());
  }

  /**
   * Get physics bodies by type
   */
  getPhysicsBodiesByType(type) {
    return Array.from(this.bodies.values())
      .filter(body => body.type === type);
  }

  /**
   * Get physics bodies by state
   */
  getPhysicsBodiesByState(state) {
    return Array.from(this.bodies.values())
      .filter(body => body.state === state);
  }

  /**
   * Get physics statistics
   */
  getPhysicsStatistics() {
    const bodies = this.getAllPhysicsBodies();
    const configs = Array.from(this.physicsConfigs.values());
    
    const stats = {
      totalBodies: bodies.length,
      staticBodies: bodies.filter(b => b.state === PHYSICS_STATES.STATIC).length,
      dynamicBodies: bodies.filter(b => b.state === PHYSICS_STATES.DYNAMIC).length,
      kinematicBodies: bodies.filter(b => b.state === PHYSICS_STATES.KINEMATIC).length,
      sleepingBodies: bodies.filter(b => b.state === PHYSICS_STATES.SLEEPING).length,
      totalConfigs: configs.length,
      enabledConfigs: configs.filter(c => c.enabled).length,
      byType: {},
      byState: {},
      totalCollisions: 0,
      averageVelocity: { x: 0, y: 0, z: 0 }
    };

    // Group by type
    for (const body of bodies) {
      const type = body.type;
      if (!stats.byType[type]) {
        stats.byType[type] = 0;
      }
      stats.byType[type]++;
    }

    // Group by state
    for (const body of bodies) {
      const state = body.state;
      if (!stats.byState[state]) {
        stats.byState[state] = 0;
      }
      stats.byState[state]++;
    }

    // Calculate average velocity
    if (bodies.length > 0) {
      stats.averageVelocity.x = bodies.reduce((sum, b) => sum + b.velocity.x, 0) / bodies.length;
      stats.averageVelocity.y = bodies.reduce((sum, b) => sum + b.velocity.y, 0) / bodies.length;
      stats.averageVelocity.z = bodies.reduce((sum, b) => sum + b.velocity.z, 0) / bodies.length;
    }

    return stats;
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
   * Get minimum distance between two bodies
   */
  getMinDistance(body1, body2) {
    // Simplified collision detection
    const radius1 = body1.collisionData.radius || 1.0;
    const radius2 = body2.collisionData.radius || 1.0;
    return radius1 + radius2;
  }

  /**
   * Calculate collision normal
   */
  calculateCollisionNormal(pos1, pos2) {
    const dx = pos2.x - pos1.x;
    const dy = pos2.y - pos1.y;
    const dz = pos2.z - pos1.z;
    const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
    
    return {
      x: dx / length,
      y: dy / length,
      z: dz / length
    };
  }

  /**
   * Calculate collision point
   */
  calculateCollisionPoint(pos1, pos2) {
    return {
      x: (pos1.x + pos2.x) / 2,
      y: (pos1.y + pos2.y) / 2,
      z: (pos1.z + pos2.z) / 2
    };
  }

  /**
   * Calculate dot product
   */
  dotProduct(vec1, vec2) {
    return vec1.x * vec2.x + vec1.y * vec2.y + vec1.z * vec2.z;
  }

  /**
   * Remove physics body
   */
  removePhysicsBody(bodyId) {
    const body = this.bodies.get(bodyId);
    if (body) {
      this.bodies.delete(bodyId);
      
      // Emit body removed event
      eventManager.emit('physics.body_removed', {
        bodyId,
        type: body.type
      });

      logger.info('Physics body removed', {
        bodyId,
        type: body.type
      });
    }
  }

  /**
   * Update all physics bodies
   */
  updateAllPhysicsBodies(deltaTime) {
    for (const body of this.bodies.values()) {
      this.updatePhysicsBody(body.bodyId, deltaTime);
    }
  }
}

/**
 * Create physics system instance
 */
const physicsSystem = new PhysicsSystem();

module.exports = {
  PhysicsSystem,
  physicsSystem,
  PHYSICS_TYPES,
  COLLISION_TYPES,
  PHYSICS_STATES
};
