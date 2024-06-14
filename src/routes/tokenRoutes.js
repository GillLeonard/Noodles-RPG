const express = require('express');
const router = express.Router();
const tokenController = require('../controllers/tokenController');
const authMiddleware = require('../middleware/authMiddleware');
const validationMiddleware = require('../middleware/validationMiddleware');

// Apply authentication middleware to all routes
router.use(authMiddleware.authenticate);

// Token management routes
router.get('/',
  validationMiddleware.validatePagination,
  tokenController.getTokens
);

router.get('/:tokenId',
  validationMiddleware.validateTokenId,
  tokenController.getToken
);

router.get('/:tokenId/balance',
  validationMiddleware.validateTokenId,
  tokenController.getPlayerBalance
);

router.get('/:tokenId/staking',
  validationMiddleware.validateTokenId,
  tokenController.getStakingInfo
);

router.get('/:tokenId/stats',
  validationMiddleware.validateTokenId,
  tokenController.getTokenStats
);

router.get('/:tokenId/governance',
  validationMiddleware.validateTokenId,
  tokenController.getGovernanceInfo
);

// Player balance routes
router.get('/balances/all',
  tokenController.getPlayerBalances
);

// Transaction routes
router.get('/transactions/history',
  validationMiddleware.validatePagination,
  tokenController.getTransactionHistory
);

// Staking routes
router.get('/staking/history',
  validationMiddleware.validatePagination,
  tokenController.getStakingHistory
);

router.post('/:tokenId/stake',
  validationMiddleware.validateTokenId,
  validationMiddleware.validateStaking,
  tokenController.stakeTokens
);

router.post('/staking/:stakingId/unstake',
  validationMiddleware.validateStakingId,
  tokenController.unstakeTokens
);

// Transfer routes
router.post('/:tokenId/transfer',
  validationMiddleware.validateTokenId,
  validationMiddleware.validateTokenTransfer,
  tokenController.transferTokens
);

// Burn routes
router.post('/:tokenId/burn',
  validationMiddleware.validateTokenId,
  validationMiddleware.validateTokenBurn,
  tokenController.burnTokens
);

// Governance routes
router.post('/:tokenId/proposals',
  validationMiddleware.validateTokenId,
  validationMiddleware.validateProposalCreation,
  tokenController.createProposal
);

router.post('/proposals/:proposalId/vote',
  validationMiddleware.validateProposalId,
  validationMiddleware.validateVote,
  tokenController.voteOnProposal
);

module.exports = router;
