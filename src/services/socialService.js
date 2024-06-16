const Guild = require('../models/Guild');
const Friend = require('../models/Friend');
const Player = require('../models/Player');

class SocialService {
  // Guild Management

  // Create guild
  async createGuild({ name, tag, description, settings, leaderId }) {
    try {
      // Check if player is already in a guild
      const existingGuild = await Guild.findOne({
        $or: [
          { leader: leaderId },
          { 'members.playerId': leaderId }
        ]
      });

      if (existingGuild) {
        throw new Error('Player is already in a guild');
      }

      // Check if name or tag is already taken
      const nameExists = await Guild.findOne({ name: name });
      if (nameExists) {
        throw new Error('Guild name already taken');
      }

      const tagExists = await Guild.findOne({ tag: tag });
      if (tagExists) {
        throw new Error('Guild tag already taken');
      }

      // Create guild
      const guild = new Guild({
        guildId: this.generateGuildId(),
        name,
        tag,
        description,
        settings: settings || {},
        leader: leaderId
      });

      // Add leader as first member
      guild.addMember(leaderId, 'member');

      return await guild.save();
    } catch (error) {
      console.error('Error creating guild:', error);
      throw error;
    }
  }

  // Join guild
  async joinGuild(guild, playerId) {
    try {
      // Check if player is already in a guild
      const existingGuild = await Guild.findOne({
        $or: [
          { leader: playerId },
          { 'members.playerId': playerId }
        ]
      });

      if (existingGuild) {
        throw new Error('Player is already in a guild');
      }

      // Check guild requirements
      const player = await Player.findById(playerId);
      if (!player) {
        throw new Error('Player not found');
      }

      if (player.level < guild.settings.minLevel) {
        throw new Error(`Minimum level required: ${guild.settings.minLevel}`);
      }

      // Check if guild is full
      if (guild.members.length >= guild.settings.maxMembers) {
        throw new Error('Guild is full');
      }

      // Check if guild is public or requires approval
      if (!guild.settings.isPublic && !guild.settings.allowInvites) {
        throw new Error('Guild is not accepting new members');
      }

      // Add member
      guild.addMember(playerId, 'member');
      await guild.save();

      // Update player's guild info
      player.social.guildId = guild._id;
      player.social.guildRole = 'member';
      await player.save();

      return guild;
    } catch (error) {
      console.error('Error joining guild:', error);
      throw error;
    }
  }

  // Leave guild
  async leaveGuild(guild, playerId) {
    try {
      // Check if player is the leader
      if (guild.leader.toString() === playerId) {
        throw new Error('Guild leader cannot leave. Transfer leadership or disband guild.');
      }

      // Remove member
      guild.removeMember(playerId);
      await guild.save();

      // Update player's guild info
      const player = await Player.findById(playerId);
      if (player) {
        player.social.guildId = null;
        player.social.guildRole = 'member';
        await player.save();
      }

      return guild;
    } catch (error) {
      console.error('Error leaving guild:', error);
      throw error;
    }
  }

  // Invite player to guild
  async inviteToGuild(guild, playerId, inviterId) {
    try {
      // Check if inviter has permission
      if (!guild.hasPermission(inviterId, 'invite_members')) {
        throw new Error('Insufficient permissions to invite members');
      }

      // Check if player is already in a guild
      const existingGuild = await Guild.findOne({
        $or: [
          { leader: playerId },
          { 'members.playerId': playerId }
        ]
      });

      if (existingGuild) {
        throw new Error('Player is already in a guild');
      }

      // Check if guild is full
      if (guild.members.length >= guild.settings.maxMembers) {
        throw new Error('Guild is full');
      }

      // This would typically create an invitation record
      // For now, we'll just add the member directly
      guild.addMember(playerId, 'member');
      await guild.save();

      // Update player's guild info
      const player = await Player.findById(playerId);
      if (player) {
        player.social.guildId = guild._id;
        player.social.guildRole = 'member';
        await player.save();
      }

      return guild;
    } catch (error) {
      console.error('Error inviting to guild:', error);
      throw error;
    }
  }

