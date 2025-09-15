// Audio system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Audio types
 */
const AUDIO_TYPES = {
  SOUND_EFFECT: 'sound_effect',
  MUSIC: 'music',
  VOICE: 'voice',
  AMBIENT: 'ambient',
  UI: 'ui',
  NOTIFICATION: 'notification'
};

/**
 * Audio status
 */
const AUDIO_STATUS = {
  STOPPED: 'stopped',
  PLAYING: 'playing',
  PAUSED: 'paused',
  LOADING: 'loading',
  ERROR: 'error'
};

/**
 * Audio channels
 */
const AUDIO_CHANNELS = {
  MASTER: 'master',
  MUSIC: 'music',
  SFX: 'sfx',
  VOICE: 'voice',
  AMBIENT: 'ambient',
  UI: 'ui'
};

/**
 * Audio system class
 */
class AudioSystem {
  constructor() {
    this.sounds = new Map();
    this.music = new Map();
    this.audioConfigs = new Map();
    this.audioChannels = new Map();
    this.audioQueue = [];
    this.audioStats = {
      soundsPlayed: 0,
      musicPlayed: 0,
      totalPlayTime: 0,
      averageVolume: 0.5
    };
    this.initializeDefaultConfigs();
  }

  /**
   * Initialize default audio configurations
   */
  initializeDefaultConfigs() {
    // Sound effect configuration
    this.addAudioConfig('sound_effect', {
      name: 'Sound Effects',
      description: 'Configuration for sound effects',
      type: AUDIO_TYPES.SOUND_EFFECT,
      enabled: true,
      volume: 0.8,
      channel: AUDIO_CHANNELS.SFX,
      loop: false,
      fadeIn: 0,
      fadeOut: 0,
      maxInstances: 10,
      priority: 1
    });

    // Music configuration
    this.addAudioConfig('music', {
      name: 'Music',
      description: 'Configuration for background music',
      type: AUDIO_TYPES.MUSIC,
      enabled: true,
      volume: 0.6,
      channel: AUDIO_CHANNELS.MUSIC,
      loop: true,
      fadeIn: 2000,
      fadeOut: 2000,
      maxInstances: 1,
      priority: 2
    });

    // Voice configuration
    this.addAudioConfig('voice', {
      name: 'Voice',
      description: 'Configuration for voice audio',
      type: AUDIO_TYPES.VOICE,
      enabled: true,
      volume: 0.9,
      channel: AUDIO_CHANNELS.VOICE,
      loop: false,
      fadeIn: 0,
      fadeOut: 0,
      maxInstances: 5,
      priority: 3
    });

    // Ambient configuration
    this.addAudioConfig('ambient', {
      name: 'Ambient',
      description: 'Configuration for ambient sounds',
      type: AUDIO_TYPES.AMBIENT,
      enabled: true,
      volume: 0.4,
      channel: AUDIO_CHANNELS.AMBIENT,
      loop: true,
      fadeIn: 3000,
      fadeOut: 3000,
      maxInstances: 3,
      priority: 1
    });

    // UI configuration
    this.addAudioConfig('ui', {
      name: 'UI Sounds',
      description: 'Configuration for UI sounds',
      type: AUDIO_TYPES.UI,
      enabled: true,
      volume: 0.7,
      channel: AUDIO_CHANNELS.UI,
      loop: false,
      fadeIn: 0,
      fadeOut: 0,
      maxInstances: 20,
      priority: 1
    });

    // Initialize audio channels
    this.initializeAudioChannels();

    logger.info('Audio system initialized with default configurations');
  }

  /**
   * Initialize audio channels
   */
  initializeAudioChannels() {
    const channels = [
      { id: AUDIO_CHANNELS.MASTER, volume: 1.0, muted: false },
      { id: AUDIO_CHANNELS.MUSIC, volume: 0.8, muted: false },
      { id: AUDIO_CHANNELS.SFX, volume: 0.9, muted: false },
      { id: AUDIO_CHANNELS.VOICE, volume: 1.0, muted: false },
      { id: AUDIO_CHANNELS.AMBIENT, volume: 0.6, muted: false },
      { id: AUDIO_CHANNELS.UI, volume: 0.8, muted: false }
    ];

    for (const channel of channels) {
      this.audioChannels.set(channel.id, {
        ...channel,
        createdAt: Date.now()
      });
    }
  }

