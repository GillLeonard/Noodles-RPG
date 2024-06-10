const Battle = require('../models/Battle');
const Character = require('../models/Character');
const Dungeon = require('../models/Dungeon');
const battleService = require('../services/battleService');

// Create a new battle
const createBattle = async (req, res) => {
  try {
    const { battleType, participants, settings } = req.body;
    const creatorId = req.user.id;

    // Validate battle type
    const validTypes = ['pve', 'pvp', 'guild', 'dungeon', 'boss', 'arena'];
    if (!validTypes.includes(battleType)) {
      return res.status(400).json({ error: 'Invalid battle type' });
    }

    // Create battle
    const battle = await battleService.createBattle({
      battleType,
      participants,
      settings,
      creatorId
    });

    res.status(201).json({
      success: true,
      message: 'Battle created successfully',
      battle: battleService.getBattleSummary(battle)
    });
  } catch (error) {
    console.error('Error creating battle:', error);
    res.status(500).json({ error: 'Failed to create battle' });
  }
};

// Get battle details
const getBattle = async (req, res) => {
  try {
    const { battleId } = req.params;
    const playerId = req.user.id;

    const battle = await Battle.findOne({
      battleId: battleId,
      'participants.playerId': playerId
    }).populate('participants.playerId', 'username')
      .populate('participants.characterId', 'name level class');

    if (!battle) {
      return res.status(404).json({ error: 'Battle not found' });
    }

    res.json({
      success: true,
      battle: battleService.getBattleDetails(battle)
    });
  } catch (error) {
    console.error('Error fetching battle:', error);
    res.status(500).json({ error: 'Failed to fetch battle' });
  }
};

// Join battle
const joinBattle = async (req, res) => {
  try {
    const { battleId } = req.params;
    const { characterId } = req.body;
    const playerId = req.user.id;

    const battle = await Battle.findOne({
      battleId: battleId,
      status: 'pending'
    });

    if (!battle) {
      return res.status(404).json({ error: 'Battle not found or not joinable' });
    }

    // Check if player already in battle
    const existingParticipant = battle.participants.find(p => p.playerId.toString() === playerId);
    if (existingParticipant) {
      return res.status(400).json({ error: 'Player already in battle' });
    }

    // Add participant
    await battleService.addParticipant(battle, playerId, characterId);

    res.json({
      success: true,
      message: 'Joined battle successfully',
      battle: battleService.getBattleSummary(battle)
    });
  } catch (error) {
    console.error('Error joining battle:', error);
    res.status(500).json({ error: 'Failed to join battle' });
  }
};

// Start battle
const startBattle = async (req, res) => {
  try {
    const { battleId } = req.params;
    const playerId = req.user.id;

    const battle = await Battle.findOne({
      battleId: battleId,
      'participants.playerId': playerId
    });

    if (!battle) {
      return res.status(404).json({ error: 'Battle not found' });
    }

    if (battle.status !== 'pending') {
      return res.status(400).json({ error: 'Battle cannot be started' });
    }

    // Start battle
    await battleService.startBattle(battle);

    res.json({
      success: true,
      message: 'Battle started successfully',
      battle: battleService.getBattleDetails(battle)
    });
  } catch (error) {
    console.error('Error starting battle:', error);
    res.status(500).json({ error: 'Failed to start battle' });
  }
};

// Perform battle action
const performAction = async (req, res) => {
  try {
    const { battleId } = req.params;
    const { actionType, targetId, skillId, itemId } = req.body;
    const playerId = req.user.id;

    const battle = await Battle.findOne({
      battleId: battleId,
      'participants.playerId': playerId,
      status: 'active'
    });

    if (!battle) {
      return res.status(404).json({ error: 'Battle not found or not active' });
    }

    // Check if it's player's turn
    if (battle.currentPlayer.toString() !== playerId) {
      return res.status(400).json({ error: 'Not your turn' });
    }

    // Perform action
    const result = await battleService.performAction(battle, {
      playerId,
      actionType,
      targetId,
      skillId,
      itemId
    });

    res.json({
      success: true,
      message: 'Action performed successfully',
      result: result,
      battle: battleService.getBattleDetails(battle)
    });
  } catch (error) {
    console.error('Error performing action:', error);
    res.status(500).json({ error: 'Failed to perform action' });
  }
};

