const Guild = require('../models/Guild');
const Friend = require('../models/Friend');
const Player = require('../models/Player');
const socialService = require('../services/socialService');

// Guild Management

// Create guild
const createGuild = async (req, res) => {
  try {
    const { name, tag, description, settings } = req.body;
    const leaderId = req.user.id;

    const guild = await socialService.createGuild({
      name,
      tag,
      description,
      settings,
      leaderId
    });

    res.status(201).json({
      success: true,
      message: 'Guild created successfully',
      guild: guild.getSummary()
    });
  } catch (error) {
    console.error('Error creating guild:', error);
    res.status(500).json({ error: 'Failed to create guild' });
  }
};

// Get guild details
const getGuild = async (req, res) => {
  try {
    const { guildId } = req.params;

    const guild = await Guild.findOne({ guildId: guildId });
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    res.json({
      success: true,
      guild: guild.getDetails()
    });
  } catch (error) {
    console.error('Error fetching guild:', error);
    res.status(500).json({ error: 'Failed to fetch guild' });
  }
};

// Get guilds list
const getGuilds = async (req, res) => {
  try {
    const { page = 1, limit = 20, search, level, isPublic } = req.query;

    const filter = { status: 'active' };
    if (search) filter.name = { $regex: search, $options: 'i' };
    if (level) filter['resources.level'] = { $gte: parseInt(level) };
    if (isPublic !== undefined) filter['settings.isPublic'] = isPublic === 'true';

    const guilds = await Guild.find(filter)
      .populate('leader', 'username profile.displayName')
      .sort({ 'resources.level': -1, 'stats.totalMembers': -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Guild.countDocuments(filter);

    res.json({
      success: true,
      guilds: guilds.map(guild => guild.getSummary()),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching guilds:', error);
    res.status(500).json({ error: 'Failed to fetch guilds' });
  }
};

// Join guild
const joinGuild = async (req, res) => {
  try {
    const { guildId } = req.params;
    const playerId = req.user.id;

    const guild = await Guild.findOne({ guildId: guildId });
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    await socialService.joinGuild(guild, playerId);

    res.json({
      success: true,
      message: 'Successfully joined guild',
      guild: guild.getSummary()
    });
  } catch (error) {
    console.error('Error joining guild:', error);
    res.status(500).json({ error: 'Failed to join guild' });
  }
};

// Leave guild
const leaveGuild = async (req, res) => {
  try {
    const { guildId } = req.params;
    const playerId = req.user.id;

    const guild = await Guild.findOne({ guildId: guildId });
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    await socialService.leaveGuild(guild, playerId);

    res.json({
      success: true,
      message: 'Successfully left guild'
    });
  } catch (error) {
    console.error('Error leaving guild:', error);
    res.status(500).json({ error: 'Failed to leave guild' });
  }
};

// Invite player to guild
const inviteToGuild = async (req, res) => {
  try {
    const { guildId } = req.params;
    const { playerId } = req.body;
    const inviterId = req.user.id;

    const guild = await Guild.findOne({ guildId: guildId });
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    await socialService.inviteToGuild(guild, playerId, inviterId);

    res.json({
      success: true,
      message: 'Invitation sent successfully'
    });
  } catch (error) {
    console.error('Error inviting to guild:', error);
    res.status(500).json({ error: 'Failed to send invitation' });
  }
};

// Kick member from guild
const kickFromGuild = async (req, res) => {
  try {
    const { guildId, playerId } = req.params;
    const kickerId = req.user.id;

    const guild = await Guild.findOne({ guildId: guildId });
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    await socialService.kickFromGuild(guild, playerId, kickerId);

    res.json({
      success: true,
      message: 'Member kicked successfully'
    });
  } catch (error) {
    console.error('Error kicking from guild:', error);
    res.status(500).json({ error: 'Failed to kick member' });
  }
};

// Update guild settings
const updateGuildSettings = async (req, res) => {
  try {
    const { guildId } = req.params;
    const { settings } = req.body;
    const playerId = req.user.id;

    const guild = await Guild.findOne({ guildId: guildId });
    if (!guild) {
      return res.status(404).json({ error: 'Guild not found' });
    }

    await socialService.updateGuildSettings(guild, settings, playerId);

    res.json({
      success: true,
      message: 'Guild settings updated successfully',
      guild: guild.getSummary()
    });
  } catch (error) {
    console.error('Error updating guild settings:', error);
    res.status(500).json({ error: 'Failed to update guild settings' });
  }
};

// Friend Management

// Send friend request
const sendFriendRequest = async (req, res) => {
  try {
    const { playerId, message } = req.body;
    const requesterId = req.user.id;

    const friendship = await socialService.sendFriendRequest({
      requesterId,
      playerId,
      message
    });

    res.status(201).json({
      success: true,
      message: 'Friend request sent successfully',
      friendship: friendship.getSummary()
    });
  } catch (error) {
    console.error('Error sending friend request:', error);
    res.status(500).json({ error: 'Failed to send friend request' });
  }
};

// Accept friend request
const acceptFriendRequest = async (req, res) => {
  try {
    const { friendshipId } = req.params;
    const playerId = req.user.id;

    const friendship = await Friend.findById(friendshipId);
    if (!friendship) {
      return res.status(404).json({ error: 'Friend request not found' });
    }

    if (friendship.recipient.toString() !== playerId) {
      return res.status(403).json({ error: 'Not authorized to accept this request' });
    }

    await socialService.acceptFriendRequest(friendship);

    res.json({
      success: true,
      message: 'Friend request accepted successfully',
      friendship: friendship.getSummary()
    });
  } catch (error) {
    console.error('Error accepting friend request:', error);
    res.status(500).json({ error: 'Failed to accept friend request' });
  }
};

// Decline friend request
const declineFriendRequest = async (req, res) => {
  try {
    const { friendshipId } = req.params;
    const playerId = req.user.id;

    const friendship = await Friend.findById(friendshipId);
    if (!friendship) {
      return res.status(404).json({ error: 'Friend request not found' });
    }

    if (friendship.recipient.toString() !== playerId) {
      return res.status(403).json({ error: 'Not authorized to decline this request' });
    }

    await socialService.declineFriendRequest(friendship);

    res.json({
      success: true,
      message: 'Friend request declined successfully'
    });
  } catch (error) {
    console.error('Error declining friend request:', error);
    res.status(500).json({ error: 'Failed to decline friend request' });
  }
};

// Remove friend
const removeFriend = async (req, res) => {
  try {
    const { playerId } = req.params;
    const currentPlayerId = req.user.id;

    await socialService.removeFriend(currentPlayerId, playerId);

    res.json({
      success: true,
      message: 'Friend removed successfully'
    });
  } catch (error) {
    console.error('Error removing friend:', error);
    res.status(500).json({ error: 'Failed to remove friend' });
  }
};

// Block user
const blockUser = async (req, res) => {
  try {
    const { playerId } = req.params;
    const currentPlayerId = req.user.id;

    await socialService.blockUser(currentPlayerId, playerId);

    res.json({
      success: true,
      message: 'User blocked successfully'
    });
  } catch (error) {
    console.error('Error blocking user:', error);
    res.status(500).json({ error: 'Failed to block user' });
  }
};

// Unblock user
const unblockUser = async (req, res) => {
  try {
    const { playerId } = req.params;
    const currentPlayerId = req.user.id;

    await socialService.unblockUser(currentPlayerId, playerId);

    res.json({
      success: true,
      message: 'User unblocked successfully'
    });
  } catch (error) {
    console.error('Error unblocking user:', error);
    res.status(500).json({ error: 'Failed to unblock user' });
  }
};

// Get friends list
const getFriends = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const playerId = req.user.id;

    const friends = await Friend.getFriends(playerId, 'accepted')
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Friend.countDocuments({
      $or: [
        { requester: playerId, status: 'accepted' },
        { recipient: playerId, status: 'accepted' }
      ]
    });

    res.json({
      success: true,
      friends: friends.map(friendship => friendship.getSummary()),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching friends:', error);
    res.status(500).json({ error: 'Failed to fetch friends' });
  }
};

// Get pending friend requests
const getPendingRequests = async (req, res) => {
  try {
    const playerId = req.user.id;

    const requests = await Friend.getPendingRequests(playerId);

    res.json({
      success: true,
      requests: requests.map(friendship => friendship.getSummary())
    });
  } catch (error) {
    console.error('Error fetching pending requests:', error);
    res.status(500).json({ error: 'Failed to fetch pending requests' });
  }
};

// Get blocked users
const getBlockedUsers = async (req, res) => {
  try {
    const playerId = req.user.id;

    const blocked = await Friend.getBlockedUsers(playerId);

    res.json({
      success: true,
      blocked: blocked.map(friendship => friendship.getSummary())
    });
  } catch (error) {
    console.error('Error fetching blocked users:', error);
    res.status(500).json({ error: 'Failed to fetch blocked users' });
  }
};

// Search players
const searchPlayers = async (req, res) => {
  try {
    const { query, page = 1, limit = 20 } = req.query;
    const playerId = req.user.id;

    if (!query || query.length < 2) {
      return res.status(400).json({ error: 'Search query must be at least 2 characters' });
    }

    const players = await socialService.searchPlayers(query, playerId, {
      page: parseInt(page),
      limit: parseInt(limit)
    });

    res.json({
      success: true,
      players: players
    });
  } catch (error) {
    console.error('Error searching players:', error);
    res.status(500).json({ error: 'Failed to search players' });
  }
};

// Get friend recommendations
const getFriendRecommendations = async (req, res) => {
  try {
    const playerId = req.user.id;

    const recommendations = await socialService.getFriendRecommendations(playerId);

    res.json({
      success: true,
      recommendations: recommendations
    });
  } catch (error) {
    console.error('Error fetching friend recommendations:', error);
    res.status(500).json({ error: 'Failed to fetch friend recommendations' });
  }
};

module.exports = {
  // Guild Management
  createGuild,
  getGuild,
  getGuilds,
  joinGuild,
  leaveGuild,
  inviteToGuild,
  kickFromGuild,
  updateGuildSettings,
  
  // Friend Management
  sendFriendRequest,
  acceptFriendRequest,
  declineFriendRequest,
  removeFriend,
  blockUser,
  unblockUser,
  getFriends,
  getPendingRequests,
  getBlockedUsers,
  searchPlayers,
  getFriendRecommendations
};
