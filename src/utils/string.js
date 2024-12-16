// String utilities for the Noodles RPG game

/**
 * Capitalize first letter of a string
 */
function capitalize(str) {
  if (!str || typeof str !== 'string') {
    return str;
  }
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * Capitalize first letter of each word
 */
function capitalizeWords(str) {
  if (!str || typeof str !== 'string') {
    return str;
  }
  return str.split(' ').map(word => capitalize(word)).join(' ');
}

/**
 * Convert string to camelCase
 */
function toCamelCase(str) {
  if (!str || typeof str !== 'string') {
    return str;
  }
  return str
    .replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) => {
      return index === 0 ? word.toLowerCase() : word.toUpperCase();
    })
    .replace(/\s+/g, '');
}

/**
 * Convert string to PascalCase
 */
function toPascalCase(str) {
  if (!str || typeof str !== 'string') {
    return str;
  }
  return str
    .replace(/(?:^\w|[A-Z]|\b\w)/g, word => word.toUpperCase())
    .replace(/\s+/g, '');
}

/**
 * Convert string to snake_case
 */
function toSnakeCase(str) {
  if (!str || typeof str !== 'string') {
    return str;
  }
  return str
    .replace(/\W+/g, ' ')
    .split(/ |\B(?=[A-Z])/)
    .map(word => word.toLowerCase())
    .join('_');
}

/**
 * Convert string to kebab-case
 */
function toKebabCase(str) {
  if (!str || typeof str !== 'string') {
    return str;
  }
  return str
    .replace(/\W+/g, ' ')
    .split(/ |\B(?=[A-Z])/)
    .map(word => word.toLowerCase())
    .join('-');
}

/**
 * Truncate string to specified length with ellipsis
 */
function truncate(str, length, suffix = '...') {
  if (!str || typeof str !== 'string') {
    return str;
  }
  if (str.length <= length) {
    return str;
  }
  return str.substring(0, length - suffix.length) + suffix;
}

/**
 * Pad string to specified length with character
 */
function pad(str, length, char = ' ', direction = 'right') {
  if (!str) {
    str = '';
  }
  str = String(str);
  
  if (str.length >= length) {
    return str;
  }
  
  const padding = char.repeat(length - str.length);
  
  switch (direction) {
    case 'left':
      return padding + str;
    case 'center':
      const leftPad = Math.floor(padding.length / 2);
      const rightPad = padding.length - leftPad;
      return char.repeat(leftPad) + str + char.repeat(rightPad);
    default:
      return str + padding;
  }
}

/**
 * Remove whitespace from both ends of string
 */
function trim(str) {
  if (!str || typeof str !== 'string') {
    return str;
  }
  return str.trim();
}

/**
 * Remove HTML tags from string
 */
function stripHtml(str) {
  if (!str || typeof str !== 'string') {
    return str;
  }
  return str.replace(/<[^>]*>/g, '');
}

/**
 * Escape HTML special characters
 */