// Get battle list
const getBattles = async (req, res) => {
  try {
    const { status, battleType, page = 1, limit = 20 } = req.query;
    const playerId = req.user.id;

    const filter = { 'participants.playerId': playerId };
    if (status) filter.status = status;
    if (battleType) filter.battleType = battleType;

    const battles = await Battle.find(filter)
      .populate('participants.playerId', 'username')
      .populate('participants.characterId', 'name level class')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Battle.countDocuments(filter);

    res.json({
      success: true,
      battles: battles.map(battle => battleService.getBattleSummary(battle)),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching battles:', error);
    res.status(500).json({ error: 'Failed to fetch battles' });
  }
};

// End battle
const endBattle = async (req, res) => {
  try {
    const { battleId } = req.params;
    const { winnerId, isDraw = false } = req.body;
    const playerId = req.user.id;

    const battle = await Battle.findOne({
      battleId: battleId,
      'participants.playerId': playerId,
      status: 'active'
    });

    if (!battle) {
      return res.status(404).json({ error: 'Battle not found or not active' });
    }

    // End battle
    await battleService.endBattle(battle, winnerId, isDraw);

    res.json({
      success: true,
      message: 'Battle ended successfully',
      battle: battleService.getBattleDetails(battle)
    });
  } catch (error) {
    console.error('Error ending battle:', error);
    res.status(500).json({ error: 'Failed to end battle' });
  }
};

// Get battle statistics
const getBattleStats = async (req, res) => {
  try {
    const playerId = req.user.id;

    const stats = await battleService.getPlayerBattleStats(playerId);

    res.json({
      success: true,
      stats: stats
    });
  } catch (error) {
    console.error('Error fetching battle stats:', error);
    res.status(500).json({ error: 'Failed to fetch battle stats' });
  }
};

// Create dungeon battle
const createDungeonBattle = async (req, res) => {
  try {
    const { dungeonId, characterId } = req.body;
    const playerId = req.user.id;

    // Get dungeon
    const dungeon = await Dungeon.findOne({ dungeonId: dungeonId });
    if (!dungeon) {
      return res.status(404).json({ error: 'Dungeon not found' });
    }

    // Check if player can enter
    const character = await Character.findById(characterId);
    if (!character || character.playerId.toString() !== playerId) {
      return res.status(404).json({ error: 'Character not found' });
    }

    const canEnter = dungeon.canPlayerEnter(character.level);
    if (!canEnter.canEnter) {
      return res.status(400).json({ error: canEnter.reason });
    }

    // Create dungeon battle
    const battle = await battleService.createDungeonBattle({
      dungeon,
      characterId,
      playerId
    });

    res.status(201).json({
      success: true,
      message: 'Dungeon battle created successfully',
      battle: battleService.getBattleSummary(battle)
    });
  } catch (error) {
    console.error('Error creating dungeon battle:', error);
    res.status(500).json({ error: 'Failed to create dungeon battle' });
  }
};

// Get available dungeons
const getDungeons = async (req, res) => {
  try {
    const { difficulty, minLevel, maxLevel } = req.query;
    const playerId = req.user.id;

    const filter = { status: 'active' };
    if (difficulty) filter.difficulty = difficulty;
    if (minLevel) filter['level.min'] = { $lte: parseInt(minLevel) };
    if (maxLevel) filter['level.max'] = { $gte: parseInt(maxLevel) };

    const dungeons = await Dungeon.find(filter)
      .sort({ difficulty: 1, 'level.min': 1 });

    res.json({
      success: true,
      dungeons: dungeons.map(dungeon => dungeon.getSummary())
    });
  } catch (error) {
    console.error('Error fetching dungeons:', error);
    res.status(500).json({ error: 'Failed to fetch dungeons' });
  }
};

// Get dungeon details
const getDungeon = async (req, res) => {
  try {
    const { dungeonId } = req.params;

    const dungeon = await Dungeon.findOne({ dungeonId: dungeonId });
    if (!dungeon) {
      return res.status(404).json({ error: 'Dungeon not found' });
    }

    res.json({
      success: true,
      dungeon: dungeon.getSummary()
    });
  } catch (error) {
    console.error('Error fetching dungeon:', error);
    res.status(500).json({ error: 'Failed to fetch dungeon' });
  }
};

module.exports = {
  createBattle,
  getBattle,
  joinBattle,
  startBattle,
  performAction,
  getBattles,
  endBattle,
  getBattleStats,
  createDungeonBattle,
  getDungeons,
  getDungeon
};
