// Physics system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Physics constants
 */
const PHYSICS_CONSTANTS = {
  GRAVITY: 9.81,
  AIR_DENSITY: 1.225,
  WATER_DENSITY: 1000.0,
  FRICTION_COEFFICIENT: 0.7,
  RESTITUTION: 0.6,
  MAX_VELOCITY: 100.0,
  MAX_ANGULAR_VELOCITY: 10.0
};

/**
 * Collision types
 */
const COLLISION_TYPES = {
  NONE: 'none',
  STATIC: 'static',
  DYNAMIC: 'dynamic',
  KINEMATIC: 'kinematic',
  TRIGGER: 'trigger'
};

/**
 * Shape types
 */
const SHAPE_TYPES = {
  BOX: 'box',
  SPHERE: 'sphere',
  CAPSULE: 'capsule',
  CYLINDER: 'cylinder',
  CONE: 'cone',
  PLANE: 'plane',
  MESH: 'mesh',
  COMPOUND: 'compound'
};

/**
 * Material types
 */
const MATERIAL_TYPES = {
  DEFAULT: 'default',
  METAL: 'metal',
  WOOD: 'wood',
  STONE: 'stone',
  RUBBER: 'rubber',
  ICE: 'ice',
  WATER: 'water',
  SAND: 'sand',
  GRASS: 'grass',
  CONCRETE: 'concrete'
};

/**
 * Force types
 */
const FORCE_TYPES = {
  GRAVITY: 'gravity',
  FRICTION: 'friction',
  DRAG: 'drag',
  BUOYANCY: 'buoyancy',
  SPRING: 'spring',
  DAMPING: 'damping',
  IMPULSE: 'impulse',
  EXPLOSION: 'explosion',
  MAGNETIC: 'magnetic',
  ELECTRIC: 'electric'
};

/**
 * Physics system class
 */
class PhysicsSystem {
  constructor() {
    this.bodies = new Map();
    this.materials = new Map();
    this.forces = new Map();
    this.collisions = new Map();
    this.joints = new Map();
    this.constraints = new Map();
    this.worldSettings = {
      gravity: { x: 0, y: -PHYSICS_CONSTANTS.GRAVITY, z: 0 },
      airDensity: PHYSICS_CONSTANTS.AIR_DENSITY,
      waterDensity: PHYSICS_CONSTANTS.WATER_DENSITY,
      timeStep: 1/60,
      maxSubSteps: 10,
      enableSleeping: true,
      enableCCD: true,
      enableWarmStarting: true,
      enableSplitImpulse: true
    };
    this.initializeDefaultMaterials();
  }

  /**
   * Initialize default materials
   */
  initializeDefaultMaterials() {
    // Default material
    this.addMaterial('default', {
      name: 'Default Material',
      description: 'Default physics material',
      type: MATERIAL_TYPES.DEFAULT,
      density: 1.0,
      friction: 0.5,
      restitution: 0.3,
      linearDamping: 0.01,
      angularDamping: 0.01
    });

    // Metal material
    this.addMaterial('metal', {
      name: 'Metal Material',
      description: 'Metal physics material',
      type: MATERIAL_TYPES.METAL,
      density: 7.8,
      friction: 0.6,
      restitution: 0.1,
      linearDamping: 0.02,
      angularDamping: 0.02
    });

    // Wood material
    this.addMaterial('wood', {
      name: 'Wood Material',
      description: 'Wood physics material',
      type: MATERIAL_TYPES.WOOD,
      density: 0.6,
      friction: 0.7,
      restitution: 0.4,
      linearDamping: 0.05,
      angularDamping: 0.05
    });

    // Stone material
    this.addMaterial('stone', {
      name: 'Stone Material',
      description: 'Stone physics material',
      type: MATERIAL_TYPES.STONE,
      density: 2.6,
      friction: 0.8,
      restitution: 0.2,
      linearDamping: 0.03,
      angularDamping: 0.03
    });

    // Rubber material
    this.addMaterial('rubber', {
      name: 'Rubber Material',
      description: 'Rubber physics material',
      type: MATERIAL_TYPES.RUBBER,
      density: 1.2,
      friction: 0.9,
      restitution: 0.8,
      linearDamping: 0.1,
      angularDamping: 0.1
    });

    // Ice material
    this.addMaterial('ice', {
      name: 'Ice Material',
      description: 'Ice physics material',
      type: MATERIAL_TYPES.ICE,
      density: 0.9,
      friction: 0.1,
      restitution: 0.1,
      linearDamping: 0.01,
      angularDamping: 0.01
    });

    // Water material
    this.addMaterial('water', {
      name: 'Water Material',
      description: 'Water physics material',
      type: MATERIAL_TYPES.WATER,
      density: 1.0,
      friction: 0.0,
      restitution: 0.0,
      linearDamping: 0.5,
      angularDamping: 0.5
    });

    // Sand material
    this.addMaterial('sand', {
      name: 'Sand Material',
      description: 'Sand physics material',
      type: MATERIAL_TYPES.SAND,
      density: 1.6,
      friction: 1.0,
      restitution: 0.0,
      linearDamping: 0.2,
      angularDamping: 0.2
    });

    // Grass material
    this.addMaterial('grass', {
      name: 'Grass Material',
      description: 'Grass physics material',
      type: MATERIAL_TYPES.GRASS,
      density: 0.3,
      friction: 0.6,
      restitution: 0.1,
      linearDamping: 0.08,
      angularDamping: 0.08
    });

    // Concrete material
    this.addMaterial('concrete', {
      name: 'Concrete Material',
      description: 'Concrete physics material',
      type: MATERIAL_TYPES.CONCRETE,
      density: 2.4,
      friction: 0.7,
      restitution: 0.3,
      linearDamping: 0.02,
      angularDamping: 0.02
    });

    logger.info('Physics system initialized with default materials');
  }

