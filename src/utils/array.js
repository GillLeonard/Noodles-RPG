// Array utilities for the Noodles RPG game

/**
 * Remove duplicates from array
 */
function unique(arr) {
  if (!Array.isArray(arr)) {
    return arr;
  }
  return [...new Set(arr)];
}

/**
 * Remove duplicates from array of objects by key
 */
function uniqueBy(arr, key) {
  if (!Array.isArray(arr)) {
    return arr;
  }
  
  const seen = new Set();
  return arr.filter(item => {
    const value = typeof key === 'function' ? key(item) : item[key];
    if (seen.has(value)) {
      return false;
    }
    seen.add(value);
    return true;
  });
}

/**
 * Flatten nested arrays
 */
function flatten(arr, depth = 1) {
  if (!Array.isArray(arr)) {
    return arr;
  }
  
  if (depth === Infinity) {
    return arr.flat(Infinity);
  }
  
  return arr.flat(depth);
}

/**
 * Chunk array into smaller arrays of specified size
 */
function chunk(arr, size) {
  if (!Array.isArray(arr) || size <= 0) {
    return arr;
  }
  
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

/**
 * Shuffle array randomly
 */
function shuffle(arr) {
  if (!Array.isArray(arr)) {
    return arr;
  }
  
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Get random element from array
 */
function sample(arr) {
  if (!Array.isArray(arr) || arr.length === 0) {
    return undefined;
  }
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Get multiple random elements from array
 */
function sampleSize(arr, size) {
  if (!Array.isArray(arr) || size <= 0) {
    return [];
  }
  
  const shuffled = shuffle(arr);
  return shuffled.slice(0, Math.min(size, arr.length));
}

/**
 * Find intersection of two arrays
 */
function intersection(arr1, arr2) {
  if (!Array.isArray(arr1) || !Array.isArray(arr2)) {
    return [];
  }
  
  const set2 = new Set(arr2);
  return arr1.filter(item => set2.has(item));
}

/**
 * Find difference between two arrays
 */
function difference(arr1, arr2) {
  if (!Array.isArray(arr1) || !Array.isArray(arr2)) {
    return arr1;
  }
  
  const set2 = new Set(arr2);
  return arr1.filter(item => !set2.has(item));
}

/**
 * Find union of two arrays
 */
function union(arr1, arr2) {
  if (!Array.isArray(arr1)) arr1 = [];
  if (!Array.isArray(arr2)) arr2 = [];
  
  return unique([...arr1, ...arr2]);
}

/**
 * Group array elements by key
 */
function groupBy(arr, key) {
  if (!Array.isArray(arr)) {
    return {};
  }
  
  return arr.reduce((groups, item) => {
    const groupKey = typeof key === 'function' ? key(item) : item[key];
    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }
    groups[groupKey].push(item);
    return groups;
  }, {});
}

/**
 * Count occurrences of each element
 */
function countBy(arr, key) {
  if (!Array.isArray(arr)) {
    return {};
  }
  
  return arr.reduce((counts, item) => {
    const countKey = typeof key === 'function' ? key(item) : (key ? item[key] : item);
    counts[countKey] = (counts[countKey] || 0) + 1;
    return counts;
  }, {});
}

/**
 * Sort array by key or function
 */
function sortBy(arr, key, direction = 'asc') {
  if (!Array.isArray(arr)) {
    return arr;
  }
  
  const sorted = [...arr].sort((a, b) => {
    let valueA = typeof key === 'function' ? key(a) : a[key];
    let valueB = typeof key === 'function' ? key(b) : b[key];
    
    // Handle null/undefined values
    if (valueA == null && valueB == null) return 0;
    if (valueA == null) return 1;
    if (valueB == null) return -1;
    
    // Convert to comparable values
    if (typeof valueA === 'string') valueA = valueA.toLowerCase();
    if (typeof valueB === 'string') valueB = valueB.toLowerCase();
    
    if (valueA < valueB) return direction === 'asc' ? -1 : 1;
    if (valueA > valueB) return direction === 'asc' ? 1 : -1;
    return 0;
  });
  
  return sorted;
}

/**
 * Find maximum value in array by key
 */
function maxBy(arr, key) {
  if (!Array.isArray(arr) || arr.length === 0) {
    return undefined;
  }
  
  return arr.reduce((max, item) => {
    const value = typeof key === 'function' ? key(item) : item[key];
    const maxValue = typeof key === 'function' ? key(max) : max[key];
    return value > maxValue ? item : max;
  });
}

/**
 * Find minimum value in array by key
 */
function minBy(arr, key) {
  if (!Array.isArray(arr) || arr.length === 0) {
    return undefined;
  }
  
  return arr.reduce((min, item) => {
    const value = typeof key === 'function' ? key(item) : item[key];
    const minValue = typeof key === 'function' ? key(min) : min[key];
    return value < minValue ? item : min;
  });
}

/**
 * Sum values in array by key
 */
function sumBy(arr, key) {
  if (!Array.isArray(arr)) {
    return 0;
  }
  
  return arr.reduce((sum, item) => {
    const value = typeof key === 'function' ? key(item) : item[key];
    return sum + (Number(value) || 0);
  }, 0);
}

/**
 * Calculate average of values in array by key
 */
function avgBy(arr, key) {
  if (!Array.isArray(arr) || arr.length === 0) {
    return 0;
  }
  
  return sumBy(arr, key) / arr.length;
}

/**
 * Partition array into two arrays based on predicate
 */
function partition(arr, predicate) {
  if (!Array.isArray(arr)) {
    return [[], []];
  }
  
  const truthy = [];
  const falsy = [];
  
  arr.forEach(item => {
    if (predicate(item)) {
      truthy.push(item);
    } else {
      falsy.push(item);
    }
  });
  
  return [truthy, falsy];
}

/**
 * Remove falsy values from array
 */
function compact(arr) {
  if (!Array.isArray(arr)) {
    return arr;
  }
  
  return arr.filter(Boolean);
}

/**
 * Get first n elements from array
 */
function take(arr, n = 1) {
  if (!Array.isArray(arr)) {
    return arr;
  }
  
  return arr.slice(0, Math.max(0, n));
}

/**
 * Get last n elements from array
 */
function takeLast(arr, n = 1) {
  if (!Array.isArray(arr)) {
    return arr;
  }
  
  return arr.slice(-Math.max(0, n));
}

/**
 * Drop first n elements from array
 */
function drop(arr, n = 1) {
  if (!Array.isArray(arr)) {
    return arr;
  }
  
  return arr.slice(Math.max(0, n));
}

/**
 * Drop last n elements from array
 */
function dropLast(arr, n = 1) {
  if (!Array.isArray(arr)) {
    return arr;
  }
  
  return arr.slice(0, -Math.max(0, n));
}

/**
 * Check if array includes all values
 */
function includesAll(arr, values) {
  if (!Array.isArray(arr) || !Array.isArray(values)) {
    return false;
  }
  
  return values.every(value => arr.includes(value));
}

/**
 * Check if array includes any of the values
 */
function includesAny(arr, values) {
  if (!Array.isArray(arr) || !Array.isArray(values)) {
    return false;
  }
  
  return values.some(value => arr.includes(value));
}

/**
 * Zip multiple arrays together
 */
function zip(...arrays) {
  if (arrays.length === 0) {
    return [];
  }
  
  const maxLength = Math.max(...arrays.map(arr => arr.length));
  const result = [];
  
  for (let i = 0; i < maxLength; i++) {
    result.push(arrays.map(arr => arr[i]));
  }
  
  return result;
}

/**
 * Unzip array of arrays
 */
function unzip(arr) {
  if (!Array.isArray(arr) || arr.length === 0) {
    return [];
  }
  
  const maxLength = Math.max(...arr.map(subArr => Array.isArray(subArr) ? subArr.length : 0));
  const result = [];
  
  for (let i = 0; i < maxLength; i++) {
    result.push(arr.map(subArr => Array.isArray(subArr) ? subArr[i] : undefined));
  }
  
  return result;
}

/**
 * Create range of numbers
 */
function range(start, end, step = 1) {
  if (arguments.length === 1) {
    end = start;
    start = 0;
  }
  
  const result = [];
  
  if (step > 0) {
    for (let i = start; i < end; i += step) {
      result.push(i);
    }
  } else if (step < 0) {
    for (let i = start; i > end; i += step) {
      result.push(i);
    }
  }
  
  return result;
}

/**
 * Move array element from one index to another
 */
function move(arr, fromIndex, toIndex) {
  if (!Array.isArray(arr)) {
    return arr;
  }
  
  const result = [...arr];
  const element = result.splice(fromIndex, 1)[0];
  result.splice(toIndex, 0, element);
  return result;
}

/**
 * Insert element at specific index
 */
function insert(arr, index, element) {
  if (!Array.isArray(arr)) {
    return arr;
  }
  
  const result = [...arr];
  result.splice(index, 0, element);
  return result;
}

/**
 * Remove element at specific index
 */
function removeAt(arr, index) {
  if (!Array.isArray(arr)) {
    return arr;
  }
  
  const result = [...arr];
  result.splice(index, 1);
  return result;
}

/**
 * Replace element at specific index
 */
function replaceAt(arr, index, element) {
  if (!Array.isArray(arr)) {
    return arr;
  }
  
  const result = [...arr];
  result[index] = element;
  return result;
}

/**
 * Check if arrays are equal (shallow comparison)
 */
function isEqual(arr1, arr2) {
  if (!Array.isArray(arr1) || !Array.isArray(arr2)) {
    return false;
  }
  
  if (arr1.length !== arr2.length) {
    return false;
  }
  
  return arr1.every((value, index) => value === arr2[index]);
}

/**
 * Check if arrays are equal (deep comparison)
 */
function isEqualDeep(arr1, arr2) {
  if (!Array.isArray(arr1) || !Array.isArray(arr2)) {
    return false;
  }
  
  if (arr1.length !== arr2.length) {
    return false;
  }
  
  return arr1.every((value, index) => {
    const other = arr2[index];
    
    if (Array.isArray(value) && Array.isArray(other)) {
      return isEqualDeep(value, other);
    }
    
    if (typeof value === 'object' && typeof other === 'object' && value !== null && other !== null) {
      return JSON.stringify(value) === JSON.stringify(other);
    }
    
    return value === other;
  });
}

/**
 * Fill array with value
 */
function fill(length, value) {
  return Array(length).fill(value);
}

/**
 * Create array from generator function
 */
function fromGenerator(length, generator) {
  const result = [];
  for (let i = 0; i < length; i++) {
    result.push(generator(i));
  }
  return result;
}

module.exports = {
  unique,
  uniqueBy,
  flatten,
  chunk,
  shuffle,
  sample,
  sampleSize,
  intersection,
  difference,
  union,
  groupBy,
  countBy,
  sortBy,
  maxBy,
  minBy,
  sumBy,
  avgBy,
  partition,
  compact,
  take,
  takeLast,
  drop,
  dropLast,
  includesAll,
  includesAny,
  zip,
  unzip,
  range,
  move,
  insert,
  removeAt,
  replaceAt,
  isEqual,
  isEqualDeep,
  fill,
  fromGenerator
};
