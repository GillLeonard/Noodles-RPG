// UI system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager } = require('../utils/events');

/**
 * UI element types
 */
const UI_TYPES = {
  PANEL: 'panel',
  BUTTON: 'button',
  TEXT: 'text',
  INPUT: 'input',
  SLIDER: 'slider',
  CHECKBOX: 'checkbox',
  DROPDOWN: 'dropdown',
  IMAGE: 'image',
  PROGRESSBAR: 'progressbar',
  MODAL: 'modal'
};

/**
 * UI states
 */
const UI_STATES = {
  NORMAL: 'normal',
  HOVER: 'hover',
  PRESSED: 'pressed',
  DISABLED: 'disabled',
  FOCUSED: 'focused',
  SELECTED: 'selected'
};

/**
 * UI system class
 */
class UISystem {
  constructor() {
    this.elements = new Map();
    this.themes = new Map();
    this.layouts = new Map();
    this.focusedElement = null;
    this.hoveredElement = null;
    this.draggedElement = null;
    this.uiSettings = {
      defaultTheme: 'default',
      enableAnimations: true,
      animationDuration: 300,
      enableTooltips: true,
      tooltipDelay: 500,
      enableDragDrop: true,
      scaleFactor: 1.0
    };
    this.elementCounter = 0;
    this.initializeDefaultTheme();
    logger.info('UI system initialized');
  }

  /**
   * Initialize default theme
   */
  initializeDefaultTheme() {
    this.createTheme('default', {
      name: 'Default Theme',
      colors: {
        primary: '#007bff',
        secondary: '#6c757d',
        success: '#28a745',
        danger: '#dc3545',
        warning: '#ffc107',
        background: '#ffffff',
        text: '#212529',
        border: '#dee2e6'
      },
      fonts: {
        primary: 'Arial, sans-serif',
        secondary: 'Georgia, serif'
      },
      spacing: {
        xs: 4,
        sm: 8,
        md: 16,
        lg: 24,
        xl: 32
      }
    });

    logger.info('Default theme initialized');
  }

  /**
   * Create theme
   */
  createTheme(themeId, themeData) {
    const theme = {
      themeId,
      name: themeData.name || `Theme ${themeId}`,
      colors: themeData.colors || {},
      fonts: themeData.fonts || {},
      spacing: themeData.spacing || {},
      enabled: themeData.enabled !== false,
      createdAt: Date.now()
    };

    this.themes.set(themeId, theme);
    eventManager.emit('ui.theme_created', { themeId, name: theme.name });
    logger.info('Theme created', { themeId, name: theme.name });
    return theme;
  }

  /**
   * Create UI element
   */
  createElement(elementId, options = {}) {
    if (!elementId) {
      elementId = `element_${++this.elementCounter}`;
    }

    const element = {
      elementId,
      type: options.type || UI_TYPES.PANEL,
      state: UI_STATES.NORMAL,
      parent: options.parent || null,
      children: [],
      position: options.position || { x: 0, y: 0 },
      size: options.size || { width: 100, height: 100 },
      scale: options.scale || { x: 1, y: 1 },
      rotation: options.rotation || 0,
      opacity: options.opacity !== undefined ? options.opacity : 1,
      visible: options.visible !== false,
      interactive: options.interactive !== false,
      draggable: options.draggable || false,
      focusable: options.focusable || false,
      style: options.style || {},
      text: options.text || '',
      image: options.image || null,
      theme: options.theme || this.uiSettings.defaultTheme,
      enabled: options.enabled !== false,
      metadata: options.metadata || {},
      eventHandlers: new Map(),
      createdAt: Date.now(),
      lastUpdate: Date.now()
    };

    this.elements.set(elementId, element);

    // Add to parent if specified
    if (element.parent) {
      const parent = this.elements.get(element.parent);
      if (parent) {
        parent.children.push(elementId);
      }
    }

    eventManager.emit('ui.element_created', { 
      elementId, 
      type: element.type, 
      parent: element.parent 
    });

    logger.info('UI element created', { 
      elementId, 
      type: element.type, 
      parent: element.parent 
    });

    return element;
  }

