const Token = require('../models/Token');
const Transaction = require('../models/Transaction');
const Player = require('../models/Player');
const tokenService = require('../services/tokenService');

// Get all tokens
const getTokens = async (req, res) => {
  try {
    const { type, status, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (type) filter.type = type;
    if (status) filter.status = status;

    const tokens = await Token.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Token.countDocuments(filter);

    res.json({
      success: true,
      tokens: tokens.map(token => token.getSummary()),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching tokens:', error);
    res.status(500).json({ error: 'Failed to fetch tokens' });
  }
};

// Get specific token
const getToken = async (req, res) => {
  try {
    const { tokenId } = req.params;

    const token = await Token.findOne({ tokenId: tokenId });
    if (!token) {
      return res.status(404).json({ error: 'Token not found' });
    }

    res.json({
      success: true,
      token: token.getSummary()
    });
  } catch (error) {
    console.error('Error fetching token:', error);
    res.status(500).json({ error: 'Failed to fetch token' });
  }
};

// Get player token balance
const getPlayerBalance = async (req, res) => {
  try {
    const { tokenId } = req.params;
    const playerId = req.user.id;

    const balance = await tokenService.getPlayerBalance(playerId, tokenId);

    res.json({
      success: true,
      balance: balance
    });
  } catch (error) {
    console.error('Error fetching player balance:', error);
    res.status(500).json({ error: 'Failed to fetch player balance' });
  }
};

// Get all player balances
const getPlayerBalances = async (req, res) => {
  try {
    const playerId = req.user.id;

    const balances = await tokenService.getPlayerBalances(playerId);

    res.json({
      success: true,
      balances: balances
    });
  } catch (error) {
    console.error('Error fetching player balances:', error);
    res.status(500).json({ error: 'Failed to fetch player balances' });
  }
};

// Transfer tokens
const transferTokens = async (req, res) => {
  try {
    const { tokenId, toPlayerId, amount, description } = req.body;
    const fromPlayerId = req.user.id;

    const transaction = await tokenService.transferTokens({
      fromPlayerId,
      toPlayerId,
      tokenId,
      amount,
      description
    });

    res.status(201).json({
      success: true,
      message: 'Tokens transferred successfully',
      transaction: transaction.getSummary()
    });
  } catch (error) {
    console.error('Error transferring tokens:', error);
    res.status(500).json({ error: 'Failed to transfer tokens' });
  }
};

// Stake tokens
const stakeTokens = async (req, res) => {
  try {
    const { tokenId, amount, duration } = req.body;
    const playerId = req.user.id;

    const staking = await tokenService.stakeTokens({
      playerId,
      tokenId,
      amount,
      duration
    });

    res.status(201).json({
      success: true,
      message: 'Tokens staked successfully',
      staking: staking
    });
  } catch (error) {
    console.error('Error staking tokens:', error);
    res.status(500).json({ error: 'Failed to stake tokens' });
  }
};

// Unstake tokens
const unstakeTokens = async (req, res) => {
  try {
    const { stakingId } = req.params;
    const playerId = req.user.id;

    const result = await tokenService.unstakeTokens({
      playerId,
      stakingId
    });

    res.json({
      success: true,
      message: 'Tokens unstaked successfully',
      result: result
    });
  } catch (error) {
    console.error('Error unstaking tokens:', error);
    res.status(500).json({ error: 'Failed to unstake tokens' });
  }
};

// Get staking information
const getStakingInfo = async (req, res) => {
  try {
    const { tokenId } = req.params;
    const playerId = req.user.id;

    const stakingInfo = await tokenService.getStakingInfo(playerId, tokenId);

    res.json({
      success: true,
      staking: stakingInfo
    });
  } catch (error) {
    console.error('Error fetching staking info:', error);
    res.status(500).json({ error: 'Failed to fetch staking info' });
  }
};

// Get player staking history
const getStakingHistory = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const playerId = req.user.id;

    const history = await tokenService.getStakingHistory(playerId, {
      page: parseInt(page),
      limit: parseInt(limit)
    });

    res.json({
      success: true,
      history: history
    });
  } catch (error) {
    console.error('Error fetching staking history:', error);
    res.status(500).json({ error: 'Failed to fetch staking history' });
  }
};

// Get transaction history
const getTransactionHistory = async (req, res) => {
  try {
    const { page = 1, limit = 20, type, status, tokenId } = req.query;
    const playerId = req.user.id;

    const history = await Transaction.getUserHistory(playerId, {
      page: parseInt(page),
      limit: parseInt(limit),
      type,
      status,
      tokenId
    });

    const total = await Transaction.countDocuments({
      $or: [
        { from: playerId },
        { to: playerId }
      ]
    });

    res.json({
      success: true,
      transactions: history.map(tx => tx.getSummary()),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching transaction history:', error);
    res.status(500).json({ error: 'Failed to fetch transaction history' });
  }
};

// Get token statistics
const getTokenStats = async (req, res) => {
  try {
    const { tokenId } = req.params;

    const stats = await tokenService.getTokenStats(tokenId);

    res.json({
      success: true,
      stats: stats
    });
  } catch (error) {
    console.error('Error fetching token stats:', error);
    res.status(500).json({ error: 'Failed to fetch token stats' });
  }
};

// Burn tokens
const burnTokens = async (req, res) => {
  try {
    const { tokenId, amount, reason } = req.body;
    const playerId = req.user.id;

    const transaction = await tokenService.burnTokens({
      playerId,
      tokenId,
      amount,
      reason
    });

    res.json({
      success: true,
      message: 'Tokens burned successfully',
      transaction: transaction.getSummary()
    });
  } catch (error) {
    console.error('Error burning tokens:', error);
    res.status(500).json({ error: 'Failed to burn tokens' });
  }
};

// Get governance information
const getGovernanceInfo = async (req, res) => {
  try {
    const { tokenId } = req.params;
    const playerId = req.user.id;

    const governanceInfo = await tokenService.getGovernanceInfo(playerId, tokenId);

    res.json({
      success: true,
      governance: governanceInfo
    });
  } catch (error) {
    console.error('Error fetching governance info:', error);
    res.status(500).json({ error: 'Failed to fetch governance info' });
  }
};

// Create governance proposal
const createProposal = async (req, res) => {
  try {
    const { tokenId, title, description, actions, votingPeriod } = req.body;
    const playerId = req.user.id;

    const proposal = await tokenService.createProposal({
      playerId,
      tokenId,
      title,
      description,
      actions,
      votingPeriod
    });

    res.status(201).json({
      success: true,
      message: 'Proposal created successfully',
      proposal: proposal
    });
  } catch (error) {
    console.error('Error creating proposal:', error);
    res.status(500).json({ error: 'Failed to create proposal' });
  }
};

// Vote on proposal
const voteOnProposal = async (req, res) => {
  try {
    const { proposalId } = req.params;
    const { support, votingPower } = req.body;
    const playerId = req.user.id;

    const vote = await tokenService.voteOnProposal({
      playerId,
      proposalId,
      support,
      votingPower
    });

    res.json({
      success: true,
      message: 'Vote cast successfully',
      vote: vote
    });
  } catch (error) {
    console.error('Error voting on proposal:', error);
    res.status(500).json({ error: 'Failed to vote on proposal' });
  }
};

module.exports = {
  getTokens,
  getToken,
  getPlayerBalance,
  getPlayerBalances,
  transferTokens,
  stakeTokens,
  unstakeTokens,
  getStakingInfo,
  getStakingHistory,
  getTransactionHistory,
  getTokenStats,
  burnTokens,
  getGovernanceInfo,
  createProposal,
  voteOnProposal
};