  /**
   * Add audio configuration
   */
  addAudioConfig(configId, configData) {
    const config = {
      configId,
      name: configData.name,
      description: configData.description,
      type: configData.type,
      enabled: configData.enabled !== false,
      volume: configData.volume || 1.0,
      channel: configData.channel || AUDIO_CHANNELS.MASTER,
      loop: configData.loop || false,
      fadeIn: configData.fadeIn || 0,
      fadeOut: configData.fadeOut || 0,
      maxInstances: configData.maxInstances || 1,
      priority: configData.priority || 1,
      createdAt: Date.now()
    };

    this.audioConfigs.set(configId, config);
    logger.info('Audio configuration added', { configId, name: config.name });
  }

  /**
   * Load audio
   */
  async loadAudio(audioId, audioPath, configId, options = {}) {
    const config = this.audioConfigs.get(configId);
    if (!config) {
      throw new Error('Audio configuration not found');
    }

    if (!config.enabled) {
      throw new Error('Audio configuration is disabled');
    }

    const audio = {
      audioId,
      audioPath,
      configId,
      type: config.type,
      status: AUDIO_STATUS.LOADING,
      volume: options.volume || config.volume,
      channel: options.channel || config.channel,
      loop: options.loop || config.loop,
      fadeIn: options.fadeIn || config.fadeIn,
      fadeOut: options.fadeOut || config.fadeOut,
      maxInstances: options.maxInstances || config.maxInstances,
      priority: options.priority || config.priority,
      duration: 0,
      data: null,
      metadata: {},
      createdAt: Date.now(),
      lastPlayed: null,
      playCount: 0
    };

    this.sounds.set(audioId, audio);

    // Emit audio loading event
    eventManager.emit('audio.loading', {
      audioId,
      audioPath,
      type: config.type
    });

    logger.info('Audio loading started', {
      audioId,
      audioPath,
      type: config.type
    });

    try {
      // Load audio data
      audio.data = await this.loadAudioData(audioPath, config.type);
      audio.duration = this.calculateAudioDuration(audio.data);
      audio.status = AUDIO_STATUS.STOPPED;

      // Emit audio loaded event
      eventManager.emit('audio.loaded', {
        audioId,
        audioPath,
        type: config.type,
        duration: audio.duration
      });

      logger.info('Audio loaded', {
        audioId,
        audioPath,
        type: config.type,
        duration: audio.duration
      });

    } catch (error) {
      audio.status = AUDIO_STATUS.ERROR;
      audio.error = error.message;

      // Emit audio failed event
      eventManager.emit('audio.failed', {
        audioId,
        audioPath,
        type: config.type,
        error: error.message
      });

      logger.error('Audio loading failed', {
        audioId,
        audioPath,
        type: config.type,
        error: error.message
      });
    }

    return audio;
  }

  /**
   * Load audio data
   */
  async loadAudioData(audioPath, type) {
    // Simulate audio loading
    await new Promise(resolve => setTimeout(resolve, 1000));

    return {
      path: audioPath,
      type: type,
      size: Math.floor(Math.random() * 1000000) + 100000, // 100KB to 1MB
      format: this.detectAudioFormat(audioPath),
      sampleRate: 44100,
      channels: 2,
      bitDepth: 16
    };
  }

  /**
   * Detect audio format
   */
  detectAudioFormat(audioPath) {
    const extension = audioPath.split('.').pop().toLowerCase();
    const formatMap = {
      'mp3': 'mp3',
      'wav': 'wav',
      'ogg': 'ogg',
      'm4a': 'm4a',
      'aac': 'aac'
    };
    return formatMap[extension] || 'unknown';
  }

  /**
   * Calculate audio duration
   */
  calculateAudioDuration(audioData) {
    // Simulate duration calculation
    return Math.floor(Math.random() * 300) + 10; // 10-310 seconds
  }

