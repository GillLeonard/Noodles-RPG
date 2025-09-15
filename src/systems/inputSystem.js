// Input system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Input types
 */
const INPUT_TYPES = {
  KEYBOARD: 'keyboard',
  MOUSE: 'mouse',
  TOUCH: 'touch',
  GAMEPAD: 'gamepad',
  GYROSCOPE: 'gyroscope',
  ACCELEROMETER: 'accelerometer'
};

/**
 * Input states
 */
const INPUT_STATES = {
  PRESSED: 'pressed',
  RELEASED: 'released',
  HELD: 'held',
  IDLE: 'idle'
};

/**
 * Input actions
 */
const INPUT_ACTIONS = {
  MOVE_UP: 'move_up',
  MOVE_DOWN: 'move_down',
  MOVE_LEFT: 'move_left',
  MOVE_RIGHT: 'move_right',
  JUMP: 'jump',
  ATTACK: 'attack',
  DEFEND: 'defend',
  INTERACT: 'interact',
  INVENTORY: 'inventory',
  MENU: 'menu',
  CHAT: 'chat',
  CAMERA_ZOOM: 'camera_zoom',
  CAMERA_ROTATE: 'camera_rotate'
};

/**
 * Input system class
 */
class InputSystem {
  constructor() {
    this.inputs = new Map();
    this.inputMappings = new Map();
    this.inputConfigs = new Map();
    this.inputHistory = [];
    this.inputQueue = [];
    this.initializeDefaultConfigs();
  }

  /**
   * Initialize default input configurations
   */
  initializeDefaultConfigs() {
    // Keyboard configuration
    this.addInputConfig('keyboard', {
      name: 'Keyboard Input',
      description: 'Configuration for keyboard input',
      type: INPUT_TYPES.KEYBOARD,
      enabled: true,
      repeatDelay: 500,
      repeatRate: 50,
      deadZone: 0,
      sensitivity: 1.0
    });

    // Mouse configuration
    this.addInputConfig('mouse', {
      name: 'Mouse Input',
      description: 'Configuration for mouse input',
      type: INPUT_TYPES.MOUSE,
      enabled: true,
      sensitivity: 1.0,
      acceleration: 1.0,
      smoothing: 0.5,
      deadZone: 0
    });

    // Touch configuration
    this.addInputConfig('touch', {
      name: 'Touch Input',
      description: 'Configuration for touch input',
      type: INPUT_TYPES.TOUCH,
      enabled: true,
      sensitivity: 1.0,
      multiTouch: true,
      maxTouches: 10,
      deadZone: 5
    });

    // Gamepad configuration
    this.addInputConfig('gamepad', {
      name: 'Gamepad Input',
      description: 'Configuration for gamepad input',
      type: INPUT_TYPES.GAMEPAD,
      enabled: true,
      deadZone: 0.1,
      sensitivity: 1.0,
      vibration: true,
      maxGamepads: 4
    });

    // Initialize input mappings
    this.initializeInputMappings();

    logger.info('Input system initialized with default configurations');
  }

