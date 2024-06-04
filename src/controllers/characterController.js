const Character = require('../models/Character');
const Player = require('../models/Player');
const characterService = require('../services/characterService');

// Create a new character
const createCharacter = async (req, res) => {
  try {
    const { name, class: characterClass } = req.body;
    const playerId = req.user.id;

    // Check if player exists and can create character
    const player = await Player.findById(playerId);
    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    if (!player.canCreateCharacter()) {
      return res.status(400).json({ 
        error: 'Maximum character limit reached (5 characters per player)' 
      });
    }

    // Check if character name is available
    const existingCharacter = await Character.findOne({ name });
    if (existingCharacter) {
      return res.status(400).json({ error: 'Character name already taken' });
    }

    // Create character
    const character = await characterService.createCharacter({
      name,
      class: characterClass,
      playerId
    });

    // Update player stats
    player.stats.charactersCreated += 1;
    await player.save();

    res.status(201).json({
      success: true,
      message: 'Character created successfully',
      character: characterService.getCharacterSummary(character)
    });
  } catch (error) {
    console.error('Error creating character:', error);
    res.status(500).json({ error: 'Failed to create character' });
  }
};

// Get character details
const getCharacter = async (req, res) => {
  try {
    const { characterId } = req.params;
    const playerId = req.user.id;

    const character = await Character.findOne({
      _id: characterId,
      playerId: playerId
    });

    if (!character) {
      return res.status(404).json({ error: 'Character not found' });
    }

    res.json({
      success: true,
      character: characterService.getCharacterDetails(character)
    });
  } catch (error) {
    console.error('Error fetching character:', error);
    res.status(500).json({ error: 'Failed to fetch character' });
  }
};

// Get all characters for a player
const getPlayerCharacters = async (req, res) => {
  try {
    const playerId = req.user.id;

    const characters = await Character.find({
      playerId: playerId,
      status: 'active'
    }).select('name level class createdAt lastLoginAt');

    res.json({
      success: true,
      characters: characters.map(char => characterService.getCharacterSummary(char))
    });
  } catch (error) {
    console.error('Error fetching player characters:', error);
    res.status(500).json({ error: 'Failed to fetch characters' });
  }
};

// Update character attributes
const updateCharacterAttributes = async (req, res) => {
  try {
    const { characterId } = req.params;
    const { attributes } = req.body;
    const playerId = req.user.id;

    const character = await Character.findOne({
      _id: characterId,
      playerId: playerId
    });

    if (!character) {
      return res.status(404).json({ error: 'Character not found' });
    }

    // Validate attribute points
    const totalPoints = Object.values(attributes).reduce((sum, val) => sum + val, 0);
    const availablePoints = character.level * 2; // 2 points per level

    if (totalPoints > availablePoints) {
      return res.status(400).json({ 
        error: 'Not enough attribute points available' 
      });
    }

    // Update attributes
    Object.keys(attributes).forEach(attr => {
      if (character.attributes[attr] !== undefined) {
        character.attributes[attr] = Math.max(1, Math.min(100, attributes[attr]));
      }
    });

    // Recalculate combat stats
    characterService.recalculateCombatStats(character);
    await character.save();

    res.json({
      success: true,
      message: 'Character attributes updated successfully',
      character: characterService.getCharacterDetails(character)
    });
  } catch (error) {
    console.error('Error updating character attributes:', error);
    res.status(500).json({ error: 'Failed to update character attributes' });
  }
};

// Add experience to character
const addExperience = async (req, res) => {
  try {
    const { characterId } = req.params;
    const { amount } = req.body;
    const playerId = req.user.id;

    const character = await Character.findOne({
      _id: characterId,
      playerId: playerId
    });

    if (!character) {
      return res.status(404).json({ error: 'Character not found' });
    }

    const result = character.addExperience(amount);
    await character.save();

    // Update player total experience
    const player = await Player.findById(playerId);
    player.stats.totalExperience += amount;
    await player.save();

    res.json({
      success: true,
      message: 'Experience added successfully',
      leveledUp: result.leveledUp,
      newLevel: result.newLevel || result.currentLevel,
      character: characterService.getCharacterDetails(character)
    });
  } catch (error) {
    console.error('Error adding experience:', error);
    res.status(500).json({ error: 'Failed to add experience' });
  }
};

