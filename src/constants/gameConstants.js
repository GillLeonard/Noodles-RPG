// Game constants for the Noodles RPG game

// Character Classes
const CHARACTER_CLASSES = {
  WARRIOR: 'warrior',
  MAGE: 'mage',
  ARCHER: 'archer',
  ROGUE: 'rogue',
  PRIEST: 'priest',
  PALADIN: 'paladin'
};

// Item Rarities
const ITEM_RARITIES = {
  COMMON: 'common',
  UNCOMMON: 'uncommon',
  RARE: 'rare',
  EPIC: 'epic',
  LEGENDARY: 'legendary',
  MYTHIC: 'mythic'
};

// Rarity Colors
const RARITY_COLORS = {
  [ITEM_RARITIES.COMMON]: '#ffffff',
  [ITEM_RARITIES.UNCOMMON]: '#1eff00',
  [ITEM_RARITIES.RARE]: '#0070dd',
  [ITEM_RARITIES.EPIC]: '#a335ee',
  [ITEM_RARITIES.LEGENDARY]: '#ff8000',
  [ITEM_RARITIES.MYTHIC]: '#e6cc80'
};

// Item Types
const ITEM_TYPES = {
  WEAPON: 'weapon',
  ARMOR: 'armor',
  ACCESSORY: 'accessory',
  CONSUMABLE: 'consumable',
  MATERIAL: 'material',
  TOOL: 'tool',
  QUEST: 'quest'
};

// Equipment Slots
const EQUIPMENT_SLOTS = {
  HEAD: 'head',
  CHEST: 'chest',
  LEGS: 'legs',
  FEET: 'feet',
  HANDS: 'hands',
  MAIN_HAND: 'mainHand',
  OFF_HAND: 'offHand',
  RING: 'ring',
  NECKLACE: 'necklace',
  EARRING: 'earring'
};

// Character Attributes
const ATTRIBUTES = {
  STRENGTH: 'strength',
  DEXTERITY: 'dexterity',
  INTELLIGENCE: 'intelligence',
  VITALITY: 'vitality',
  LUCK: 'luck'
};

// Battle Types
const BATTLE_TYPES = {
  PVE: 'pve',
  PVP: 'pvp',
  DUNGEON: 'dungeon',
  RAID: 'raid',
  TOURNAMENT: 'tournament'
};

// Battle Status
const BATTLE_STATUS = {
  WAITING: 'waiting',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
};

// Token Types
const TOKEN_TYPES = {
  UTILITY: 'utility',
  GOVERNANCE: 'governance',
  REWARD: 'reward'
};

// Transaction Types
const TRANSACTION_TYPES = {
  TRANSFER: 'transfer',
  MINT: 'mint',
  BURN: 'burn',
  STAKE: 'stake',
  UNSTAKE: 'unstake',
  REWARD: 'reward'
};

// Transaction Status
const TRANSACTION_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  FAILED: 'failed',
  CANCELLED: 'cancelled'
};

// Guild Roles
const GUILD_ROLES = {
  LEADER: 'leader',
  OFFICER: 'officer',
  MEMBER: 'member'
};

// Friend Status
const FRIEND_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  BLOCKED: 'blocked'
};

// Game Events
const GAME_EVENTS = {
  PLAYER_LEVEL_UP: 'player_level_up',
  PLAYER_CREATED: 'player_created',
  CHARACTER_CREATED: 'character_created',
  CHARACTER_LEVEL_UP: 'character_level_up',
  ITEM_EQUIPPED: 'item_equipped',
  ITEM_UNEQUIPPED: 'item_unequipped',
  NFT_MINTED: 'nft_minted',
  NFT_TRANSFERRED: 'nft_transferred',
  NFT_LISTED: 'nft_listed',
  NFT_SOLD: 'nft_sold',
  BATTLE_STARTED: 'battle_started',
  BATTLE_ENDED: 'battle_ended',
  BATTLE_WON: 'battle_won',
  BATTLE_LOST: 'battle_lost',
  TOKEN_TRANSFERRED: 'token_transferred',
  TOKEN_STAKED: 'token_staked',
  TOKEN_UNSTAKED: 'token_unstaked',
  GUILD_CREATED: 'guild_created',
  GUILD_JOINED: 'guild_joined',
  GUILD_LEFT: 'guild_left',
  FRIEND_REQUEST_SENT: 'friend_request_sent',
  FRIEND_REQUEST_ACCEPTED: 'friend_request_accepted',
  QUEST_STARTED: 'quest_started',
  QUEST_COMPLETED: 'quest_completed',
  ACHIEVEMENT_UNLOCKED: 'achievement_unlocked'
};