  /**
   * Initialize input mappings
   */
  initializeInputMappings() {
    // Keyboard mappings
    this.addInputMapping('keyboard', {
      [INPUT_ACTIONS.MOVE_UP]: ['KeyW', 'ArrowUp'],
      [INPUT_ACTIONS.MOVE_DOWN]: ['KeyS', 'ArrowDown'],
      [INPUT_ACTIONS.MOVE_LEFT]: ['KeyA', 'ArrowLeft'],
      [INPUT_ACTIONS.MOVE_RIGHT]: ['KeyD', 'ArrowRight'],
      [INPUT_ACTIONS.JUMP]: ['Space'],
      [INPUT_ACTIONS.ATTACK]: ['KeyF'],
      [INPUT_ACTIONS.DEFEND]: ['KeyG'],
      [INPUT_ACTIONS.INTERACT]: ['KeyE'],
      [INPUT_ACTIONS.INVENTORY]: ['KeyI'],
      [INPUT_ACTIONS.MENU]: ['Escape'],
      [INPUT_ACTIONS.CHAT]: ['Enter']
    });

    // Mouse mappings
    this.addInputMapping('mouse', {
      [INPUT_ACTIONS.ATTACK]: ['MouseLeft'],
      [INPUT_ACTIONS.DEFEND]: ['MouseRight'],
      [INPUT_ACTIONS.INTERACT]: ['MouseMiddle'],
      [INPUT_ACTIONS.CAMERA_ZOOM]: ['MouseWheel'],
      [INPUT_ACTIONS.CAMERA_ROTATE]: ['MouseMove']
    });

    // Touch mappings
    this.addInputMapping('touch', {
      [INPUT_ACTIONS.MOVE_UP]: ['TouchUp'],
      [INPUT_ACTIONS.MOVE_DOWN]: ['TouchDown'],
      [INPUT_ACTIONS.MOVE_LEFT]: ['TouchLeft'],
      [INPUT_ACTIONS.MOVE_RIGHT]: ['TouchRight'],
      [INPUT_ACTIONS.ATTACK]: ['TouchTap'],
      [INPUT_ACTIONS.INTERACT]: ['TouchLongPress']
    });

    // Gamepad mappings
    this.addInputMapping('gamepad', {
      [INPUT_ACTIONS.MOVE_UP]: ['DPadUp', 'LeftStickUp'],
      [INPUT_ACTIONS.MOVE_DOWN]: ['DPadDown', 'LeftStickDown'],
      [INPUT_ACTIONS.MOVE_LEFT]: ['DPadLeft', 'LeftStickLeft'],
      [INPUT_ACTIONS.MOVE_RIGHT]: ['DPadRight', 'LeftStickRight'],
      [INPUT_ACTIONS.JUMP]: ['ButtonA'],
      [INPUT_ACTIONS.ATTACK]: ['ButtonX'],
      [INPUT_ACTIONS.DEFEND]: ['ButtonY'],
      [INPUT_ACTIONS.INTERACT]: ['ButtonB'],
      [INPUT_ACTIONS.INVENTORY]: ['ButtonStart'],
      [INPUT_ACTIONS.MENU]: ['ButtonSelect']
    });
  }

  /**
   * Add input configuration
   */
  addInputConfig(configId, configData) {
    const config = {
      configId,
      name: configData.name,
      description: configData.description,
      type: configData.type,
      enabled: configData.enabled !== false,
      repeatDelay: configData.repeatDelay || 500,
      repeatRate: configData.repeatRate || 50,
      deadZone: configData.deadZone || 0,
      sensitivity: configData.sensitivity || 1.0,
      acceleration: configData.acceleration || 1.0,
      smoothing: configData.smoothing || 0.5,
      multiTouch: configData.multiTouch || false,
      maxTouches: configData.maxTouches || 1,
      vibration: configData.vibration || false,
      maxGamepads: configData.maxGamepads || 1,
      createdAt: Date.now()
    };

    this.inputConfigs.set(configId, config);
    logger.info('Input configuration added', { configId, name: config.name });
  }

  /**
   * Add input mapping
   */
  addInputMapping(inputType, mappings) {
    this.inputMappings.set(inputType, mappings);
    logger.info('Input mapping added', { inputType, actionCount: Object.keys(mappings).length });
  }

  /**
   * Register input
   */
  registerInput(inputId, inputType, options = {}) {
    const config = this.inputConfigs.get(inputType);
    if (!config) {
      throw new Error('Input configuration not found');
    }

    if (!config.enabled) {
      throw new Error('Input configuration is disabled');
    }

    const input = {
      inputId,
      inputType,
      state: INPUT_STATES.IDLE,
      value: 0,
      rawValue: 0,
      normalizedValue: 0,
      timestamp: Date.now(),
      duration: 0,
      repeatCount: 0,
      metadata: options.metadata || {},
      createdAt: Date.now(),
      lastUpdate: Date.now()
    };

    this.inputs.set(inputId, input);

    // Emit input registered event
    eventManager.emit('input.registered', {
      inputId,
      inputType
    });

    logger.info('Input registered', { inputId, inputType });
    return input;
  }

