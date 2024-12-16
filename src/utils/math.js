// Math utilities for the Noodles RPG game

/**
 * Math constants
 */
const MATH_CONSTANTS = {
  PI: Math.PI,
  TWO_PI: Math.PI * 2,
  HALF_PI: Math.PI / 2,
  DEG_TO_RAD: Math.PI / 180,
  RAD_TO_DEG: 180 / Math.PI,
  EPSILON: 0.000001,
  GOLDEN_RATIO: 1.618033988749895
};

/**
 * Clamp a value between min and max
 */
function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Linear interpolation between two values
 */
function lerp(start, end, t) {
  return start + (end - start) * clamp(t, 0, 1);
}

/**
 * Inverse linear interpolation
 */
function inverseLerp(start, end, value) {
  if (Math.abs(end - start) < MATH_CONSTANTS.EPSILON) {
    return 0;
  }
  return clamp((value - start) / (end - start), 0, 1);
}

/**
 * Remap a value from one range to another
 */
function remap(value, fromMin, fromMax, toMin, toMax) {
  const t = inverseLerp(fromMin, fromMax, value);
  return lerp(toMin, toMax, t);
}

/**
 * Smooth step interpolation
 */
function smoothStep(start, end, t) {
  t = clamp(t, 0, 1);
  t = t * t * (3 - 2 * t);
  return lerp(start, end, t);
}

/**
 * Smoother step interpolation
 */
function smootherStep(start, end, t) {
  t = clamp(t, 0, 1);
  t = t * t * t * (t * (t * 6 - 15) + 10);
  return lerp(start, end, t);
}

/**
 * Convert degrees to radians
 */
function degToRad(degrees) {
  return degrees * MATH_CONSTANTS.DEG_TO_RAD;
}

/**
 * Convert radians to degrees
 */
function radToDeg(radians) {
  return radians * MATH_CONSTANTS.RAD_TO_DEG;
}

/**
 * Normalize angle to 0-360 degrees
 */
function normalizeAngle(angle) {
  angle = angle % 360;
  if (angle < 0) {
    angle += 360;
  }
  return angle;
}

/**
 * Calculate distance between two 2D points
 */
