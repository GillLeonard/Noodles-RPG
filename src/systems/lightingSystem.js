// Lighting system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Light types
 */
const LIGHT_TYPES = {
  DIRECTIONAL: 'directional',
  POINT: 'point',
  SPOT: 'spot',
  AREA: 'area',
  AMBIENT: 'ambient',
  HEMISPHERE: 'hemisphere',
  RECTANGLE: 'rectangle',
  DISK: 'disk',
  TUBE: 'tube'
};

/**
 * Light states
 */
const LIGHT_STATES = {
  ON: 'on',
  OFF: 'off',
  FADING: 'fading',
  FLICKERING: 'flickering',
  PULSING: 'pulsing'
};

/**
 * Shadow types
 */
const SHADOW_TYPES = {
  NONE: 'none',
  HARD: 'hard',
  SOFT: 'soft',
  PCF: 'pcf',
  VSM: 'vsm',
  ESM: 'esm'
};

/**
 * Lighting system class
 */
class LightingSystem {
  constructor() {
    this.lights = new Map();
    this.lightConfigs = new Map();
    this.lightGroups = new Map();
    this.shadowMaps = new Map();
    this.lightingHistory = [];
    this.initializeDefaultConfigs();
  }

  /**
   * Initialize default lighting configurations
   */
  initializeDefaultConfigs() {
    // Directional light configuration
    this.addLightConfig('directional', {
      name: 'Directional Light',
      description: 'Configuration for directional lights (sun, moon)',
      type: LIGHT_TYPES.DIRECTIONAL,
      enabled: true,
      color: { r: 1.0, g: 1.0, b: 1.0 },
      intensity: 1.0,
      direction: { x: 0, y: -1, z: 0 },
      shadowType: SHADOW_TYPES.SOFT,
      shadowBias: 0.001,
      shadowRadius: 1.0,
      shadowMapSize: 2048,
      shadowCascadeCount: 4,
      shadowCascadeSplits: [0.1, 0.25, 0.5, 1.0]
    });

    // Point light configuration
    this.addLightConfig('point', {
      name: 'Point Light',
      description: 'Configuration for point lights (lamps, torches)',
      type: LIGHT_TYPES.POINT,
      enabled: true,
      color: { r: 1.0, g: 0.8, b: 0.6 },
      intensity: 1.0,
      position: { x: 0, y: 0, z: 0 },
      range: 10.0,
      attenuation: { constant: 1.0, linear: 0.09, quadratic: 0.032 },
      shadowType: SHADOW_TYPES.SOFT,
      shadowBias: 0.001,
      shadowRadius: 1.0,
      shadowMapSize: 1024
    });

    // Spot light configuration
    this.addLightConfig('spot', {
      name: 'Spot Light',
      description: 'Configuration for spot lights (flashlights, stage lights)',
      type: LIGHT_TYPES.SPOT,
      enabled: true,
      color: { r: 1.0, g: 1.0, b: 1.0 },
      intensity: 1.0,
      position: { x: 0, y: 0, z: 0 },
      direction: { x: 0, y: -1, z: 0 },
      range: 15.0,
      innerConeAngle: 30.0,
      outerConeAngle: 45.0,
      attenuation: { constant: 1.0, linear: 0.09, quadratic: 0.032 },
      shadowType: SHADOW_TYPES.SOFT,
      shadowBias: 0.001,
      shadowRadius: 1.0,
      shadowMapSize: 1024
    });

    // Area light configuration
    this.addLightConfig('area', {
      name: 'Area Light',
      description: 'Configuration for area lights (panels, windows)',
      type: LIGHT_TYPES.AREA,
      enabled: true,
      color: { r: 1.0, g: 1.0, b: 1.0 },
      intensity: 1.0,
      position: { x: 0, y: 0, z: 0 },
      direction: { x: 0, y: -1, z: 0 },
      width: 2.0,
      height: 2.0,
      shadowType: SHADOW_TYPES.SOFT,
      shadowBias: 0.001,
      shadowRadius: 1.0,
      shadowMapSize: 1024
    });

    // Ambient light configuration
    this.addLightConfig('ambient', {
      name: 'Ambient Light',
      description: 'Configuration for ambient lights (global illumination)',
      type: LIGHT_TYPES.AMBIENT,
      enabled: true,
      color: { r: 0.3, g: 0.3, b: 0.4 },
      intensity: 0.2,
      shadowType: SHADOW_TYPES.NONE
    });

    // Hemisphere light configuration
    this.addLightConfig('hemisphere', {
      name: 'Hemisphere Light',
      description: 'Configuration for hemisphere lights (sky and ground)',
      type: LIGHT_TYPES.HEMISPHERE,
      enabled: true,
      skyColor: { r: 0.5, g: 0.7, b: 1.0 },
      groundColor: { r: 0.2, g: 0.3, b: 0.1 },
      intensity: 0.5,
      direction: { x: 0, y: 1, z: 0 },
      shadowType: SHADOW_TYPES.NONE
    });

    // Rectangle light configuration
    this.addLightConfig('rectangle', {
      name: 'Rectangle Light',
      description: 'Configuration for rectangle lights (LED panels)',
      type: LIGHT_TYPES.RECTANGLE,
      enabled: true,
      color: { r: 1.0, g: 1.0, b: 1.0 },
      intensity: 1.0,
      position: { x: 0, y: 0, z: 0 },
      direction: { x: 0, y: -1, z: 0 },
      width: 1.0,
      height: 1.0,
      shadowType: SHADOW_TYPES.SOFT,
      shadowBias: 0.001,
      shadowRadius: 1.0,
      shadowMapSize: 1024
    });

    // Disk light configuration
    this.addLightConfig('disk', {
      name: 'Disk Light',
      description: 'Configuration for disk lights (circular panels)',
      type: LIGHT_TYPES.DISK,
      enabled: true,
      color: { r: 1.0, g: 1.0, b: 1.0 },
      intensity: 1.0,
      position: { x: 0, y: 0, z: 0 },
      direction: { x: 0, y: -1, z: 0 },
      radius: 0.5,
      shadowType: SHADOW_TYPES.SOFT,
      shadowBias: 0.001,
      shadowRadius: 1.0,
      shadowMapSize: 1024
    });

    // Tube light configuration
    this.addLightConfig('tube', {
      name: 'Tube Light',
      description: 'Configuration for tube lights (fluorescent tubes)',
      type: LIGHT_TYPES.TUBE,
      enabled: true,
      color: { r: 1.0, g: 1.0, b: 0.9 },
      intensity: 1.0,
      position: { x: 0, y: 0, z: 0 },
      direction: { x: 0, y: 0, z: 1 },
      length: 2.0,
      radius: 0.05,
      shadowType: SHADOW_TYPES.SOFT,
      shadowBias: 0.001,
      shadowRadius: 1.0,
      shadowMapSize: 1024
    });

    logger.info('Lighting system initialized with default configurations');
  }

