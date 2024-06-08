const express = require('express');
const router = express.Router();
const nftController = require('../controllers/nftController');
const authMiddleware = require('../middleware/authMiddleware');
const validationMiddleware = require('../middleware/validationMiddleware');

// Apply authentication middleware to all routes
router.use(authMiddleware.authenticate);

// NFT management routes
router.get('/', 
  validationMiddleware.validatePagination,
  nftController.getPlayerNFTs
);

router.get('/market', 
  validationMiddleware.validatePagination,
  nftController.getMarketListings
);

router.get('/:nftId', 
  validationMiddleware.validateObjectId,
  nftController.getNFT
);

router.post('/mint',
  validationMiddleware.validateNFTCreation,
  nftController.mintNFT
);

router.post('/:nftId/transfer',
  validationMiddleware.validateObjectId,
  validationMiddleware.validateNFTTransfer,
  nftController.transferNFT
);

router.post('/:nftId/list',
  validationMiddleware.validateObjectId,
  validationMiddleware.validateNFTListing,
  nftController.listNFT
);

router.delete('/:nftId/unlist',
  validationMiddleware.validateObjectId,
  nftController.unlistNFT
);

router.post('/:nftId/buy',
  validationMiddleware.validateObjectId,
  validationMiddleware.validateNFTPurchase,
  nftController.buyNFT
);

router.post('/:nftId/enhance',
  validationMiddleware.validateObjectId,
  validationMiddleware.validateNFTEnhancement,
  nftController.enhanceNFT
);

router.post('/:nftId/repair',
  validationMiddleware.validateObjectId,
  validationMiddleware.validateNFTRepair,
  nftController.repairNFT
);

router.delete('/:nftId/burn',
  validationMiddleware.validateObjectId,
  nftController.burnNFT
);

module.exports = router;
