// Object utilities for the Noodles RPG game

/**
 * Deep clone an object
 */
function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }
  
  if (obj instanceof Date) {
    return new Date(obj.getTime());
  }
  
  if (obj instanceof Array) {
    return obj.map(item => deepClone(item));
  }
  
  if (typeof obj === 'object') {
    const cloned = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        cloned[key] = deepClone(obj[key]);
      }
    }
    return cloned;
  }
  
  return obj;
}

/**
 * Shallow clone an object
 */
function shallowClone(obj) {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }
  
  if (Array.isArray(obj)) {
    return [...obj];
  }
  
  return { ...obj };
}

/**
 * Deep merge objects
 */
function deepMerge(target, ...sources) {
  if (!sources.length) return target;
  const source = sources.shift();

  if (isObject(target) && isObject(source)) {
    for (const key in source) {
      if (isObject(source[key])) {
        if (!target[key]) Object.assign(target, { [key]: {} });
        deepMerge(target[key], source[key]);
      } else {
        Object.assign(target, { [key]: source[key] });
      }
    }
  }

  return deepMerge(target, ...sources);
}

/**
 * Check if value is an object
 */
function isObject(item) {
  return item && typeof item === 'object' && !Array.isArray(item) && item !== null;
}

/**
 * Check if object is empty
 */
function isEmpty(obj) {
  if (obj === null || obj === undefined) {
    return true;
  }
  
  if (Array.isArray(obj) || typeof obj === 'string') {
    return obj.length === 0;
  }
  
  if (typeof obj === 'object') {
    return Object.keys(obj).length === 0;
  }
  
  return false;
}

/**
 * Get nested property value
 */
function get(obj, path, defaultValue) {
  if (!obj || typeof path !== 'string') {
    return defaultValue;
  }
  
  const keys = path.split('.');
  let result = obj;
  
  for (const key of keys) {
    if (result === null || result === undefined || typeof result !== 'object') {
      return defaultValue;
    }
    result = result[key];
  }
  
  return result !== undefined ? result : defaultValue;
}

/**
 * Set nested property value
 */
function set(obj, path, value) {
  if (!obj || typeof path !== 'string') {
    return obj;
  }
  
  const keys = path.split('.');
  let current = obj;
  
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (!(key in current) || typeof current[key] !== 'object' || current[key] === null) {
      current[key] = {};
    }
    current = current[key];
  }
  
  current[keys[keys.length - 1]] = value;
  return obj;
}

/**
 * Check if object has nested property
 */
function has(obj, path) {
  if (!obj || typeof path !== 'string') {
    return false;
  }
  
  const keys = path.split('.');
  let current = obj;
  
  for (const key of keys) {
    if (current === null || current === undefined || typeof current !== 'object' || !(key in current)) {
      return false;
    }
    current = current[key];
  }
  
  return true;
}

/**
 * Delete nested property
 */
function unset(obj, path) {
  if (!obj || typeof path !== 'string') {
    return obj;
  }
  
  const keys = path.split('.');
  let current = obj;
  
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (current === null || current === undefined || typeof current !== 'object' || !(key in current)) {
      return obj;
    }
    current = current[key];
  }
  
  delete current[keys[keys.length - 1]];
  return obj;
}

/**
 * Pick specified properties from object
 */
function pick(obj, keys) {
  if (!obj || !Array.isArray(keys)) {
    return {};
  }
  
  const result = {};
  keys.forEach(key => {
    if (key in obj) {
      result[key] = obj[key];
    }
  });
  
  return result;
}

/**
 * Omit specified properties from object
 */
function omit(obj, keys) {
  if (!obj) {
    return {};
  }
  
  if (!Array.isArray(keys)) {
    keys = [keys];
  }
  
  const result = {};
  Object.keys(obj).forEach(key => {
    if (!keys.includes(key)) {
      result[key] = obj[key];
    }
  });
  
  return result;
}

/**
 * Transform object keys
 */