  /**
   * Add light configuration
   */
  addLightConfig(configId, configData) {
    const config = {
      configId,
      name: configData.name,
      description: configData.description,
      type: configData.type,
      enabled: configData.enabled !== false,
      color: configData.color || { r: 1.0, g: 1.0, b: 1.0 },
      intensity: configData.intensity || 1.0,
      position: configData.position || { x: 0, y: 0, z: 0 },
      direction: configData.direction || { x: 0, y: -1, z: 0 },
      range: configData.range || 10.0,
      innerConeAngle: configData.innerConeAngle || 30.0,
      outerConeAngle: configData.outerConeAngle || 45.0,
      width: configData.width || 1.0,
      height: configData.height || 1.0,
      radius: configData.radius || 0.5,
      length: configData.length || 1.0,
      attenuation: configData.attenuation || { constant: 1.0, linear: 0.09, quadratic: 0.032 },
      shadowType: configData.shadowType || SHADOW_TYPES.NONE,
      shadowBias: configData.shadowBias || 0.001,
      shadowRadius: configData.shadowRadius || 1.0,
      shadowMapSize: configData.shadowMapSize || 1024,
      shadowCascadeCount: configData.shadowCascadeCount || 1,
      shadowCascadeSplits: configData.shadowCascadeSplits || [1.0],
      createdAt: Date.now()
    };

    this.lightConfigs.set(configId, config);
    logger.info('Light configuration added', { configId, name: config.name });
  }

