const Character = require('../models/Character');

class CharacterService {
  // Create a new character
  async createCharacter(characterData) {
    const { name, class: characterClass, playerId } = characterData;

    // Set initial stats based on class
    const classStats = this.getClassInitialStats(characterClass);

    const character = new Character({
      name,
      playerId,
      class: characterClass,
      attributes: classStats.attributes,
      combatStats: classStats.combatStats
    });

    return await character.save();
  }

  // Get class initial stats
  getClassInitialStats(characterClass) {
    const baseStats = {
      attributes: {
        strength: 10,
        agility: 10,
        intelligence: 10,
        vitality: 10,
        luck: 10
      },
      combatStats: {
        health: { current: 100, maximum: 100 },
        mana: { current: 50, maximum: 50 },
        attack: 10,
        defense: 5,
        speed: 10,
        criticalChance: 5,
        criticalDamage: 150
      }
    };

    const classModifiers = {
      warrior: {
        attributes: { strength: 5, vitality: 3, agility: 1, intelligence: -2, luck: -1 },
        combatStats: { attack: 5, defense: 3, health: { current: 120, maximum: 120 } }
      },
      mage: {
        attributes: { intelligence: 5, agility: 2, strength: -2, vitality: -1, luck: 1 },
        combatStats: { attack: 3, mana: { current: 80, maximum: 80 }, criticalChance: 10 }
      },
      archer: {
        attributes: { agility: 5, strength: 2, intelligence: 1, vitality: -1, luck: 2 },
        combatStats: { attack: 4, speed: 5, criticalChance: 8, criticalDamage: 175 }
      },
      assassin: {
        attributes: { agility: 5, strength: 2, intelligence: 1, vitality: -2, luck: 3 },
        combatStats: { attack: 6, speed: 8, criticalChance: 12, criticalDamage: 200 }
      },
      paladin: {
        attributes: { vitality: 5, strength: 3, intelligence: 1, agility: -1, luck: 1 },
        combatStats: { attack: 3, defense: 8, health: { current: 130, maximum: 130 } }
      },
      priest: {
        attributes: { intelligence: 5, vitality: 3, strength: -1, agility: 1, luck: 2 },
        combatStats: { attack: 2, mana: { current: 100, maximum: 100 }, defense: 3 }
      }
    };

    const modifier = classModifiers[characterClass] || classModifiers.warrior;

    // Apply attribute modifiers
    Object.keys(modifier.attributes).forEach(attr => {
      baseStats.attributes[attr] += modifier.attributes[attr];
    });

    // Apply combat stat modifiers
    Object.keys(modifier.combatStats).forEach(stat => {
      if (typeof modifier.combatStats[stat] === 'object') {
        Object.keys(modifier.combatStats[stat]).forEach(subStat => {
          baseStats.combatStats[stat][subStat] = modifier.combatStats[stat][subStat];
        });
      } else {
        baseStats.combatStats[stat] += modifier.combatStats[stat];
      }
    });

    return baseStats;
  }

  // Recalculate combat stats based on attributes and equipment
  recalculateCombatStats(character) {
    const attrs = character.attributes;
    const equipment = character.equipment;

    // Base stats from attributes
    let baseHealth = 100 + (attrs.vitality * 10);
    let baseMana = 50 + (attrs.intelligence * 5);
    let baseAttack = 10 + (attrs.strength * 2) + (attrs.agility * 1);
    let baseDefense = 5 + (attrs.vitality * 1) + (attrs.strength * 0.5);
    let baseSpeed = 10 + (attrs.agility * 2);
    let baseCriticalChance = 5 + (attrs.luck * 0.5);
    let baseCriticalDamage = 150 + (attrs.luck * 2);

    // Apply equipment bonuses (simplified - would need item database)
    const equipmentBonuses = this.calculateEquipmentBonuses(equipment);

    // Update combat stats
    character.combatStats.health.maximum = Math.floor(baseHealth + equipmentBonuses.health);
    character.combatStats.mana.maximum = Math.floor(baseMana + equipmentBonuses.mana);
    character.combatStats.attack = Math.floor(baseAttack + equipmentBonuses.attack);
    character.combatStats.defense = Math.floor(baseDefense + equipmentBonuses.defense);
    character.combatStats.speed = Math.floor(baseSpeed + equipmentBonuses.speed);
    character.combatStats.criticalChance = Math.min(50, Math.floor(baseCriticalChance + equipmentBonuses.criticalChance));
    character.combatStats.criticalDamage = Math.floor(baseCriticalDamage + equipmentBonuses.criticalDamage);

    // Ensure current health/mana don't exceed maximum
    character.combatStats.health.current = Math.min(
      character.combatStats.health.current,
      character.combatStats.health.maximum
    );
    character.combatStats.mana.current = Math.min(
      character.combatStats.mana.current,
      character.combatStats.mana.maximum
    );
  }