  /**
   * Add material
   */
  addMaterial(materialId, materialData) {
    const material = {
      materialId,
      name: materialData.name,
      description: materialData.description,
      type: materialData.type,
      density: materialData.density || 1.0,
      friction: materialData.friction || 0.5,
      restitution: materialData.restitution || 0.3,
      linearDamping: materialData.linearDamping || 0.01,
      angularDamping: materialData.angularDamping || 0.01,
      createdAt: Date.now()
    };

    this.materials.set(materialId, material);
    logger.info('Physics material added', { materialId, name: material.name });
  }

  /**
   * Create physics body
   */
  createBody(bodyId, options = {}) {
    const body = {
      bodyId,
      type: options.type || COLLISION_TYPES.DYNAMIC,
      shape: options.shape || SHAPE_TYPES.BOX,
      position: options.position || { x: 0, y: 0, z: 0 },
      rotation: options.rotation || { x: 0, y: 0, z: 0 },
      velocity: options.velocity || { x: 0, y: 0, z: 0 },
      angularVelocity: options.angularVelocity || { x: 0, y: 0, z: 0 },
      mass: options.mass || 1.0,
      material: options.material || 'default',
      size: options.size || { x: 1, y: 1, z: 1 },
      radius: options.radius || 0.5,
      height: options.height || 1.0,
      enabled: options.enabled !== false,
      visible: options.visible !== false,
      castShadow: options.castShadow !== false,
      receiveShadow: options.receiveShadow !== false,
      isTrigger: options.isTrigger || false,
      isStatic: options.isStatic || false,
      isKinematic: options.isKinematic || false,
      metadata: options.metadata || {},
      createdAt: Date.now(),
      lastUpdate: Date.now()
    };

    this.bodies.set(bodyId, body);

    // Emit body created event
    eventManager.emit('physics.body_created', {
      bodyId,
      type: body.type,
      shape: body.shape
    });

    logger.info('Physics body created', {
      bodyId,
      type: body.type,
      shape: body.shape
    });

    return body;
  }

  /**
   * Update body
   */
  updateBody(bodyId, updates) {
    const body = this.bodies.get(bodyId);
    if (!body) {
      throw new Error('Physics body not found');
    }

    // Update properties
    Object.assign(body, updates);
    body.lastUpdate = Date.now();

    // Emit body updated event
    eventManager.emit('physics.body_updated', {
      bodyId,
      type: body.type
    });

    logger.debug('Physics body updated', {
      bodyId,
      type: body.type
    });
  }

  /**
   * Set body position
   */
  setBodyPosition(bodyId, position) {
    const body = this.bodies.get(bodyId);
    if (!body) {
      throw new Error('Physics body not found');
    }

    body.position = { ...position };

    // Emit body position changed event
    eventManager.emit('physics.body_position_changed', {
      bodyId,
      type: body.type,
      position
    });

    logger.debug('Body position changed', {
      bodyId,
      type: body.type,
      position
    });
  }

  /**
   * Set body rotation
   */
  setBodyRotation(bodyId, rotation) {
    const body = this.bodies.get(bodyId);
    if (!body) {
      throw new Error('Physics body not found');
    }

    body.rotation = { ...rotation };

    // Emit body rotation changed event
    eventManager.emit('physics.body_rotation_changed', {
      bodyId,
      type: body.type,
      rotation
    });

    logger.debug('Body rotation changed', {
      bodyId,
      type: body.type,
      rotation
    });
  }