  /**
   * Create light
   */
  createLight(lightId, configId, options = {}) {
    const config = this.lightConfigs.get(configId);
    if (!config) {
      throw new Error('Light configuration not found');
    }

    if (!config.enabled) {
      throw new Error('Light configuration is disabled');
    }

    const light = {
      lightId,
      configId,
      type: config.type,
      state: LIGHT_STATES.ON,
      color: options.color || { ...config.color },
      intensity: options.intensity || config.intensity,
      position: options.position || { ...config.position },
      direction: options.direction || { ...config.direction },
      range: options.range || config.range,
      innerConeAngle: options.innerConeAngle || config.innerConeAngle,
      outerConeAngle: options.outerConeAngle || config.outerConeAngle,
      width: options.width || config.width,
      height: options.height || config.height,
      radius: options.radius || config.radius,
      length: options.length || config.length,
      attenuation: options.attenuation || { ...config.attenuation },
      shadowType: options.shadowType || config.shadowType,
      shadowBias: options.shadowBias || config.shadowBias,
      shadowRadius: options.shadowRadius || config.shadowRadius,
      shadowMapSize: options.shadowMapSize || config.shadowMapSize,
      shadowCascadeCount: options.shadowCascadeCount || config.shadowCascadeCount,
      shadowCascadeSplits: options.shadowCascadeSplits || [...config.shadowCascadeSplits],
      visible: options.visible !== false,
      castShadow: options.castShadow !== false,
      receiveShadow: options.receiveShadow !== false,
      group: options.group || null,
      metadata: options.metadata || {},
      createdAt: Date.now(),
      lastUpdate: Date.now()
    };

    this.lights.set(lightId, light);

    // Add to light group if specified
    if (light.group) {
      this.addLightToGroup(light.group, lightId);
    }

    // Emit light created event
    eventManager.emit('lighting.light_created', {
      lightId,
      configId,
      type: config.type
    });

    logger.info('Light created', {
      lightId,
      configId,
      type: config.type
    });

    return light;
  }

  /**
   * Update light
   */
  updateLight(lightId, updates) {
    const light = this.lights.get(lightId);
    if (!light) {
      throw new Error('Light not found');
    }

    // Update properties
    Object.assign(light, updates);
    light.lastUpdate = Date.now();

    // Emit light updated event
    eventManager.emit('lighting.light_updated', {
      lightId,
      type: light.type
    });

    logger.debug('Light updated', {
      lightId,
      type: light.type
    });
  }

  /**
   * Set light state
   */
  setLightState(lightId, state) {
    const light = this.lights.get(lightId);
    if (!light) {
      throw new Error('Light not found');
    }

    light.state = state;

    // Emit light state changed event
    eventManager.emit('lighting.light_state_changed', {
      lightId,
      type: light.type,
      state
    });

    logger.info('Light state changed', {
      lightId,
      type: light.type,
      state
    });
  }

  /**
   * Set light intensity
   */
  setLightIntensity(lightId, intensity) {
    const light = this.lights.get(lightId);
    if (!light) {
      throw new Error('Light not found');
    }

    light.intensity = Math.max(0, intensity);

    // Emit light intensity changed event
    eventManager.emit('lighting.light_intensity_changed', {
      lightId,
      type: light.type,
      intensity
    });

    logger.debug('Light intensity changed', {
      lightId,
      type: light.type,
      intensity
    });
  }

