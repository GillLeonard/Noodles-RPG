// Audio system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager } = require('../utils/events');

/**
 * Audio types
 */
const AUDIO_TYPES = {
  MUSIC: 'music',
  SFX: 'sfx',
  VOICE: 'voice',
  AMBIENT: 'ambient'
};

/**
 * Audio states
 */
const AUDIO_STATES = {
  PLAYING: 'playing',
  PAUSED: 'paused',
  STOPPED: 'stopped',
  LOADING: 'loading',
  ERROR: 'error'
};

/**
 * Audio system class
 */
class AudioSystem {
  constructor() {
    this.audioSources = new Map();
    this.audioGroups = new Map();
    this.audioSettings = {
      masterVolume: 1.0,
      musicVolume: 0.7,
      sfxVolume: 0.8,
      voiceVolume: 0.9,
      ambientVolume: 0.5,
      muted: false,
      fadeTime: 1000,
      crossfadeTime: 2000
    };
    this.currentMusic = null;
    this.initializeAudioGroups();
    logger.info('Audio system initialized');
  }

  /**
   * Initialize default audio groups
   */
  initializeAudioGroups() {
    this.createAudioGroup('music', {
      name: 'Music',
      type: AUDIO_TYPES.MUSIC,
      volume: this.audioSettings.musicVolume,
      maxSources: 2,
      exclusive: true
    });

    this.createAudioGroup('sfx', {
      name: 'Sound Effects',
      type: AUDIO_TYPES.SFX,
      volume: this.audioSettings.sfxVolume,
      maxSources: 10,
      exclusive: false
    });

    this.createAudioGroup('voice', {
      name: 'Voice',
      type: AUDIO_TYPES.VOICE,
      volume: this.audioSettings.voiceVolume,
      maxSources: 1,
      exclusive: true
    });

    this.createAudioGroup('ambient', {
      name: 'Ambient',
      type: AUDIO_TYPES.AMBIENT,
      volume: this.audioSettings.ambientVolume,
      maxSources: 3,
      exclusive: false
    });

    logger.info('Audio groups initialized');
  }

  /**
   * Create audio group
   */
  createAudioGroup(groupId, options = {}) {
    const group = {
      groupId,
      name: options.name || `Audio Group ${groupId}`,
      type: options.type || AUDIO_TYPES.SFX,
      volume: options.volume || 1.0,
      maxSources: options.maxSources || 5,
      exclusive: options.exclusive || false,
      sources: [],
      muted: false,
      enabled: options.enabled !== false,
      createdAt: Date.now()
    };

    this.audioGroups.set(groupId, group);
    eventManager.emit('audio.group_created', { groupId, name: group.name });
    logger.info('Audio group created', { groupId, name: group.name });
    return group;
  }

  /**
   * Create audio source
   */
  createAudioSource(sourceId, options = {}) {
    const source = {
      sourceId,
      name: options.name || `Audio Source ${sourceId}`,
      type: options.type || AUDIO_TYPES.SFX,
      url: options.url || null,
      group: options.group || 'sfx',
      volume: options.volume || 1.0,
      pitch: options.pitch || 1.0,
      loop: options.loop || false,
      autoPlay: options.autoPlay || false,
      preload: options.preload !== false,
      fadeIn: options.fadeIn || 0,
      fadeOut: options.fadeOut || 0,
      delay: options.delay || 0,
      offset: options.offset || 0,
      duration: options.duration || null,
      position: options.position || { x: 0, y: 0, z: 0 },
      maxDistance: options.maxDistance || 100,
      rolloffFactor: options.rolloffFactor || 1,
      state: AUDIO_STATES.STOPPED,
      currentTime: 0,
      totalTime: 0,
      enabled: options.enabled !== false,
      metadata: options.metadata || {},
      createdAt: Date.now(),
      lastUpdate: Date.now()
    };

    this.audioSources.set(sourceId, source);

    // Add to group
    const group = this.audioGroups.get(source.group);
    if (group) {
      group.sources.push(sourceId);
    }

    eventManager.emit('audio.source_created', { sourceId, name: source.name, type: source.type });
    logger.info('Audio source created', { sourceId, name: source.name, type: source.type });
    return source;
  }

  /**
   * Play audio source
   */
  playAudioSource(sourceId, options = {}) {
    const source = this.audioSources.get(sourceId);
    if (!source) {
      throw new Error('Audio source not found');
    }

    if (!source.enabled) {
      logger.warn('Audio source is disabled', { sourceId });
      return;
    }

    // Update source state
    source.state = AUDIO_STATES.PLAYING;
    source.currentTime = options.offset || source.offset || 0;
    source.volume = options.volume !== undefined ? options.volume : source.volume;
    source.loop = options.loop !== undefined ? options.loop : source.loop;
    source.fadeIn = options.fadeIn !== undefined ? options.fadeIn : source.fadeIn;
    source.lastUpdate = Date.now();

    // Handle exclusive groups
    const group = this.audioGroups.get(source.group);
    if (group && group.exclusive) {
      this.stopGroupSources(source.group, sourceId);
    }

    eventManager.emit('audio.source_played', { 
      sourceId, 
      name: source.name, 
      type: source.type,
      volume: source.volume,
      loop: source.loop
    });

    logger.info('Audio source played', { 
      sourceId, 
      name: source.name, 
      type: source.type 
    });
  }

