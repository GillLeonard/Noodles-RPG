const express = require('express');
const router = express.Router();
const characterController = require('../controllers/characterController');
const authMiddleware = require('../middleware/authMiddleware');
const validationMiddleware = require('../middleware/validationMiddleware');

// Apply authentication middleware to all routes
router.use(authMiddleware.authenticate);

// Character creation and management routes
router.post('/', 
  validationMiddleware.validateCharacterCreation,
  characterController.createCharacter
);

router.get('/', characterController.getPlayerCharacters);

router.get('/:characterId', 
  validationMiddleware.validateObjectId,
  characterController.getCharacter
);

router.put('/:characterId/attributes',
  validationMiddleware.validateObjectId,
  validationMiddleware.validateAttributeUpdate,
  characterController.updateCharacterAttributes
);

router.post('/:characterId/experience',
  validationMiddleware.validateObjectId,
  validationMiddleware.validateExperienceAddition,
  characterController.addExperience
);

router.put('/:characterId/equip',
  validationMiddleware.validateObjectId,
  validationMiddleware.validateItemEquip,
  characterController.equipItem
);

router.put('/:characterId/unequip',
  validationMiddleware.validateObjectId,
  validationMiddleware.validateItemUnequip,
  characterController.unequipItem
);

router.delete('/:characterId',
  validationMiddleware.validateObjectId,
  characterController.deleteCharacter
);

module.exports = router;
