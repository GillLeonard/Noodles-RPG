// Game service for core game mechanics in the Noodles RPG game

const { GAME_EVENTS, ATTRIBUTES, GAME_LIMITS, DEFAULTS } = require('../constants/gameConstants');
const { GameError, ValidationError } = require('../middleware/errorMiddleware');
const gameEvents = require('../events/gameEvents');
const logger = require('../utils/logger');

/**
 * Experience and Level Service
 */
class ExperienceService {
  /**
   * Calculate experience required for a specific level
   */
  static calculateExperienceForLevel(level) {
    if (level <= 1) return 0;
    // Exponential growth formula: base * level^2 + modifier * level
    return Math.floor(100 * Math.pow(level - 1, 2) + 50 * (level - 1));
  }

  /**
   * Calculate level from experience
   */
  static calculateLevelFromExperience(experience) {
    let level = 1;
    while (level < GAME_LIMITS.MAX_LEVEL) {
      const requiredExp = this.calculateExperienceForLevel(level + 1);
      if (experience < requiredExp) break;
      level++;
    }
    return level;
  }

  /**
   * Calculate experience gained from an action
   */
  static calculateExperienceGain(actionType, difficulty = 1, levelDifference = 0) {
    const baseExp = {
      battle: 50,
      quest: 100,
      exploration: 25,
      crafting: 30,
      social: 10
    };

    let experience = baseExp[actionType] || 10;
    
    // Apply difficulty multiplier
    experience *= difficulty;
    
    // Apply level difference modifier (reduced exp for lower level content)
    if (levelDifference < 0) {
      const reduction = Math.min(0.9, Math.abs(levelDifference) * 0.1);
      experience *= (1 - reduction);
    } else if (levelDifference > 0) {
      const bonus = Math.min(0.5, levelDifference * 0.05);
      experience *= (1 + bonus);
    }
    
    return Math.floor(experience);
  }

  /**
   * Check if character can level up
   */
  static canLevelUp(currentLevel, currentExperience) {
    if (currentLevel >= GAME_LIMITS.MAX_LEVEL) return false;
    const requiredExp = this.calculateExperienceForLevel(currentLevel + 1);
    return currentExperience >= requiredExp;
  }

  /**
   * Process level up
   */
  static processLevelUp(character) {
    const newLevel = this.calculateLevelFromExperience(character.experience);
    const oldLevel = character.level;
    
    if (newLevel > oldLevel) {
      character.level = newLevel;
      
      // Award stat points for each level gained
      const levelsGained = newLevel - oldLevel;
      const statPointsPerLevel = 5;
      const totalStatPoints = levelsGained * statPointsPerLevel;
      
      // Distribute stat points based on character class
      this.distributeStatPoints(character, totalStatPoints);
      
      // Increase health and mana
      character.health += levelsGained * 20;
      character.mana += levelsGained * 10;
      
      // Emit level up events
      for (let level = oldLevel + 1; level <= newLevel; level++) {
        gameEvents.emit(GAME_EVENTS.CHARACTER_LEVEL_UP, {
          characterId: character.characterId,
          oldLevel: level - 1,
          newLevel: level,
          statsGained: statPointsPerLevel
        });
      }
      
      logger.info(`Character ${character.characterId} leveled up from ${oldLevel} to ${newLevel}`);
      return levelsGained;
    }
    
    return 0;
  }