function escapeHtml(str) {
  if (!str || typeof str !== 'string') {
    return str;
  }
  const htmlEscapes = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;'
  };
  return str.replace(/[&<>"'/]/g, match => htmlEscapes[match]);
}

/**
 * Unescape HTML entities
 */
function unescapeHtml(str) {
  if (!str || typeof str !== 'string') {
    return str;
  }
  const htmlUnescapes = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#x27;': "'",
    '&#x2F;': '/'
  };
  return str.replace(/&(?:amp|lt|gt|quot|#x27|#x2F);/g, match => htmlUnescapes[match]);
}

/**
 * Generate random string of specified length
 */
function randomString(length = 8, chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789') {
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Generate random alphanumeric string
 */
function randomAlphanumeric(length = 8) {
  return randomString(length, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789');
}

/**
 * Generate random numeric string
 */
function randomNumeric(length = 8) {
  return randomString(length, '0123456789');
}

/**
 * Generate random alphabetic string
 */
function randomAlphabetic(length = 8) {
  return randomString(length, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz');
}

/**
 * Check if string contains only alphanumeric characters
 */
function isAlphanumeric(str) {
  if (!str || typeof str !== 'string') {
    return false;
  }
  return /^[a-zA-Z0-9]+$/.test(str);
}

/**
 * Check if string contains only numeric characters
 */
function isNumeric(str) {
  if (!str || typeof str !== 'string') {
    return false;
  }
  return /^[0-9]+$/.test(str);
}

/**
 * Check if string contains only alphabetic characters
 */
function isAlphabetic(str) {
  if (!str || typeof str !== 'string') {
    return false;
  }
  return /^[a-zA-Z]+$/.test(str);
}

/**
 * Check if string is a valid email address
 */
function isEmail(str) {
  if (!str || typeof str !== 'string') {
    return false;
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(str);
}

/**
 * Check if string is a valid URL
 */
function isUrl(str) {
  if (!str || typeof str !== 'string') {
    return false;
  }
  try {
    new URL(str);
    return true;
  } catch {
    return false;
  }
}

/**
 * Count occurrences of substring in string
 */
function countOccurrences(str, substring) {
  if (!str || !substring || typeof str !== 'string' || typeof substring !== 'string') {
    return 0;
  }
  return (str.split(substring).length - 1);
}

/**
 * Replace all occurrences of substring with replacement
 */
function replaceAll(str, search, replacement) {
  if (!str || typeof str !== 'string') {
    return str;
  }
  return str.split(search).join(replacement);
}

/**
 * Insert string at specified position
 */
function insertAt(str, index, insertion) {
  if (!str || typeof str !== 'string') {
    return str;
  }
  if (index < 0) {
    index = 0;
  }
  if (index > str.length) {
    index = str.length;
  }
  return str.slice(0, index) + insertion + str.slice(index);
}

/**
 * Remove characters at specified position and length
 */
function removeAt(str, index, length = 1) {
  if (!str || typeof str !== 'string') {
    return str;
  }
  if (index < 0 || index >= str.length) {
    return str;
  }
  return str.slice(0, index) + str.slice(index + length);
}

/**
 * Reverse a string
 */
function reverse(str) {
  if (!str || typeof str !== 'string') {
    return str;
  }
  return str.split('').reverse().join('');
}

/**
 * Check if string is a palindrome
 */
function isPalindrome(str) {
  if (!str || typeof str !== 'string') {
    return false;
  }
  const cleaned = str.toLowerCase().replace(/[^a-z0-9]/g, '');
  return cleaned === reverse(cleaned);
}

/**
 * Calculate Levenshtein distance between two strings
 */
function levenshteinDistance(str1, str2) {
  if (!str1 || !str2 || typeof str1 !== 'string' || typeof str2 !== 'string') {
    return Math.max(str1?.length || 0, str2?.length || 0);
  }
  
  const matrix = [];
  
  // Initialize first row and column
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  
  // Fill the matrix
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }
  
  return matrix[str2.length][str1.length];
}

/**
 * Calculate similarity percentage between two strings
 */
function similarity(str1, str2) {
  if (!str1 || !str2 || typeof str1 !== 'string' || typeof str2 !== 'string') {
    return 0;
  }
  
  const maxLength = Math.max(str1.length, str2.length);
  if (maxLength === 0) {
    return 100;
  }
  
  const distance = levenshteinDistance(str1, str2);
  return ((maxLength - distance) / maxLength) * 100;
}

/**
 * Format string with placeholders
 */
function format(template, ...args) {
  if (!template || typeof template !== 'string') {
    return template;
  }
  
  return template.replace(/\{(\d+)\}/g, (match, index) => {
    const argIndex = parseInt(index, 10);
    return args[argIndex] !== undefined ? args[argIndex] : match;
  });
}

/**
 * Format string with named placeholders
 */
function formatNamed(template, data) {
  if (!template || typeof template !== 'string' || !data) {
    return template;
  }
  
  return template.replace(/\{(\w+)\}/g, (match, key) => {
    return data[key] !== undefined ? data[key] : match;
  });
}

/**
 * Convert string to title case
 */
function toTitleCase(str) {
  if (!str || typeof str !== 'string') {
    return str;
  }
  
  const articles = ['a', 'an', 'the'];
  const prepositions = ['in', 'on', 'at', 'by', 'for', 'with', 'without', 'to', 'from', 'of'];
  const conjunctions = ['and', 'or', 'but', 'nor', 'so', 'yet'];
  const smallWords = [...articles, ...prepositions, ...conjunctions];
  
  return str
    .toLowerCase()
    .split(' ')
    .map((word, index, array) => {
      // Always capitalize first and last word
      if (index === 0 || index === array.length - 1) {
        return capitalize(word);
      }
      // Don't capitalize small words unless they're first or last
      if (smallWords.includes(word)) {
        return word;
      }
      return capitalize(word);
    })
    .join(' ');
}

/**
 * Extract words from string
 */
function extractWords(str) {
  if (!str || typeof str !== 'string') {
    return [];
  }
  return str.match(/\b\w+\b/g) || [];
}

/**
 * Count words in string
 */
function wordCount(str) {
  return extractWords(str).length;
}

/**
 * Get unique words from string
 */
function uniqueWords(str) {
  const words = extractWords(str);
  return [...new Set(words.map(word => word.toLowerCase()))];
}

/**
 * Pluralize a word based on count
 */
function pluralize(word, count, plural = null) {
  if (!word || typeof word !== 'string') {
    return word;
  }
  
  if (count === 1) {
    return word;
  }
  
  if (plural) {
    return plural;
  }
  
  // Simple pluralization rules
  if (word.endsWith('y') && !/[aeiou]y$/.test(word)) {
    return word.slice(0, -1) + 'ies';
  }
  if (word.endsWith('s') || word.endsWith('sh') || word.endsWith('ch') || word.endsWith('x') || word.endsWith('z')) {
    return word + 'es';
  }
  if (word.endsWith('f')) {
    return word.slice(0, -1) + 'ves';
  }
  if (word.endsWith('fe')) {
    return word.slice(0, -2) + 'ves';
  }
  
  return word + 's';
}

/**
 * Slugify string for URLs
 */
function slugify(str, separator = '-') {
  if (!str || typeof str !== 'string') {
    return str;
  }
  
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/[\s_-]+/g, separator) // Replace spaces and underscores with separator
    .replace(/^-+|-+$/g, ''); // Remove leading/trailing separators
}

module.exports = {
  capitalize,
  capitalizeWords,
  toCamelCase,
  toPascalCase,
  toSnakeCase,
  toKebabCase,
  toTitleCase,
  truncate,
  pad,
  trim,
  stripHtml,
  escapeHtml,
  unescapeHtml,
  randomString,
  randomAlphanumeric,
  randomNumeric,
  randomAlphabetic,
  isAlphanumeric,
  isNumeric,
  isAlphabetic,
  isEmail,
  isUrl,
  countOccurrences,
  replaceAll,
  insertAt,
  removeAt,
  reverse,
  isPalindrome,
  levenshteinDistance,
  similarity,
  format,
  formatNamed,
  extractWords,
  wordCount,
  uniqueWords,
  pluralize,
  slugify
};
