// Time utilities for the Noodles RPG game

/**
 * Time constants
 */
const TIME_CONSTANTS = {
  MILLISECOND: 1,
  SECOND: 1000,
  MINUTE: 60 * 1000,
  HOUR: 60 * 60 * 1000,
  DAY: 24 * 60 * 60 * 1000,
  WEEK: 7 * 24 * 60 * 60 * 1000,
  MONTH: 30 * 24 * 60 * 60 * 1000,
  YEAR: 365 * 24 * 60 * 60 * 1000
};

/**
 * Timer class for game timing
 */
class Timer {
  constructor(duration = 0, autoStart = false) {
    this.duration = duration;
    this.remaining = duration;
    this.elapsed = 0;
    this.running = false;
    this.paused = false;
    this.startTime = 0;
    this.pauseTime = 0;
    this.lastUpdate = 0;
    this.loops = 0;
    this.maxLoops = 0;
    this.callbacks = {
      onStart: null,
      onUpdate: null,
      onComplete: null,
      onLoop: null,
      onPause: null,
      onResume: null,
      onStop: null
    };

    if (autoStart) {
      this.start();
    }
  }

  /**
   * Start the timer
   */
  start() {
    if (this.running) {
      return this;
    }

    this.running = true;
    this.paused = false;
    this.startTime = Date.now();
    this.lastUpdate = this.startTime;

    if (this.callbacks.onStart) {
      this.callbacks.onStart(this);
    }

    return this;
  }

  /**
   * Pause the timer
   */
  pause() {
    if (!this.running || this.paused) {
      return this;
    }

    this.paused = true;
    this.pauseTime = Date.now();

    if (this.callbacks.onPause) {
      this.callbacks.onPause(this);
    }

    return this;
  }

  /**
   * Resume the timer
   */
  resume() {
    if (!this.running || !this.paused) {
      return this;
    }

    this.paused = false;
    const pauseDuration = Date.now() - this.pauseTime;
    this.startTime += pauseDuration;
    this.lastUpdate = Date.now();

    if (this.callbacks.onResume) {
      this.callbacks.onResume(this);
    }

    return this;
  }

  /**
   * Stop the timer
   */
  stop() {
    if (!this.running) {
      return this;
    }

    this.running = false;
    this.paused = false;
    this.remaining = this.duration;
    this.elapsed = 0;

    if (this.callbacks.onStop) {
      this.callbacks.onStop(this);
    }

    return this;
  }

  /**
   * Reset the timer
   */
  reset() {
    this.remaining = this.duration;
    this.elapsed = 0;
    this.startTime = Date.now();
    this.lastUpdate = this.startTime;
    this.loops = 0;

    return this;
  }

  /**
   * Update the timer
   */
  update() {
    if (!this.running || this.paused) {
      return this;
    }

    const currentTime = Date.now();
    const deltaTime = currentTime - this.lastUpdate;
    this.lastUpdate = currentTime;

    this.elapsed += deltaTime;
    this.remaining = Math.max(0, this.duration - this.elapsed);

    if (this.callbacks.onUpdate) {
      this.callbacks.onUpdate(this, deltaTime);
    }

    // Check if timer completed
    if (this.remaining <= 0) {
      this.loops++;

      if (this.callbacks.onComplete) {
        this.callbacks.onComplete(this);
      }

      // Check for looping
      if (this.maxLoops === 0 || this.loops < this.maxLoops) {
        this.reset();
        this.start();

        if (this.callbacks.onLoop) {
          this.callbacks.onLoop(this, this.loops);
        }
      } else {
        this.stop();
      }
    }

    return this;
  }

  /**
   * Set timer duration
   */
  setDuration(duration) {
    this.duration = duration;
    this.remaining = duration;
    return this;
  }

  /**
   * Set maximum loops (0 = infinite)
   */
  setMaxLoops(maxLoops) {
    this.maxLoops = maxLoops;
    return this;
  }

  /**
   * Add callback
   */
  on(event, callback) {
    if (this.callbacks.hasOwnProperty(`on${event.charAt(0).toUpperCase()}${event.slice(1)}`)) {
      this.callbacks[`on${event.charAt(0).toUpperCase()}${event.slice(1)}`] = callback;
    }
    return this;
  }

  /**
   * Get progress (0-1)
   */
  getProgress() {
    if (this.duration <= 0) {
      return 1;
    }
    return Math.min(1, this.elapsed / this.duration);
  }

  /**
   * Get remaining progress (1-0)
   */
  getRemainingProgress() {
    return 1 - this.getProgress();
  }

  /**
   * Check if timer is completed
   */
  isCompleted() {
    return this.remaining <= 0 && !this.running;
  }

  /**
   * Check if timer is running
   */
  isRunning() {
    return this.running && !this.paused;
  }

  /**
   * Check if timer is paused
   */
  isPaused() {
    return this.paused;
  }
}

/**
 * Stopwatch class for measuring elapsed time
 */