  /**
   * Distribute stat points based on character class
   */
  static distributeStatPoints(character, points) {
    const classDistribution = {
      warrior: { [ATTRIBUTES.STRENGTH]: 0.4, [ATTRIBUTES.VITALITY]: 0.3, [ATTRIBUTES.DEXTERITY]: 0.2, [ATTRIBUTES.INTELLIGENCE]: 0.05, [ATTRIBUTES.LUCK]: 0.05 },
      mage: { [ATTRIBUTES.INTELLIGENCE]: 0.5, [ATTRIBUTES.VITALITY]: 0.2, [ATTRIBUTES.DEXTERITY]: 0.15, [ATTRIBUTES.STRENGTH]: 0.1, [ATTRIBUTES.LUCK]: 0.05 },
      archer: { [ATTRIBUTES.DEXTERITY]: 0.45, [ATTRIBUTES.STRENGTH]: 0.25, [ATTRIBUTES.VITALITY]: 0.2, [ATTRIBUTES.INTELLIGENCE]: 0.05, [ATTRIBUTES.LUCK]: 0.05 },
      rogue: { [ATTRIBUTES.DEXTERITY]: 0.4, [ATTRIBUTES.LUCK]: 0.25, [ATTRIBUTES.STRENGTH]: 0.2, [ATTRIBUTES.VITALITY]: 0.1, [ATTRIBUTES.INTELLIGENCE]: 0.05 },
      priest: { [ATTRIBUTES.INTELLIGENCE]: 0.4, [ATTRIBUTES.VITALITY]: 0.3, [ATTRIBUTES.DEXTERITY]: 0.15, [ATTRIBUTES.STRENGTH]: 0.1, [ATTRIBUTES.LUCK]: 0.05 },
      paladin: { [ATTRIBUTES.STRENGTH]: 0.35, [ATTRIBUTES.VITALITY]: 0.35, [ATTRIBUTES.INTELLIGENCE]: 0.15, [ATTRIBUTES.DEXTERITY]: 0.1, [ATTRIBUTES.LUCK]: 0.05 }
    };

    const distribution = classDistribution[character.class] || classDistribution.warrior;
    
    Object.keys(distribution).forEach(attribute => {
      const pointsToAdd = Math.floor(points * distribution[attribute]);
      character[attribute] = (character[attribute] || 0) + pointsToAdd;
    });
  }
}

/**
 * Combat Service
 */
class CombatService {
  /**
   * Calculate damage based on attacker and target stats
   */
  static calculateDamage(attacker, target, skill = null) {
    let baseDamage = attacker.strength || 10;
    
    // Apply skill modifiers
    if (skill) {
      baseDamage *= (skill.damageMultiplier || 1);
      baseDamage += (skill.flatDamageBonus || 0);
    }
    
    // Apply random variance (80-120% of base damage)
    const variance = 0.8 + Math.random() * 0.4;
    baseDamage *= variance;
    
    // Calculate defense reduction
    const defense = target.vitality || 10;
    const damageReduction = defense / (defense + 100);
    baseDamage *= (1 - damageReduction);
    
    // Apply critical hit chance
    const critChance = (attacker.luck || 10) / 1000;
    const isCritical = Math.random() < critChance;
    if (isCritical) {
      baseDamage *= 2;
    }
    
    const finalDamage = Math.max(1, Math.floor(baseDamage));
    
    return {
      damage: finalDamage,
      isCritical,
      variance: Math.floor(variance * 100)
    };
  }

  /**
   * Calculate hit chance
   */
  static calculateHitChance(attacker, target) {
    const attackerAccuracy = attacker.dexterity || 10;
    const targetEvasion = target.dexterity || 10;
    
    const baseHitChance = 0.85;
    const accuracyFactor = attackerAccuracy / (attackerAccuracy + targetEvasion);
    
    return Math.min(0.95, baseHitChance * accuracyFactor);
  }

  /**
   * Process combat turn
   */
  static processCombatTurn(attacker, target, skill = null) {
    const hitChance = this.calculateHitChance(attacker, target);
    const hit = Math.random() < hitChance;
    
    if (!hit) {
      return {
        hit: false,
        damage: 0,
        isCritical: false,
        message: `${attacker.name} missed ${target.name}!`
      };
    }
    
    const damageResult = this.calculateDamage(attacker, target, skill);
    target.health = Math.max(0, target.health - damageResult.damage);
    
    const message = damageResult.isCritical
      ? `${attacker.name} critically hit ${target.name} for ${damageResult.damage} damage!`
      : `${attacker.name} hit ${target.name} for ${damageResult.damage} damage.`;
    
    return {
      hit: true,
      damage: damageResult.damage,
      isCritical: damageResult.isCritical,
      message,
      targetHealth: target.health,
      targetDead: target.health <= 0
    };
  }

  /**
   * Calculate battle rewards
   */
  static calculateBattleRewards(winner, loser, battleType = 'pve') {
    const baseExperience = ExperienceService.calculateExperienceGain(
      'battle',
      1,
      loser.level - winner.level
    );
    
    const baseGold = Math.floor(loser.level * 10 + Math.random() * 50);
    
    // PvP battles give reduced rewards to prevent exploitation
    const pvpMultiplier = battleType === 'pvp' ? 0.5 : 1;
    
    return {
      experience: Math.floor(baseExperience * pvpMultiplier),
      gold: Math.floor(baseGold * pvpMultiplier),
      items: this.generateLootItems(loser.level, battleType)
    };
  }

