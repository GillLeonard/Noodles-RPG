// Quest routes for the Noodles RPG game

const express = require('express');
const router = express.Router();

const {
  getAvailableQuests,
  getQuestById,
  startQuest,
  updateQuestProgress,
  abandonQuest,
  getActiveQuests,
  getCompletedQuests,
  createQuest,
  updateQuest,
  deleteQuest
} = require('../controllers/questController');

const authMiddleware = require('../middleware/authMiddleware');
const validationMiddleware = require('../middleware/validationMiddleware');
const { sanitizeInput } = require('../utils/security');

// Authentication middleware for all routes
router.use(authMiddleware.authenticateToken);

// Input sanitization middleware
router.use(sanitizeInput);

/**
 * @route GET /api/quests/available/:characterId
 * @desc Get all available quests for a character
 * @access Private
 * @params {string} characterId - Character ID
 * @query {number} page - Page number (default: 1)
 * @query {number} limit - Items per page (default: 20)
 * @query {string} questType - Filter by quest type
 * @query {string} difficulty - Filter by difficulty
 */
router.get(
  '/available/:characterId',
  validationMiddleware.validateObjectId('characterId'),
  validationMiddleware.validatePagination,
  getAvailableQuests
);

/**
 * @route GET /api/quests/:questId
 * @desc Get quest details by ID
 * @access Private
 * @params {string} questId - Quest ID
 */
router.get(
  '/:questId',
  validationMiddleware.validateRequired(['questId']),
  getQuestById
);

/**
 * @route POST /api/quests/:characterId/:questId/start
 * @desc Start a quest for a character
 * @access Private
 * @params {string} characterId - Character ID
 * @params {string} questId - Quest ID
 */
router.post(
  '/:characterId/:questId/start',
  validationMiddleware.validateObjectId('characterId'),
  validationMiddleware.validateRequired(['questId']),
  startQuest
);

/**
 * @route PUT /api/quests/:characterId/:questId/progress
 * @desc Update quest progress
 * @access Private
 * @params {string} characterId - Character ID
 * @params {string} questId - Quest ID
 * @body {string} action - Action performed
 * @body {string} target - Target of action
 * @body {number} amount - Amount of progress (default: 1)
 */
router.put(
  '/:characterId/:questId/progress',
  validationMiddleware.validateObjectId('characterId'),
  validationMiddleware.validateRequired(['questId']),
  validationMiddleware.validateQuestProgress,
  updateQuestProgress
);

/**
 * @route DELETE /api/quests/:characterId/:questId/abandon
 * @desc Abandon a quest
 * @access Private
 * @params {string} characterId - Character ID
 * @params {string} questId - Quest ID
 */
router.delete(
  '/:characterId/:questId/abandon',
  validationMiddleware.validateObjectId('characterId'),
  validationMiddleware.validateRequired(['questId']),
  abandonQuest
);

/**
 * @route GET /api/quests/active/:characterId
 * @desc Get character's active quests
 * @access Private
 * @params {string} characterId - Character ID
 */
router.get(
  '/active/:characterId',
  validationMiddleware.validateObjectId('characterId'),
  getActiveQuests
);

/**
 * @route GET /api/quests/completed/:characterId
 * @desc Get character's completed quests
 * @access Private
 * @params {string} characterId - Character ID
 * @query {number} page - Page number (default: 1)
 * @query {number} limit - Items per page (default: 20)
 */
router.get(
  '/completed/:characterId',
  validationMiddleware.validateObjectId('characterId'),
  validationMiddleware.validatePagination,
  getCompletedQuests
);

// Admin routes (require admin role)
const adminMiddleware = require('../middleware/adminMiddleware');

/**
 * @route POST /api/quests/admin/create
 * @desc Create a new quest (Admin only)
 * @access Private (Admin)
 * @body {object} questData - Quest data
 */
router.post(
  '/admin/create',
  adminMiddleware.requireAdmin,
  validationMiddleware.validateQuestCreation,
  createQuest
);

/**
 * @route PUT /api/quests/admin/:questId
 * @desc Update a quest (Admin only)
 * @access Private (Admin)
 * @params {string} questId - Quest ID
 * @body {object} updateData - Updated quest data
 */
router.put(
  '/admin/:questId',
  adminMiddleware.requireAdmin,
  validationMiddleware.validateRequired(['questId']),
  validationMiddleware.validateQuestUpdate,
  updateQuest
);

/**
 * @route DELETE /api/quests/admin/:questId
 * @desc Delete a quest (Admin only)
 * @access Private (Admin)
 * @params {string} questId - Quest ID
 */
router.delete(
  '/admin/:questId',
  adminMiddleware.requireAdmin,
  validationMiddleware.validateRequired(['questId']),
  deleteQuest
);

// Quest line routes