  /**
   * Update element
   */
  updateElement(elementId, updates) {
    const element = this.elements.get(elementId);
    if (!element) {
      throw new Error('UI element not found');
    }

    // Update properties
    Object.assign(element, updates);
    element.lastUpdate = Date.now();

    eventManager.emit('ui.element_updated', { 
      elementId, 
      type: element.type 
    });

    logger.debug('UI element updated', { 
      elementId, 
      type: element.type 
    });
  }

  /**
   * Set element position
   */
  setElementPosition(elementId, position) {
    const element = this.elements.get(elementId);
    if (!element) {
      throw new Error('UI element not found');
    }

    element.position = { ...position };
    element.lastUpdate = Date.now();

    eventManager.emit('ui.element_position_changed', { 
      elementId, 
      type: element.type, 
      position 
    });

    logger.debug('UI element position changed', { 
      elementId, 
      type: element.type, 
      position 
    });
  }

  /**
   * Set element size
   */
  setElementSize(elementId, size) {
    const element = this.elements.get(elementId);
    if (!element) {
      throw new Error('UI element not found');
    }

    element.size = { ...size };
    element.lastUpdate = Date.now();

    eventManager.emit('ui.element_size_changed', { 
      elementId, 
      type: element.type, 
      size 
    });

    logger.debug('UI element size changed', { 
      elementId, 
      type: element.type, 
      size 
    });
  }

  /**
   * Set element visibility
   */
  setElementVisibility(elementId, visible) {
    const element = this.elements.get(elementId);
    if (!element) {
      throw new Error('UI element not found');
    }

    element.visible = visible;
    element.lastUpdate = Date.now();

    eventManager.emit('ui.element_visibility_changed', { 
      elementId, 
      type: element.type, 
      visible 
    });

    logger.debug('UI element visibility changed', { 
      elementId, 
      type: element.type, 
      visible 
    });
  }

  /**
   * Set element state
   */
  setElementState(elementId, state) {
    const element = this.elements.get(elementId);
    if (!element) {
      throw new Error('UI element not found');
    }

    const previousState = element.state;
    element.state = state;
    element.lastUpdate = Date.now();

    eventManager.emit('ui.element_state_changed', { 
      elementId, 
      type: element.type, 
      state, 
      previousState 
    });

    logger.debug('UI element state changed', { 
      elementId, 
      type: element.type, 
      state, 
      previousState 
    });
  }

  /**
   * Set element text
   */
  setElementText(elementId, text) {
    const element = this.elements.get(elementId);
    if (!element) {
      throw new Error('UI element not found');
    }

    element.text = text;
    element.lastUpdate = Date.now();

    eventManager.emit('ui.element_text_changed', { 
      elementId, 
      type: element.type, 
      text 
    });

    logger.debug('UI element text changed', { 
      elementId, 
      type: element.type, 
      text 
    });
  }

  /**
   * Add event handler
   */
  addEventListener(elementId, eventType, handler) {
    const element = this.elements.get(elementId);
    if (!element) {
      throw new Error('UI element not found');
    }

    if (!element.eventHandlers.has(eventType)) {
      element.eventHandlers.set(eventType, []);
    }

    element.eventHandlers.get(eventType).push(handler);

    eventManager.emit('ui.event_handler_added', { 
      elementId, 
      type: element.type, 
      eventType 
    });

    logger.debug('UI event handler added', { 
      elementId, 
      type: element.type, 
      eventType 
    });
  }