function distance2D(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Calculate distance between two 3D points
 */
function distance3D(x1, y1, z1, x2, y2, z2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dz = z2 - z1;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Calculate squared distance between two 2D points (faster than distance)
 */
function distanceSquared2D(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return dx * dx + dy * dy;
}

/**
 * Calculate squared distance between two 3D points (faster than distance)
 */
function distanceSquared3D(x1, y1, z1, x2, y2, z2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dz = z2 - z1;
  return dx * dx + dy * dy + dz * dz;
}

/**
 * Check if a number is approximately equal to another
 */
function approximately(a, b, epsilon = MATH_CONSTANTS.EPSILON) {
  return Math.abs(a - b) < epsilon;
}

/**
 * Round a number to specified decimal places
 */
function roundTo(value, decimals) {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Generate a random number between min and max
 */
function randomRange(min, max) {
  return Math.random() * (max - min) + min;
}

/**
 * Generate a random integer between min and max (inclusive)
 */
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Check if a number is a power of two
 */
function isPowerOfTwo(value) {
  return (value & (value - 1)) === 0 && value !== 0;
}

/**
 * Get the next power of two greater than or equal to the given value
 */
function nextPowerOfTwo(value) {
  if (isPowerOfTwo(value)) {
    return value;
  }
  let power = 1;
  while (power < value) {
    power *= 2;
  }
  return power;
}

/**
 * Calculate the sign of a number (-1, 0, or 1)
 */
function sign(value) {
  return value > 0 ? 1 : value < 0 ? -1 : 0;
}

/**
 * Calculate factorial
 */
function factorial(n) {
  if (n <= 1) return 1;
  let result = 1;
  for (let i = 2; i <= n; i++) {
    result *= i;
  }
  return result;
}

/**
 * Calculate binomial coefficient (n choose k)
 */
function binomial(n, k) {
  if (k > n || k < 0) return 0;
  if (k === 0 || k === n) return 1;
  
  // Use symmetry to reduce calculations
  if (k > n - k) k = n - k;
  
  let result = 1;
  for (let i = 0; i < k; i++) {
    result = result * (n - i) / (i + 1);
  }
  return Math.round(result);
}

/**
 * Vector2 class
 */
class Vector2 {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }

  clone() {
    return new Vector2(this.x, this.y);
  }

  copy(v) {
    this.x = v.x;
    this.y = v.y;
    return this;
  }

  set(x, y) {
    this.x = x;
    this.y = y;
    return this;
  }

  add(v) {
    this.x += v.x;
    this.y += v.y;
    return this;
  }

  subtract(v) {
    this.x -= v.x;
    this.y -= v.y;
    return this;
  }

  multiply(scalar) {
    this.x *= scalar;
    this.y *= scalar;
    return this;
  }

  divide(scalar) {
    if (scalar !== 0) {
      this.x /= scalar;
      this.y /= scalar;
    }
    return this;
  }

  length() {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }

  lengthSquared() {
    return this.x * this.x + this.y * this.y;
  }

  normalize() {
    const len = this.length();
    if (len > 0) {
      this.divide(len);
    }
    return this;
  }

  dot(v) {
    return this.x * v.x + this.y * v.y;
  }

  cross(v) {
    return this.x * v.y - this.y * v.x;
  }

  angle() {
    return Math.atan2(this.y, this.x);
  }

  rotate(angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const x = this.x * cos - this.y * sin;
    const y = this.x * sin + this.y * cos;
    this.x = x;
    this.y = y;
    return this;
  }

  distanceTo(v) {
    return distance2D(this.x, this.y, v.x, v.y);
  }

  distanceToSquared(v) {
    return distanceSquared2D(this.x, this.y, v.x, v.y);
  }

  lerp(v, t) {
    this.x = lerp(this.x, v.x, t);
    this.y = lerp(this.y, v.y, t);
    return this;
  }

  equals(v, epsilon = MATH_CONSTANTS.EPSILON) {
    return approximately(this.x, v.x, epsilon) && approximately(this.y, v.y, epsilon);
  }

  toString() {
    return `Vector2(${this.x}, ${this.y})`;
  }

  static zero() {
    return new Vector2(0, 0);
  }

  static one() {
    return new Vector2(1, 1);
  }

  static up() {
    return new Vector2(0, 1);
  }

  static down() {
    return new Vector2(0, -1);
  }

  static left() {
    return new Vector2(-1, 0);
  }

  static right() {
    return new Vector2(1, 0);
  }
}

/**
 * Vector3 class
 */
class Vector3 {
  constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }

  clone() {
    return new Vector3(this.x, this.y, this.z);
  }

  copy(v) {
    this.x = v.x;
    this.y = v.y;
    this.z = v.z;
    return this;
  }

  set(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }

  add(v) {
    this.x += v.x;
    this.y += v.y;
    this.z += v.z;
    return this;
  }

  subtract(v) {
    this.x -= v.x;
    this.y -= v.y;
    this.z -= v.z;
    return this;
  }

  multiply(scalar) {
    this.x *= scalar;
    this.y *= scalar;
    this.z *= scalar;
    return this;
  }

  divide(scalar) {
    if (scalar !== 0) {
      this.x /= scalar;
      this.y /= scalar;
      this.z /= scalar;
    }
    return this;
  }

  length() {
    return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
  }

  lengthSquared() {
    return this.x * this.x + this.y * this.y + this.z * this.z;
  }

  normalize() {
    const len = this.length();
    if (len > 0) {
      this.divide(len);
    }
    return this;
  }

  dot(v) {
    return this.x * v.x + this.y * v.y + this.z * v.z;
  }

  cross(v) {
    const x = this.y * v.z - this.z * v.y;
    const y = this.z * v.x - this.x * v.z;
    const z = this.x * v.y - this.y * v.x;
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }

  distanceTo(v) {
    return distance3D(this.x, this.y, this.z, v.x, v.y, v.z);
  }

  distanceToSquared(v) {
    return distanceSquared3D(this.x, this.y, this.z, v.x, v.y, v.z);
  }

  lerp(v, t) {
    this.x = lerp(this.x, v.x, t);
    this.y = lerp(this.y, v.y, t);
    this.z = lerp(this.z, v.z, t);
    return this;
  }

  equals(v, epsilon = MATH_CONSTANTS.EPSILON) {
    return approximately(this.x, v.x, epsilon) && 
           approximately(this.y, v.y, epsilon) && 
           approximately(this.z, v.z, epsilon);
  }

  toString() {
    return `Vector3(${this.x}, ${this.y}, ${this.z})`;
  }

  static zero() {
    return new Vector3(0, 0, 0);
  }

  static one() {
    return new Vector3(1, 1, 1);
  }

  static up() {
    return new Vector3(0, 1, 0);
  }

  static down() {
    return new Vector3(0, -1, 0);
  }

  static left() {
    return new Vector3(-1, 0, 0);
  }

  static right() {
    return new Vector3(1, 0, 0);
  }

  static forward() {
    return new Vector3(0, 0, 1);
  }

  static back() {
    return new Vector3(0, 0, -1);
  }
}

module.exports = {
  MATH_CONSTANTS,
  clamp,
  lerp,
  inverseLerp,
  remap,
  smoothStep,
  smootherStep,
  degToRad,
  radToDeg,
  normalizeAngle,
  distance2D,
  distance3D,
  distanceSquared2D,
  distanceSquared3D,
  approximately,
  roundTo,
  randomRange,
  randomInt,
  isPowerOfTwo,
  nextPowerOfTwo,
  sign,
  factorial,
  binomial,
  Vector2,
  Vector3
};