// Notification Types
const NOTIFICATION_TYPES = {
  INFO: 'info',
  SUCCESS: 'success',
  WARNING: 'warning',
  ERROR: 'error',
  ACHIEVEMENT: 'achievement',
  FRIEND: 'friend',
  GUILD: 'guild',
  BATTLE: 'battle',
  MARKET: 'market'
};

// Quest Types
const QUEST_TYPES = {
  MAIN: 'main',
  SIDE: 'side',
  DAILY: 'daily',
  WEEKLY: 'weekly',
  EVENT: 'event'
};

// Quest Status
const QUEST_STATUS = {
  AVAILABLE: 'available',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  FAILED: 'failed',
  EXPIRED: 'expired'
};

// Achievement Types
const ACHIEVEMENT_TYPES = {
  LEVEL: 'level',
  COMBAT: 'combat',
  EXPLORATION: 'exploration',
  SOCIAL: 'social',
  COLLECTION: 'collection',
  SPECIAL: 'special'
};

// Dungeon Difficulties
const DUNGEON_DIFFICULTIES = {
  EASY: 'easy',
  NORMAL: 'normal',
  HARD: 'hard',
  NIGHTMARE: 'nightmare',
  INFERNAL: 'infernal'
};

// Status Effects
const STATUS_EFFECTS = {
  POISON: 'poison',
  BURN: 'burn',
  FREEZE: 'freeze',
  STUN: 'stun',
  SLEEP: 'sleep',
  CONFUSION: 'confusion',
  SILENCE: 'silence',
  BLIND: 'blind',
  PARALYSIS: 'paralysis',
  REGENERATION: 'regeneration',
  SHIELD: 'shield',
  HASTE: 'haste',
  SLOW: 'slow',
  STRENGTH_BOOST: 'strength_boost',
  WEAKNESS: 'weakness'
};

// Market Order Types
const ORDER_TYPES = {
  BUY: 'buy',
  SELL: 'sell'
};

// Market Order Status
const ORDER_STATUS = {
  ACTIVE: 'active',
  FILLED: 'filled',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired'
};

// Log Levels
const LOG_LEVELS = {
  ERROR: 'error',
  WARN: 'warn',
  INFO: 'info',
  DEBUG: 'debug'
};

// API Response Codes
const RESPONSE_CODES = {
  SUCCESS: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500
};

// Game Limits
const GAME_LIMITS = {
  MAX_LEVEL: 1000,
  MAX_CHARACTERS_PER_PLAYER: 10,
  MAX_INVENTORY_SIZE: 100,
  MAX_GUILD_MEMBERS: 100,
  MAX_FRIENDS: 1000,
  MAX_QUEST_ACTIVE: 20,
  MAX_SKILL_LEVEL: 100,
  MAX_ENHANCEMENT_LEVEL: 25,
  MIN_CHARACTER_NAME_LENGTH: 3,
  MAX_CHARACTER_NAME_LENGTH: 20,
  MIN_GUILD_NAME_LENGTH: 3,
  MAX_GUILD_NAME_LENGTH: 30,
  MIN_PASSWORD_LENGTH: 8,
  MAX_PASSWORD_LENGTH: 128
};

// Time Constants (in milliseconds)
const TIME_CONSTANTS = {
  SECOND: 1000,
  MINUTE: 60 * 1000,
  HOUR: 60 * 60 * 1000,
  DAY: 24 * 60 * 60 * 1000,
  WEEK: 7 * 24 * 60 * 60 * 1000,
  MONTH: 30 * 24 * 60 * 60 * 1000,
  YEAR: 365 * 24 * 60 * 60 * 1000
};

// Cache TTL (in seconds)
const CACHE_TTL = {
  SHORT: 60,          // 1 minute
  MEDIUM: 300,        // 5 minutes
  LONG: 1800,         // 30 minutes
  EXTENDED: 3600,     // 1 hour
  DAILY: 86400        // 24 hours
};

// Default Values
const DEFAULTS = {
  CHARACTER_HEALTH: 100,
  CHARACTER_MANA: 50,
  CHARACTER_LEVEL: 1,
  CHARACTER_EXPERIENCE: 0,
  STARTING_GOLD: 100,
  STARTING_STATS: {
    [ATTRIBUTES.STRENGTH]: 10,
    [ATTRIBUTES.DEXTERITY]: 10,
    [ATTRIBUTES.INTELLIGENCE]: 10,
    [ATTRIBUTES.VITALITY]: 10,
    [ATTRIBUTES.LUCK]: 10
  }
};

