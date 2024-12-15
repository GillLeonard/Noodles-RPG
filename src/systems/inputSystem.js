// Input system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager } = require('../utils/events');

/**
 * Input types
 */
const INPUT_TYPES = {
  KEYBOARD: 'keyboard',
  MOUSE: 'mouse',
  TOUCH: 'touch',
  GAMEPAD: 'gamepad'
};

/**
 * Input states
 */
const INPUT_STATES = {
  PRESSED: 'pressed',
  HELD: 'held',
  RELEASED: 'released',
  IDLE: 'idle'
};

/**
 * Mouse buttons
 */
const MOUSE_BUTTONS = {
  LEFT: 0,
  MIDDLE: 1,
  RIGHT: 2
};

/**
 * Input system class
 */
class InputSystem {
  constructor() {
    this.keyStates = new Map();
    this.mouseStates = new Map();
    this.touchStates = new Map();
    this.gamepadStates = new Map();
    this.inputBindings = new Map();
    this.inputHistory = [];
    this.inputSettings = {
      enabled: true,
      mouseSensitivity: 1.0,
      touchSensitivity: 1.0,
      gamepadDeadzone: 0.1,
      doubleClickTime: 300,
      holdTime: 500,
      repeatDelay: 500,
      repeatRate: 50
    };
    this.mousePosition = { x: 0, y: 0 };
    this.mouseDelta = { x: 0, y: 0 };
    this.scrollDelta = { x: 0, y: 0 };
    this.initializeInputBindings();
    logger.info('Input system initialized');
  }

  /**
   * Initialize default input bindings
   */
  initializeInputBindings() {
    // Movement bindings
    this.bindInput('move_forward', { type: INPUT_TYPES.KEYBOARD, key: 'KeyW' });
    this.bindInput('move_backward', { type: INPUT_TYPES.KEYBOARD, key: 'KeyS' });
    this.bindInput('move_left', { type: INPUT_TYPES.KEYBOARD, key: 'KeyA' });
    this.bindInput('move_right', { type: INPUT_TYPES.KEYBOARD, key: 'KeyD' });
    
    // Action bindings
    this.bindInput('jump', { type: INPUT_TYPES.KEYBOARD, key: 'Space' });
    this.bindInput('attack', { type: INPUT_TYPES.MOUSE, button: MOUSE_BUTTONS.LEFT });
    this.bindInput('block', { type: INPUT_TYPES.MOUSE, button: MOUSE_BUTTONS.RIGHT });
    this.bindInput('interact', { type: INPUT_TYPES.KEYBOARD, key: 'KeyE' });
    this.bindInput('inventory', { type: INPUT_TYPES.KEYBOARD, key: 'KeyI' });
    this.bindInput('menu', { type: INPUT_TYPES.KEYBOARD, key: 'Escape' });

    // Camera bindings
    this.bindInput('camera_look', { type: INPUT_TYPES.MOUSE, movement: true });
    this.bindInput('camera_zoom', { type: INPUT_TYPES.MOUSE, wheel: true });

    logger.info('Default input bindings initialized');
  }

  /**
   * Bind input action
   */
  bindInput(actionId, inputConfig) {
    const binding = {
      actionId,
      type: inputConfig.type,
      key: inputConfig.key || null,
      button: inputConfig.button !== undefined ? inputConfig.button : null,
      movement: inputConfig.movement || false,
      wheel: inputConfig.wheel || false,
      touchGesture: inputConfig.touchGesture || null,
      gamepadButton: inputConfig.gamepadButton !== undefined ? inputConfig.gamepadButton : null,
      gamepadAxis: inputConfig.gamepadAxis !== undefined ? inputConfig.gamepadAxis : null,
      modifiers: inputConfig.modifiers || [],
      enabled: inputConfig.enabled !== false,
      createdAt: Date.now()
    };

    this.inputBindings.set(actionId, binding);
    eventManager.emit('input.binding_created', { actionId, type: binding.type });
    logger.info('Input binding created', { actionId, type: binding.type });
    return binding;
  }

