const express = require('express');
const router = express.Router();
const battleController = require('../controllers/battleController');
const authMiddleware = require('../middleware/authMiddleware');
const validationMiddleware = require('../middleware/validationMiddleware');

// Apply authentication middleware to all routes
router.use(authMiddleware.authenticate);

// Battle management routes
router.post('/',
  validationMiddleware.validateBattleCreation,
  battleController.createBattle
);

router.get('/',
  validationMiddleware.validatePagination,
  battleController.getBattles
);

router.get('/stats',
  battleController.getBattleStats
);

router.get('/:battleId',
  validationMiddleware.validateBattleId,
  battleController.getBattle
);

router.post('/:battleId/join',
  validationMiddleware.validateBattleId,
  validationMiddleware.validateBattleJoin,
  battleController.joinBattle
);

router.post('/:battleId/start',
  validationMiddleware.validateBattleId,
  battleController.startBattle
);

router.post('/:battleId/action',
  validationMiddleware.validateBattleId,
  validationMiddleware.validateBattleAction,
  battleController.performAction
);

router.post('/:battleId/end',
  validationMiddleware.validateBattleId,
  validationMiddleware.validateBattleEnd,
  battleController.endBattle
);

// Dungeon routes
router.get('/dungeons',
  battleController.getDungeons
);

router.get('/dungeons/:dungeonId',
  validationMiddleware.validateDungeonId,
  battleController.getDungeon
);

router.post('/dungeons/:dungeonId/battle',
  validationMiddleware.validateDungeonId,
  validationMiddleware.validateDungeonBattle,
  battleController.createDungeonBattle
);

module.exports = router;