  /**
   * Remove event handler
   */
  removeEventListener(elementId, eventType, handler) {
    const element = this.elements.get(elementId);
    if (!element) {
      throw new Error('UI element not found');
    }

    if (element.eventHandlers.has(eventType)) {
      const handlers = element.eventHandlers.get(eventType);
      const index = handlers.indexOf(handler);
      if (index !== -1) {
        handlers.splice(index, 1);
        
        if (handlers.length === 0) {
          element.eventHandlers.delete(eventType);
        }
      }
    }

    eventManager.emit('ui.event_handler_removed', { 
      elementId, 
      type: element.type, 
      eventType 
    });

    logger.debug('UI event handler removed', { 
      elementId, 
      type: element.type, 
      eventType 
    });
  }

  /**
   * Trigger element event
   */
  triggerEvent(elementId, eventType, eventData = {}) {
    const element = this.elements.get(elementId);
    if (!element) {
      throw new Error('UI element not found');
    }

    if (element.eventHandlers.has(eventType)) {
      const handlers = element.eventHandlers.get(eventType);
      for (const handler of handlers) {
        try {
          handler(eventData);
        } catch (error) {
          logger.error('UI event handler error', { 
            elementId, 
            eventType, 
            error: error.message 
          });
        }
      }
    }

    eventManager.emit('ui.event_triggered', { 
      elementId, 
      type: element.type, 
      eventType, 
      eventData 
    });

    logger.debug('UI event triggered', { 
      elementId, 
      type: element.type, 
      eventType 
    });
  }

  /**
   * Handle mouse event
   */
  handleMouseEvent(eventType, position, button = 0) {
    const element = this.findElementAtPosition(position);
    
    if (element && element.interactive) {
      switch (eventType) {
        case 'mousedown':
          this.setElementState(element.elementId, UI_STATES.PRESSED);
          this.triggerEvent(element.elementId, 'mousedown', { position, button });
          
          if (element.focusable) {
            this.setFocus(element.elementId);
          }
          break;
          
        case 'mouseup':
          this.setElementState(element.elementId, UI_STATES.HOVER);
          this.triggerEvent(element.elementId, 'mouseup', { position, button });
          this.triggerEvent(element.elementId, 'click', { position, button });
          break;
          
        case 'mousemove':
          if (this.hoveredElement !== element.elementId) {
            if (this.hoveredElement) {
              const prevElement = this.elements.get(this.hoveredElement);
              if (prevElement && prevElement.state === UI_STATES.HOVER) {
                this.setElementState(this.hoveredElement, UI_STATES.NORMAL);
              }
              this.triggerEvent(this.hoveredElement, 'mouseleave', { position });
            }
            
            this.setElementState(element.elementId, UI_STATES.HOVER);
            this.triggerEvent(element.elementId, 'mouseenter', { position });
            this.hoveredElement = element.elementId;
          }
          
          this.triggerEvent(element.elementId, 'mousemove', { position });
          break;
      }
    }
  }

  /**
   * Find element at position
   */
  findElementAtPosition(position) {
    // Get all visible, interactive elements
    const elements = Array.from(this.elements.values())
      .filter(e => e.visible && e.interactive)
      .sort((a, b) => b.createdAt - a.createdAt); // Top element first

    for (const element of elements) {
      if (this.isPointInElement(position, element)) {
        return element;
      }
    }

    return null;
  }

  /**
   * Check if point is in element
   */
  isPointInElement(point, element) {
    const bounds = this.getElementBounds(element);
    return point.x >= bounds.left && 
           point.x <= bounds.right && 
           point.y >= bounds.top && 
           point.y <= bounds.bottom;
  }

  /**
   * Get element bounds
   */
  getElementBounds(element) {
    const pos = element.position;
    const size = element.size;
    
    return {
      left: pos.x,
      top: pos.y,
      right: pos.x + size.width,
      bottom: pos.y + size.height,
      width: size.width,
      height: size.height
    };
  }

