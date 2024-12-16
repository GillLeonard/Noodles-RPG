// Validation utilities for the Noodles RPG game

/**
 * Email validation
 */
function isEmail(email) {
  if (!email || typeof email !== 'string') {
    return false;
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * URL validation
 */
function isURL(url) {
  if (!url || typeof url !== 'string') {
    return false;
  }
  
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Password strength validation
 */
function isStrongPassword(password) {
  if (!password || typeof password !== 'string') {
    return false;
  }
  
  // At least 8 characters, 1 uppercase, 1 lowercase, 1 number, 1 special char
  const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  return strongPasswordRegex.test(password);
}

/**
 * Username validation
 */
function isValidUsername(username) {
  if (!username || typeof username !== 'string') {
    return false;
  }
  
  // 3-20 characters, alphanumeric and underscore only, no leading/trailing underscore
  const usernameRegex = /^[a-zA-Z0-9]([a-zA-Z0-9_]*[a-zA-Z0-9])?$/;
  return username.length >= 3 && username.length <= 20 && usernameRegex.test(username);
}

/**
 * MongoDB ObjectId validation
 */
function isObjectId(id) {
  if (!id) {
    return false;
  }
  
  const objectIdRegex = /^[0-9a-fA-F]{24}$/;
  return objectIdRegex.test(id.toString());
}

/**
 * Number validation
 */
function isNumber(value) {
  return typeof value === 'number' && !isNaN(value) && isFinite(value);
}

/**
 * Positive number validation
 */
function isPositiveNumber(value) {
  return isNumber(value) && value > 0;
}

/**
 * Non-negative number validation
 */
function isNonNegativeNumber(value) {
  return isNumber(value) && value >= 0;
}

/**
 * Integer validation
 */
function isInteger(value) {
  return isNumber(value) && Number.isInteger(value);
}

/**
 * Positive integer validation
 */
function isPositiveInteger(value) {
  return isInteger(value) && value > 0;
}

/**
 * Non-negative integer validation
 */
function isNonNegativeInteger(value) {
  return isInteger(value) && value >= 0;
}

/**
 * String validation
 */
function isString(value) {
  return typeof value === 'string';
}

/**
 * Non-empty string validation
 */
function isNonEmptyString(value) {
  return isString(value) && value.trim().length > 0;
}

/**
 * Boolean validation
 */
function isBoolean(value) {
  return typeof value === 'boolean';
}

/**
 * Array validation
 */
function isArray(value) {
  return Array.isArray(value);
}

/**
 * Non-empty array validation
 */
function isNonEmptyArray(value) {
  return isArray(value) && value.length > 0;
}

/**
 * Object validation
 */
function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Non-empty object validation
 */
function isNonEmptyObject(value) {
  return isObject(value) && Object.keys(value).length > 0;
}

/**
 * Date validation
 */
function isDate(value) {
  return value instanceof Date && !isNaN(value.getTime());
}

/**
 * Future date validation
 */
function isFutureDate(value) {
  return isDate(value) && value > new Date();
}

/**
 * Past date validation
 */
function isPastDate(value) {
  return isDate(value) && value < new Date();
}

/**
 * Date string validation (ISO format)
 */
function isDateString(value) {
  if (!isString(value)) {
    return false;
  }
  
  const date = new Date(value);
  return isDate(date) && date.toISOString() === value;
}

/**
 * Phone number validation (basic)
 */
function isPhoneNumber(phone) {
  if (!phone || typeof phone !== 'string') {
    return false;
  }
  
  // Basic phone number regex (international format)
  const phoneRegex = /^\+?[1-9]\d{1,14}$/;
  return phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''));
}

/**
 * UUID validation
 */
function isUUID(uuid) {
  if (!uuid || typeof uuid !== 'string') {
    return false;
  }
  
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

/**
 * Hex color validation
 */
function isHexColor(color) {
  if (!color || typeof color !== 'string') {
    return false;
  }
  
  const hexColorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
  return hexColorRegex.test(color);
}

/**
 * IP address validation
 */
function isIPAddress(ip) {
  if (!ip || typeof ip !== 'string') {
    return false;
  }
  
  // IPv4 regex
  const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  
  // IPv6 regex (simplified)
  const ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
  
  return ipv4Regex.test(ip) || ipv6Regex.test(ip);
}

/**
 * Credit card number validation (Luhn algorithm)
 */
function isCreditCard(cardNumber) {
  if (!cardNumber || typeof cardNumber !== 'string') {
    return false;
  }
  
  // Remove spaces and dashes
  const cleanNumber = cardNumber.replace(/[\s\-]/g, '');
  
  // Check if all digits
  if (!/^\d+$/.test(cleanNumber)) {
    return false;
  }
  
  // Check length (13-19 digits)
  if (cleanNumber.length < 13 || cleanNumber.length > 19) {
    return false;
  }
  
  // Luhn algorithm
  let sum = 0;
  let isEven = false;
  
  for (let i = cleanNumber.length - 1; i >= 0; i--) {
    let digit = parseInt(cleanNumber[i]);
    
    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    
    sum += digit;
    isEven = !isEven;
  }
  
  return sum % 10 === 0;
}

/**
 * Base64 validation
 */
function isBase64(str) {
  if (!str || typeof str !== 'string') {
    return false;
  }
  
  const base64Regex = /^[A-Za-z0-9+/]*={0,2}$/;
  return base64Regex.test(str) && str.length % 4 === 0;
}

/**
 * JSON validation
 */
function isJSON(str) {
  if (!str || typeof str !== 'string') {
    return false;
  }
  
  try {
    JSON.parse(str);
    return true;
  } catch {
    return false;
  }
}

/**
 * Alphanumeric validation
 */
function isAlphanumeric(str) {
  if (!str || typeof str !== 'string') {
    return false;
  }
  
  return /^[a-zA-Z0-9]+$/.test(str);
}

/**
 * Alpha only validation
 */
function isAlpha(str) {
  if (!str || typeof str !== 'string') {
    return false;
  }
  
  return /^[a-zA-Z]+$/.test(str);
}

/**
 * Numeric only validation
 */
function isNumeric(str) {
  if (typeof str !== 'string' && typeof str !== 'number') {
    return false;
  }
  
  return /^\d+$/.test(str.toString());
}

/**
 * Length validation
 */
function hasLength(value, min, max) {
  if (typeof value !== 'string' && !Array.isArray(value)) {
    return false;
  }
  
  const length = value.length;
  
  if (min !== undefined && length < min) {
    return false;
  }
  
  if (max !== undefined && length > max) {
    return false;
  }
  
  return true;
}

/**
 * Range validation for numbers
 */
function inRange(value, min, max) {
  if (!isNumber(value)) {
    return false;
  }
  
  if (min !== undefined && value < min) {
    return false;
  }
  
  if (max !== undefined && value > max) {
    return false;
  }
  
  return true;
}

/**
 * Enum validation
 */
function isEnum(value, enumValues) {
  if (!Array.isArray(enumValues)) {
    return false;
  }
  
  return enumValues.includes(value);
}

/**
 * Custom regex validation
 */
function matchesPattern(value, pattern) {
  if (typeof value !== 'string') {
    return false;
  }
  
  if (pattern instanceof RegExp) {
    return pattern.test(value);
  }
  
  if (typeof pattern === 'string') {
    return new RegExp(pattern).test(value);
  }
  
  return false;
}

/**
 * Required field validation
 */
function isRequired(value) {
  if (value === null || value === undefined) {
    return false;
  }
  
  if (typeof value === 'string') {
    return value.trim().length > 0;
  }
  
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  
  if (typeof value === 'object') {
    return Object.keys(value).length > 0;
  }
  
  return true;
}

/**
 * Conditional validation
 */
function validateIf(condition, validator, value) {
  if (typeof condition === 'function') {
    return condition(value) ? validator(value) : true;
  }
  
  return condition ? validator(value) : true;
}

/**
 * Multiple validators (AND logic)
 */
function validateAll(validators, value) {
  if (!Array.isArray(validators)) {
    return false;
  }
  
  return validators.every(validator => {
    if (typeof validator === 'function') {
      return validator(value);
    }
    return false;
  });
}

/**
 * Multiple validators (OR logic)
 */
function validateAny(validators, value) {
  if (!Array.isArray(validators)) {
    return false;
  }
  
  return validators.some(validator => {
    if (typeof validator === 'function') {
      return validator(value);
    }
    return false;
  });
}

/**
 * Sanitize string
 */
function sanitize(str) {
  if (typeof str !== 'string') {
    return str;
  }
  
  return str
    .trim()
    .replace(/[<>&"']/g, char => {
      const entities = {
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        '"': '&quot;',
        "'": '&#39;'
      };
      return entities[char] || char;
    });
}

/**
 * Normalize string
 */
function normalize(str) {
  if (typeof str !== 'string') {
    return str;
  }
  
  return str
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/**
 * Game-specific validations
 */

/**
 * Character name validation
 */
function isValidCharacterName(name) {
  if (!isNonEmptyString(name)) {
    return false;
  }
  
  // 3-20 characters, letters, numbers, spaces, hyphens, apostrophes
  const characterNameRegex = /^[a-zA-Z0-9\s\-']{3,20}$/;
  return characterNameRegex.test(name.trim());
}

/**
 * Guild name validation
 */
function isValidGuildName(name) {
  if (!isNonEmptyString(name)) {
    return false;
  }
  
  // 3-30 characters, letters, numbers, spaces, hyphens
  const guildNameRegex = /^[a-zA-Z0-9\s\-]{3,30}$/;
  return guildNameRegex.test(name.trim());
}

/**
 * Item name validation
 */
function isValidItemName(name) {
  if (!isNonEmptyString(name)) {
    return false;
  }
  
  // 1-50 characters, letters, numbers, spaces, special characters
  return hasLength(name.trim(), 1, 50);
}

/**
 * Token amount validation
 */
function isValidTokenAmount(amount) {
  return isPositiveNumber(amount) && amount <= Number.MAX_SAFE_INTEGER;
}

/**
 * Level validation
 */
function isValidLevel(level) {
  return isPositiveInteger(level) && level <= 1000;
}

/**
 * Experience validation
 */
function isValidExperience(experience) {
  return isNonNegativeInteger(experience) && experience <= Number.MAX_SAFE_INTEGER;
}

/**
 * Coordinate validation
 */
function isValidCoordinate(x, y) {
  return isNumber(x) && isNumber(y) && 
         x >= -1000000 && x <= 1000000 && 
         y >= -1000000 && y <= 1000000;
}

/**
 * Blockchain address validation (Ethereum)
 */
function isValidBlockchainAddress(address) {
  if (!address || typeof address !== 'string') {
    return false;
  }
  
  // Ethereum address format
  const ethAddressRegex = /^0x[a-fA-F0-9]{40}$/;
  return ethAddressRegex.test(address);
}

/**
 * Transaction hash validation
 */
function isValidTransactionHash(hash) {
  if (!hash || typeof hash !== 'string') {
    return false;
  }
  
  // 64 character hex string
  const txHashRegex = /^0x[a-fA-F0-9]{64}$/;
  return txHashRegex.test(hash);
}

/**
 * Rarity validation
 */
function isValidRarity(rarity) {
  const validRarities = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
  return isEnum(rarity, validRarities);
}

/**
 * Class validation
 */
function isValidClass(characterClass) {
  const validClasses = ['warrior', 'mage', 'archer', 'rogue', 'priest', 'paladin'];
  return isEnum(characterClass, validClasses);
}

/**
 * Skill level validation
 */
function isValidSkillLevel(level) {
  return isNonNegativeInteger(level) && level <= 100;
}

/**
 * Percentage validation
 */
function isValidPercentage(value) {
  return isNumber(value) && value >= 0 && value <= 100;
}

/**
 * Duration validation (in seconds)
 */
function isValidDuration(duration) {
  return isPositiveInteger(duration) && duration <= 86400 * 365; // Max 1 year
}

module.exports = {
  isEmail,
  isURL,
  isStrongPassword,
  isValidUsername,
  isObjectId,
  isNumber,
  isPositiveNumber,
  isNonNegativeNumber,
  isInteger,
  isPositiveInteger,
  isNonNegativeInteger,
  isString,
  isNonEmptyString,
  isBoolean,
  isArray,
  isNonEmptyArray,
  isObject,
  isNonEmptyObject,
  isDate,
  isFutureDate,
  isPastDate,
  isDateString,
  isPhoneNumber,
  isUUID,
  isHexColor,
  isIPAddress,
  isCreditCard,
  isBase64,
  isJSON,
  isAlphanumeric,
  isAlpha,
  isNumeric,
  hasLength,
  inRange,
  isEnum,
  matchesPattern,
  isRequired,
  validateIf,
  validateAll,
  validateAny,
  sanitize,
  normalize,
  isValidCharacterName,
  isValidGuildName,
  isValidItemName,
  isValidTokenAmount,
  isValidLevel,
  isValidExperience,
  isValidCoordinate,
  isValidBlockchainAddress,
  isValidTransactionHash,
  isValidRarity,
  isValidClass,
  isValidSkillLevel,
  isValidPercentage,
  isValidDuration
};