/**
 * @route GET /api/quests/questline/:questLineId
 * @desc Get all quests in a quest line
 * @access Private
 * @params {string} questLineId - Quest line ID
 */
router.get('/questline/:questLineId', (req, res, next) => {
  // This would be handled by a quest line controller
  res.status(501).json({
    status: 'error',
    message: 'Quest line endpoints not implemented yet'
  });
});

// Daily and weekly quest routes

/**
 * @route GET /api/quests/daily/:characterId
 * @desc Get daily quests for a character
 * @access Private
 * @params {string} characterId - Character ID
 */
router.get('/daily/:characterId', (req, res, next) => {
  // This would be handled by a specialized daily quest controller
  res.status(501).json({
    status: 'error',
    message: 'Daily quest endpoints not implemented yet'
  });
});

/**
 * @route GET /api/quests/weekly/:characterId
 * @desc Get weekly quests for a character
 * @access Private
 * @params {string} characterId - Character ID
 */
router.get('/weekly/:characterId', (req, res, next) => {
  // This would be handled by a specialized weekly quest controller
  res.status(501).json({
    status: 'error',
    message: 'Weekly quest endpoints not implemented yet'
  });
});

// Event quest routes

/**
 * @route GET /api/quests/events/:eventId
 * @desc Get event quests
 * @access Private
 * @params {string} eventId - Event ID (optional)
 */
router.get('/events/:eventId?', (req, res, next) => {
  // This would be handled by an event quest controller
  res.status(501).json({
    status: 'error',
    message: 'Event quest endpoints not implemented yet'
  });
});

// Search and filter routes

/**
 * @route GET /api/quests/search
 * @desc Search quests by various criteria
 * @access Private
 * @query {string} q - Search query
 * @query {string} category - Quest category
 * @query {string} difficulty - Quest difficulty
 * @query {number} minLevel - Minimum level
 * @query {number} maxLevel - Maximum level
 * @query {string} type - Quest type
 * @query {string} tags - Comma-separated tags
 */
router.get('/search', (req, res, next) => {
  // This would be handled by a quest search controller
  res.status(501).json({
    status: 'error',
    message: 'Quest search endpoints not implemented yet'
  });
});

// Statistics routes

/**
 * @route GET /api/quests/stats/:characterId
 * @desc Get quest statistics for a character
 * @access Private
 * @params {string} characterId - Character ID
 */
router.get('/stats/:characterId', (req, res, next) => {
  // This would return quest completion statistics
  res.status(501).json({
    status: 'error',
    message: 'Quest statistics endpoints not implemented yet'
  });
});

/**
 * @route GET /api/quests/leaderboard/completion
 * @desc Get quest completion leaderboard
 * @access Private
 * @query {string} period - Time period (daily, weekly, monthly, all)
 * @query {number} limit - Number of entries (default: 100)
 */
router.get('/leaderboard/completion', (req, res, next) => {
  // This would return quest completion leaderboard
  res.status(501).json({
    status: 'error',
    message: 'Quest leaderboard endpoints not implemented yet'
  });
});

// Sharing and social routes

/**
 * @route POST /api/quests/:questId/share
 * @desc Share a quest with friends
 * @access Private
 * @params {string} questId - Quest ID
 * @body {array} friendIds - Array of friend IDs
 */
router.post('/:questId/share', (req, res, next) => {
  // This would handle quest sharing functionality
  res.status(501).json({
    status: 'error',
    message: 'Quest sharing endpoints not implemented yet'
  });
});

/**
 * @route POST /api/quests/:questId/party/invite
 * @desc Invite party members to a group quest
 * @access Private
 * @params {string} questId - Quest ID
 * @body {array} memberIds - Array of character IDs
 */
router.post('/:questId/party/invite', (req, res, next) => {
  // This would handle group quest invitations
  res.status(501).json({
    status: 'error',
    message: 'Group quest endpoints not implemented yet'
  });
});

// Hint and help routes

/**
 * @route GET /api/quests/:questId/hints
 * @desc Get hints for a quest
 * @access Private
 * @params {string} questId - Quest ID
 */
router.get('/:questId/hints', (req, res, next) => {
  // This would return quest hints
  res.status(501).json({
    status: 'error',
    message: 'Quest hint endpoints not implemented yet'
  });
});

/**
 * @route GET /api/quests/:questId/walkthrough
 * @desc Get walkthrough for a quest
 * @access Private
 * @params {string} questId - Quest ID
 */
router.get('/:questId/walkthrough', (req, res, next) => {
  // This would return quest walkthrough
  res.status(501).json({
    status: 'error',
    message: 'Quest walkthrough endpoints not implemented yet'
  });
});

// Error handling middleware for this router
router.use((err, req, res, next) => {
  // Log the error
  console.error('Quest route error:', err);
  
  // Pass to global error handler
  next(err);
});

module.exports = router;
