const express = require('express');
const router = express.Router();
const socialController = require('../controllers/socialController');
const authMiddleware = require('../middleware/authMiddleware');
const validationMiddleware = require('../middleware/validationMiddleware');

// Apply authentication middleware to all routes
router.use(authMiddleware.authenticate);

// Guild Management Routes
router.post('/guilds',
  validationMiddleware.validateGuildCreation,
  socialController.createGuild
);

router.get('/guilds',
  validationMiddleware.validatePagination,
  socialController.getGuilds
);

router.get('/guilds/:guildId',
  validationMiddleware.validateGuildId,
  socialController.getGuild
);

router.post('/guilds/:guildId/join',
  validationMiddleware.validateGuildId,
  socialController.joinGuild
);

router.post('/guilds/:guildId/leave',
  validationMiddleware.validateGuildId,
  socialController.leaveGuild
);

router.post('/guilds/:guildId/invite',
  validationMiddleware.validateGuildId,
  validationMiddleware.validateGuildInvite,
  socialController.inviteToGuild
);

router.post('/guilds/:guildId/kick/:playerId',
  validationMiddleware.validateGuildId,
  validationMiddleware.validateObjectId,
  socialController.kickFromGuild
);

router.put('/guilds/:guildId/settings',
  validationMiddleware.validateGuildId,
  validationMiddleware.validateGuildSettings,
  socialController.updateGuildSettings
);

// Friend Management Routes
router.post('/friends/request',
  validationMiddleware.validateFriendRequest,
  socialController.sendFriendRequest
);

router.post('/friends/:friendshipId/accept',
  validationMiddleware.validateObjectId,
  socialController.acceptFriendRequest
);

router.post('/friends/:friendshipId/decline',
  validationMiddleware.validateObjectId,
  socialController.declineFriendRequest
);

router.delete('/friends/:playerId',
  validationMiddleware.validateObjectId,
  socialController.removeFriend
);

router.post('/friends/:playerId/block',
  validationMiddleware.validateObjectId,
  socialController.blockUser
);

router.post('/friends/:playerId/unblock',
  validationMiddleware.validateObjectId,
  socialController.unblockUser
);

router.get('/friends',
  validationMiddleware.validatePagination,
  socialController.getFriends
);

router.get('/friends/requests',
  socialController.getPendingRequests
);

router.get('/friends/blocked',
  socialController.getBlockedUsers
);

// Player Search Routes
router.get('/players/search',
  validationMiddleware.validatePlayerSearch,
  socialController.searchPlayers
);

router.get('/players/recommendations',
  socialController.getFriendRecommendations
);

module.exports = router;