  /**
   * Play audio
   */
  async playAudio(audioId, options = {}) {
    const audio = this.sounds.get(audioId);
    if (!audio) {
      throw new Error('Audio not found');
    }

    if (audio.status === AUDIO_STATUS.ERROR) {
      throw new Error('Audio failed to load');
    }

    // Check if audio can be played
    if (!this.canPlayAudio(audio)) {
      logger.warn('Audio cannot be played', { audioId, reason: 'max instances reached' });
      return;
    }

    // Create audio instance
    const audioInstance = {
      instanceId: this.generateAudioInstanceId(),
      audioId,
      status: AUDIO_STATUS.PLAYING,
      volume: options.volume || audio.volume,
      channel: options.channel || audio.channel,
      loop: options.loop || audio.loop,
      fadeIn: options.fadeIn || audio.fadeIn,
      fadeOut: options.fadeOut || audio.fadeOut,
      startTime: Date.now(),
      currentTime: 0,
      duration: audio.duration,
      paused: false
    };

    // Apply channel volume
    const channel = this.audioChannels.get(audioInstance.channel);
    if (channel) {
      audioInstance.volume *= channel.volume;
    }

    // Apply master volume
    const masterChannel = this.audioChannels.get(AUDIO_CHANNELS.MASTER);
    if (masterChannel) {
      audioInstance.volume *= masterChannel.volume;
    }

    // Start playing
    await this.startAudioPlayback(audioInstance);

    // Update audio stats
    audio.playCount++;
    audio.lastPlayed = Date.now();
    this.audioStats.soundsPlayed++;

    // Emit audio playing event
    eventManager.emit('audio.playing', {
      audioId,
      instanceId: audioInstance.instanceId,
      type: audio.type
    });

    logger.info('Audio playing', {
      audioId,
      instanceId: audioInstance.instanceId,
      type: audio.type
    });

    return audioInstance;
  }

  /**
   * Check if audio can be played
   */
  canPlayAudio(audio) {
    const config = this.audioConfigs.get(audio.configId);
    if (!config) return false;

    // Check if audio is enabled
    if (!config.enabled) return false;

    // Check max instances
    const currentInstances = this.getAudioInstances(audio.audioId);
    if (currentInstances.length >= config.maxInstances) {
      return false;
    }

    return true;
  }

  /**
   * Get audio instances
   */
  getAudioInstances(audioId) {
    // Simulate getting audio instances
    return [];
  }

  /**
   * Start audio playback
   */
  async startAudioPlayback(audioInstance) {
    // Simulate audio playback
    await new Promise(resolve => setTimeout(resolve, 100));

    // Apply fade in if specified
    if (audioInstance.fadeIn > 0) {
      await this.fadeInAudio(audioInstance);
    }

    // Start playback loop
    this.startPlaybackLoop(audioInstance);
  }

  /**
   * Fade in audio
   */
  async fadeInAudio(audioInstance) {
    const steps = 10;
    const stepDuration = audioInstance.fadeIn / steps;
    const volumeStep = audioInstance.volume / steps;

    for (let i = 0; i < steps; i++) {
      audioInstance.volume = volumeStep * (i + 1);
      await new Promise(resolve => setTimeout(resolve, stepDuration));
    }
  }

  /**
   * Start playback loop
   */
  startPlaybackLoop(audioInstance) {
    const updateInterval = setInterval(() => {
      if (audioInstance.status !== AUDIO_STATUS.PLAYING) {
        clearInterval(updateInterval);
        return;
      }

      audioInstance.currentTime += 100; // 100ms

      if (audioInstance.currentTime >= audioInstance.duration) {
        if (audioInstance.loop) {
          audioInstance.currentTime = 0;
        } else {
          this.stopAudioInstance(audioInstance);
          clearInterval(updateInterval);
        }
      }
    }, 100);
  }

  /**
   * Stop audio instance
   */
  async stopAudioInstance(audioInstance) {
    audioInstance.status = AUDIO_STATUS.STOPPED;

    // Apply fade out if specified
    if (audioInstance.fadeOut > 0) {
      await this.fadeOutAudio(audioInstance);
    }

    // Emit audio stopped event
    eventManager.emit('audio.stopped', {
      audioId: audioInstance.audioId,
      instanceId: audioInstance.instanceId
    });

    logger.info('Audio stopped', {
      audioId: audioInstance.audioId,
      instanceId: audioInstance.instanceId
    });
  }

  /**
   * Fade out audio
   */
  async fadeOutAudio(audioInstance) {
    const steps = 10;
    const stepDuration = audioInstance.fadeOut / steps;
    const volumeStep = audioInstance.volume / steps;

    for (let i = steps; i > 0; i--) {
      audioInstance.volume = volumeStep * i;
      await new Promise(resolve => setTimeout(resolve, stepDuration));
    }
  }

  /**
   * Pause audio
   */
  pauseAudio(audioId) {
    const audio = this.sounds.get(audioId);
    if (audio) {
      audio.status = AUDIO_STATUS.PAUSED;
      
      // Emit audio paused event
      eventManager.emit('audio.paused', {
        audioId,
        type: audio.type
      });

      logger.info('Audio paused', { audioId, type: audio.type });
    }
  }

