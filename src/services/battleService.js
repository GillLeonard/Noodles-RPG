const Battle = require('../models/Battle');
const Character = require('../models/Character');
const Dungeon = require('../models/Dungeon');
const Player = require('../models/Player');

class BattleService {
  // Create a new battle
  async createBattle({ battleType, participants, settings, creatorId }) {
    try {
      const battle = new Battle({
        battleType,
        participants: participants || [],
        settings: settings || {}
      });

      // Add creator as participant if not already included
      const hasCreator = participants?.some(p => p.playerId.toString() === creatorId);
      if (!hasCreator) {
        battle.addParticipant(creatorId, participants?.[0]?.characterId);
      }

      return await battle.save();
    } catch (error) {
      console.error('Error creating battle:', error);
      throw error;
    }
  }

  // Add participant to battle
  async addParticipant(battle, playerId, characterId) {
    try {
      // Check if character belongs to player
      const character = await Character.findOne({
        _id: characterId,
        playerId: playerId
      });

      if (!character) {
        throw new Error('Character not found or does not belong to player');
      }

      // Add participant
      battle.addParticipant(playerId, characterId);
      return await battle.save();
    } catch (error) {
      console.error('Error adding participant:', error);
      throw error;
    }
  }

  // Start battle
  async startBattle(battle) {
    try {
      if (battle.status !== 'pending') {
        throw new Error('Battle cannot be started');
      }

      if (battle.participants.length < 2) {
        throw new Error('Not enough participants to start battle');
      }

      battle.startBattle();
      return await battle.save();
    } catch (error) {
      console.error('Error starting battle:', error);
      throw error;
    }
  }

  // Perform battle action
  async performAction(battle, action) {
    try {
      const { playerId, actionType, targetId, skillId, itemId } = action;

      // Validate action
      const validation = await this.validateAction(battle, action);
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      // Calculate action result
      const result = await this.calculateActionResult(battle, action);

      // Add action to battle log
      battle.addAction({
        playerId,
        actionType,
        targetId,
        skillId,
        itemId,
        damage: result.damage,
        healing: result.healing,
        effects: result.effects,
        success: result.success,
        critical: result.critical
      });

      // Check if battle should end
      const battleResult = await this.checkBattleEnd(battle);
      if (battleResult.shouldEnd) {
        battle.endBattle(battleResult.winner, battleResult.isDraw);
        await this.processBattleRewards(battle);
      } else {
        battle.advanceTurn();
      }

      await battle.save();
      return result;
    } catch (error) {
      console.error('Error performing action:', error);
      throw error;
    }
  }

  // End battle
  async endBattle(battle, winnerId, isDraw = false) {
    try {
      battle.endBattle(winnerId, isDraw);
      await this.processBattleRewards(battle);
      return await battle.save();
    } catch (error) {
      console.error('Error ending battle:', error);
      throw error;
    }
  }

  // Create dungeon battle
  async createDungeonBattle({ dungeon, characterId, playerId }) {
    try {
      const battle = new Battle({
        battleType: 'dungeon',
        participants: [{
          playerId,
          characterId,
          team: 'red'
        }],
        settings: {
          maxDuration: 1800, // 30 minutes
          turnTimeLimit: 30,
          allowSpectators: true,
          isRanked: false,
          entryFee: dungeon.requirements.entryFee,
          rewardMultiplier: this.getDifficultyMultiplier(dungeon.difficulty)
        },
        dungeon: {
          dungeonId: dungeon.dungeonId,
          difficulty: dungeon.difficulty,
          floor: 1,
          bossId: null
        }
      });

      return await battle.save();
    } catch (error) {
      console.error('Error creating dungeon battle:', error);
      throw error;
    }
  }