  /**
   * Set light color
   */
  setLightColor(lightId, color) {
    const light = this.lights.get(lightId);
    if (!light) {
      throw new Error('Light not found');
    }

    light.color = {
      r: Math.max(0, Math.min(1, color.r)),
      g: Math.max(0, Math.min(1, color.g)),
      b: Math.max(0, Math.min(1, color.b))
    };

    // Emit light color changed event
    eventManager.emit('lighting.light_color_changed', {
      lightId,
      type: light.type,
      color
    });

    logger.debug('Light color changed', {
      lightId,
      type: light.type,
      color
    });
  }

  /**
   * Set light position
   */
  setLightPosition(lightId, position) {
    const light = this.lights.get(lightId);
    if (!light) {
      throw new Error('Light not found');
    }

    light.position = { ...position };

    // Emit light position changed event
    eventManager.emit('lighting.light_position_changed', {
      lightId,
      type: light.type,
      position
    });

    logger.debug('Light position changed', {
      lightId,
      type: light.type,
      position
    });
  }

  /**
   * Set light direction
   */
  setLightDirection(lightId, direction) {
    const light = this.lights.get(lightId);
    if (!light) {
      throw new Error('Light not found');
    }

    light.direction = { ...direction };

    // Emit light direction changed event
    eventManager.emit('lighting.light_direction_changed', {
      lightId,
      type: light.type,
      direction
    });

    logger.debug('Light direction changed', {
      lightId,
      type: light.type,
      direction
    });
  }

  /**
   * Fade light
   */
  fadeLight(lightId, targetIntensity, duration) {
    const light = this.lights.get(lightId);
    if (!light) {
      throw new Error('Light not found');
    }

    light.state = LIGHT_STATES.FADING;
    light.fadeTarget = targetIntensity;
    light.fadeDuration = duration;
    light.fadeStartTime = Date.now();
    light.fadeStartIntensity = light.intensity;

    // Emit light fade started event
    eventManager.emit('lighting.light_fade_started', {
      lightId,
      type: light.type,
      targetIntensity,
      duration
    });

    logger.info('Light fade started', {
      lightId,
      type: light.type,
      targetIntensity,
      duration
    });
  }

  /**
   * Flicker light
   */
  flickerLight(lightId, intensity, frequency, duration) {
    const light = this.lights.get(lightId);
    if (!light) {
      throw new Error('Light not found');
    }

    light.state = LIGHT_STATES.FLICKERING;
    light.flickerIntensity = intensity;
    light.flickerFrequency = frequency;
    light.flickerDuration = duration;
    light.flickerStartTime = Date.now();
    light.flickerBaseIntensity = light.intensity;

    // Emit light flicker started event
    eventManager.emit('lighting.light_flicker_started', {
      lightId,
      type: light.type,
      intensity,
      frequency,
      duration
    });

    logger.info('Light flicker started', {
      lightId,
      type: light.type,
      intensity,
      frequency,
      duration
    });
  }

  /**
   * Pulse light
   */
  pulseLight(lightId, minIntensity, maxIntensity, frequency, duration) {
    const light = this.lights.get(lightId);
    if (!light) {
      throw new Error('Light not found');
    }

    light.state = LIGHT_STATES.PULSING;
    light.pulseMinIntensity = minIntensity;
    light.pulseMaxIntensity = maxIntensity;
    light.pulseFrequency = frequency;
    light.pulseDuration = duration;
    light.pulseStartTime = Date.now();
    light.pulseBaseIntensity = light.intensity;

    // Emit light pulse started event
    eventManager.emit('lighting.light_pulse_started', {
      lightId,
      type: light.type,
      minIntensity,
      maxIntensity,
      frequency,
      duration
    });

    logger.info('Light pulse started', {
      lightId,
      type: light.type,
      minIntensity,
      maxIntensity,
      frequency,
      duration
    });
  }

