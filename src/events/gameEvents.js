// Game events system for the Noodles RPG game

const { eventManager, EVENT_TYPES } = require('../utils/events');
const { logger } = require('../utils/logger');

/**
 * Game event handlers
 */
class GameEventHandler {
  constructor() {
    this.setupEventHandlers();
  }

  /**
   * Setup all event handlers
   */
  setupEventHandlers() {
    // Character events
    eventManager.registerHandler(EVENT_TYPES.CHARACTER_CREATED, this.handleCharacterCreated.bind(this));
    eventManager.registerHandler(EVENT_TYPES.CHARACTER_LEVEL_UP, this.handleCharacterLevelUp.bind(this));
    eventManager.registerHandler(EVENT_TYPES.CHARACTER_DIED, this.handleCharacterDied.bind(this));
    
    // Battle events
    eventManager.registerHandler(EVENT_TYPES.BATTLE_STARTED, this.handleBattleStarted.bind(this));
    eventManager.registerHandler(EVENT_TYPES.BATTLE_ENDED, this.handleBattleEnded.bind(this));
    eventManager.registerHandler(EVENT_TYPES.BATTLE_ACTION, this.handleBattleAction.bind(this));
    
    // NFT events
    eventManager.registerHandler(EVENT_TYPES.NFT_MINTED, this.handleNFTMinted.bind(this));
    eventManager.registerHandler(EVENT_TYPES.NFT_TRANSFERRED, this.handleNFTTransferred.bind(this));
    eventManager.registerHandler(EVENT_TYPES.NFT_SOLD, this.handleNFTSold.bind(this));
    
    // Token events
    eventManager.registerHandler(EVENT_TYPES.TOKEN_TRANSFERRED, this.handleTokenTransferred.bind(this));
    eventManager.registerHandler(EVENT_TYPES.TOKEN_STAKED, this.handleTokenStaked.bind(this));
    
    // Guild events
    eventManager.registerHandler(EVENT_TYPES.GUILD_CREATED, this.handleGuildCreated.bind(this));
    eventManager.registerHandler(EVENT_TYPES.GUILD_JOINED, this.handleGuildJoined.bind(this));
    
    // Social events
    eventManager.registerHandler(EVENT_TYPES.FRIEND_REQUEST_SENT, this.handleFriendRequestSent.bind(this));
    eventManager.registerHandler(EVENT_TYPES.FRIEND_REQUEST_ACCEPTED, this.handleFriendRequestAccepted.bind(this));
  }

  /**
   * Handle character created event
   */
  handleCharacterCreated(eventData) {
    const { characterId, playerId, character } = eventData.data;
    
    logger.info('Character created', {
      characterId,
      playerId,
      characterName: character.name,
      characterClass: character.class
    });
    
    // Send welcome message
    this.sendNotification(playerId, {
      type: 'character_created',
      message: `Welcome to Noodles RPG, ${character.name}!`,
      data: { characterId, characterName: character.name }
    });
    
    // Award starting items
    this.awardStartingItems(characterId);
  }

  /**
   * Handle character level up event
   */
  handleCharacterLevelUp(eventData) {
    const { characterId, playerId, newLevel, oldLevel } = eventData.data;
    
    logger.info('Character leveled up', {
      characterId,
      playerId,
      newLevel,
      oldLevel
    });
    
    // Send level up notification
    this.sendNotification(playerId, {
      type: 'level_up',
      message: `Congratulations! You reached level ${newLevel}!`,
      data: { characterId, newLevel, oldLevel }
    });
    
    // Award level up rewards
    this.awardLevelUpRewards(characterId, newLevel);
  }

  /**
   * Handle character died event
   */
  handleCharacterDied(eventData) {
    const { characterId, playerId, cause, location } = eventData.data;
    
    logger.info('Character died', {
      characterId,
      playerId,
      cause,
      location
    });
    
    // Send death notification
    this.sendNotification(playerId, {
      type: 'character_died',
      message: `Your character has died! Cause: ${cause}`,
      data: { characterId, cause, location }
    });
    
    // Apply death penalties
    this.applyDeathPenalties(characterId);
  }