// Blockchain Constants
const BLOCKCHAIN = {
  MAINNET_CHAIN_ID: 1,
  TESTNET_CHAIN_ID: 5,
  GAS_LIMIT: 21000,
  GAS_PRICE: '20000000000', // 20 gwei
  CONFIRMATION_BLOCKS: 12
};

// Error Messages
const ERROR_MESSAGES = {
  INVALID_INPUT: 'Invalid input provided',
  UNAUTHORIZED: 'Unauthorized access',
  NOT_FOUND: 'Resource not found',
  ALREADY_EXISTS: 'Resource already exists',
  INSUFFICIENT_FUNDS: 'Insufficient funds',
  INVALID_CREDENTIALS: 'Invalid credentials',
  SERVER_ERROR: 'Internal server error',
  VALIDATION_ERROR: 'Validation error',
  PERMISSION_DENIED: 'Permission denied',
  RATE_LIMIT_EXCEEDED: 'Rate limit exceeded'
};

// Success Messages
const SUCCESS_MESSAGES = {
  CREATED: 'Resource created successfully',
  UPDATED: 'Resource updated successfully',
  DELETED: 'Resource deleted successfully',
  LOGIN_SUCCESS: 'Login successful',
  LOGOUT_SUCCESS: 'Logout successful',
  REGISTRATION_SUCCESS: 'Registration successful',
  TRANSFER_SUCCESS: 'Transfer completed successfully',
  BATTLE_VICTORY: 'Battle won!',
  LEVEL_UP: 'Level up!'
};

// Regular Expressions
const REGEX_PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  USERNAME: /^[a-zA-Z0-9]([a-zA-Z0-9_]*[a-zA-Z0-9])?$/,
  CHARACTER_NAME: /^[a-zA-Z0-9\s\-']{3,20}$/,
  GUILD_NAME: /^[a-zA-Z0-9\s\-]{3,30}$/,
  STRONG_PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
  OBJECT_ID: /^[0-9a-fA-F]{24}$/,
  ETH_ADDRESS: /^0x[a-fA-F0-9]{40}$/,
  TX_HASH: /^0x[a-fA-F0-9]{64}$/,
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  HEX_COLOR: /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/
};

// Feature Flags
const FEATURES = {
  PVP_ENABLED: true,
  MARKETPLACE_ENABLED: true,
  GUILDS_ENABLED: true,
  ACHIEVEMENTS_ENABLED: true,
  QUESTS_ENABLED: true,
  EVENTS_ENABLED: true,
  LEADERBOARDS_ENABLED: true,
  CHAT_ENABLED: true,
  VOICE_CHAT_ENABLED: false,
  BETA_FEATURES_ENABLED: false
};

// Environment Types
const ENVIRONMENTS = {
  DEVELOPMENT: 'development',
  TESTING: 'testing',
  STAGING: 'staging',
  PRODUCTION: 'production'
};

// Database Collections
const COLLECTIONS = {
  PLAYERS: 'players',
  CHARACTERS: 'characters',
  ITEMS: 'items',
  NFTS: 'nfts',
  BATTLES: 'battles',
  DUNGEONS: 'dungeons',
  TOKENS: 'tokens',
  TRANSACTIONS: 'transactions',
  GUILDS: 'guilds',
  FRIENDS: 'friends',
  QUESTS: 'quests',
  ACHIEVEMENTS: 'achievements',
  NOTIFICATIONS: 'notifications',
  EVENTS: 'events',
  LOGS: 'logs'
};

module.exports = {
  CHARACTER_CLASSES,
  ITEM_RARITIES,
  RARITY_COLORS,
  ITEM_TYPES,
  EQUIPMENT_SLOTS,
  ATTRIBUTES,
  BATTLE_TYPES,
  BATTLE_STATUS,
  TOKEN_TYPES,
  TRANSACTION_TYPES,
  TRANSACTION_STATUS,
  GUILD_ROLES,
  FRIEND_STATUS,
  GAME_EVENTS,
  NOTIFICATION_TYPES,
  QUEST_TYPES,
  QUEST_STATUS,
  ACHIEVEMENT_TYPES,
  DUNGEON_DIFFICULTIES,
  STATUS_EFFECTS,
  ORDER_TYPES,
  ORDER_STATUS,
  LOG_LEVELS,
  RESPONSE_CODES,
  GAME_LIMITS,
  TIME_CONSTANTS,
  CACHE_TTL,
  DEFAULTS,
  BLOCKCHAIN,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  REGEX_PATTERNS,
  FEATURES,
  ENVIRONMENTS,
  COLLECTIONS
};