function mapKeys(obj, transform) {
  if (!obj || typeof transform !== 'function') {
    return obj;
  }
  
  const result = {};
  Object.keys(obj).forEach(key => {
    const newKey = transform(key, obj[key]);
    result[newKey] = obj[key];
  });
  
  return result;
}

/**
 * Transform object values
 */
function mapValues(obj, transform) {
  if (!obj || typeof transform !== 'function') {
    return obj;
  }
  
  const result = {};
  Object.keys(obj).forEach(key => {
    result[key] = transform(obj[key], key);
  });
  
  return result;
}

/**
 * Filter object by predicate
 */
function filter(obj, predicate) {
  if (!obj || typeof predicate !== 'function') {
    return {};
  }
  
  const result = {};
  Object.keys(obj).forEach(key => {
    if (predicate(obj[key], key)) {
      result[key] = obj[key];
    }
  });
  
  return result;
}

/**
 * Invert object keys and values
 */
function invert(obj) {
  if (!obj) {
    return {};
  }
  
  const result = {};
  Object.keys(obj).forEach(key => {
    result[obj[key]] = key;
  });
  
  return result;
}

/**
 * Get all paths in an object
 */
function paths(obj, prefix = '') {
  if (!isObject(obj)) {
    return [prefix];
  }
  
  const result = [];
  Object.keys(obj).forEach(key => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (isObject(obj[key])) {
      result.push(...paths(obj[key], path));
    } else {
      result.push(path);
    }
  });
  
  return result;
}

/**
 * Flatten nested object
 */
function flatten(obj, prefix = '', separator = '.') {
  const result = {};
  
  Object.keys(obj).forEach(key => {
    const newKey = prefix ? `${prefix}${separator}${key}` : key;
    
    if (isObject(obj[key]) && !Array.isArray(obj[key])) {
      Object.assign(result, flatten(obj[key], newKey, separator));
    } else {
      result[newKey] = obj[key];
    }
  });
  
  return result;
}

/**
 * Unflatten flattened object
 */
function unflatten(obj, separator = '.') {
  const result = {};
  
  Object.keys(obj).forEach(key => {
    set(result, key.replace(new RegExp('\\' + separator, 'g'), '.'), obj[key]);
  });
  
  return result;
}

/**
 * Deep equal comparison
 */
function isEqual(obj1, obj2) {
  if (obj1 === obj2) {
    return true;
  }
  
  if (obj1 === null || obj2 === null || obj1 === undefined || obj2 === undefined) {
    return obj1 === obj2;
  }
  
  if (typeof obj1 !== typeof obj2) {
    return false;
  }
  
  if (typeof obj1 !== 'object') {
    return obj1 === obj2;
  }
  
  if (Array.isArray(obj1) !== Array.isArray(obj2)) {
    return false;
  }
  
  const keys1 = Object.keys(obj1);
  const keys2 = Object.keys(obj2);
  
  if (keys1.length !== keys2.length) {
    return false;
  }
  
  for (const key of keys1) {
    if (!keys2.includes(key) || !isEqual(obj1[key], obj2[key])) {
      return false;
    }
  }
  
  return true;
}

/**
 * Get differences between two objects
 */
function diff(obj1, obj2) {
  const changes = {};
  
  // Check for added or changed properties
  Object.keys(obj2).forEach(key => {
    if (!(key in obj1)) {
      changes[key] = { type: 'added', value: obj2[key] };
    } else if (!isEqual(obj1[key], obj2[key])) {
      if (isObject(obj1[key]) && isObject(obj2[key])) {
        const nestedDiff = diff(obj1[key], obj2[key]);
        if (!isEmpty(nestedDiff)) {
          changes[key] = { type: 'changed', diff: nestedDiff };
        }
      } else {
        changes[key] = { type: 'changed', from: obj1[key], to: obj2[key] };
      }
    }
  });
  
  // Check for removed properties
  Object.keys(obj1).forEach(key => {
    if (!(key in obj2)) {
      changes[key] = { type: 'removed', value: obj1[key] };
    }
  });
  
  return changes;
}