  /**
   * Handle battle started event
   */
  handleBattleStarted(eventData) {
    const { battleId, type, participants } = eventData.data;
    
    logger.info('Battle started', {
      battleId,
      type,
      participantCount: participants.length
    });
    
    // Notify all participants
    participants.forEach(participantId => {
      this.sendNotification(participantId, {
        type: 'battle_started',
        message: 'A battle has begun!',
        data: { battleId, type }
      });
    });
  }

  /**
   * Handle battle ended event
   */
  handleBattleEnded(eventData) {
    const { battleId, winner, participants, rewards } = eventData.data;
    
    logger.info('Battle ended', {
      battleId,
      winner,
      participantCount: participants.length
    });
    
    // Notify all participants
    participants.forEach(participantId => {
      const isWinner = participantId === winner;
      this.sendNotification(participantId, {
        type: 'battle_ended',
        message: isWinner ? 'Victory!' : 'Defeat!',
        data: { battleId, winner, isWinner, rewards }
      });
    });
  }

  /**
   * Handle battle action event
   */
  handleBattleAction(eventData) {
    const { battleId, actorId, action, targetId, damage } = eventData.data;
    
    logger.debug('Battle action', {
      battleId,
      actorId,
      action,
      targetId,
      damage
    });
    
    // Notify battle participants about action
    this.broadcastToBattle(battleId, {
      type: 'battle_action',
      data: { actorId, action, targetId, damage }
    });
  }

  /**
   * Handle NFT minted event
   */
  handleNFTMinted(eventData) {
    const { nftId, ownerId, assetType, metadataURI } = eventData.data;
    
    logger.info('NFT minted', {
      nftId,
      ownerId,
      assetType,
      metadataURI
    });
    
    // Send NFT minted notification
    this.sendNotification(ownerId, {
      type: 'nft_minted',
      message: `New ${assetType} NFT minted!`,
      data: { nftId, assetType, metadataURI }
    });
  }

  /**
   * Handle NFT transferred event
   */
  handleNFTTransferred(eventData) {
    const { nftId, fromPlayerId, toPlayerId, assetType } = eventData.data;
    
    logger.info('NFT transferred', {
      nftId,
      fromPlayerId,
      toPlayerId,
      assetType
    });
    
    // Notify both players
    this.sendNotification(fromPlayerId, {
      type: 'nft_transferred',
      message: `You transferred ${assetType} NFT`,
      data: { nftId, toPlayerId, assetType }
    });
    
    this.sendNotification(toPlayerId, {
      type: 'nft_received',
      message: `You received ${assetType} NFT`,
      data: { nftId, fromPlayerId, assetType }
    });
  }

  /**
   * Handle NFT sold event
   */
  handleNFTSold(eventData) {
    const { nftId, sellerId, buyerId, price, assetType } = eventData.data;
    
    logger.info('NFT sold', {
      nftId,
      sellerId,
      buyerId,
      price,
      assetType
    });
    
    // Notify both players
    this.sendNotification(sellerId, {
      type: 'nft_sold',
      message: `Your ${assetType} NFT sold for ${price} gold!`,
      data: { nftId, price, assetType }
    });
    
    this.sendNotification(buyerId, {
      type: 'nft_purchased',
      message: `You purchased ${assetType} NFT for ${price} gold!`,
      data: { nftId, price, assetType }
    });
  }

  /**
   * Handle token transferred event
   */
  handleTokenTransferred(eventData) {
    const { tokenId, fromPlayerId, toPlayerId, amount } = eventData.data;
    
    logger.info('Token transferred', {
      tokenId,
      fromPlayerId,
      toPlayerId,
      amount
    });
    
    // Notify both players
    this.sendNotification(fromPlayerId, {
      type: 'token_sent',
      message: `You sent ${amount} tokens`,
      data: { tokenId, toPlayerId, amount }
    });
    
    this.sendNotification(toPlayerId, {
      type: 'token_received',
      message: `You received ${amount} tokens`,
      data: { tokenId, fromPlayerId, amount }
    });
  }