class Stopwatch {
  constructor(autoStart = false) {
    this.startTime = 0;
    this.endTime = 0;
    this.running = false;
    this.paused = false;
    this.pauseTime = 0;
    this.totalPauseTime = 0;

    if (autoStart) {
      this.start();
    }
  }

  /**
   * Start the stopwatch
   */
  start() {
    if (this.running) {
      return this;
    }

    this.running = true;
    this.paused = false;
    this.startTime = Date.now();
    this.totalPauseTime = 0;

    return this;
  }

  /**
   * Stop the stopwatch
   */
  stop() {
    if (!this.running) {
      return this;
    }

    this.running = false;
    this.paused = false;
    this.endTime = Date.now();

    return this;
  }

  /**
   * Pause the stopwatch
   */
  pause() {
    if (!this.running || this.paused) {
      return this;
    }

    this.paused = true;
    this.pauseTime = Date.now();

    return this;
  }

  /**
   * Resume the stopwatch
   */
  resume() {
    if (!this.running || !this.paused) {
      return this;
    }

    this.paused = false;
    this.totalPauseTime += Date.now() - this.pauseTime;

    return this;
  }

  /**
   * Reset the stopwatch
   */
  reset() {
    this.startTime = 0;
    this.endTime = 0;
    this.running = false;
    this.paused = false;
    this.pauseTime = 0;
    this.totalPauseTime = 0;

    return this;
  }

  /**
   * Get elapsed time in milliseconds
   */
  getElapsed() {
    if (!this.startTime) {
      return 0;
    }

    let endTime = this.endTime;
    if (this.running) {
      endTime = this.paused ? this.pauseTime : Date.now();
    }

    return endTime - this.startTime - this.totalPauseTime;
  }

  /**
   * Get elapsed time in seconds
   */
  getElapsedSeconds() {
    return this.getElapsed() / TIME_CONSTANTS.SECOND;
  }

  /**
   * Get elapsed time in minutes
   */
  getElapsedMinutes() {
    return this.getElapsed() / TIME_CONSTANTS.MINUTE;
  }

  /**
   * Get elapsed time in hours
   */
  getElapsedHours() {
    return this.getElapsed() / TIME_CONSTANTS.HOUR;
  }

  /**
   * Check if stopwatch is running
   */
  isRunning() {
    return this.running && !this.paused;
  }

  /**
   * Check if stopwatch is paused
   */
  isPaused() {
    return this.paused;
  }
}

/**
 * Format time duration to human readable string
 */
function formatDuration(milliseconds, includeMilliseconds = false) {
  if (milliseconds < 0) {
    return '0ms';
  }

  const days = Math.floor(milliseconds / TIME_CONSTANTS.DAY);
  const hours = Math.floor((milliseconds % TIME_CONSTANTS.DAY) / TIME_CONSTANTS.HOUR);
  const minutes = Math.floor((milliseconds % TIME_CONSTANTS.HOUR) / TIME_CONSTANTS.MINUTE);
  const seconds = Math.floor((milliseconds % TIME_CONSTANTS.MINUTE) / TIME_CONSTANTS.SECOND);
  const ms = milliseconds % TIME_CONSTANTS.SECOND;

  const parts = [];

  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (seconds > 0) parts.push(`${seconds}s`);
  if (includeMilliseconds && ms > 0) parts.push(`${ms}ms`);

  return parts.length > 0 ? parts.join(' ') : (includeMilliseconds ? '0ms' : '0s');
}

/**
 * Format time to HH:MM:SS format
 */
function formatTime(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / TIME_CONSTANTS.SECOND);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (num) => num.toString().padStart(2, '0');

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  } else {
    return `${pad(minutes)}:${pad(seconds)}`;
  }
}

/**
 * Parse duration string to milliseconds
 */
function parseDuration(durationString) {
  const regex = /(\d+(?:\.\d+)?)\s*(ms|s|m|h|d|w|mo|y)/g;
  let totalMs = 0;
  let match;

  while ((match = regex.exec(durationString)) !== null) {
    const value = parseFloat(match[1]);
    const unit = match[2];

    switch (unit) {
      case 'ms':
        totalMs += value;
        break;
      case 's':
        totalMs += value * TIME_CONSTANTS.SECOND;
        break;
      case 'm':
        totalMs += value * TIME_CONSTANTS.MINUTE;
        break;
      case 'h':
        totalMs += value * TIME_CONSTANTS.HOUR;
        break;
      case 'd':
        totalMs += value * TIME_CONSTANTS.DAY;
        break;
      case 'w':
        totalMs += value * TIME_CONSTANTS.WEEK;
        break;
      case 'mo':
        totalMs += value * TIME_CONSTANTS.MONTH;
        break;
      case 'y':
        totalMs += value * TIME_CONSTANTS.YEAR;
        break;
    }
  }

  return totalMs;
}

/**
 * Get current timestamp
 */
function now() {
  return Date.now();
}

/**
 * Get current timestamp in seconds
 */
function nowSeconds() {
  return Math.floor(Date.now() / TIME_CONSTANTS.SECOND);
}