// Equip item
const equipItem = async (req, res) => {
  try {
    const { characterId } = req.params;
    const { itemId, slot } = req.body;
    const playerId = req.user.id;

    const character = await Character.findOne({
      _id: characterId,
      playerId: playerId
    });

    if (!character) {
      return res.status(404).json({ error: 'Character not found' });
    }

    // Check if item exists in inventory
    const inventoryItem = character.inventory.find(item => item.itemId === itemId);
    if (!inventoryItem) {
      return res.status(400).json({ error: 'Item not found in inventory' });
    }

    // Validate slot
    const validSlots = ['helmet', 'armor', 'weapon', 'shield', 'boots', 'accessory'];
    if (!validSlots.includes(slot)) {
      return res.status(400).json({ error: 'Invalid equipment slot' });
    }

    // Equip item
    character.equipment[slot] = itemId;
    inventoryItem.quantity -= 1;

    // Remove item from inventory if quantity is 0
    if (inventoryItem.quantity <= 0) {
      character.inventory = character.inventory.filter(item => item.itemId !== itemId);
    }

    // Recalculate combat stats
    characterService.recalculateCombatStats(character);
    await character.save();

    res.json({
      success: true,
      message: 'Item equipped successfully',
      character: characterService.getCharacterDetails(character)
    });
  } catch (error) {
    console.error('Error equipping item:', error);
    res.status(500).json({ error: 'Failed to equip item' });
  }
};

// Unequip item
const unequipItem = async (req, res) => {
  try {
    const { characterId } = req.params;
    const { slot } = req.body;
    const playerId = req.user.id;

    const character = await Character.findOne({
      _id: characterId,
      playerId: playerId
    });

    if (!character) {
      return res.status(404).json({ error: 'Character not found' });
    }

    const validSlots = ['helmet', 'armor', 'weapon', 'shield', 'boots', 'accessory'];
    if (!validSlots.includes(slot)) {
      return res.status(400).json({ error: 'Invalid equipment slot' });
    }

    const itemId = character.equipment[slot];
    if (!itemId) {
      return res.status(400).json({ error: 'No item equipped in this slot' });
    }

    // Add item back to inventory
    const existingItem = character.inventory.find(item => item.itemId === itemId);
    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      character.inventory.push({
        itemId: itemId,
        quantity: 1
      });
    }

    // Unequip item
    character.equipment[slot] = null;

    // Recalculate combat stats
    characterService.recalculateCombatStats(character);
    await character.save();

    res.json({
      success: true,
      message: 'Item unequipped successfully',
      character: characterService.getCharacterDetails(character)
    });
  } catch (error) {
    console.error('Error unequipping item:', error);
    res.status(500).json({ error: 'Failed to unequip item' });
  }
};

// Delete character
const deleteCharacter = async (req, res) => {
  try {
    const { characterId } = req.params;
    const playerId = req.user.id;

    const character = await Character.findOne({
      _id: characterId,
      playerId: playerId
    });

    if (!character) {
      return res.status(404).json({ error: 'Character not found' });
    }

    // Soft delete - mark as deleted
    character.status = 'deleted';
    await character.save();

    res.json({
      success: true,
      message: 'Character deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting character:', error);
    res.status(500).json({ error: 'Failed to delete character' });
  }
};

module.exports = {
  createCharacter,
  getCharacter,
  getPlayerCharacters,
  updateCharacterAttributes,
  addExperience,
  equipItem,
  unequipItem,
  deleteCharacter
};