  /**
   * Update light effects
   */
  updateLightEffects(lightId, deltaTime) {
    const light = this.lights.get(lightId);
    if (!light) {
      return;
    }

    switch (light.state) {
      case LIGHT_STATES.FADING:
        this.updateFadeEffect(light, deltaTime);
        break;
      case LIGHT_STATES.FLICKERING:
        this.updateFlickerEffect(light, deltaTime);
        break;
      case LIGHT_STATES.PULSING:
        this.updatePulseEffect(light, deltaTime);
        break;
    }
  }

  /**
   * Update fade effect
   */
  updateFadeEffect(light, deltaTime) {
    const elapsed = Date.now() - light.fadeStartTime;
    const progress = Math.min(elapsed / light.fadeDuration, 1.0);

    light.intensity = light.fadeStartIntensity + (light.fadeTarget - light.fadeStartIntensity) * progress;

    if (progress >= 1.0) {
      light.state = LIGHT_STATES.ON;
      light.intensity = light.fadeTarget;

      // Emit light fade completed event
      eventManager.emit('lighting.light_fade_completed', {
        lightId: light.lightId,
        type: light.type,
        intensity: light.intensity
      });
    }
  }

  /**
   * Update flicker effect
   */
  updateFlickerEffect(light, deltaTime) {
    const elapsed = Date.now() - light.flickerStartTime;
    
    if (elapsed >= light.flickerDuration) {
      light.state = LIGHT_STATES.ON;
      light.intensity = light.flickerBaseIntensity;
      return;
    }

    const flickerValue = Math.sin(elapsed * light.flickerFrequency * 0.001) * light.flickerIntensity;
    light.intensity = light.flickerBaseIntensity + flickerValue;
  }

  /**
   * Update pulse effect
   */
  updatePulseEffect(light, deltaTime) {
    const elapsed = Date.now() - light.pulseStartTime;
    
    if (elapsed >= light.pulseDuration) {
      light.state = LIGHT_STATES.ON;
      light.intensity = light.pulseBaseIntensity;
      return;
    }

    const pulseValue = (Math.sin(elapsed * light.pulseFrequency * 0.001) + 1) * 0.5;
    light.intensity = light.pulseMinIntensity + (light.pulseMaxIntensity - light.pulseMinIntensity) * pulseValue;
  }

  /**
   * Create light group
   */
  createLightGroup(groupId, options = {}) {
    const group = {
      groupId,
      name: options.name || `Light Group ${groupId}`,
      lights: [],
      state: LIGHT_STATES.ON,
      intensity: options.intensity || 1.0,
      color: options.color || { r: 1.0, g: 1.0, b: 1.0 },
      metadata: options.metadata || {},
      createdAt: Date.now()
    };

    this.lightGroups.set(groupId, group);

    // Emit light group created event
    eventManager.emit('lighting.group_created', {
      groupId,
      name: group.name
    });

    logger.info('Light group created', {
      groupId,
      name: group.name
    });

    return group;
  }

  /**
   * Add light to group
   */
  addLightToGroup(groupId, lightId) {
    const group = this.lightGroups.get(groupId);
    if (!group) {
      throw new Error('Light group not found');
    }

    if (!group.lights.includes(lightId)) {
      group.lights.push(lightId);
      
      // Emit light added to group event
      eventManager.emit('lighting.light_added_to_group', {
        groupId,
        lightId
      });

      logger.info('Light added to group', { groupId, lightId });
    }
  }

  /**
   * Remove light from group
   */
  removeLightFromGroup(groupId, lightId) {
    const group = this.lightGroups.get(groupId);
    if (!group) {
      throw new Error('Light group not found');
    }

    const index = group.lights.indexOf(lightId);
    if (index !== -1) {
      group.lights.splice(index, 1);
      
      // Emit light removed from group event
      eventManager.emit('lighting.light_removed_from_group', {
        groupId,
        lightId
      });

      logger.info('Light removed from group', { groupId, lightId });
    }
  }