  /**
   * Pause audio source
   */
  pauseAudioSource(sourceId) {
    const source = this.audioSources.get(sourceId);
    if (!source) {
      throw new Error('Audio source not found');
    }

    if (source.state === AUDIO_STATES.PLAYING) {
      source.state = AUDIO_STATES.PAUSED;
      source.lastUpdate = Date.now();

      eventManager.emit('audio.source_paused', { sourceId, name: source.name });
      logger.info('Audio source paused', { sourceId, name: source.name });
    }
  }

  /**
   * Stop audio source
   */
  stopAudioSource(sourceId, options = {}) {
    const source = this.audioSources.get(sourceId);
    if (!source) {
      throw new Error('Audio source not found');
    }

    source.state = AUDIO_STATES.STOPPED;
    source.currentTime = 0;
    source.fadeOut = options.fadeOut !== undefined ? options.fadeOut : source.fadeOut;
    source.lastUpdate = Date.now();

    eventManager.emit('audio.source_stopped', { sourceId, name: source.name });
    logger.info('Audio source stopped', { sourceId, name: source.name });
  }

  /**
   * Set audio source volume
   */
  setAudioSourceVolume(sourceId, volume, fadeTime = 0) {
    const source = this.audioSources.get(sourceId);
    if (!source) {
      throw new Error('Audio source not found');
    }

    source.volume = Math.max(0, Math.min(1, volume));
    source.lastUpdate = Date.now();

    eventManager.emit('audio.source_volume_changed', { 
      sourceId, 
      name: source.name, 
      volume: source.volume,
      fadeTime
    });

    logger.debug('Audio source volume changed', { 
      sourceId, 
      name: source.name, 
      volume: source.volume 
    });
  }

  /**
   * Set audio source pitch
   */
  setAudioSourcePitch(sourceId, pitch) {
    const source = this.audioSources.get(sourceId);
    if (!source) {
      throw new Error('Audio source not found');
    }

    source.pitch = Math.max(0.1, Math.min(3.0, pitch));
    source.lastUpdate = Date.now();

    eventManager.emit('audio.source_pitch_changed', { 
      sourceId, 
      name: source.name, 
      pitch: source.pitch
    });

    logger.debug('Audio source pitch changed', { 
      sourceId, 
      name: source.name, 
      pitch: source.pitch 
    });
  }

  /**
   * Set audio source position
   */
  setAudioSourcePosition(sourceId, position) {
    const source = this.audioSources.get(sourceId);
    if (!source) {
      throw new Error('Audio source not found');
    }

    source.position = { ...position };
    source.lastUpdate = Date.now();

    eventManager.emit('audio.source_position_changed', { 
      sourceId, 
      name: source.name, 
      position: source.position
    });

    logger.debug('Audio source position changed', { 
      sourceId, 
      name: source.name, 
      position: source.position 
    });
  }

  /**
   * Play music
   */
  playMusic(sourceId, options = {}) {
    const source = this.audioSources.get(sourceId);
    if (!source) {
      throw new Error('Audio source not found');
    }

    // Stop current music if crossfade is not enabled
    if (this.currentMusic && !options.crossfade) {
      this.stopAudioSource(this.currentMusic, { fadeOut: this.audioSettings.fadeTime });
    }

    // Play new music
    this.playAudioSource(sourceId, { 
      ...options, 
      loop: options.loop !== false,
      fadeIn: options.fadeIn || this.audioSettings.fadeTime
    });

    this.currentMusic = sourceId;
    eventManager.emit('audio.music_changed', { sourceId, name: source.name });
    logger.info('Music changed', { sourceId, name: source.name });
  }

  /**
   * Stop group sources
   */
  stopGroupSources(groupId, excludeSourceId = null) {
    const group = this.audioGroups.get(groupId);
    if (!group) {
      return;
    }

    for (const sourceId of group.sources) {
      if (sourceId !== excludeSourceId) {
        const source = this.audioSources.get(sourceId);
        if (source && source.state === AUDIO_STATES.PLAYING) {
          this.stopAudioSource(sourceId);
        }
      }
    }
  }