  /**
   * Handle keyboard event
   */
  handleKeyboardEvent(eventType, keyCode, modifiers = []) {
    if (!this.inputSettings.enabled) {
      return;
    }

    const currentTime = Date.now();
    const keyState = this.keyStates.get(keyCode) || {
      state: INPUT_STATES.IDLE,
      pressTime: 0,
      holdTime: 0,
      releaseTime: 0,
      repeatTime: 0
    };

    switch (eventType) {
      case 'keydown':
        if (keyState.state === INPUT_STATES.IDLE || keyState.state === INPUT_STATES.RELEASED) {
          keyState.state = INPUT_STATES.PRESSED;
          keyState.pressTime = currentTime;
          keyState.holdTime = 0;
        } else if (keyState.state === INPUT_STATES.HELD) {
          // Handle key repeat
          if (currentTime - keyState.repeatTime >= this.inputSettings.repeatRate) {
            keyState.repeatTime = currentTime;
            this.triggerInputAction(keyCode, INPUT_TYPES.KEYBOARD, INPUT_STATES.HELD, modifiers);
          }
        }
        break;

      case 'keyup':
        keyState.state = INPUT_STATES.RELEASED;
        keyState.releaseTime = currentTime;
        keyState.holdTime = currentTime - keyState.pressTime;
        break;
    }

    this.keyStates.set(keyCode, keyState);

    // Trigger input actions
    this.triggerInputAction(keyCode, INPUT_TYPES.KEYBOARD, keyState.state, modifiers);

    // Add to input history
    this.addToInputHistory({
      type: INPUT_TYPES.KEYBOARD,
      eventType,
      keyCode,
      modifiers,
      state: keyState.state,
      timestamp: currentTime
    });
  }

  /**
   * Handle mouse event
   */
  handleMouseEvent(eventType, button, position, modifiers = []) {
    if (!this.inputSettings.enabled) {
      return;
    }

    const currentTime = Date.now();

    // Update mouse position and delta
    if (position) {
      this.mouseDelta.x = position.x - this.mousePosition.x;
      this.mouseDelta.y = position.y - this.mousePosition.y;
      this.mousePosition.x = position.x;
      this.mousePosition.y = position.y;

      // Apply sensitivity
      this.mouseDelta.x *= this.inputSettings.mouseSensitivity;
      this.mouseDelta.y *= this.inputSettings.mouseSensitivity;
    }

    if (button !== undefined) {
      const mouseState = this.mouseStates.get(button) || {
        state: INPUT_STATES.IDLE,
        pressTime: 0,
        holdTime: 0,
        releaseTime: 0,
        clickCount: 0,
        lastClickTime: 0
      };

      switch (eventType) {
        case 'mousedown':
          mouseState.state = INPUT_STATES.PRESSED;
          mouseState.pressTime = currentTime;
          mouseState.holdTime = 0;
          break;

        case 'mouseup':
          mouseState.state = INPUT_STATES.RELEASED;
          mouseState.releaseTime = currentTime;
          mouseState.holdTime = currentTime - mouseState.pressTime;

          // Handle double click
          if (currentTime - mouseState.lastClickTime <= this.inputSettings.doubleClickTime) {
            mouseState.clickCount++;
          } else {
            mouseState.clickCount = 1;
          }
          mouseState.lastClickTime = currentTime;
          break;
      }

      this.mouseStates.set(button, mouseState);

      // Trigger input actions
      this.triggerInputAction(button, INPUT_TYPES.MOUSE, mouseState.state, modifiers);
    }

    // Handle mouse movement
    if (eventType === 'mousemove') {
      this.triggerInputAction('movement', INPUT_TYPES.MOUSE, INPUT_STATES.HELD, modifiers, {
        position: this.mousePosition,
        delta: this.mouseDelta
      });
    }

    // Add to input history
    this.addToInputHistory({
      type: INPUT_TYPES.MOUSE,
      eventType,
      button,
      position: { ...this.mousePosition },
      delta: { ...this.mouseDelta },
      modifiers,
      timestamp: currentTime
    });
  }