  /**
   * Generate loot items
   */
  static generateLootItems(enemyLevel, battleType) {
    const items = [];
    const lootChance = battleType === 'pvp' ? 0.1 : 0.3;
    
    if (Math.random() < lootChance) {
      // Simple loot generation - in a real game, this would be more complex
      items.push({
        itemId: `item_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        name: `Level ${enemyLevel} Loot`,
        rarity: this.determineItemRarity(),
        value: enemyLevel * 5
      });
    }
    
    return items;
  }

  /**
   * Determine item rarity based on probability
   */
  static determineItemRarity() {
    const rand = Math.random();
    if (rand < 0.5) return 'common';
    if (rand < 0.75) return 'uncommon';
    if (rand < 0.9) return 'rare';
    if (rand < 0.98) return 'epic';
    if (rand < 0.999) return 'legendary';
    return 'mythic';
  }
}

/**
 * Equipment Service
 */
class EquipmentService {
  /**
   * Check if item can be equipped
   */
  static canEquipItem(character, item) {
    // Check level requirement
    if (item.requiredLevel && character.level < item.requiredLevel) {
      return { canEquip: false, reason: 'Level requirement not met' };
    }
    
    // Check class requirement
    if (item.requiredClass && item.requiredClass !== character.class) {
      return { canEquip: false, reason: 'Class requirement not met' };
    }
    
    // Check if item is equippable
    if (!item.equipmentSlot) {
      return { canEquip: false, reason: 'Item is not equippable' };
    }
    
    return { canEquip: true };
  }

  /**
   * Equip item to character
   */
  static equipItem(character, item) {
    const canEquip = this.canEquipItem(character, item);
    if (!canEquip.canEquip) {
      throw new GameError(canEquip.reason);
    }
    
    const slot = item.equipmentSlot;
    const currentItem = character.equipment[slot];
    
    // Unequip current item if exists
    if (currentItem) {
      this.unequipItem(character, slot);
    }
    
    // Equip new item
    character.equipment[slot] = item;
    
    // Apply item stats
    this.applyItemStats(character, item, 'equip');
    
    // Remove item from inventory
    const inventoryIndex = character.inventory.findIndex(invItem => invItem.itemId === item.itemId);
    if (inventoryIndex !== -1) {
      character.inventory.splice(inventoryIndex, 1);
    }
    
    gameEvents.emit(GAME_EVENTS.ITEM_EQUIPPED, {
      characterId: character.characterId,
      item: item,
      slot: slot
    });
    
    return currentItem;
  }

  /**
   * Unequip item from character
   */
  static unequipItem(character, slot) {
    const item = character.equipment[slot];
    if (!item) {
      throw new GameError('No item equipped in that slot');
    }
    
    // Check inventory space
    if (character.inventory.length >= GAME_LIMITS.MAX_INVENTORY_SIZE) {
      throw new GameError('Inventory is full');
    }
    
    // Remove item stats
    this.applyItemStats(character, item, 'unequip');
    
    // Remove from equipment
    character.equipment[slot] = null;
    
    // Add to inventory
    character.inventory.push(item);
    
    gameEvents.emit(GAME_EVENTS.ITEM_UNEQUIPPED, {
      characterId: character.characterId,
      item: item,
      slot: slot
    });
    
    return item;
  }

  /**
   * Apply or remove item stats
   */
  static applyItemStats(character, item, action) {
    if (!item.baseStats) return;
    
    const multiplier = action === 'equip' ? 1 : -1;
    
    Object.keys(item.baseStats).forEach(stat => {
      if (character[stat] !== undefined) {
        character[stat] += item.baseStats[stat] * multiplier;
        // Ensure stats don't go below 0
        if (character[stat] < 0) character[stat] = 0;
      }
    });
  }

  /**
   * Calculate total equipment stats
   */
  static calculateEquipmentStats(character) {
    const totalStats = {};
    
    Object.values(character.equipment).forEach(item => {
      if (item && item.baseStats) {
        Object.keys(item.baseStats).forEach(stat => {
          totalStats[stat] = (totalStats[stat] || 0) + item.baseStats[stat];
        });
      }
    });
    
    return totalStats;
  }
}

/**
 * Inventory Service
 */
class InventoryService {
  /**
   * Add item to inventory
   */
  static addItem(character, item, quantity = 1) {
    if (character.inventory.length >= GAME_LIMITS.MAX_INVENTORY_SIZE) {
      throw new GameError('Inventory is full');
    }
    
    // Check if item is stackable
    if (item.maxStackSize > 1) {
      const existingItem = character.inventory.find(invItem => invItem.itemId === item.itemId);
      if (existingItem) {
        const newQuantity = existingItem.quantity + quantity;
        if (newQuantity <= item.maxStackSize) {
          existingItem.quantity = newQuantity;
          return;
        } else {
          // Split into multiple stacks
          const remainingQuantity = newQuantity - item.maxStackSize;
          existingItem.quantity = item.maxStackSize;
          this.addItem(character, { ...item, quantity: remainingQuantity });
          return;
        }
      }
    }
    
    // Add as new item
    character.inventory.push({
      ...item,
      quantity: quantity
    });
  }

  /**
   * Remove item from inventory
   */
  static removeItem(character, itemId, quantity = 1) {
    const itemIndex = character.inventory.findIndex(item => item.itemId === itemId);
    if (itemIndex === -1) {
      throw new GameError('Item not found in inventory');
    }
    
    const item = character.inventory[itemIndex];
    
    if (item.quantity > quantity) {
      item.quantity -= quantity;
    } else if (item.quantity === quantity) {
      character.inventory.splice(itemIndex, 1);
    } else {
      throw new GameError('Not enough items in inventory');
    }
    
    return item;
  }

  /**
   * Use consumable item
   */
  static useItem(character, itemId) {
    const item = this.removeItem(character, itemId, 1);
    
    if (!item.isConsumable) {
      // Add item back if it's not consumable
      this.addItem(character, item);
      throw new GameError('Item is not consumable');
    }
    
    // Apply item effects
    if (item.effects) {
      this.applyItemEffects(character, item.effects);
    }
    
    return item;
  }

  /**
   * Apply item effects
   */
  static applyItemEffects(character, effects) {
    effects.forEach(effect => {
      switch (effect.type) {
        case 'heal':
          character.health = Math.min(character.maxHealth || 100, character.health + effect.value);
          break;
        case 'mana':
          character.mana = Math.min(character.maxMana || 100, character.mana + effect.value);
          break;
        case 'experience':
          character.experience += effect.value;
          ExperienceService.processLevelUp(character);
          break;
        case 'stat_boost':
          // Temporary stat boost (would need a status effect system)
          break;
        default:
          logger.warn(`Unknown item effect type: ${effect.type}`);
      }
    });
  }
}

/**
 * Character Creation Service
 */
class CharacterCreationService {
  /**
   * Create new character with default stats
   */
  static createCharacter(playerId, characterData) {
    const { name, characterClass } = characterData;
    
    // Validate character data
    this.validateCharacterData(characterData);
    
    const character = {
      characterId: this.generateCharacterId(),
      playerId,
      name,
      class: characterClass,
      level: DEFAULTS.CHARACTER_LEVEL || 1,
      experience: DEFAULTS.CHARACTER_EXPERIENCE || 0,
      health: DEFAULTS.CHARACTER_HEALTH || 100,
      mana: DEFAULTS.CHARACTER_MANA || 50,
      maxHealth: DEFAULTS.CHARACTER_HEALTH || 100,
      maxMana: DEFAULTS.CHARACTER_MANA || 50,
      gold: DEFAULTS.STARTING_GOLD || 100,
      inventory: [],
      equipment: {
        head: null,
        chest: null,
        legs: null,
        feet: null,
        hands: null,
        mainHand: null,
        offHand: null,
        ring: null,
        necklace: null,
        earring: null
      },
      skills: {},
      statusEffects: [],
      ...DEFAULTS.STARTING_STATS,
      createdAt: new Date(),
      lastUpdated: new Date()
    };
    
    gameEvents.emit(GAME_EVENTS.CHARACTER_CREATED, {
      characterId: character.characterId,
      playerId,
      characterClass,
      name
    });
    
    return character;
  }

  /**
   * Validate character creation data
   */
  static validateCharacterData(data) {
    if (!data.name || data.name.trim().length < 3) {
      throw new ValidationError('Character name must be at least 3 characters long');
    }
    
    if (!data.characterClass) {
      throw new ValidationError('Character class is required');
    }
    
    const validClasses = Object.values(require('../constants/gameConstants').CHARACTER_CLASSES);
    if (!validClasses.includes(data.characterClass)) {
      throw new ValidationError('Invalid character class');
    }
  }

  /**
   * Generate unique character ID
   */
  static generateCharacterId() {
    return `char_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

module.exports = {
  ExperienceService,
  CombatService,
  EquipmentService,
  InventoryService,
  CharacterCreationService
};