  // Calculate equipment bonuses (simplified)
  calculateEquipmentBonuses(equipment) {
    const bonuses = {
      health: 0,
      mana: 0,
      attack: 0,
      defense: 0,
      speed: 0,
      criticalChance: 0,
      criticalDamage: 0
    };

    // This would normally query an items database
    // For now, return basic bonuses based on equipped items
    Object.values(equipment).forEach(itemId => {
      if (itemId) {
        // Simplified item bonuses - would be fetched from database
        bonuses.health += 10;
        bonuses.attack += 5;
        bonuses.defense += 3;
      }
    });

    return bonuses;
  }

  // Get character summary for list views
  getCharacterSummary(character) {
    return {
      id: character._id,
      name: character.name,
      level: character.level,
      class: character.class,
      combatPower: character.getCombatPower(),
      status: character.status,
      createdAt: character.createdAt,
      lastLoginAt: character.lastLoginAt
    };
  }

  // Get detailed character information
  getCharacterDetails(character) {
    return {
      id: character._id,
      name: character.name,
      level: character.level,
      experience: character.experience,
      class: character.class,
      attributes: character.attributes,
      combatStats: character.combatStats,
      equipment: character.equipment,
      inventory: character.inventory,
      skills: character.skills,
      location: character.location,
      status: character.status,
      blockchain: character.blockchain,
      totalStats: character.totalStats,
      combatPower: character.getCombatPower(),
      createdAt: character.createdAt,
      updatedAt: character.updatedAt,
      lastLoginAt: character.lastLoginAt
    };
  }

  // Learn a new skill
  async learnSkill(characterId, skillId, skillLevel = 1) {
    const character = await Character.findById(characterId);
    if (!character) {
      throw new Error('Character not found');
    }

    const existingSkill = character.skills.find(skill => skill.skillId === skillId);
    if (existingSkill) {
      existingSkill.level = Math.max(existingSkill.level, skillLevel);
    } else {
      character.skills.push({
        skillId,
        level: skillLevel,
        unlockedAt: new Date()
      });
    }

    return await character.save();
  }

  // Use a skill
  async useSkill(characterId, skillId) {
    const character = await Character.findById(characterId);
    if (!character) {
      throw new Error('Character not found');
    }

    const skill = character.skills.find(s => s.skillId === skillId);
    if (!skill) {
      throw new Error('Skill not learned');
    }

    // Skill usage logic would go here
    // This would typically involve mana cost, cooldowns, effects, etc.

    return character;
  }

  // Move character to new location
  async moveCharacter(characterId, newLocation) {
    const character = await Character.findById(characterId);
    if (!character) {
      throw new Error('Character not found');
    }

    character.location = newLocation;
    return await character.save();
  }

  // Restore character health/mana
  async restoreCharacter(characterId, healthAmount = null, manaAmount = null) {
    const character = await Character.findById(characterId);
    if (!character) {
      throw new Error('Character not found');
    }

    if (healthAmount !== null) {
      character.combatStats.health.current = Math.min(
        character.combatStats.health.maximum,
        character.combatStats.health.current + healthAmount
      );
    }

    if (manaAmount !== null) {
      character.combatStats.mana.current = Math.min(
        character.combatStats.mana.maximum,
        character.combatStats.mana.current + manaAmount
      );
    }

    return await character.save();
  }
}

module.exports = new CharacterService();