  /**
   * Set group state
   */
  setGroupState(groupId, state) {
    const group = this.lightGroups.get(groupId);
    if (!group) {
      throw new Error('Light group not found');
    }

    group.state = state;

    // Update all lights in group
    for (const lightId of group.lights) {
      this.setLightState(lightId, state);
    }

    // Emit group state changed event
    eventManager.emit('lighting.group_state_changed', {
      groupId,
      state
    });

    logger.info('Group state changed', { groupId, state });
  }

  /**
   * Get light
   */
  getLight(lightId) {
    return this.lights.get(lightId);
  }

  /**
   * Get all lights
   */
  getAllLights() {
    return Array.from(this.lights.values());
  }

  /**
   * Get lights by type
   */
  getLightsByType(type) {
    return Array.from(this.lights.values())
      .filter(light => light.type === type);
  }

  /**
   * Get lights by state
   */
  getLightsByState(state) {
    return Array.from(this.lights.values())
      .filter(light => light.state === state);
  }

  /**
   * Get lights by group
   */
  getLightsByGroup(groupId) {
    const group = this.lightGroups.get(groupId);
    if (!group) {
      return [];
    }

    return group.lights.map(lightId => this.lights.get(lightId)).filter(light => light);
  }

  /**
   * Get lighting statistics
   */
  getLightingStatistics() {
    const lights = this.getAllLights();
    const groups = Array.from(this.lightGroups.values());
    const configs = Array.from(this.lightConfigs.values());
    
    const stats = {
      totalLights: lights.length,
      onLights: lights.filter(l => l.state === LIGHT_STATES.ON).length,
      offLights: lights.filter(l => l.state === LIGHT_STATES.OFF).length,
      fadingLights: lights.filter(l => l.state === LIGHT_STATES.FADING).length,
      flickeringLights: lights.filter(l => l.state === LIGHT_STATES.FLICKERING).length,
      pulsingLights: lights.filter(l => l.state === LIGHT_STATES.PULSING).length,
      totalGroups: groups.length,
      totalConfigs: configs.length,
      enabledConfigs: configs.filter(c => c.enabled).length,
      byType: {},
      byState: {},
      averageIntensity: 0,
      totalShadowCasters: 0
    };

    // Group by type
    for (const light of lights) {
      const type = light.type;
      if (!stats.byType[type]) {
        stats.byType[type] = 0;
      }
      stats.byType[type]++;
    }

    // Group by state
    for (const light of lights) {
      const state = light.state;
      if (!stats.byState[state]) {
        stats.byState[state] = 0;
      }
      stats.byState[state]++;
    }

    // Calculate averages
    if (lights.length > 0) {
      stats.averageIntensity = lights.reduce((sum, l) => sum + l.intensity, 0) / lights.length;
      stats.totalShadowCasters = lights.filter(l => l.castShadow).length;
    }

    return stats;
  }

  /**
   * Remove light
   */
  removeLight(lightId) {
    const light = this.lights.get(lightId);
    if (light) {
      // Remove from groups
      for (const group of this.lightGroups.values()) {
        const index = group.lights.indexOf(lightId);
        if (index !== -1) {
          group.lights.splice(index, 1);
        }
      }

      this.lights.delete(lightId);
      
      // Emit light removed event
      eventManager.emit('lighting.light_removed', {
        lightId,
        type: light.type
      });

      logger.info('Light removed', { lightId, type: light.type });
    }
  }

  /**
   * Update all lights
   */
  updateAllLights(deltaTime) {
    for (const light of this.lights.values()) {
      this.updateLightEffects(light.lightId, deltaTime);
    }
  }

  /**
   * Clear all lights
   */
  clearAllLights() {
    this.lights.clear();
    this.lightGroups.clear();
    logger.info('All lights cleared');
  }
}

/**
 * Create lighting system instance
 */
const lightingSystem = new LightingSystem();

module.exports = {
  LightingSystem,
  lightingSystem,
  LIGHT_TYPES,
  LIGHT_STATES,
  SHADOW_TYPES
};