  /**
   * Resume audio
   */
  resumeAudio(audioId) {
    const audio = this.sounds.get(audioId);
    if (audio && audio.status === AUDIO_STATUS.PAUSED) {
      audio.status = AUDIO_STATUS.PLAYING;
      
      // Emit audio resumed event
      eventManager.emit('audio.resumed', {
        audioId,
        type: audio.type
      });

      logger.info('Audio resumed', { audioId, type: audio.type });
    }
  }

  /**
   * Stop audio
   */
  stopAudio(audioId) {
    const audio = this.sounds.get(audioId);
    if (audio) {
      audio.status = AUDIO_STATUS.STOPPED;
      
      // Emit audio stopped event
      eventManager.emit('audio.stopped', {
        audioId,
        type: audio.type
      });

      logger.info('Audio stopped', { audioId, type: audio.type });
    }
  }

  /**
   * Set audio volume
   */
  setAudioVolume(audioId, volume) {
    const audio = this.sounds.get(audioId);
    if (audio) {
      audio.volume = Math.max(0, Math.min(1, volume));
      
      logger.debug('Audio volume set', { audioId, volume });
    }
  }

  /**
   * Set channel volume
   */
  setChannelVolume(channelId, volume) {
    const channel = this.audioChannels.get(channelId);
    if (channel) {
      channel.volume = Math.max(0, Math.min(1, volume));
      
      logger.info('Channel volume set', { channelId, volume });
    }
  }

  /**
   * Mute channel
   */
  muteChannel(channelId, muted = true) {
    const channel = this.audioChannels.get(channelId);
    if (channel) {
      channel.muted = muted;
      
      logger.info('Channel muted', { channelId, muted });
    }
  }

  /**
   * Get audio
   */
  getAudio(audioId) {
    return this.sounds.get(audioId);
  }

  /**
   * Get all audio
   */
  getAllAudio() {
    return Array.from(this.sounds.values());
  }

  /**
   * Get audio by type
   */
  getAudioByType(type) {
    return Array.from(this.sounds.values())
      .filter(audio => audio.type === type);
  }

  /**
   * Get audio statistics
   */
  getAudioStatistics() {
    const audio = this.getAllAudio();
    const configs = Array.from(this.audioConfigs.values());
    
    const stats = {
      totalAudio: audio.length,
      loadedAudio: audio.filter(a => a.status === AUDIO_STATUS.STOPPED).length,
      loadingAudio: audio.filter(a => a.status === AUDIO_STATUS.LOADING).length,
      errorAudio: audio.filter(a => a.status === AUDIO_STATUS.ERROR).length,
      totalConfigs: configs.length,
      enabledConfigs: configs.filter(c => c.enabled).length,
      byType: {},
      byStatus: {},
      soundsPlayed: this.audioStats.soundsPlayed,
      musicPlayed: this.audioStats.musicPlayed,
      totalPlayTime: this.audioStats.totalPlayTime,
      averageVolume: this.audioStats.averageVolume
    };

    // Group by type
    for (const audioItem of audio) {
      const type = audioItem.type;
      if (!stats.byType[type]) {
        stats.byType[type] = 0;
      }
      stats.byType[type]++;
    }

    // Group by status
    for (const audioItem of audio) {
      const status = audioItem.status;
      if (!stats.byStatus[status]) {
        stats.byStatus[status] = 0;
      }
      stats.byStatus[status]++;
    }

    return stats;
  }

  /**
   * Generate audio instance ID
   */
  generateAudioInstanceId() {
    return `audio_instance_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Remove audio
   */
  removeAudio(audioId) {
    const audio = this.sounds.get(audioId);
    if (audio) {
      this.sounds.delete(audioId);
      
      // Emit audio removed event
      eventManager.emit('audio.removed', {
        audioId,
        type: audio.type
      });

      logger.info('Audio removed', { audioId, type: audio.type });
    }
  }

  /**
   * Clear audio queue
   */
  clearAudioQueue() {
    this.audioQueue = [];
    logger.info('Audio queue cleared');
  }

  /**
   * Reset audio stats
   */
  resetAudioStats() {
    this.audioStats = {
      soundsPlayed: 0,
      musicPlayed: 0,
      totalPlayTime: 0,
      averageVolume: 0.5
    };

    logger.info('Audio stats reset');
  }
}

/**
 * Create audio system instance
 */
const audioSystem = new AudioSystem();

module.exports = {
  AudioSystem,
  audioSystem,
  AUDIO_TYPES,
  AUDIO_STATUS,
  AUDIO_CHANNELS
};
