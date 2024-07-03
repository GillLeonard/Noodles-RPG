// Game state management for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Game state manager class
 */
class GameStateManager {
  constructor() {
    this.state = {
      // Server state
      server: {
        status: 'starting',
        uptime: 0,
        startTime: Date.now(),
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development'
      },
      
      // Game state
      game: {
        totalPlayers: 0,
        activePlayers: 0,
        totalCharacters: 0,
        activeBattles: 0,
        totalNFTs: 0,
        totalGuilds: 0,
        economy: {
          totalGold: 0,
          totalTokens: 0,
          marketVolume: 0
        }
      },
      
      // Player states
      players: new Map(),
      
      // Character states
      characters: new Map(),
      
      // Battle states
      battles: new Map(),
      
      // Guild states
      guilds: new Map(),
      
      // Market state
      market: {
        listings: new Map(),
        recentSales: [],
        priceHistory: new Map()
      }
    };
    
    this.initializeState();
  }

  /**
   * Initialize game state
   */
  initializeState() {
    this.state.server.status = 'running';
    this.state.server.startTime = Date.now();
    
    // Start state update interval
    setInterval(() => {
      this.updateState();
    }, 30000); // Update every 30 seconds
    
    logger.info('Game state manager initialized');
  }

  /**
   * Update game state
   */
  updateState() {
    try {
      // Update server uptime
      this.state.server.uptime = Date.now() - this.state.server.startTime;
      
      // Update active players count
      this.state.game.activePlayers = this.state.players.size;
      
      // Update active battles count
      this.state.game.activeBattles = this.state.battles.size;
      
      // Update total guilds count
      this.state.game.totalGuilds = this.state.guilds.size;
      
      // Emit state update event
      eventManager.emit('state.updated', {
        timestamp: new Date(),
        state: this.getState()
      });
      
    } catch (error) {
      logger.error('Failed to update game state', { error: error.message });
    }
  }

  /**
   * Get current state
   */
  getState() {
    return { ...this.state };
  }

  /**
   * Get server state
   */
  getServerState() {
    return { ...this.state.server };
  }

  /**
   * Get game state
   */
  getGameState() {
    return { ...this.state.game };
  }

  /**
   * Add player to state
   */
  addPlayer(playerId, playerData) {
    this.state.players.set(playerId, {
      ...playerData,
      lastSeen: Date.now(),
      isOnline: true
    });
    
    this.state.game.totalPlayers++;
    this.state.game.activePlayers++;
    
    eventManager.emit('player.added', {
      playerId,
      playerData,
      timestamp: new Date()
    });
  }

  /**
   * Remove player from state
   */
  removePlayer(playerId) {
    if (this.state.players.has(playerId)) {
      this.state.players.delete(playerId);
      this.state.game.activePlayers--;
      
      eventManager.emit('player.removed', {
        playerId,
        timestamp: new Date()
      });
    }
  }

  /**
   * Update player state
   */
  updatePlayer(playerId, updates) {
    if (this.state.players.has(playerId)) {
      const player = this.state.players.get(playerId);
      this.state.players.set(playerId, {
        ...player,
        ...updates,
        lastSeen: Date.now()
      });
      
      eventManager.emit('player.updated', {
        playerId,
        updates,
        timestamp: new Date()
      });
    }
  }

  /**
   * Add character to state
   */
  addCharacter(characterId, characterData) {
    this.state.characters.set(characterId, {
      ...characterData,
      lastUpdated: Date.now()
    });
    
    this.state.game.totalCharacters++;
    
    eventManager.emit('character.added', {
      characterId,
      characterData,
      timestamp: new Date()
    });
  }

  /**
   * Update character state
   */
  updateCharacter(characterId, updates) {
    if (this.state.characters.has(characterId)) {
      const character = this.state.characters.get(characterId);
      this.state.characters.set(characterId, {
        ...character,
        ...updates,
        lastUpdated: Date.now()
      });
      
      eventManager.emit('character.updated', {
        characterId,
        updates,
        timestamp: new Date()
      });
    }
  }

  /**
   * Add battle to state
   */
  addBattle(battleId, battleData) {
    this.state.battles.set(battleId, {
      ...battleData,
      startTime: Date.now(),
      status: 'active'
    });
    
    this.state.game.activeBattles++;
    
    eventManager.emit('battle.added', {
      battleId,
      battleData,
      timestamp: new Date()
    });
  }

  /**
   * Update battle state
   */
  updateBattle(battleId, updates) {
    if (this.state.battles.has(battleId)) {
      const battle = this.state.battles.get(battleId);
      this.state.battles.set(battleId, {
        ...battle,
        ...updates,
        lastUpdated: Date.now()
      });
      
      eventManager.emit('battle.updated', {
        battleId,
        updates,
        timestamp: new Date()
      });
    }
  }