  /**
   * Set body velocity
   */
  setBodyVelocity(bodyId, velocity) {
    const body = this.bodies.get(bodyId);
    if (!body) {
      throw new Error('Physics body not found');
    }

    body.velocity = { ...velocity };

    // Emit body velocity changed event
    eventManager.emit('physics.body_velocity_changed', {
      bodyId,
      type: body.type,
      velocity
    });

    logger.debug('Body velocity changed', {
      bodyId,
      type: body.type,
      velocity
    });
  }

  /**
   * Set body angular velocity
   */
  setBodyAngularVelocity(bodyId, angularVelocity) {
    const body = this.bodies.get(bodyId);
    if (!body) {
      throw new Error('Physics body not found');
    }

    body.angularVelocity = { ...angularVelocity };

    // Emit body angular velocity changed event
    eventManager.emit('physics.body_angular_velocity_changed', {
      bodyId,
      type: body.type,
      angularVelocity
    });

    logger.debug('Body angular velocity changed', {
      bodyId,
      type: body.type,
      angularVelocity
    });
  }

  /**
   * Apply force to body
   */
  applyForce(bodyId, force, position = null) {
    const body = this.bodies.get(bodyId);
    if (!body) {
      throw new Error('Physics body not found');
    }

    // Apply force to velocity
    body.velocity.x += force.x / body.mass;
    body.velocity.y += force.y / body.mass;
    body.velocity.z += force.z / body.mass;

    // Emit force applied event
    eventManager.emit('physics.force_applied', {
      bodyId,
      type: body.type,
      force,
      position
    });

    logger.debug('Force applied to body', {
      bodyId,
      type: body.type,
      force,
      position
    });
  }

  /**
   * Apply impulse to body
   */
  applyImpulse(bodyId, impulse, position = null) {
    const body = this.bodies.get(bodyId);
    if (!body) {
      throw new Error('Physics body not found');
    }

    // Apply impulse to velocity
    body.velocity.x += impulse.x / body.mass;
    body.velocity.y += impulse.y / body.mass;
    body.velocity.z += impulse.z / body.mass;

    // Emit impulse applied event
    eventManager.emit('physics.impulse_applied', {
      bodyId,
      type: body.type,
      impulse,
      position
    });

    logger.debug('Impulse applied to body', {
      bodyId,
      type: body.type,
      impulse,
      position
    });
  }

  /**
   * Apply torque to body
   */
  applyTorque(bodyId, torque) {
    const body = this.bodies.get(bodyId);
    if (!body) {
      throw new Error('Physics body not found');
    }

    // Apply torque to angular velocity
    body.angularVelocity.x += torque.x / body.mass;
    body.angularVelocity.y += torque.y / body.mass;
    body.angularVelocity.z += torque.z / body.mass;

    // Emit torque applied event
    eventManager.emit('physics.torque_applied', {
      bodyId,
      type: body.type,
      torque
    });

    logger.debug('Torque applied to body', {
      bodyId,
      type: body.type,
      torque
    });
  }

  /**
   * Create joint
   */
  createJoint(jointId, options = {}) {
    const joint = {
      jointId,
      type: options.type || 'fixed',
      bodyA: options.bodyA,
      bodyB: options.bodyB,
      anchorA: options.anchorA || { x: 0, y: 0, z: 0 },
      anchorB: options.anchorB || { x: 0, y: 0, z: 0 },
      axis: options.axis || { x: 0, y: 1, z: 0 },
      limits: options.limits || { min: -Math.PI, max: Math.PI },
      spring: options.spring || { stiffness: 0, damping: 0 },
      motor: options.motor || { enabled: false, force: 0, velocity: 0 },
      enabled: options.enabled !== false,
      metadata: options.metadata || {},
      createdAt: Date.now()
    };

    this.joints.set(jointId, joint);

    // Emit joint created event
    eventManager.emit('physics.joint_created', {
      jointId,
      type: joint.type,
      bodyA: joint.bodyA,
      bodyB: joint.bodyB
    });

    logger.info('Physics joint created', {
      jointId,
      type: joint.type,
      bodyA: joint.bodyA,
      bodyB: joint.bodyB
    });

    return joint;
  }

