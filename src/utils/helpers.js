// Utility helper functions for the Noodles RPG game

/**
 * Generate a random ID with specified prefix
 * @param {string} prefix - The prefix for the ID
 * @returns {string} Generated ID
 */
const generateId = (prefix = 'id') => {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substr(2, 5);
  return `${prefix}_${timestamp}_${random}`;
};

/**
 * Calculate experience required for a specific level
 * @param {number} level - The target level
 * @returns {number} Required experience
 */
const calculateExperienceForLevel = (level) => {
  if (level <= 1) return 0;
  return Math.floor(100 * Math.pow(1.2, level - 2));
};

/**
 * Calculate level from experience points
 * @param {number} experience - Current experience points
 * @returns {number} Current level
 */
const calculateLevelFromExperience = (experience) => {
  let level = 1;
  let requiredExp = 100;
  
  while (experience >= requiredExp && level < 100) {
    level++;
    requiredExp += Math.floor(requiredExp * 1.2);
  }
  
  return level;
};

/**
 * Calculate combat power based on character stats
 * @param {Object} stats - Character combat stats
 * @param {Object} attributes - Character attributes
 * @returns {number} Combat power value
 */
const calculateCombatPower = (stats, attributes) => {
  return Math.floor(
    (stats.attack * 0.3) +
    (stats.defense * 0.2) +
    (stats.speed * 0.1) +
    (attributes.strength * 0.2) +
    (attributes.agility * 0.1) +
    (attributes.intelligence * 0.1)
  );
};

/**
 * Calculate rarity multiplier for items
 * @param {string} rarity - Item rarity
 * @returns {number} Rarity multiplier
 */
const getRarityMultiplier = (rarity) => {
  const multipliers = {
    common: 1,
    uncommon: 2,
    rare: 5,
    epic: 10,
    legendary: 25,
    mythic: 100
  };
  
  return multipliers[rarity] || 1;
};

/**
 * Calculate staking rewards
 * @param {number} amount - Staked amount
 * @param {number} days - Staking duration in days
 * @param {number} apy - Annual percentage yield
 * @returns {number} Total rewards
 */
const calculateStakingRewards = (amount, days, apy) => {
  const dailyRate = apy / 365;
  return amount * dailyRate * days;
};

/**
 * Format number with commas for display
 * @param {number} num - Number to format
 * @returns {string} Formatted number
 */
const formatNumber = (num) => {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

/**
 * Generate random coordinates within a range
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {Object} Random coordinates {x, y, z}
 */
const generateRandomCoordinates = (min = 0, max = 1000) => {
  return {
    x: Math.floor(Math.random() * (max - min + 1)) + min,
    y: Math.floor(Math.random() * (max - min + 1)) + min,
    z: Math.floor(Math.random() * (max - min + 1)) + min
  };
};

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} Is valid email
 */
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate Ethereum address format
 * @param {string} address - Address to validate
 * @returns {boolean} Is valid Ethereum address
 */
const isValidEthereumAddress = (address) => {
  const addressRegex = /^0x[a-fA-F0-9]{40}$/;
  return addressRegex.test(address);
};

/**
 * Calculate distance between two coordinates
 * @param {Object} coord1 - First coordinates {x, y, z}
 * @param {Object} coord2 - Second coordinates {x, y, z}
 * @returns {number} Distance between coordinates
 */
const calculateDistance = (coord1, coord2) => {
  const dx = coord1.x - coord2.x;
  const dy = coord1.y - coord2.y;
  const dz = coord1.z - coord2.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
};

/**
 * Generate random string of specified length
 * @param {number} length - Length of string
 * @param {string} charset - Character set to use
 * @returns {string} Random string
 */
const generateRandomString = (length = 10, charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789') => {
  let result = '';
  for (let i = 0; i < length; i++) {
    result += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return result;
};

/**
 * Deep clone an object
 * @param {Object} obj - Object to clone
 * @returns {Object} Cloned object
 */
const deepClone = (obj) => {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime());
  if (obj instanceof Array) return obj.map(item => deepClone(item));
  if (typeof obj === 'object') {
    const clonedObj = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        clonedObj[key] = deepClone(obj[key]);
      }
    }
    return clonedObj;
  }
};

/**
 * Debounce function to limit function calls
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

/**
 * Throttle function to limit function calls
 * @param {Function} func - Function to throttle
 * @param {number} limit - Time limit in milliseconds
 * @returns {Function} Throttled function
 */
const throttle = (func, limit) => {
  let inThrottle;
  return function executedFunction(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

module.exports = {
  generateId,
  calculateExperienceForLevel,
  calculateLevelFromExperience,
  calculateCombatPower,
  getRarityMultiplier,
  calculateStakingRewards,
  formatNumber,
  generateRandomCoordinates,
  isValidEmail,
  isValidEthereumAddress,
  calculateDistance,
  generateRandomString,
  deepClone,
  debounce,
  throttle
};