  /**
   * Remove battle from state
   */
  removeBattle(battleId) {
    if (this.state.battles.has(battleId)) {
      this.state.battles.delete(battleId);
      this.state.game.activeBattles--;
      
      eventManager.emit('battle.removed', {
        battleId,
        timestamp: new Date()
      });
    }
  }

  /**
   * Add guild to state
   */
  addGuild(guildId, guildData) {
    this.state.guilds.set(guildId, {
      ...guildData,
      createdAt: Date.now()
    });
    
    this.state.game.totalGuilds++;
    
    eventManager.emit('guild.added', {
      guildId,
      guildData,
      timestamp: new Date()
    });
  }

  /**
   * Update guild state
   */
  updateGuild(guildId, updates) {
    if (this.state.guilds.has(guildId)) {
      const guild = this.state.guilds.get(guildId);
      this.state.guilds.set(guildId, {
        ...guild,
        ...updates,
        lastUpdated: Date.now()
      });
      
      eventManager.emit('guild.updated', {
        guildId,
        updates,
        timestamp: new Date()
      });
    }
  }

  /**
   * Add market listing
   */
  addMarketListing(listingId, listingData) {
    this.state.market.listings.set(listingId, {
      ...listingData,
      listedAt: Date.now()
    });
    
    eventManager.emit('market.listing_added', {
      listingId,
      listingData,
      timestamp: new Date()
    });
  }

  /**
   * Remove market listing
   */
  removeMarketListing(listingId) {
    if (this.state.market.listings.has(listingId)) {
      this.state.market.listings.delete(listingId);
      
      eventManager.emit('market.listing_removed', {
        listingId,
        timestamp: new Date()
      });
    }
  }

  /**
   * Add market sale
   */
  addMarketSale(saleData) {
    this.state.market.recentSales.unshift({
      ...saleData,
      soldAt: Date.now()
    });
    
    // Keep only last 100 sales
    if (this.state.market.recentSales.length > 100) {
      this.state.market.recentSales = this.state.market.recentSales.slice(0, 100);
    }
    
    // Update market volume
    this.state.game.economy.marketVolume += saleData.price;
    
    eventManager.emit('market.sale_completed', {
      saleData,
      timestamp: new Date()
    });
  }

  /**
   * Get player state
   */
  getPlayerState(playerId) {
    return this.state.players.get(playerId);
  }

  /**
   * Get character state
   */
  getCharacterState(characterId) {
    return this.state.characters.get(characterId);
  }

  /**
   * Get battle state
   */
  getBattleState(battleId) {
    return this.state.battles.get(battleId);
  }

  /**
   * Get guild state
   */
  getGuildState(guildId) {
    return this.state.guilds.get(guildId);
  }

  /**
   * Get market state
   */
  getMarketState() {
    return {
      listings: Array.from(this.state.market.listings.values()),
      recentSales: this.state.market.recentSales,
      totalListings: this.state.market.listings.size
    };
  }

  /**
   * Get online players
   */
  getOnlinePlayers() {
    return Array.from(this.state.players.values()).filter(player => player.isOnline);
  }

  /**
   * Get active battles
   */
  getActiveBattles() {
    return Array.from(this.state.battles.values()).filter(battle => battle.status === 'active');
  }

  /**
   * Get guild members
   */
  getGuildMembers(guildId) {
    const guild = this.state.guilds.get(guildId);
    return guild ? guild.members : [];
  }

  /**
   * Check if player is online
   */
  isPlayerOnline(playerId) {
    const player = this.state.players.get(playerId);
    return player ? player.isOnline : false;
  }

  /**
   * Check if battle is active
   */
  isBattleActive(battleId) {
    const battle = this.state.battles.get(battleId);
    return battle ? battle.status === 'active' : false;
  }

  /**
   * Get state statistics
   */
  getStateStatistics() {
    return {
      server: this.state.server,
      game: this.state.game,
      players: {
        total: this.state.players.size,
        online: this.getOnlinePlayers().length
      },
      characters: {
        total: this.state.characters.size
      },
      battles: {
        total: this.state.battles.size,
        active: this.getActiveBattles().length
      },
      guilds: {
        total: this.state.guilds.size
      },
      market: {
        listings: this.state.market.listings.size,
        recentSales: this.state.market.recentSales.length
      }
    };
  }

  /**
   * Reset state (for testing)
   */
  resetState() {
    this.state.players.clear();
    this.state.characters.clear();
    this.state.battles.clear();
    this.state.guilds.clear();
    this.state.market.listings.clear();
    this.state.market.recentSales = [];
    
    this.state.game.totalPlayers = 0;
    this.state.game.activePlayers = 0;
    this.state.game.totalCharacters = 0;
    this.state.game.activeBattles = 0;
    this.state.game.totalGuilds = 0;
    this.state.game.economy.marketVolume = 0;
    
    logger.info('Game state reset');
  }
}

/**
 * Create game state manager instance
 */
const gameStateManager = new GameStateManager();

module.exports = {
  GameStateManager,
  gameStateManager
};