  /**
   * Create constraint
   */
  createConstraint(constraintId, options = {}) {
    const constraint = {
      constraintId,
      type: options.type || 'distance',
      bodyA: options.bodyA,
      bodyB: options.bodyB,
      pointA: options.pointA || { x: 0, y: 0, z: 0 },
      pointB: options.pointB || { x: 0, y: 0, z: 0 },
      distance: options.distance || 1.0,
      stiffness: options.stiffness || 1.0,
      damping: options.damping || 0.1,
      enabled: options.enabled !== false,
      metadata: options.metadata || {},
      createdAt: Date.now()
    };

    this.constraints.set(constraintId, constraint);

    // Emit constraint created event
    eventManager.emit('physics.constraint_created', {
      constraintId,
      type: constraint.type,
      bodyA: constraint.bodyA,
      bodyB: constraint.bodyB
    });

    logger.info('Physics constraint created', {
      constraintId,
      type: constraint.type,
      bodyA: constraint.bodyA,
      bodyB: constraint.bodyB
    });

    return constraint;
  }

  /**
   * Check collision between two bodies
   */
  checkCollision(bodyAId, bodyBId) {
    const bodyA = this.bodies.get(bodyAId);
    const bodyB = this.bodies.get(bodyBId);

    if (!bodyA || !bodyB) {
      return false;
    }

    // Simple AABB collision detection
    const collision = this.checkAABBCollision(bodyA, bodyB);
    
    if (collision) {
      // Emit collision event
      eventManager.emit('physics.collision_detected', {
        bodyA: bodyAId,
        bodyB: bodyBId,
        type: bodyA.type,
        shape: bodyA.shape
      });

      logger.debug('Collision detected', {
        bodyA: bodyAId,
        bodyB: bodyBId,
        type: bodyA.type,
        shape: bodyA.shape
      });
    }

    return collision;
  }

  /**
   * Check AABB collision
   */
  checkAABBCollision(bodyA, bodyB) {
    const aMin = {
      x: bodyA.position.x - bodyA.size.x / 2,
      y: bodyA.position.y - bodyA.size.y / 2,
      z: bodyA.position.z - bodyA.size.z / 2
    };
    const aMax = {
      x: bodyA.position.x + bodyA.size.x / 2,
      y: bodyA.position.y + bodyA.size.y / 2,
      z: bodyA.position.z + bodyA.size.z / 2
    };

    const bMin = {
      x: bodyB.position.x - bodyB.size.x / 2,
      y: bodyB.position.y - bodyB.size.y / 2,
      z: bodyB.position.z - bodyB.size.z / 2
    };
    const bMax = {
      x: bodyB.position.x + bodyB.size.x / 2,
      y: bodyB.position.y + bodyB.size.y / 2,
      z: bodyB.position.z + bodyB.size.z / 2
    };

    return (aMin.x <= bMax.x && aMax.x >= bMin.x) &&
           (aMin.y <= bMax.y && aMax.y >= bMin.y) &&
           (aMin.z <= bMax.z && aMax.z >= bMin.z);
  }

  /**
   * Update physics simulation
   */
  updatePhysics(deltaTime) {
    // Update all bodies
    for (const body of this.bodies.values()) {
      if (!body.enabled) continue;

      // Apply gravity
      if (body.type === COLLISION_TYPES.DYNAMIC) {
        body.velocity.y += this.worldSettings.gravity.y * deltaTime;
      }

      // Update position
      body.position.x += body.velocity.x * deltaTime;
      body.position.y += body.velocity.y * deltaTime;
      body.position.z += body.velocity.z * deltaTime;

      // Update rotation
      body.rotation.x += body.angularVelocity.x * deltaTime;
      body.rotation.y += body.angularVelocity.y * deltaTime;
      body.rotation.z += body.angularVelocity.z * deltaTime;

      // Apply damping
      body.velocity.x *= (1 - body.linearDamping);
      body.velocity.y *= (1 - body.linearDamping);
      body.velocity.z *= (1 - body.linearDamping);
      body.angularVelocity.x *= (1 - body.angularDamping);
      body.angularVelocity.y *= (1 - body.angularDamping);
      body.angularVelocity.z *= (1 - body.angularDamping);

      // Clamp velocities
      const speed = Math.sqrt(body.velocity.x ** 2 + body.velocity.y ** 2 + body.velocity.z ** 2);
      if (speed > PHYSICS_CONSTANTS.MAX_VELOCITY) {
        const factor = PHYSICS_CONSTANTS.MAX_VELOCITY / speed;
        body.velocity.x *= factor;
        body.velocity.y *= factor;
        body.velocity.z *= factor;
      }

      const angularSpeed = Math.sqrt(body.angularVelocity.x ** 2 + body.angularVelocity.y ** 2 + body.angularVelocity.z ** 2);
      if (angularSpeed > PHYSICS_CONSTANTS.MAX_ANGULAR_VELOCITY) {
        const factor = PHYSICS_CONSTANTS.MAX_ANGULAR_VELOCITY / angularSpeed;
        body.angularVelocity.x *= factor;
        body.angularVelocity.y *= factor;
        body.angularVelocity.z *= factor;
      }

      body.lastUpdate = Date.now();
    }

    // Check collisions
    this.checkAllCollisions();
  }

