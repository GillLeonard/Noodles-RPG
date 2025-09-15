// UI system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * UI element types
 */
const UI_ELEMENT_TYPES = {
  BUTTON: 'button',
  LABEL: 'label',
  TEXT_INPUT: 'text_input',
  IMAGE: 'image',
  PANEL: 'panel',
  LIST: 'list',
  GRID: 'grid',
  SLIDER: 'slider',
  PROGRESS_BAR: 'progress_bar',
  CHECKBOX: 'checkbox',
  RADIO_BUTTON: 'radio_button',
  DROPDOWN: 'dropdown',
  MODAL: 'modal',
  TOOLTIP: 'tooltip',
  MENU: 'menu'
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
 * UI layouts
 */
const UI_LAYOUTS = {
  ABSOLUTE: 'absolute',
  RELATIVE: 'relative',
  FLEX: 'flex',
  GRID: 'grid',
  STACK: 'stack',
  FLOAT: 'float'
};

/**
 * UI system class
 */
class UISystem {
  constructor() {
    this.uiElements = new Map();
    this.uiConfigs = new Map();
    this.uiThemes = new Map();
    this.uiAnimations = new Map();
    this.uiEvents = new Map();
    this.initializeDefaultConfigs();
  }

  /**
   * Initialize default UI configurations
   */
  initializeDefaultConfigs() {
    // Button configuration
    this.addUIConfig('button', {
      name: 'Button',
      description: 'Configuration for button elements',
      type: UI_ELEMENT_TYPES.BUTTON,
      enabled: true,
      width: 100,
      height: 40,
      padding: { top: 8, right: 16, bottom: 8, left: 16 },
      margin: { top: 4, right: 4, bottom: 4, left: 4 },
      backgroundColor: '#007bff',
      textColor: '#ffffff',
      borderColor: '#0056b3',
      borderWidth: 1,
      borderRadius: 4,
      fontSize: 14,
      fontFamily: 'Arial, sans-serif',
      fontWeight: 'normal',
      textAlign: 'center',
      cursor: 'pointer',
      transition: 'all 0.2s ease'
    });

    // Label configuration
    this.addUIConfig('label', {
      name: 'Label',
      description: 'Configuration for label elements',
      type: UI_ELEMENT_TYPES.LABEL,
      enabled: true,
      width: 'auto',
      height: 'auto',
      padding: { top: 4, right: 8, bottom: 4, left: 8 },
      margin: { top: 2, right: 2, bottom: 2, left: 2 },
      backgroundColor: 'transparent',
      textColor: '#000000',
      borderColor: 'transparent',
      borderWidth: 0,
      borderRadius: 0,
      fontSize: 14,
      fontFamily: 'Arial, sans-serif',
      fontWeight: 'normal',
      textAlign: 'left',
      cursor: 'default',
      transition: 'none'
    });

    // Text input configuration
    this.addUIConfig('text_input', {
      name: 'Text Input',
      description: 'Configuration for text input elements',
      type: UI_ELEMENT_TYPES.TEXT_INPUT,
      enabled: true,
      width: 200,
      height: 32,
      padding: { top: 6, right: 12, bottom: 6, left: 12 },
      margin: { top: 4, right: 4, bottom: 4, left: 4 },
      backgroundColor: '#ffffff',
      textColor: '#000000',
      borderColor: '#ced4da',
      borderWidth: 1,
      borderRadius: 4,
      fontSize: 14,
      fontFamily: 'Arial, sans-serif',
      fontWeight: 'normal',
      textAlign: 'left',
      cursor: 'text',
      transition: 'border-color 0.2s ease'
    });

    // Panel configuration
    this.addUIConfig('panel', {
      name: 'Panel',
      description: 'Configuration for panel elements',
      type: UI_ELEMENT_TYPES.PANEL,
      enabled: true,
      width: 300,
      height: 200,
      padding: { top: 16, right: 16, bottom: 16, left: 16 },
      margin: { top: 8, right: 8, bottom: 8, left: 8 },
      backgroundColor: '#ffffff',
      textColor: '#000000',
      borderColor: '#dee2e6',
      borderWidth: 1,
      borderRadius: 8,
      fontSize: 14,
      fontFamily: 'Arial, sans-serif',
      fontWeight: 'normal',
      textAlign: 'left',
      cursor: 'default',
      transition: 'all 0.2s ease'
    });

    // Progress bar configuration
    this.addUIConfig('progress_bar', {
      name: 'Progress Bar',
      description: 'Configuration for progress bar elements',
      type: UI_ELEMENT_TYPES.PROGRESS_BAR,
      enabled: true,
      width: 200,
      height: 20,
      padding: { top: 0, right: 0, bottom: 0, left: 0 },
      margin: { top: 4, right: 4, bottom: 4, left: 4 },
      backgroundColor: '#e9ecef',
      textColor: '#ffffff',
      borderColor: '#ced4da',
      borderWidth: 1,
      borderRadius: 10,
      fontSize: 12,
      fontFamily: 'Arial, sans-serif',
      fontWeight: 'normal',
      textAlign: 'center',
      cursor: 'default',
      transition: 'width 0.3s ease'
    });

    // Initialize UI themes
    this.initializeUIThemes();

    logger.info('UI system initialized with default configurations');
  }

  /**
   * Initialize UI themes
   */
  initializeUIThemes() {
    // Default theme
    this.addUITheme('default', {
      name: 'Default Theme',
      description: 'Default UI theme',
      colors: {
        primary: '#007bff',
        secondary: '#6c757d',
        success: '#28a745',
        danger: '#dc3545',
        warning: '#ffc107',
        info: '#17a2b8',
        light: '#f8f9fa',
        dark: '#343a40',
        white: '#ffffff',
        black: '#000000'
      },
      fonts: {
        primary: 'Arial, sans-serif',
        secondary: 'Georgia, serif',
        monospace: 'Courier New, monospace'
      },
      spacing: {
        xs: 4,
        sm: 8,
        md: 16,
        lg: 24,
        xl: 32
      },
      borderRadius: {
        sm: 2,
        md: 4,
        lg: 8,
        xl: 16
      }
    });

    // Dark theme
    this.addUITheme('dark', {
      name: 'Dark Theme',
      description: 'Dark UI theme',
      colors: {
        primary: '#0d6efd',
        secondary: '#6c757d',
        success: '#198754',
        danger: '#dc3545',
        warning: '#ffc107',
        info: '#0dcaf0',
        light: '#f8f9fa',
        dark: '#212529',
        white: '#ffffff',
        black: '#000000'
      },
      fonts: {
        primary: 'Arial, sans-serif',
        secondary: 'Georgia, serif',
        monospace: 'Courier New, monospace'
      },
      spacing: {
        xs: 4,
        sm: 8,
        md: 16,
        lg: 24,
        xl: 32
      },
      borderRadius: {
        sm: 2,
        md: 4,
        lg: 8,
        xl: 16
      }
    });
  }

  /**
   * Add UI configuration
   */
  addUIConfig(configId, configData) {
    const config = {
      configId,
      name: configData.name,
      description: configData.description,
      type: configData.type,
      enabled: configData.enabled !== false,
      width: configData.width || 'auto',
      height: configData.height || 'auto',
      padding: configData.padding || { top: 0, right: 0, bottom: 0, left: 0 },
      margin: configData.margin || { top: 0, right: 0, bottom: 0, left: 0 },
      backgroundColor: configData.backgroundColor || 'transparent',
      textColor: configData.textColor || '#000000',
      borderColor: configData.borderColor || 'transparent',
      borderWidth: configData.borderWidth || 0,
      borderRadius: configData.borderRadius || 0,
      fontSize: configData.fontSize || 14,
      fontFamily: configData.fontFamily || 'Arial, sans-serif',
      fontWeight: configData.fontWeight || 'normal',
      textAlign: configData.textAlign || 'left',
      cursor: configData.cursor || 'default',
      transition: configData.transition || 'none',
      createdAt: Date.now()
    };

    this.uiConfigs.set(configId, config);
    logger.info('UI configuration added', { configId, name: config.name });
  }

  /**
   * Add UI theme
   */
  addUITheme(themeId, themeData) {
    const theme = {
      themeId,
      name: themeData.name,
      description: themeData.description,
      colors: themeData.colors || {},
      fonts: themeData.fonts || {},
      spacing: themeData.spacing || {},
      borderRadius: themeData.borderRadius || {},
      createdAt: Date.now()
    };

    this.uiThemes.set(themeId, theme);
    logger.info('UI theme added', { themeId, name: theme.name });
  }

  /**
   * Create UI element
   */
  createUIElement(elementId, configId, options = {}) {
    const config = this.uiConfigs.get(configId);
    if (!config) {
      throw new Error('UI configuration not found');
    }

    if (!config.enabled) {
      throw new Error('UI configuration is disabled');
    }

    const element = {
      elementId,
      configId,
      type: config.type,
      state: UI_STATES.NORMAL,
      visible: options.visible !== false,
      enabled: options.enabled !== false,
      position: options.position || { x: 0, y: 0 },
      size: options.size || { width: config.width, height: config.height },
      padding: options.padding || { ...config.padding },
      margin: options.margin || { ...config.margin },
      backgroundColor: options.backgroundColor || config.backgroundColor,
      textColor: options.textColor || config.textColor,
      borderColor: options.borderColor || config.borderColor,
      borderWidth: options.borderWidth || config.borderWidth,
      borderRadius: options.borderRadius || config.borderRadius,
      fontSize: options.fontSize || config.fontSize,
      fontFamily: options.fontFamily || config.fontFamily,
      fontWeight: options.fontWeight || config.fontWeight,
      textAlign: options.textAlign || config.textAlign,
      cursor: options.cursor || config.cursor,
      transition: options.transition || config.transition,
      text: options.text || '',
      value: options.value || '',
      placeholder: options.placeholder || '',
      children: options.children || [],
      parent: options.parent || null,
      zIndex: options.zIndex || 0,
      metadata: options.metadata || {},
      createdAt: Date.now(),
      lastUpdate: Date.now()
    };

    this.uiElements.set(elementId, element);

    // Emit UI element created event
    eventManager.emit('ui.element_created', {
      elementId,
      configId,
      type: config.type
    });

    logger.info('UI element created', {
      elementId,
      configId,
      type: config.type
    });

    return element;
  }

  /**
   * Update UI element
   */
  updateUIElement(elementId, updates) {
    const element = this.uiElements.get(elementId);
    if (!element) {
      throw new Error('UI element not found');
    }

    // Update properties
    Object.assign(element, updates);
    element.lastUpdate = Date.now();

    // Emit UI element updated event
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
   * Handle UI event
   */
  handleUIEvent(elementId, eventType, eventData) {
    const element = this.uiElements.get(elementId);
    if (!element) {
      return;
    }

    // Update element state based on event
    switch (eventType) {
      case 'mouseenter':
        element.state = UI_STATES.HOVER;
        break;
      case 'mouseleave':
        element.state = UI_STATES.NORMAL;
        break;
      case 'mousedown':
        element.state = UI_STATES.PRESSED;
        break;
      case 'mouseup':
        element.state = UI_STATES.HOVER;
        break;
      case 'focus':
        element.state = UI_STATES.FOCUSED;
        break;
      case 'blur':
        element.state = UI_STATES.NORMAL;
        break;
      case 'click':
        element.state = UI_STATES.SELECTED;
        break;
    }

    // Emit UI event
    eventManager.emit('ui.event', {
      elementId,
      type: element.type,
      eventType,
      eventData
    });

    logger.debug('UI event handled', {
      elementId,
      type: element.type,
      eventType
    });
  }

  /**
   * Render UI element
   */
  renderUIElement(elementId, context) {
    const element = this.uiElements.get(elementId);
    if (!element || !element.visible) {
      return;
    }

    // Apply theme
    const theme = this.uiThemes.get('default');
    if (theme) {
      this.applyTheme(element, theme);
    }

    // Render based on element type
    switch (element.type) {
      case UI_ELEMENT_TYPES.BUTTON:
        this.renderButton(element, context);
        break;
      case UI_ELEMENT_TYPES.LABEL:
        this.renderLabel(element, context);
        break;
      case UI_ELEMENT_TYPES.TEXT_INPUT:
        this.renderTextInput(element, context);
        break;
      case UI_ELEMENT_TYPES.IMAGE:
        this.renderImage(element, context);
        break;
      case UI_ELEMENT_TYPES.PANEL:
        this.renderPanel(element, context);
        break;
      case UI_ELEMENT_TYPES.LIST:
        this.renderList(element, context);
        break;
      case UI_ELEMENT_TYPES.GRID:
        this.renderGrid(element, context);
        break;
      case UI_ELEMENT_TYPES.SLIDER:
        this.renderSlider(element, context);
        break;
      case UI_ELEMENT_TYPES.PROGRESS_BAR:
        this.renderProgressBar(element, context);
        break;
      case UI_ELEMENT_TYPES.CHECKBOX:
        this.renderCheckbox(element, context);
        break;
      case UI_ELEMENT_TYPES.RADIO_BUTTON:
        this.renderRadioButton(element, context);
        break;
      case UI_ELEMENT_TYPES.DROPDOWN:
        this.renderDropdown(element, context);
        break;
      case UI_ELEMENT_TYPES.MODAL:
        this.renderModal(element, context);
        break;
      case UI_ELEMENT_TYPES.TOOLTIP:
        this.renderTooltip(element, context);
        break;
      case UI_ELEMENT_TYPES.MENU:
        this.renderMenu(element, context);
        break;
    }

    // Render children
    for (const childId of element.children) {
      this.renderUIElement(childId, context);
    }
  }

  /**
   * Apply theme to element
   */
  applyTheme(element, theme) {
    // Apply theme colors
    if (theme.colors.primary && element.backgroundColor === '#007bff') {
      element.backgroundColor = theme.colors.primary;
    }

    // Apply theme fonts
    if (theme.fonts.primary && element.fontFamily === 'Arial, sans-serif') {
      element.fontFamily = theme.fonts.primary;
    }

    // Apply theme spacing
    if (theme.spacing.md && element.padding.top === 16) {
      element.padding.top = theme.spacing.md;
      element.padding.right = theme.spacing.md;
      element.padding.bottom = theme.spacing.md;
      element.padding.left = theme.spacing.md;
    }

    // Apply theme border radius
    if (theme.borderRadius.md && element.borderRadius === 4) {
      element.borderRadius = theme.borderRadius.md;
    }
  }

  /**
   * Render button
   */
  renderButton(element, context) {
    // Simulate button rendering
    logger.debug('Button rendered', {
      elementId: element.elementId,
      text: element.text,
      position: element.position,
      size: element.size
    });
  }

  /**
   * Render label
   */
  renderLabel(element, context) {
    // Simulate label rendering
    logger.debug('Label rendered', {
      elementId: element.elementId,
      text: element.text,
      position: element.position,
      size: element.size
    });
  }

  /**
   * Render text input
   */
  renderTextInput(element, context) {
    // Simulate text input rendering
    logger.debug('Text input rendered', {
      elementId: element.elementId,
      value: element.value,
      placeholder: element.placeholder,
      position: element.position,
      size: element.size
    });
  }

  /**
   * Render image
   */
  renderImage(element, context) {
    // Simulate image rendering
    logger.debug('Image rendered', {
      elementId: element.elementId,
      src: element.src,
      position: element.position,
      size: element.size
    });
  }

  /**
   * Render panel
   */
  renderPanel(element, context) {
    // Simulate panel rendering
    logger.debug('Panel rendered', {
      elementId: element.elementId,
      position: element.position,
      size: element.size,
      children: element.children.length
    });
  }

  /**
   * Render list
   */
  renderList(element, context) {
    // Simulate list rendering
    logger.debug('List rendered', {
      elementId: element.elementId,
      items: element.items ? element.items.length : 0,
      position: element.position,
      size: element.size
    });
  }

  /**
   * Render grid
   */
  renderGrid(element, context) {
    // Simulate grid rendering
    logger.debug('Grid rendered', {
      elementId: element.elementId,
      columns: element.columns || 1,
      rows: element.rows || 1,
      position: element.position,
      size: element.size
    });
  }

  /**
   * Render slider
   */
  renderSlider(element, context) {
    // Simulate slider rendering
    logger.debug('Slider rendered', {
      elementId: element.elementId,
      value: element.value,
      min: element.min || 0,
      max: element.max || 100,
      position: element.position,
      size: element.size
    });
  }

  /**
   * Render progress bar
   */
  renderProgressBar(element, context) {
    // Simulate progress bar rendering
    logger.debug('Progress bar rendered', {
      elementId: element.elementId,
      value: element.value,
      max: element.max || 100,
      position: element.position,
      size: element.size
    });
  }

  /**
   * Render checkbox
   */
  renderCheckbox(element, context) {
    // Simulate checkbox rendering
    logger.debug('Checkbox rendered', {
      elementId: element.elementId,
      checked: element.checked || false,
      text: element.text,
      position: element.position,
      size: element.size
    });
  }

  /**
   * Render radio button
   */
  renderRadioButton(element, context) {
    // Simulate radio button rendering
    logger.debug('Radio button rendered', {
      elementId: element.elementId,
      checked: element.checked || false,
      text: element.text,
      position: element.position,
      size: element.size
    });
  }

  /**
   * Render dropdown
   */
  renderDropdown(element, context) {
    // Simulate dropdown rendering
    logger.debug('Dropdown rendered', {
      elementId: element.elementId,
      options: element.options ? element.options.length : 0,
      selected: element.selected,
      position: element.position,
      size: element.size
    });
  }

  /**
   * Render modal
   */
  renderModal(element, context) {
    // Simulate modal rendering
    logger.debug('Modal rendered', {
      elementId: element.elementId,
      title: element.title,
      visible: element.visible,
      position: element.position,
      size: element.size
    });
  }

  /**
   * Render tooltip
   */
  renderTooltip(element, context) {
    // Simulate tooltip rendering
    logger.debug('Tooltip rendered', {
      elementId: element.elementId,
      text: element.text,
      position: element.position,
      size: element.size
    });
  }

  /**
   * Render menu
   */
  renderMenu(element, context) {
    // Simulate menu rendering
    logger.debug('Menu rendered', {
      elementId: element.elementId,
      items: element.items ? element.items.length : 0,
      position: element.position,
      size: element.size
    });
  }

  /**
   * Get UI element
   */
  getUIElement(elementId) {
    return this.uiElements.get(elementId);
  }

  /**
   * Get all UI elements
   */
  getAllUIElements() {
    return Array.from(this.uiElements.values());
  }

  /**
   * Get UI elements by type
   */
  getUIElementsByType(type) {
    return Array.from(this.uiElements.values())
      .filter(element => element.type === type);
  }

  /**
   * Get UI elements by state
   */
  getUIElementsByState(state) {
    return Array.from(this.uiElements.values())
      .filter(element => element.state === state);
  }

  /**
   * Get UI statistics
   */
  getUIStatistics() {
    const elements = this.getAllUIElements();
    const configs = Array.from(this.uiConfigs.values());
    const themes = Array.from(this.uiThemes.values());
    
    const stats = {
      totalElements: elements.length,
      visibleElements: elements.filter(e => e.visible).length,
      enabledElements: elements.filter(e => e.enabled).length,
      totalConfigs: configs.length,
      enabledConfigs: configs.filter(c => c.enabled).length,
      totalThemes: themes.length,
      byType: {},
      byState: {},
      averageChildren: 0,
      mostUsedType: null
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

    // Calculate average children
    if (elements.length > 0) {
      stats.averageChildren = elements.reduce((sum, e) => sum + e.children.length, 0) / elements.length;
    }

    // Find most used type
    const typeUsage = {};
    for (const element of elements) {
      typeUsage[element.type] = (typeUsage[element.type] || 0) + 1;
    }

    const mostUsed = Object.entries(typeUsage).reduce((a, b) => typeUsage[a[0]] > typeUsage[b[0]] ? a : b, [null, 0]);
    stats.mostUsedType = mostUsed[0];

    return stats;
  }

  /**
   * Remove UI element
   */
  removeUIElement(elementId) {
    const element = this.uiElements.get(elementId);
    if (element) {
      this.uiElements.delete(elementId);
      
      // Emit UI element removed event
      eventManager.emit('ui.element_removed', {
        elementId,
        type: element.type
      });

      logger.info('UI element removed', { elementId, type: element.type });
    }
  }

  /**
   * Clear UI elements
   */
  clearUIElements() {
    this.uiElements.clear();
    logger.info('UI elements cleared');
  }

  /**
   * Set UI theme
   */
  setUITheme(themeId) {
    const theme = this.uiThemes.get(themeId);
    if (theme) {
      // Apply theme to all elements
      for (const element of this.uiElements.values()) {
        this.applyTheme(element, theme);
      }

      logger.info('UI theme set', { themeId, name: theme.name });
    }
  }

  /**
   * Update all UI elements
   */
  updateAllUIElements(deltaTime) {
    for (const element of this.uiElements.values()) {
      // Simulate UI element update
      element.lastUpdate = Date.now();
    }
  }
}

/**
 * Create UI system instance
 */
const uiSystem = new UISystem();

module.exports = {
  UISystem,
  uiSystem,
  UI_ELEMENT_TYPES,
  UI_STATES,
  UI_LAYOUTS
};