  /**
   * Process input
   */
  processInput(inputId, rawValue, options = {}) {
    const input = this.inputs.get(inputId);
    if (!input) {
      throw new Error('Input not found');
    }

    const config = this.inputConfigs.get(input.inputType);
    if (!config) {
      throw new Error('Input configuration not found');
    }

    // Apply dead zone
    const deadZoneValue = this.applyDeadZone(rawValue, config.deadZone);
    
    // Apply sensitivity
    const sensitivityValue = this.applySensitivity(deadZoneValue, config.sensitivity);
    
    // Apply smoothing
    const smoothedValue = this.applySmoothing(sensitivityValue, input, config.smoothing);

    // Update input
    input.rawValue = rawValue;
    input.value = smoothedValue;
    input.normalizedValue = this.normalizeValue(smoothedValue);
    input.timestamp = Date.now();
    input.duration = input.timestamp - input.lastUpdate;
    input.lastUpdate = input.timestamp;

    // Determine state
    const newState = this.determineInputState(input, config);
    if (newState !== input.state) {
      input.state = newState;
      this.handleInputStateChange(input, newState);
    }

    // Add to input history
    this.addToInputHistory(input);

    // Emit input processed event
    eventManager.emit('input.processed', {
      inputId,
      inputType: input.inputType,
      value: input.value,
      state: input.state
    });

    logger.debug('Input processed', {
      inputId,
      inputType: input.inputType,
      value: input.value,
      state: input.state
    });
  }

  /**
   * Apply dead zone
   */
  applyDeadZone(value, deadZone) {
    if (Math.abs(value) < deadZone) {
      return 0;
    }
    return value;
  }

  /**
   * Apply sensitivity
   */
  applySensitivity(value, sensitivity) {
    return value * sensitivity;
  }

  /**
   * Apply smoothing
   */
  applySmoothing(value, input, smoothing) {
    if (smoothing <= 0) return value;
    
    const smoothedValue = input.value + (value - input.value) * smoothing;
    return smoothedValue;
  }

  /**
   * Normalize value
   */
  normalizeValue(value) {
    return Math.max(-1, Math.min(1, value));
  }

  /**
   * Determine input state
   */
  determineInputState(input, config) {
    const threshold = 0.1;
    
    if (Math.abs(input.value) < threshold) {
      return INPUT_STATES.IDLE;
    } else if (input.state === INPUT_STATES.IDLE) {
      return INPUT_STATES.PRESSED;
    } else if (input.state === INPUT_STATES.PRESSED) {
      return INPUT_STATES.HELD;
    } else if (input.state === INPUT_STATES.HELD) {
      return INPUT_STATES.HELD;
    } else {
      return INPUT_STATES.RELEASED;
    }
  }

  /**
   * Handle input state change
   */
  handleInputStateChange(input, newState) {
    switch (newState) {
      case INPUT_STATES.PRESSED:
        this.handleInputPressed(input);
        break;
      case INPUT_STATES.RELEASED:
        this.handleInputReleased(input);
        break;
      case INPUT_STATES.HELD:
        this.handleInputHeld(input);
        break;
      case INPUT_STATES.IDLE:
        this.handleInputIdle(input);
        break;
    }
  }

  /**
   * Handle input pressed
   */
  handleInputPressed(input) {
    input.repeatCount = 0;
    
    // Emit input pressed event
    eventManager.emit('input.pressed', {
      inputId: input.inputId,
      inputType: input.inputType,
      value: input.value
    });

    logger.debug('Input pressed', {
      inputId: input.inputId,
      inputType: input.inputType,
      value: input.value
    });
  }

  /**
   * Handle input released
   */
  handleInputReleased(input) {
    // Emit input released event
    eventManager.emit('input.released', {
      inputId: input.inputId,
      inputType: input.inputType,
      value: input.value,
      duration: input.duration
    });

    logger.debug('Input released', {
      inputId: input.inputId,
      inputType: input.inputType,
      value: input.value,
      duration: input.duration
    });
  }

  /**
   * Handle input held
   */
  handleInputHeld(input) {
    input.repeatCount++;
    
    // Emit input held event
    eventManager.emit('input.held', {
      inputId: input.inputId,
      inputType: input.inputType,
      value: input.value,
      repeatCount: input.repeatCount
    });

    logger.debug('Input held', {
      inputId: input.inputId,
      inputType: input.inputType,
      value: input.value,
      repeatCount: input.repeatCount
    });
  }

  /**
   * Handle input idle
   */
  handleInputIdle(input) {
    // Emit input idle event
    eventManager.emit('input.idle', {
      inputId: input.inputId,
      inputType: input.inputType
    });

    logger.debug('Input idle', {
      inputId: input.inputId,
      inputType: input.inputType
    });
  }

  /**
   * Add to input history
   */
  addToInputHistory(input) {
    this.inputHistory.push({
      inputId: input.inputId,
      inputType: input.inputType,
      value: input.value,
      state: input.state,
      timestamp: input.timestamp
    });

    // Keep only last 1000 inputs
    if (this.inputHistory.length > 1000) {
      this.inputHistory = this.inputHistory.slice(-1000);
    }
  }