  // Kick member from guild
  async kickFromGuild(guild, playerId, kickerId) {
    try {
      // Check if kicker has permission
      if (!guild.hasPermission(kickerId, 'kick_members')) {
        throw new Error('Insufficient permissions to kick members');
      }

      // Check if trying to kick leader
      if (guild.leader.toString() === playerId) {
        throw new Error('Cannot kick guild leader');
      }

      // Check if trying to kick officer (only leader can kick officers)
      const officer = guild.officers.find(o => o.playerId.toString() === playerId);
      if (officer && !guild.isLeader(kickerId)) {
        throw new Error('Only guild leader can kick officers');
      }

      // Remove member
      guild.removeMember(playerId);
      await guild.save();

      // Update player's guild info
      const player = await Player.findById(playerId);
      if (player) {
        player.social.guildId = null;
        player.social.guildRole = 'member';
        await player.save();
      }

      return guild;
    } catch (error) {
      console.error('Error kicking from guild:', error);
      throw error;
    }
  }

  // Update guild settings
  async updateGuildSettings(guild, settings, playerId) {
    try {
      // Check if player has permission
      if (!guild.isLeader(playerId)) {
        throw new Error('Only guild leader can update settings');
      }

      // Update settings
      Object.keys(settings).forEach(key => {
        if (guild.settings[key] !== undefined) {
          guild.settings[key] = settings[key];
        }
      });

      await guild.save();
      return guild;
    } catch (error) {
      console.error('Error updating guild settings:', error);
      throw error;
    }
  }

  // Friend Management

  // Send friend request
  async sendFriendRequest({ requesterId, playerId, message }) {
    try {
      // Check if trying to friend yourself
      if (requesterId === playerId) {
        throw new Error('Cannot send friend request to yourself');
      }

      // Check if target player exists
      const targetPlayer = await Player.findById(playerId);
      if (!targetPlayer) {
        throw new Error('Player not found');
      }

      // Check if already friends or request exists
      const existingFriendship = await Friend.getFriendship(requesterId, playerId);
      if (existingFriendship) {
        if (existingFriendship.status === 'accepted') {
          throw new Error('Already friends with this player');
        } else if (existingFriendship.status === 'pending') {
          throw new Error('Friend request already sent');
        } else if (existingFriendship.status === 'blocked') {
          throw new Error('Cannot send friend request to blocked user');
        }
      }

      // Create friend request
      const friendship = new Friend({
        requester: requesterId,
        recipient: playerId,
        metadata: {
          message: message || '',
          source: 'direct'
        }
      });

      return await friendship.save();
    } catch (error) {
      console.error('Error sending friend request:', error);
      throw error;
    }
  }

  // Accept friend request
  async acceptFriendRequest(friendship) {
    try {
      friendship.accept();
      return await friendship.save();
    } catch (error) {
      console.error('Error accepting friend request:', error);
      throw error;
    }
  }

  // Decline friend request
  async declineFriendRequest(friendship) {
    try {
      friendship.decline();
      return await friendship.save();
    } catch (error) {
      console.error('Error declining friend request:', error);
      throw error;
    }
  }

  // Remove friend
  async removeFriend(currentPlayerId, playerId) {
    try {
      const friendship = await Friend.getFriendship(currentPlayerId, playerId);
      if (!friendship) {
        throw new Error('Friendship not found');
      }

      if (friendship.status !== 'accepted') {
        throw new Error('Not friends with this player');
      }

      await Friend.findByIdAndDelete(friendship._id);
      return true;
    } catch (error) {
      console.error('Error removing friend:', error);
      throw error;
    }
  }

  // Block user
  async blockUser(currentPlayerId, playerId) {
    try {
      // Check if trying to block yourself
      if (currentPlayerId === playerId) {
        throw new Error('Cannot block yourself');
      }

      // Check if target player exists
      const targetPlayer = await Player.findById(playerId);
      if (!targetPlayer) {
        throw new Error('Player not found');
      }

      // Find existing friendship
      let friendship = await Friend.getFriendship(currentPlayerId, playerId);
      
      if (friendship) {
        // Update existing friendship
        friendship.block();
        await friendship.save();
      } else {
        // Create new blocked relationship
        friendship = new Friend({
          requester: currentPlayerId,
          recipient: playerId,
          status: 'blocked',
          metadata: {
            source: 'direct'
          }
        });
        await friendship.save();
      }

      return friendship;
    } catch (error) {
      console.error('Error blocking user:', error);
      throw error;
    }
  }