  /**
   * Set group volume
   */
  setGroupVolume(groupId, volume, fadeTime = 0) {
    const group = this.audioGroups.get(groupId);
    if (!group) {
      throw new Error('Audio group not found');
    }

    group.volume = Math.max(0, Math.min(1, volume));

    // Update settings
    switch (groupId) {
      case 'music':
        this.audioSettings.musicVolume = group.volume;
        break;
      case 'sfx':
        this.audioSettings.sfxVolume = group.volume;
        break;
      case 'voice':
        this.audioSettings.voiceVolume = group.volume;
        break;
      case 'ambient':
        this.audioSettings.ambientVolume = group.volume;
        break;
    }

    eventManager.emit('audio.group_volume_changed', { 
      groupId, 
      name: group.name, 
      volume: group.volume,
      fadeTime
    });

    logger.info('Audio group volume changed', { 
      groupId, 
      name: group.name, 
      volume: group.volume 
    });
  }

  /**
   * Set master volume
   */
  setMasterVolume(volume, fadeTime = 0) {
    this.audioSettings.masterVolume = Math.max(0, Math.min(1, volume));

    eventManager.emit('audio.master_volume_changed', { 
      volume: this.audioSettings.masterVolume,
      fadeTime
    });

    logger.info('Master volume changed', { volume: this.audioSettings.masterVolume });
  }

  /**
   * Mute/unmute audio
   */
  setMuted(muted) {
    this.audioSettings.muted = muted;

    eventManager.emit('audio.muted_changed', { muted });
    logger.info('Audio muted changed', { muted });
  }

  /**
   * Mute/unmute group
   */
  setGroupMuted(groupId, muted) {
    const group = this.audioGroups.get(groupId);
    if (!group) {
      throw new Error('Audio group not found');
    }

    group.muted = muted;

    eventManager.emit('audio.group_muted_changed', { 
      groupId, 
      name: group.name, 
      muted 
    });

    logger.info('Audio group muted changed', { 
      groupId, 
      name: group.name, 
      muted 
    });
  }

  /**
   * Get audio source
   */
  getAudioSource(sourceId) {
    return this.audioSources.get(sourceId);
  }

  /**
   * Get all audio sources
   */
  getAllAudioSources() {
    return Array.from(this.audioSources.values());
  }

  /**
   * Get audio sources by type
   */
  getAudioSourcesByType(type) {
    return Array.from(this.audioSources.values())
      .filter(source => source.type === type);
  }

  /**
   * Get audio sources by state
   */
  getAudioSourcesByState(state) {
    return Array.from(this.audioSources.values())
      .filter(source => source.state === state);
  }

  /**
   * Get audio statistics
   */
  getAudioStatistics() {
    const sources = this.getAllAudioSources();
    const groups = Array.from(this.audioGroups.values());
    
    const stats = {
      totalSources: sources.length,
      totalGroups: groups.length,
      playingSources: sources.filter(s => s.state === AUDIO_STATES.PLAYING).length,
      pausedSources: sources.filter(s => s.state === AUDIO_STATES.PAUSED).length,
      stoppedSources: sources.filter(s => s.state === AUDIO_STATES.STOPPED).length,
      loadingSources: sources.filter(s => s.state === AUDIO_STATES.LOADING).length,
      errorSources: sources.filter(s => s.state === AUDIO_STATES.ERROR).length,
      byType: {},
      byGroup: {},
      masterVolume: this.audioSettings.masterVolume,
      muted: this.audioSettings.muted
    };

    // Group by type
    for (const source of sources) {
      const type = source.type;
      if (!stats.byType[type]) {
        stats.byType[type] = 0;
      }
      stats.byType[type]++;
    }

    // Group by group
    for (const source of sources) {
      const group = source.group;
      if (!stats.byGroup[group]) {
        stats.byGroup[group] = 0;
      }
      stats.byGroup[group]++;
    }

    return stats;
  }

  /**
   * Remove audio source
   */
  removeAudioSource(sourceId) {
    const source = this.audioSources.get(sourceId);
    if (source) {
      // Stop if playing
      if (source.state === AUDIO_STATES.PLAYING) {
        this.stopAudioSource(sourceId);
      }

      // Remove from group
      const group = this.audioGroups.get(source.group);
      if (group) {
        const index = group.sources.indexOf(sourceId);
        if (index !== -1) {
          group.sources.splice(index, 1);
        }
      }

      // Clear current music if this is it
      if (this.currentMusic === sourceId) {
        this.currentMusic = null;
      }

      this.audioSources.delete(sourceId);
      
      eventManager.emit('audio.source_removed', { sourceId, name: source.name });
      logger.info('Audio source removed', { sourceId, name: source.name });
    }
  }

  /**
   * Clear all audio sources
   */
  clearAllAudioSources() {
    // Stop all playing sources
    for (const source of this.audioSources.values()) {
      if (source.state === AUDIO_STATES.PLAYING) {
        this.stopAudioSource(source.sourceId);
      }
    }

    this.audioSources.clear();
    this.currentMusic = null;

    // Clear group sources
    for (const group of this.audioGroups.values()) {
      group.sources = [];
    }

    eventManager.emit('audio.all_sources_cleared');
    logger.info('All audio sources cleared');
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
  AUDIO_STATES
};