  // Validate action
  async validateAction(battle, action) {
    const { playerId, actionType, targetId, skillId, itemId } = action;

    // Check if it's player's turn
    if (battle.currentPlayer.toString() !== playerId) {
      return { valid: false, error: 'Not your turn' };
    }

    // Check if battle is active
    if (battle.status !== 'active') {
      return { valid: false, error: 'Battle is not active' };
    }

    // Check if turn has timed out
    if (battle.isTimedOut()) {
      return { valid: false, error: 'Turn has timed out' };
    }

    // Validate action type
    const validActions = ['attack', 'defend', 'skill', 'item', 'flee', 'wait'];
    if (!validActions.includes(actionType)) {
      return { valid: false, error: 'Invalid action type' };
    }

    // Validate target for targeted actions
    if (['attack', 'skill'].includes(actionType) && !targetId) {
      return { valid: false, error: 'Target required for this action' };
    }

    return { valid: true };
  }

  // Calculate action result
  async calculateActionResult(battle, action) {
    const { playerId, actionType, targetId, skillId, itemId } = action;

    // Get participant data
    const participant = battle.participants.find(p => p.playerId.toString() === playerId);
    const character = await Character.findById(participant.characterId);

    let result = {
      damage: 0,
      healing: 0,
      effects: [],
      success: true,
      critical: false
    };

    switch (actionType) {
      case 'attack':
        result = await this.calculateAttack(character, targetId, battle);
        break;
      case 'defend':
        result = await this.calculateDefend(character);
        break;
      case 'skill':
        result = await this.calculateSkill(character, skillId, targetId, battle);
        break;
      case 'item':
        result = await this.calculateItem(character, itemId, targetId, battle);
        break;
      case 'flee':
        result = await this.calculateFlee(character, battle);
        break;
      case 'wait':
        result = { success: true };
        break;
    }

    return result;
  }

  // Calculate attack result
  async calculateAttack(attacker, targetId, battle) {
    const target = battle.participants.find(p => p.playerId.toString() === targetId);
    if (!target) {
      return { success: false, error: 'Target not found' };
    }

    const targetCharacter = await Character.findById(target.characterId);
    if (!targetCharacter) {
      return { success: false, error: 'Target character not found' };
    }

    // Calculate damage
    const baseDamage = attacker.combatStats.attack;
    const defense = targetCharacter.combatStats.defense;
    const damage = Math.max(1, baseDamage - defense);

    // Check for critical hit
    const criticalChance = attacker.combatStats.criticalChance;
    const isCritical = Math.random() < (criticalChance / 100);
    const finalDamage = isCritical ? Math.floor(damage * (attacker.combatStats.criticalDamage / 100)) : damage;

    // Apply damage to target
    targetCharacter.combatStats.health.current = Math.max(0, targetCharacter.combatStats.health.current - finalDamage);

    return {
      damage: finalDamage,
      critical: isCritical,
      success: true
    };
  }

  // Calculate defend result
  async calculateDefend(character) {
    // Defend action increases defense for next turn
    return {
      effects: [{
        type: 'defense_buff',
        value: 10,
        duration: 1
      }],
      success: true
    };
  }

  // Calculate skill result
  async calculateSkill(character, skillId, targetId, battle) {
    // This would integrate with skill system
    // For now, return basic skill effect
    return {
      damage: 20,
      healing: 0,
      effects: [],
      success: true,
      critical: false
    };
  }

  // Calculate item result
  async calculateItem(character, itemId, targetId, battle) {
    // This would integrate with item system
    // For now, return basic item effect
    return {
      damage: 0,
      healing: 30,
      effects: [],
      success: true
    };
  }

  // Calculate flee result
  async calculateFlee(character, battle) {
    // Flee has a chance to succeed based on character speed
    const fleeChance = character.combatStats.speed / 100;
    const success = Math.random() < fleeChance;

    if (success) {
      battle.status = 'completed';
      battle.results.isDraw = true;
    }

    return {
      success: success,
      message: success ? 'Successfully fled from battle' : 'Failed to flee from battle'
    };
  }

  // Check if battle should end
  async checkBattleEnd(battle) {
    // Check if any participant is defeated
    for (const participant of battle.participants) {
      const character = await Character.findById(participant.characterId);
      if (character.combatStats.health.current <= 0) {
        // Find winner (other team)
        const winner = battle.participants.find(p => p.team !== participant.team);
        return {
          shouldEnd: true,
          winner: winner?.playerId,
          isDraw: false
        };
      }
    }

    // Check if battle has timed out
    if (battle.isTimedOut()) {
      return {
        shouldEnd: true,
        winner: null,
        isDraw: true
      };
    }

    return { shouldEnd: false };
  }