  /**
   * Check all collisions
   */
  checkAllCollisions() {
    const bodies = Array.from(this.bodies.values());
    
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const bodyA = bodies[i];
        const bodyB = bodies[j];
        
        if (bodyA.enabled && bodyB.enabled) {
          this.checkCollision(bodyA.bodyId, bodyB.bodyId);
        }
      }
    }
  }

  /**
   * Get body
   */
  getBody(bodyId) {
    return this.bodies.get(bodyId);
  }

  /**
   * Get all bodies
   */
  getAllBodies() {
    return Array.from(this.bodies.values());
  }

  /**
   * Get bodies by type
   */
  getBodiesByType(type) {
    return Array.from(this.bodies.values())
      .filter(body => body.type === type);
  }

  /**
   * Get physics statistics
   */
  getPhysicsStatistics() {
    const bodies = this.getAllBodies();
    const joints = Array.from(this.joints.values());
    const constraints = Array.from(this.constraints.values());
    const materials = Array.from(this.materials.values());
    
    const stats = {
      totalBodies: bodies.length,
      dynamicBodies: bodies.filter(b => b.type === COLLISION_TYPES.DYNAMIC).length,
      staticBodies: bodies.filter(b => b.type === COLLISION_TYPES.STATIC).length,
      kinematicBodies: bodies.filter(b => b.type === COLLISION_TYPES.KINEMATIC).length,
      triggerBodies: bodies.filter(b => b.isTrigger).length,
      totalJoints: joints.length,
      totalConstraints: constraints.length,
      totalMaterials: materials.length,
      byShape: {},
      byMaterial: {},
      averageMass: 0,
      averageVelocity: 0,
      totalKineticEnergy: 0
    };

    // Group by shape
    for (const body of bodies) {
      const shape = body.shape;
      if (!stats.byShape[shape]) {
        stats.byShape[shape] = 0;
      }
      stats.byShape[shape]++;
    }

    // Group by material
    for (const body of bodies) {
      const material = body.material;
      if (!stats.byMaterial[material]) {
        stats.byMaterial[material] = 0;
      }
      stats.byMaterial[material]++;
    }

    // Calculate averages
    if (bodies.length > 0) {
      stats.averageMass = bodies.reduce((sum, b) => sum + b.mass, 0) / bodies.length;
      
      const totalVelocity = bodies.reduce((sum, b) => {
        const speed = Math.sqrt(b.velocity.x ** 2 + b.velocity.y ** 2 + b.velocity.z ** 2);
        return sum + speed;
      }, 0);
      stats.averageVelocity = totalVelocity / bodies.length;

      stats.totalKineticEnergy = bodies.reduce((sum, b) => {
        const speed = Math.sqrt(b.velocity.x ** 2 + b.velocity.y ** 2 + b.velocity.z ** 2);
        return sum + 0.5 * b.mass * speed ** 2;
      }, 0);
    }

    return stats;
  }

  /**
   * Remove body
   */
  removeBody(bodyId) {
    const body = this.bodies.get(bodyId);
    if (body) {
      // Remove related joints and constraints
      for (const joint of this.joints.values()) {
        if (joint.bodyA === bodyId || joint.bodyB === bodyId) {
          this.joints.delete(joint.jointId);
        }
      }

      for (const constraint of this.constraints.values()) {
        if (constraint.bodyA === bodyId || constraint.bodyB === bodyId) {
          this.constraints.delete(constraint.constraintId);
        }
      }

      this.bodies.delete(bodyId);
      
      // Emit body removed event
      eventManager.emit('physics.body_removed', {
        bodyId,
        type: body.type
      });

      logger.info('Physics body removed', { bodyId, type: body.type });
    }
  }

  /**
   * Clear all bodies
   */
  clearAllBodies() {
    this.bodies.clear();
    this.joints.clear();
    this.constraints.clear();
    logger.info('All physics bodies cleared');
  }
}

/**
 * Create physics system instance
 */
const physicsSystem = new PhysicsSystem();

module.exports = {
  PhysicsSystem,
  physicsSystem,
  PHYSICS_CONSTANTS,
  COLLISION_TYPES,
  SHAPE_TYPES,
  MATERIAL_TYPES,
  FORCE_TYPES
};