  /**
   * Handle token staked event
   */
  handleTokenStaked(eventData) {
    const { tokenId, playerId, amount, duration } = eventData.data;
    
    logger.info('Token staked', {
      tokenId,
      playerId,
      amount,
      duration
    });
    
    // Send staking notification
    this.sendNotification(playerId, {
      type: 'token_staked',
      message: `You staked ${amount} tokens for ${duration} days`,
      data: { tokenId, amount, duration }
    });
  }

  /**
   * Handle guild created event
   */
  handleGuildCreated(eventData) {
    const { guildId, leaderId, guildName } = eventData.data;
    
    logger.info('Guild created', {
      guildId,
      leaderId,
      guildName
    });
    
    // Send guild creation notification
    this.sendNotification(leaderId, {
      type: 'guild_created',
      message: `Guild "${guildName}" created successfully!`,
      data: { guildId, guildName }
    });
  }

  /**
   * Handle guild joined event
   */
  handleGuildJoined(eventData) {
    const { guildId, playerId, guildName } = eventData.data;
    
    logger.info('Guild joined', {
      guildId,
      playerId,
      guildName
    });
    
    // Send guild join notification
    this.sendNotification(playerId, {
      type: 'guild_joined',
      message: `Welcome to guild "${guildName}"!`,
      data: { guildId, guildName }
    });
  }

  /**
   * Handle friend request sent event
   */
  handleFriendRequestSent(eventData) {
    const { fromPlayerId, toPlayerId, fromPlayerName } = eventData.data;
    
    logger.info('Friend request sent', {
      fromPlayerId,
      toPlayerId,
      fromPlayerName
    });
    
    // Send friend request notification
    this.sendNotification(toPlayerId, {
      type: 'friend_request',
      message: `${fromPlayerName} wants to be your friend!`,
      data: { fromPlayerId, fromPlayerName }
    });
  }

  /**
   * Handle friend request accepted event
   */
  handleFriendRequestAccepted(eventData) {
    const { fromPlayerId, toPlayerId, fromPlayerName, toPlayerName } = eventData.data;
    
    logger.info('Friend request accepted', {
      fromPlayerId,
      toPlayerId,
      fromPlayerName,
      toPlayerName
    });
    
    // Notify both players
    this.sendNotification(fromPlayerId, {
      type: 'friend_accepted',
      message: `${toPlayerName} accepted your friend request!`,
      data: { toPlayerId, toPlayerName }
    });
    
    this.sendNotification(toPlayerId, {
      type: 'friend_accepted',
      message: `You are now friends with ${fromPlayerName}!`,
      data: { fromPlayerId, fromPlayerName }
    });
  }

  /**
   * Send notification to player
   */
  sendNotification(playerId, notification) {
    // In a real implementation, this would send to the player's client
    logger.debug('Notification sent', { playerId, notification });
  }

  /**
   * Broadcast to all battle participants
   */
  broadcastToBattle(battleId, message) {
    // In a real implementation, this would broadcast to all battle participants
    logger.debug('Battle broadcast', { battleId, message });
  }

  /**
   * Award starting items to new character
   */
  awardStartingItems(characterId) {
    // In a real implementation, this would add items to character inventory
    logger.debug('Starting items awarded', { characterId });
  }

  /**
   * Award level up rewards
   */
  awardLevelUpRewards(characterId, level) {
    // In a real implementation, this would award level up rewards
    logger.debug('Level up rewards awarded', { characterId, level });
  }

  /**
   * Apply death penalties
   */
  applyDeathPenalties(characterId) {
    // In a real implementation, this would apply death penalties
    logger.debug('Death penalties applied', { characterId });
  }
}

/**
 * Create game event handler instance
 */
const gameEventHandler = new GameEventHandler();

module.exports = {
  GameEventHandler,
  gameEventHandler
};