  /**
   * Handle wheel event
   */
  handleWheelEvent(deltaX, deltaY, modifiers = []) {
    if (!this.inputSettings.enabled) {
      return;
    }

    const currentTime = Date.now();

    this.scrollDelta.x = deltaX;
    this.scrollDelta.y = deltaY;

    // Trigger input actions
    this.triggerInputAction('wheel', INPUT_TYPES.MOUSE, INPUT_STATES.PRESSED, modifiers, {
      delta: { ...this.scrollDelta }
    });

    // Add to input history
    this.addToInputHistory({
      type: INPUT_TYPES.MOUSE,
      eventType: 'wheel',
      delta: { ...this.scrollDelta },
      modifiers,
      timestamp: currentTime
    });
  }

  /**
   * Handle touch event
   */
  handleTouchEvent(eventType, touches, modifiers = []) {
    if (!this.inputSettings.enabled) {
      return;
    }

    const currentTime = Date.now();

    for (const touch of touches) {
      const touchId = touch.identifier;
      const touchState = this.touchStates.get(touchId) || {
        state: INPUT_STATES.IDLE,
        startPosition: { x: 0, y: 0 },
        currentPosition: { x: 0, y: 0 },
        delta: { x: 0, y: 0 },
        startTime: 0,
        duration: 0
      };

      switch (eventType) {
        case 'touchstart':
          touchState.state = INPUT_STATES.PRESSED;
          touchState.startPosition = { x: touch.clientX, y: touch.clientY };
          touchState.currentPosition = { x: touch.clientX, y: touch.clientY };
          touchState.startTime = currentTime;
          touchState.duration = 0;
          break;

        case 'touchmove':
          touchState.state = INPUT_STATES.HELD;
          touchState.delta.x = touch.clientX - touchState.currentPosition.x;
          touchState.delta.y = touch.clientY - touchState.currentPosition.y;
          touchState.currentPosition = { x: touch.clientX, y: touch.clientY };
          touchState.duration = currentTime - touchState.startTime;

          // Apply sensitivity
          touchState.delta.x *= this.inputSettings.touchSensitivity;
          touchState.delta.y *= this.inputSettings.touchSensitivity;
          break;

        case 'touchend':
          touchState.state = INPUT_STATES.RELEASED;
          touchState.duration = currentTime - touchState.startTime;
          break;
      }

      this.touchStates.set(touchId, touchState);

      // Trigger input actions
      this.triggerInputAction(touchId, INPUT_TYPES.TOUCH, touchState.state, modifiers, {
        position: touchState.currentPosition,
        startPosition: touchState.startPosition,
        delta: touchState.delta,
        duration: touchState.duration
      });
    }

    // Add to input history
    this.addToInputHistory({
      type: INPUT_TYPES.TOUCH,
      eventType,
      touches: touches.map(t => ({
        identifier: t.identifier,
        position: { x: t.clientX, y: t.clientY }
      })),
      modifiers,
      timestamp: currentTime
    });
  }