/**
 * Freeze object deeply
 */
function deepFreeze(obj) {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }
  
  Object.getOwnPropertyNames(obj).forEach(prop => {
    const value = obj[prop];
    if (value && typeof value === 'object') {
      deepFreeze(value);
    }
  });
  
  return Object.freeze(obj);
}

/**
 * Serialize object to JSON string safely
 */
function serialize(obj, space = 0) {
  try {
    return JSON.stringify(obj, null, space);
  } catch (error) {
    return null;
  }
}

/**
 * Deserialize JSON string to object safely
 */
function deserialize(str) {
  try {
    return JSON.parse(str);
  } catch (error) {
    return null;
  }
}

/**
 * Get object size (number of properties)
 */
function size(obj) {
  if (!obj || typeof obj !== 'object') {
    return 0;
  }
  
  return Object.keys(obj).length;
}

/**
 * Check if object contains value
 */
function includes(obj, value) {
  if (!obj || typeof obj !== 'object') {
    return false;
  }
  
  return Object.values(obj).includes(value);
}

/**
 * Find key by value
 */
function findKey(obj, value) {
  if (!obj || typeof obj !== 'object') {
    return undefined;
  }
  
  return Object.keys(obj).find(key => obj[key] === value);
}

/**
 * Find keys by value
 */
function findKeys(obj, value) {
  if (!obj || typeof obj !== 'object') {
    return [];
  }
  
  return Object.keys(obj).filter(key => obj[key] === value);
}

/**
 * Rename object key
 */
function renameKey(obj, oldKey, newKey) {
  if (!obj || typeof obj !== 'object' || !(oldKey in obj)) {
    return obj;
  }
  
  const result = { ...obj };
  result[newKey] = result[oldKey];
  delete result[oldKey];
  
  return result;
}

/**
 * Rename multiple object keys
 */
function renameKeys(obj, keyMap) {
  if (!obj || typeof obj !== 'object' || !keyMap) {
    return obj;
  }
  
  const result = { ...obj };
  Object.keys(keyMap).forEach(oldKey => {
    if (oldKey in result) {
      result[keyMap[oldKey]] = result[oldKey];
      delete result[oldKey];
    }
  });
  
  return result;
}

/**
 * Default values for object properties
 */
function defaults(obj, defaultValues) {
  if (!obj) {
    obj = {};
  }
  
  if (!defaultValues) {
    return obj;
  }
  
  const result = { ...obj };
  Object.keys(defaultValues).forEach(key => {
    if (!(key in result) || result[key] === undefined) {
      result[key] = defaultValues[key];
    }
  });
  
  return result;
}

/**
 * Deep default values for object properties
 */
function defaultsDeep(obj, defaultValues) {
  if (!obj) {
    obj = {};
  }
  
  if (!defaultValues) {
    return obj;
  }
  
  const result = deepClone(obj);
  
  function assignDefaults(target, source) {
    Object.keys(source).forEach(key => {
      if (!(key in target) || target[key] === undefined) {
        target[key] = deepClone(source[key]);
      } else if (isObject(target[key]) && isObject(source[key])) {
        assignDefaults(target[key], source[key]);
      }
    });
  }
  
  assignDefaults(result, defaultValues);
  return result;
}

module.exports = {
  deepClone,
  shallowClone,
  deepMerge,
  isObject,
  isEmpty,
  get,
  set,
  has,
  unset,
  pick,
  omit,
  mapKeys,
  mapValues,
  filter,
  invert,
  paths,
  flatten,
  unflatten,
  isEqual,
  diff,
  deepFreeze,
  serialize,
  deserialize,
  size,
  includes,
  findKey,
  findKeys,
  renameKey,
  renameKeys,
  defaults,
  defaultsDeep
};