  // Unblock user
  async unblockUser(currentPlayerId, playerId) {
    try {
      const friendship = await Friend.getFriendship(currentPlayerId, playerId);
      if (!friendship) {
        throw new Error('No relationship found with this player');
      }

      if (friendship.status !== 'blocked') {
        throw new Error('Player is not blocked');
      }

      friendship.unblock();
      await friendship.save();

      return friendship;
    } catch (error) {
      console.error('Error unblocking user:', error);
      throw error;
    }
  }

  // Search players
  async searchPlayers(query, currentPlayerId, options = {}) {
    try {
      const { page = 1, limit = 20 } = options;
      const skip = (page - 1) * limit;

      // Search for players by username or display name
      const players = await Player.find({
        $and: [
          { _id: { $ne: currentPlayerId } }, // Exclude current player
          { status: 'active' },
          {
            $or: [
              { username: { $regex: query, $options: 'i' } },
              { 'profile.displayName': { $regex: query, $options: 'i' } }
            ]
          }
        ]
      })
      .select('username profile.displayName profile.avatar stats.totalPlayTime lastActiveAt')
      .limit(limit)
      .skip(skip)
      .sort({ 'profile.displayName': 1 });

      // Get friendship status for each player
      const playersWithStatus = await Promise.all(
        players.map(async (player) => {
          const friendship = await Friend.getFriendship(currentPlayerId, player._id);
          const isBlocked = await Friend.isBlocked(currentPlayerId, player._id);
          
          return {
            id: player._id,
            username: player.username,
            displayName: player.profile.displayName,
            avatar: player.profile.avatar,
            totalPlayTime: player.stats.totalPlayTime,
            lastActiveAt: player.lastActiveAt,
            friendshipStatus: friendship ? friendship.status : null,
            isBlocked: !!isBlocked
          };
        })
      );

      return playersWithStatus;
    } catch (error) {
      console.error('Error searching players:', error);
      throw error;
    }
  }

  // Get friend recommendations
  async getFriendRecommendations(playerId) {
    try {
      // Get player's current friends
      const friends = await Friend.getFriends(playerId, 'accepted');
      const friendIds = friends.map(f => 
        f.requester.toString() === playerId ? f.recipient : f.requester
      );

      // Get friends of friends who are not already friends
      const recommendations = await Player.aggregate([
        {
          $match: {
            _id: { $nin: [...friendIds, playerId] },
            status: 'active'
          }
        },
        {
          $lookup: {
            from: 'friends',
            let: { playerId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $or: [
                      { $eq: ['$requester', '$$playerId'] },
                      { $eq: ['$recipient', '$$playerId'] }
                    ]
                  },
                  status: 'accepted'
                }
              }
            ],
            as: 'friendships'
          }
        },
        {
          $addFields: {
            mutualFriends: {
              $size: {
                $filter: {
                  input: '$friendships',
                  cond: {
                    $in: [
                      {
                        $cond: [
                          { $eq: ['$requester', '$$playerId'] },
                          '$recipient',
                          '$requester'
                        ]
                      },
                      friendIds
                    ]
                  }
                }
              }
            }
          }
        },
        {
          $match: {
            mutualFriends: { $gt: 0 }
          }
        },
        {
          $sort: { mutualFriends: -1, 'stats.totalPlayTime': -1 }
        },
        {
          $limit: 10
        },
        {
          $project: {
            id: '$_id',
            username: 1,
            displayName: '$profile.displayName',
            avatar: '$profile.avatar',
            mutualFriends: 1,
            totalPlayTime: '$stats.totalPlayTime',
            lastActiveAt: 1
          }
        }
      ]);

      return recommendations;
    } catch (error) {
      console.error('Error getting friend recommendations:', error);
      throw error;
    }
  }

  // Generate unique guild ID
  generateGuildId() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 5);
    return `guild_${timestamp}_${random}`;
  }
}

module.exports = new SocialService();