  /**
   * Get input action
   */
  getInputAction(inputId) {
    const input = this.inputs.get(inputId);
    if (!input) return null;

    const mappings = this.inputMappings.get(input.inputType);
    if (!mappings) return null;

    for (const [action, keys] of Object.entries(mappings)) {
      if (keys.includes(inputId)) {
        return action;
      }
    }

    return null;
  }

  /**
   * Get input by action
   */
  getInputByAction(action) {
    const inputs = [];
    
    for (const [inputType, mappings] of this.inputMappings.entries()) {
      if (mappings[action]) {
        for (const key of mappings[action]) {
          const input = this.inputs.get(key);
          if (input) {
            inputs.push(input);
          }
        }
      }
    }

    return inputs;
  }

  /**
   * Get input
   */
  getInput(inputId) {
    return this.inputs.get(inputId);
  }

  /**
   * Get all inputs
   */
  getAllInputs() {
    return Array.from(this.inputs.values());
  }

  /**
   * Get inputs by type
   */
  getInputsByType(type) {
    return Array.from(this.inputs.values())
      .filter(input => input.inputType === type);
  }

  /**
   * Get inputs by state
   */
  getInputsByState(state) {
    return Array.from(this.inputs.values())
      .filter(input => input.state === state);
  }

  /**
   * Get input statistics
   */
  getInputStatistics() {
    const inputs = this.getAllInputs();
    const configs = Array.from(this.inputConfigs.values());
    
    const stats = {
      totalInputs: inputs.length,
      activeInputs: inputs.filter(i => i.state !== INPUT_STATES.IDLE).length,
      totalConfigs: configs.length,
      enabledConfigs: configs.filter(c => c.enabled).length,
      byType: {},
      byState: {},
      totalInputsProcessed: this.inputHistory.length,
      averageInputValue: 0,
      mostUsedInput: null
    };

    // Group by type
    for (const input of inputs) {
      const type = input.inputType;
      if (!stats.byType[type]) {
        stats.byType[type] = 0;
      }
      stats.byType[type]++;
    }

    // Group by state
    for (const input of inputs) {
      const state = input.state;
      if (!stats.byState[state]) {
        stats.byState[state] = 0;
      }
      stats.byState[state]++;
    }

    // Calculate average input value
    if (inputs.length > 0) {
      stats.averageInputValue = inputs.reduce((sum, i) => sum + Math.abs(i.value), 0) / inputs.length;
    }

    // Find most used input
    const inputUsage = {};
    for (const input of this.inputHistory) {
      inputUsage[input.inputId] = (inputUsage[input.inputId] || 0) + 1;
    }

    const mostUsed = Object.entries(inputUsage).reduce((a, b) => inputUsage[a[0]] > inputUsage[b[0]] ? a : b, [null, 0]);
    stats.mostUsedInput = mostUsed[0];

    return stats;
  }

  /**
   * Clear input history
   */
  clearInputHistory() {
    this.inputHistory = [];
    logger.info('Input history cleared');
  }

  /**
   * Remove input
   */
  removeInput(inputId) {
    const input = this.inputs.get(inputId);
    if (input) {
      this.inputs.delete(inputId);
      
      // Emit input removed event
      eventManager.emit('input.removed', {
        inputId,
        inputType: input.inputType
      });

      logger.info('Input removed', { inputId, inputType: input.inputType });
    }
  }

  /**
   * Reset input
   */
  resetInput(inputId) {
    const input = this.inputs.get(inputId);
    if (input) {
      input.state = INPUT_STATES.IDLE;
      input.value = 0;
      input.rawValue = 0;
      input.normalizedValue = 0;
      input.repeatCount = 0;
      input.lastUpdate = Date.now();

      logger.info('Input reset', { inputId, inputType: input.inputType });
    }
  }

  /**
   * Reset all inputs
   */
  resetAllInputs() {
    for (const input of this.inputs.values()) {
      this.resetInput(input.inputId);
    }

    logger.info('All inputs reset');
  }
}

/**
 * Create input system instance
 */
const inputSystem = new InputSystem();

module.exports = {
  InputSystem,
  inputSystem,
  INPUT_TYPES,
  INPUT_STATES,
  INPUT_ACTIONS
};