  /**
   * Handle gamepad event
   */
  handleGamepadEvent(gamepadIndex, buttons, axes) {
    if (!this.inputSettings.enabled) {
      return;
    }

    const currentTime = Date.now();
    const gamepadState = this.gamepadStates.get(gamepadIndex) || {
      buttons: new Map(),
      axes: new Map(),
      lastUpdate: 0
    };

    // Handle buttons
    for (let i = 0; i < buttons.length; i++) {
      const button = buttons[i];
      const buttonState = gamepadState.buttons.get(i) || {
        state: INPUT_STATES.IDLE,
        value: 0,
        pressTime: 0
      };

      if (button.pressed && !buttonState.pressed) {
        buttonState.state = INPUT_STATES.PRESSED;
        buttonState.pressTime = currentTime;
      } else if (!button.pressed && buttonState.pressed) {
        buttonState.state = INPUT_STATES.RELEASED;
      } else if (button.pressed) {
        buttonState.state = INPUT_STATES.HELD;
      } else {
        buttonState.state = INPUT_STATES.IDLE;
      }

      buttonState.value = button.value;
      buttonState.pressed = button.pressed;
      gamepadState.buttons.set(i, buttonState);

      // Trigger input actions
      this.triggerInputAction(i, INPUT_TYPES.GAMEPAD, buttonState.state, [], {
        gamepadIndex,
        value: buttonState.value
      });
    }

    // Handle axes
    for (let i = 0; i < axes.length; i++) {
      const axisValue = axes[i];
      const axisState = gamepadState.axes.get(i) || {
        value: 0,
        deadzone: this.inputSettings.gamepadDeadzone
      };

      // Apply deadzone
      const adjustedValue = Math.abs(axisValue) > axisState.deadzone ? axisValue : 0;
      axisState.value = adjustedValue;
      gamepadState.axes.set(i, axisState);

      // Trigger input actions if value changed significantly
      if (Math.abs(adjustedValue - axisState.previousValue) > 0.01) {
        this.triggerInputAction(i, INPUT_TYPES.GAMEPAD, INPUT_STATES.HELD, [], {
          gamepadIndex,
          axis: i,
          value: adjustedValue
        });
        axisState.previousValue = adjustedValue;
      }
    }

    gamepadState.lastUpdate = currentTime;
    this.gamepadStates.set(gamepadIndex, gamepadState);

    // Add to input history
    this.addToInputHistory({
      type: INPUT_TYPES.GAMEPAD,
      gamepadIndex,
      buttons: buttons.map((b, i) => ({ index: i, pressed: b.pressed, value: b.value })),
      axes: axes.map((a, i) => ({ index: i, value: a })),
      timestamp: currentTime
    });
  }

  /**
   * Trigger input action
   */
  triggerInputAction(inputId, inputType, state, modifiers = [], data = {}) {
    // Find matching bindings
    for (const [actionId, binding] of this.inputBindings) {
      if (!binding.enabled || binding.type !== inputType) {
        continue;
      }

      let matches = false;

      switch (inputType) {
        case INPUT_TYPES.KEYBOARD:
          matches = binding.key === inputId;
          break;
        case INPUT_TYPES.MOUSE:
          if (binding.movement && inputId === 'movement') {
            matches = true;
          } else if (binding.wheel && inputId === 'wheel') {
            matches = true;
          } else {
            matches = binding.button === inputId;
          }
          break;
        case INPUT_TYPES.TOUCH:
          matches = true; // Touch events are handled differently
          break;
        case INPUT_TYPES.GAMEPAD:
          matches = binding.gamepadButton === inputId || binding.gamepadAxis === inputId;
          break;
      }

      // Check modifiers
      if (matches && binding.modifiers.length > 0) {
        matches = binding.modifiers.every(mod => modifiers.includes(mod));
      }

      if (matches) {
        eventManager.emit('input.action_triggered', {
          actionId,
          inputType,
          state,
          modifiers,
          data,
          timestamp: Date.now()
        });

        logger.debug('Input action triggered', { actionId, inputType, state });
      }
    }
  }

  /**
   * Add to input history
   */
  addToInputHistory(inputEvent) {
    this.inputHistory.push(inputEvent);

    // Keep only recent history (last 100 events)
    if (this.inputHistory.length > 100) {
      this.inputHistory = this.inputHistory.slice(-100);
    }
  }

  /**
   * Update input states
   */
  updateInputStates() {
    const currentTime = Date.now();

    // Update key states for hold detection
    for (const [keyCode, keyState] of this.keyStates) {
      if (keyState.state === INPUT_STATES.PRESSED) {
        if (currentTime - keyState.pressTime >= this.inputSettings.holdTime) {
          keyState.state = INPUT_STATES.HELD;
          keyState.repeatTime = currentTime;
        }
      }
    }

    // Update mouse states for hold detection
    for (const [button, mouseState] of this.mouseStates) {
      if (mouseState.state === INPUT_STATES.PRESSED) {
        if (currentTime - mouseState.pressTime >= this.inputSettings.holdTime) {
          mouseState.state = INPUT_STATES.HELD;
        }
      }
    }

    // Update touch states
    for (const [touchId, touchState] of this.touchStates) {
      if (touchState.state === INPUT_STATES.RELEASED) {
        // Remove released touches after a short delay
        if (currentTime - touchState.startTime > 100) {
          this.touchStates.delete(touchId);
        }
      }
    }

    // Reset mouse and scroll deltas
    this.mouseDelta.x = 0;
    this.mouseDelta.y = 0;
    this.scrollDelta.x = 0;
    this.scrollDelta.y = 0;
  }