  /**
   * Set focus
   */
  setFocus(elementId) {
    if (this.focusedElement === elementId) {
      return;
    }

    // Remove focus from current element
    if (this.focusedElement) {
      const prevElement = this.elements.get(this.focusedElement);
      if (prevElement && prevElement.state === UI_STATES.FOCUSED) {
        this.setElementState(this.focusedElement, UI_STATES.NORMAL);
      }
      this.triggerEvent(this.focusedElement, 'blur');
    }

    // Set focus to new element
    const element = this.elements.get(elementId);
    if (element && element.focusable && element.enabled) {
      this.setElementState(elementId, UI_STATES.FOCUSED);
      this.triggerEvent(elementId, 'focus');
      this.focusedElement = elementId;
    }

    eventManager.emit('ui.focus_changed', { 
      elementId, 
      previousElement: this.focusedElement 
    });

    logger.debug('UI focus changed', { 
      elementId, 
      previousElement: this.focusedElement 
    });
  }

  /**
   * Get element
   */
  getElement(elementId) {
    return this.elements.get(elementId);
  }

  /**
   * Get all elements
   */
  getAllElements() {
    return Array.from(this.elements.values());
  }

  /**
   * Get elements by type
   */
  getElementsByType(type) {
    return Array.from(this.elements.values())
      .filter(element => element.type === type);
  }

  /**
   * Get child elements
   */
  getChildElements(parentId) {
    const parent = this.elements.get(parentId);
    if (!parent) {
      return [];
    }

    return parent.children.map(id => this.elements.get(id)).filter(el => el);
  }

  /**
   * Get UI statistics
   */
  getUIStatistics() {
    const elements = this.getAllElements();
    const themes = Array.from(this.themes.values());
    
    const stats = {
      totalElements: elements.length,
      visibleElements: elements.filter(e => e.visible).length,
      interactiveElements: elements.filter(e => e.interactive).length,
      focusableElements: elements.filter(e => e.focusable).length,
      draggableElements: elements.filter(e => e.draggable).length,
      totalThemes: themes.length,
      focusedElement: this.focusedElement,
      hoveredElement: this.hoveredElement,
      byType: {},
      byState: {},
      byTheme: {}
    };

    // Group by type
    for (const element of elements) {
      const type = element.type;
      if (!stats.byType[type]) {
        stats.byType[type] = 0;
      }
      stats.byType[type]++;
    }

    // Group by state
    for (const element of elements) {
      const state = element.state;
      if (!stats.byState[state]) {
        stats.byState[state] = 0;
      }
      stats.byState[state]++;
    }

    // Group by theme
    for (const element of elements) {
      const theme = element.theme;
      if (!stats.byTheme[theme]) {
        stats.byTheme[theme] = 0;
      }
      stats.byTheme[theme]++;
    }

    return stats;
  }

  /**
   * Remove element
   */
  removeElement(elementId) {
    const element = this.elements.get(elementId);
    if (!element) {
      return;
    }

    // Remove from parent
    if (element.parent) {
      const parent = this.elements.get(element.parent);
      if (parent) {
        const index = parent.children.indexOf(elementId);
        if (index !== -1) {
          parent.children.splice(index, 1);
        }
      }
    }

    // Remove children
    for (const childId of element.children) {
      this.removeElement(childId);
    }

    // Clear focus/hover if this element
    if (this.focusedElement === elementId) {
      this.focusedElement = null;
    }
    if (this.hoveredElement === elementId) {
      this.hoveredElement = null;
    }

    this.elements.delete(elementId);

    eventManager.emit('ui.element_removed', { elementId, type: element.type });
    logger.info('UI element removed', { elementId, type: element.type });
  }

  /**
   * Clear all elements
   */
  clearAllElements() {
    this.elements.clear();
    this.focusedElement = null;
    this.hoveredElement = null;

    eventManager.emit('ui.all_elements_cleared');
    logger.info('All UI elements cleared');
  }
}

/**
 * Create UI system instance
 */
const uiSystem = new UISystem();

module.exports = {
  UISystem,
  uiSystem,
  UI_TYPES,
  UI_STATES
};