  // Process battle rewards
  async processBattleRewards(battle) {
    try {
      battle.calculateRewards();

      // Distribute rewards to participants
      for (const reward of battle.rewards) {
        const player = await Player.findById(reward.playerId);
        if (player) {
          // Add experience
          player.stats.totalExperience += reward.experience;
          
          // Add coins
          player.tokens.utility += reward.coins;
          
          // Add achievements
          for (const achievement of reward.achievements) {
            player.addAchievement(achievement.achievementId, achievement.progress);
          }
          
          await player.save();
        }

        // Add experience to character
        const character = await Character.findById(battle.participants.find(p => p.playerId.toString() === reward.playerId.toString())?.characterId);
        if (character) {
          character.addExperience(reward.experience);
          await character.save();
        }
      }

      return battle.rewards;
    } catch (error) {
      console.error('Error processing battle rewards:', error);
      throw error;
    }
  }

  // Get difficulty multiplier
  getDifficultyMultiplier(difficulty) {
    const multipliers = {
      easy: 0.8,
      normal: 1.0,
      hard: 1.5,
      nightmare: 2.0
    };
    return multipliers[difficulty] || 1.0;
  }

  // Get battle summary
  getBattleSummary(battle) {
    return {
      battleId: battle.battleId,
      battleType: battle.battleType,
      status: battle.status,
      participants: battle.participants.map(p => ({
        playerId: p.playerId,
        characterId: p.characterId,
        team: p.team,
        isAI: p.isAI
      })),
      currentTurn: battle.currentTurn,
      currentPlayer: battle.currentPlayer,
      settings: battle.settings,
      results: battle.results,
      createdAt: battle.createdAt,
      startedAt: battle.startedAt,
      completedAt: battle.completedAt
    };
  }

  // Get battle details
  getBattleDetails(battle) {
    return {
      battleId: battle.battleId,
      battleType: battle.battleType,
      status: battle.status,
      participants: battle.participants,
      currentTurn: battle.currentTurn,
      currentPlayer: battle.currentPlayer,
      turnStartTime: battle.turnStartTime,
      actions: battle.actions,
      settings: battle.settings,
      results: battle.results,
      rewards: battle.rewards,
      dungeon: battle.dungeon,
      arena: battle.arena,
      spectators: battle.spectators,
      blockchain: battle.blockchain,
      createdAt: battle.createdAt,
      startedAt: battle.startedAt,
      completedAt: battle.completedAt
    };
  }

  // Get player battle statistics
  async getPlayerBattleStats(playerId) {
    try {
      const stats = await Battle.aggregate([
        { $match: { 'participants.playerId': playerId } },
        {
          $group: {
            _id: null,
            totalBattles: { $sum: 1 },
            battlesWon: {
              $sum: {
                $cond: [
                  { $eq: ['$results.winner', playerId] },
                  1,
                  0
                ]
              }
            },
            battlesLost: {
              $sum: {
                $cond: [
                  { $and: [
                    { $ne: ['$results.winner', null] },
                    { $ne: ['$results.winner', playerId] },
                    { $eq: ['$results.isDraw', false] }
                  ]},
                  1,
                  0
                ]
              }
            },
            battlesDraw: {
              $sum: {
                $cond: [
                  { $eq: ['$results.isDraw', true] },
                  1,
                  0
                ]
              }
            },
            averageDuration: { $avg: '$results.duration' },
            totalExperience: { $sum: { $sum: '$rewards.experience' } },
            totalCoins: { $sum: { $sum: '$rewards.coins' } }
          }
        }
      ]);

      const result = stats[0] || {
        totalBattles: 0,
        battlesWon: 0,
        battlesLost: 0,
        battlesDraw: 0,
        averageDuration: 0,
        totalExperience: 0,
        totalCoins: 0
      };

      result.winRate = result.totalBattles > 0 ? 
        (result.battlesWon / result.totalBattles * 100).toFixed(2) : 0;

      return result;
    } catch (error) {
      console.error('Error getting player battle stats:', error);
      throw error;
    }
  }
}

module.exports = new BattleService();