  /**
   * Check if input is pressed
   */
  isInputPressed(actionId) {
    const binding = this.inputBindings.get(actionId);
    if (!binding || !binding.enabled) {
      return false;
    }

    switch (binding.type) {
      case INPUT_TYPES.KEYBOARD:
        const keyState = this.keyStates.get(binding.key);
        return keyState && keyState.state === INPUT_STATES.PRESSED;
      case INPUT_TYPES.MOUSE:
        const mouseState = this.mouseStates.get(binding.button);
        return mouseState && mouseState.state === INPUT_STATES.PRESSED;
      case INPUT_TYPES.GAMEPAD:
        const gamepadState = this.gamepadStates.get(0); // Default to first gamepad
        if (gamepadState && binding.gamepadButton !== null) {
          const buttonState = gamepadState.buttons.get(binding.gamepadButton);
          return buttonState && buttonState.state === INPUT_STATES.PRESSED;
        }
        break;
    }

    return false;
  }

  /**
   * Check if input is held
   */
  isInputHeld(actionId) {
    const binding = this.inputBindings.get(actionId);
    if (!binding || !binding.enabled) {
      return false;
    }

    switch (binding.type) {
      case INPUT_TYPES.KEYBOARD:
        const keyState = this.keyStates.get(binding.key);
        return keyState && (keyState.state === INPUT_STATES.PRESSED || keyState.state === INPUT_STATES.HELD);
      case INPUT_TYPES.MOUSE:
        const mouseState = this.mouseStates.get(binding.button);
        return mouseState && (mouseState.state === INPUT_STATES.PRESSED || mouseState.state === INPUT_STATES.HELD);
      case INPUT_TYPES.GAMEPAD:
        const gamepadState = this.gamepadStates.get(0); // Default to first gamepad
        if (gamepadState && binding.gamepadButton !== null) {
          const buttonState = gamepadState.buttons.get(binding.gamepadButton);
          return buttonState && buttonState.pressed;
        }
        break;
    }

    return false;
  }

  /**
   * Get input statistics
   */
  getInputStatistics() {
    const keyStates = Array.from(this.keyStates.values());
    const mouseStates = Array.from(this.mouseStates.values());
    const touchStates = Array.from(this.touchStates.values());
    const gamepadStates = Array.from(this.gamepadStates.values());
    
    const stats = {
      totalBindings: this.inputBindings.size,
      enabledBindings: Array.from(this.inputBindings.values()).filter(b => b.enabled).length,
      activeKeys: keyStates.filter(s => s.state !== INPUT_STATES.IDLE).length,
      activeMouseButtons: mouseStates.filter(s => s.state !== INPUT_STATES.IDLE).length,
      activeTouches: touchStates.filter(s => s.state !== INPUT_STATES.IDLE).length,
      connectedGamepads: gamepadStates.length,
      inputHistorySize: this.inputHistory.length,
      mousePosition: { ...this.mousePosition },
      mouseSensitivity: this.inputSettings.mouseSensitivity,
      touchSensitivity: this.inputSettings.touchSensitivity,
      gamepadDeadzone: this.inputSettings.gamepadDeadzone,
      enabled: this.inputSettings.enabled
    };

    return stats;
  }

  /**
   * Clear input history
   */
  clearInputHistory() {
    this.inputHistory = [];
    eventManager.emit('input.history_cleared');
    logger.info('Input history cleared');
  }

  /**
   * Reset all input states
   */
  resetInputStates() {
    this.keyStates.clear();
    this.mouseStates.clear();
    this.touchStates.clear();
    this.gamepadStates.clear();
    this.mouseDelta = { x: 0, y: 0 };
    this.scrollDelta = { x: 0, y: 0 };
    eventManager.emit('input.states_reset');
    logger.info('Input states reset');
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
  MOUSE_BUTTONS
};