/**
 * Sleep for specified milliseconds (returns Promise)
 */
function sleep(milliseconds) {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

/**
 * Debounce function execution
 */
function debounce(func, delay) {
  let timeoutId;
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func.apply(this, args), delay);
  };
}

/**
 * Throttle function execution
 */
function throttle(func, limit) {
  let inThrottle;
  return function (...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

/**
 * Create a timeout that can be cleared
 */
function createTimeout(callback, delay) {
  const timeoutId = setTimeout(callback, delay);
  return {
    id: timeoutId,
    clear: () => clearTimeout(timeoutId)
  };
}

/**
 * Create an interval that can be cleared
 */
function createInterval(callback, interval) {
  const intervalId = setInterval(callback, interval);
  return {
    id: intervalId,
    clear: () => clearInterval(intervalId)
  };
}

/**
 * FPS (Frames Per Second) counter
 */
class FPSCounter {
  constructor(sampleSize = 60) {
    this.sampleSize = sampleSize;
    this.frameTimes = [];
    this.lastTime = 0;
    this.fps = 0;
    this.averageFps = 0;
    this.minFps = Infinity;
    this.maxFps = 0;
  }

  /**
   * Update FPS counter
   */
  update() {
    const currentTime = Date.now();
    
    if (this.lastTime > 0) {
      const deltaTime = currentTime - this.lastTime;
      this.frameTimes.push(deltaTime);

      // Keep only recent samples
      if (this.frameTimes.length > this.sampleSize) {
        this.frameTimes.shift();
      }

      // Calculate current FPS
      this.fps = 1000 / deltaTime;

      // Calculate average FPS
      if (this.frameTimes.length > 0) {
        const averageDelta = this.frameTimes.reduce((sum, time) => sum + time, 0) / this.frameTimes.length;
        this.averageFps = 1000 / averageDelta;
      }

      // Track min/max FPS
      this.minFps = Math.min(this.minFps, this.fps);
      this.maxFps = Math.max(this.maxFps, this.fps);
    }

    this.lastTime = currentTime;
    return this.fps;
  }

  /**
   * Reset FPS counter
   */
  reset() {
    this.frameTimes = [];
    this.lastTime = 0;
    this.fps = 0;
    this.averageFps = 0;
    this.minFps = Infinity;
    this.maxFps = 0;
  }

  /**
   * Get FPS statistics
   */
  getStats() {
    return {
      current: Math.round(this.fps * 100) / 100,
      average: Math.round(this.averageFps * 100) / 100,
      min: this.minFps === Infinity ? 0 : Math.round(this.minFps * 100) / 100,
      max: Math.round(this.maxFps * 100) / 100,
      samples: this.frameTimes.length
    };
  }
}

/**
 * Game time manager for handling game speed, pause, etc.
 */
class GameTime {
  constructor() {
    this.timeScale = 1.0;
    this.isPaused = false;
    this.startTime = Date.now();
    this.pauseStartTime = 0;
    this.totalPauseTime = 0;
    this.lastFrameTime = Date.now();
    this.deltaTime = 0;
    this.unscaledDeltaTime = 0;
    this.frameCount = 0;
  }

  /**
   * Update game time
   */
  update() {
    const currentTime = Date.now();
    this.unscaledDeltaTime = currentTime - this.lastFrameTime;
    
    if (!this.isPaused) {
      this.deltaTime = this.unscaledDeltaTime * this.timeScale;
      this.frameCount++;
    } else {
      this.deltaTime = 0;
    }
    
    this.lastFrameTime = currentTime;
  }

  /**
   * Pause game time
   */
  pause() {
    if (!this.isPaused) {
      this.isPaused = true;
      this.pauseStartTime = Date.now();
    }
  }

  /**
   * Resume game time
   */
  resume() {
    if (this.isPaused) {
      this.isPaused = false;
      this.totalPauseTime += Date.now() - this.pauseStartTime;
    }
  }

  /**
   * Set time scale (1.0 = normal speed, 0.5 = half speed, 2.0 = double speed)
   */
  setTimeScale(scale) {
    this.timeScale = Math.max(0, scale);
  }

  /**
   * Get total game time
   */
  getGameTime() {
    return Date.now() - this.startTime - this.totalPauseTime;
  }

  /**
   * Get real time since start
   */
  getRealTime() {
    return Date.now() - this.startTime;
  }

  /**
   * Reset game time
   */
  reset() {
    this.startTime = Date.now();
    this.totalPauseTime = 0;
    this.lastFrameTime = Date.now();
    this.frameCount = 0;
    this.deltaTime = 0;
    this.unscaledDeltaTime = 0;
    this.isPaused = false;
  }
}

module.exports = {
  TIME_CONSTANTS,
  Timer,
  Stopwatch,
  FPSCounter,
  GameTime,
  formatDuration,
  formatTime,
  parseDuration,
  now,
  nowSeconds,
  sleep,
  debounce,
  throttle,
  createTimeout,
  createInterval
};
