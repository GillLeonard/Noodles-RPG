const Token = require('../models/Token');
const Transaction = require('../models/Transaction');
const Player = require('../models/Player');

class TokenService {
  // Get player token balance
  async getPlayerBalance(playerId, tokenId) {
    try {
      const player = await Player.findById(playerId);
      if (!player) {
        throw new Error('Player not found');
      }

      const token = await Token.findOne({ tokenId: tokenId });
      if (!token) {
        throw new Error('Token not found');
      }

      // Get balance from player's token balances
      let balance = 0;
      if (token.type === 'utility') {
        balance = player.tokens.utility;
      } else if (token.type === 'governance') {
        balance = player.tokens.governance;
      } else if (token.type === 'staking') {
        balance = player.tokens.staked;
      }

      return {
        tokenId: token.tokenId,
        symbol: token.symbol,
        type: token.type,
        balance: balance,
        decimals: token.decimals
      };
    } catch (error) {
      console.error('Error getting player balance:', error);
      throw error;
    }
  }

  // Get all player balances
  async getPlayerBalances(playerId) {
    try {
      const player = await Player.findById(playerId);
      if (!player) {
        throw new Error('Player not found');
      }

      const tokens = await Token.find({ status: 'active' });
      const balances = [];

      for (const token of tokens) {
        let balance = 0;
        if (token.type === 'utility') {
          balance = player.tokens.utility;
        } else if (token.type === 'governance') {
          balance = player.tokens.governance;
        } else if (token.type === 'staking') {
          balance = player.tokens.staked;
        }

        balances.push({
          tokenId: token.tokenId,
          symbol: token.symbol,
          type: token.type,
          balance: balance,
          decimals: token.decimals,
          currentPrice: token.market.currentPrice,
          value: balance * token.market.currentPrice
        });
      }

      return balances;
    } catch (error) {
      console.error('Error getting player balances:', error);
      throw error;
    }
  }

  // Transfer tokens
  async transferTokens({ fromPlayerId, toPlayerId, tokenId, amount, description }) {
    try {
      const token = await Token.findOne({ tokenId: tokenId });
      if (!token) {
        throw new Error('Token not found');
      }

      if (!token.isTransferable) {
        throw new Error('Token is not transferable');
      }

      const fromPlayer = await Player.findById(fromPlayerId);
      const toPlayer = await Player.findById(toPlayerId);

      if (!fromPlayer || !toPlayer) {
        throw new Error('Player not found');
      }

      // Check balance
      let fromBalance = 0;
      if (token.type === 'utility') {
        fromBalance = fromPlayer.tokens.utility;
      } else if (token.type === 'governance') {
        fromBalance = fromPlayer.tokens.governance;
      }

      if (fromBalance < amount) {
        throw new Error('Insufficient balance');
      }

      // Calculate fees
      const fees = this.calculateTransferFees(token, amount);
      const totalAmount = amount + fees.total;

      if (fromBalance < totalAmount) {
        throw new Error('Insufficient balance to cover fees');
      }

      // Update balances
      if (token.type === 'utility') {
        fromPlayer.tokens.utility -= totalAmount;
        toPlayer.tokens.utility += amount;
      } else if (token.type === 'governance') {
        fromPlayer.tokens.governance -= totalAmount;
        toPlayer.tokens.governance += amount;
      }

      await fromPlayer.save();
      await toPlayer.save();

      // Create transaction record
      const transaction = new Transaction({
        type: 'transfer',
        from: fromPlayerId,
        to: toPlayerId,
        token: {
          tokenId: token.tokenId,
          symbol: token.symbol,
          type: token.type
        },
        amount: amount,
        fees: fees,
        details: {
          description: description || `Transfer ${amount} ${token.symbol}`,
          category: 'transfer'
        },
        blockchain: {
          network: token.blockchain.network
        }
      });

      return await transaction.save();
    } catch (error) {
      console.error('Error transferring tokens:', error);
      throw error;
    }
  }

  // Stake tokens
  async stakeTokens({ playerId, tokenId, amount, duration }) {
    try {
      const token = await Token.findOne({ tokenId: tokenId });
      if (!token) {
        throw new Error('Token not found');
      }

      if (!token.isStakeable()) {
        throw new Error('Token is not stakeable');
      }

      const player = await Player.findById(playerId);
      if (!player) {
        throw new Error('Player not found');
      }

      // Check minimum stake amount
      if (amount < token.staking.minStakeAmount) {
        throw new Error(`Minimum stake amount is ${token.staking.minStakeAmount}`);
      }

      // Check maximum stake amount
      if (token.staking.maxStakeAmount && amount > token.staking.maxStakeAmount) {
        throw new Error(`Maximum stake amount is ${token.staking.maxStakeAmount}`);
      }

      // Check balance
      let balance = 0;
      if (token.type === 'utility') {
        balance = player.tokens.utility;
      } else if (token.type === 'governance') {
        balance = player.tokens.governance;
      }

      if (balance < amount) {
        throw new Error('Insufficient balance');
      }

      // Update balances
      if (token.type === 'utility') {
        player.tokens.utility -= amount;
        player.tokens.staked += amount;
      } else if (token.type === 'governance') {
        player.tokens.governance -= amount;
        player.tokens.staked += amount;
      }

      await player.save();

      // Create staking record
      const staking = {
        playerId: playerId,
        tokenId: tokenId,
        amount: amount,
        duration: duration,
        startDate: new Date(),
        endDate: new Date(Date.now() + duration * 24 * 60 * 60 * 1000),
        apy: token.staking.apy,
        status: 'active'
      };

      // Create transaction record
      const transaction = new Transaction({
        type: 'stake',
        from: playerId,
        token: {
          tokenId: token.tokenId,
          symbol: token.symbol,
          type: token.type
        },
        amount: amount,
        details: {
          description: `Staked ${amount} ${token.symbol} for ${duration} days`,
          category: 'staking',
          metadata: new Map([
          ['stakingId', staking._id],
          ['duration', duration],
          ['apy', token.staking.apy]
        ])
        },
        blockchain: {
          network: token.blockchain.network
        }
      });

      await transaction.save();

      return staking;
    } catch (error) {
      console.error('Error staking tokens:', error);
      throw error;
    }
  }

  // Unstake tokens
  async unstakeTokens({ playerId, stakingId }) {
    try {
      // This would typically query a staking collection
      // For now, we'll simulate unstaking
      const player = await Player.findById(playerId);
      if (!player) {
        throw new Error('Player not found');
      }

      // Calculate rewards and return tokens
      const stakedAmount = player.tokens.staked;
      const rewards = this.calculateStakingRewards(stakedAmount, 30, 0.1); // 30 days, 10% APY

      // Update balances
      player.tokens.staked -= stakedAmount;
      player.tokens.utility += stakedAmount + rewards;

      await player.save();

      // Create transaction record
      const transaction = new Transaction({
        type: 'unstake',
        to: playerId,
        token: {
          tokenId: 'GAME_TOKEN',
          symbol: 'GAME',
          type: 'utility'
        },
        amount: stakedAmount + rewards,
        details: {
          description: `Unstaked ${stakedAmount} tokens with ${rewards} rewards`,
          category: 'staking',
          metadata: new Map([
            ['stakingId', stakingId],
            ['rewards', rewards]
          ])
        }
      });

      await transaction.save();

      return {
        stakedAmount: stakedAmount,
        rewards: rewards,
        totalAmount: stakedAmount + rewards
      };
    } catch (error) {
      console.error('Error unstaking tokens:', error);
      throw error;
    }
  }

  // Get staking information
  async getStakingInfo(playerId, tokenId) {
    try {
      const token = await Token.findOne({ tokenId: tokenId });
      if (!token) {
        throw new Error('Token not found');
      }

      const player = await Player.findById(playerId);
      if (!player) {
        throw new Error('Player not found');
      }

      return {
        tokenId: token.tokenId,
        symbol: token.symbol,
        isStakeable: token.isStakeable(),
        minStakeAmount: token.staking.minStakeAmount,
        maxStakeAmount: token.staking.maxStakeAmount,
        apy: token.staking.apy,
        lockPeriod: token.staking.lockPeriod,
        stakedAmount: player.tokens.staked,
        availableBalance: token.type === 'utility' ? player.tokens.utility : player.tokens.governance
      };
    } catch (error) {
      console.error('Error getting staking info:', error);
      throw error;
    }
  }

  // Get staking history
  async getStakingHistory(playerId, options = {}) {
    try {
      const { page = 1, limit = 20 } = options;

      const transactions = await Transaction.find({
        from: playerId,
        type: { $in: ['stake', 'unstake'] }
      })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

      return transactions.map(tx => tx.getSummary());
    } catch (error) {
      console.error('Error getting staking history:', error);
      throw error;
    }
  }

  // Get token statistics
  async getTokenStats(tokenId) {
    try {
      const token = await Token.findOne({ tokenId: tokenId });
      if (!token) {
        throw new Error('Token not found');
      }

      const stats = await Transaction.getStats({
        'token.tokenId': tokenId
      });

      return {
        token: token.getSummary(),
        stats: stats[0] || {
          totalTransactions: 0,
          totalVolume: 0,
          totalFees: 0,
          byType: [],
          byStatus: []
        }
      };
    } catch (error) {
      console.error('Error getting token stats:', error);
      throw error;
    }
  }

  // Burn tokens
  async burnTokens({ playerId, tokenId, amount, reason }) {
    try {
      const token = await Token.findOne({ tokenId: tokenId });
      if (!token) {
        throw new Error('Token not found');
      }

      if (!token.isBurnable) {
        throw new Error('Token is not burnable');
      }

      const player = await Player.findById(playerId);
      if (!player) {
        throw new Error('Player not found');
      }

      // Check balance
      let balance = 0;
      if (token.type === 'utility') {
        balance = player.tokens.utility;
      } else if (token.type === 'governance') {
        balance = player.tokens.governance;
      }

      if (balance < amount) {
        throw new Error('Insufficient balance');
      }

      // Update balance
      if (token.type === 'utility') {
        player.tokens.utility -= amount;
      } else if (token.type === 'governance') {
        player.tokens.governance -= amount;
      }

      await player.save();

      // Update token supply
      token.burn(amount);
      await token.save();

      // Create transaction record
      const transaction = new Transaction({
        type: 'burn',
        from: playerId,
        token: {
          tokenId: token.tokenId,
          symbol: token.symbol,
          type: token.type
        },
        amount: amount,
        details: {
          description: `Burned ${amount} ${token.symbol}`,
          category: 'burn',
          metadata: new Map([
            ['reason', reason || 'User initiated burn']
          ])
        },
        blockchain: {
          network: token.blockchain.network
        }
      });

      return await transaction.save();
    } catch (error) {
      console.error('Error burning tokens:', error);
      throw error;
    }
  }

  // Get governance information
  async getGovernanceInfo(playerId, tokenId) {
    try {
      const token = await Token.findOne({ tokenId: tokenId });
      if (!token) {
        throw new Error('Token not found');
      }

      const player = await Player.findById(playerId);
      if (!player) {
        throw new Error('Player not found');
      }

      const balance = token.type === 'governance' ? player.tokens.governance : 0;
      const votingPower = token.calculateVotingPower(balance);
      const canCreateProposal = token.canCreateProposal(balance);

      return {
        tokenId: token.tokenId,
        symbol: token.symbol,
        isGovernanceToken: token.isGovernanceToken(),
        balance: balance,
        votingPower: votingPower,
        canCreateProposal: canCreateProposal,
        proposalThreshold: token.governance.proposalThreshold,
        quorum: token.governance.quorum,
        votingPeriod: token.governance.votingPeriod
      };
    } catch (error) {
      console.error('Error getting governance info:', error);
      throw error;
    }
  }

  // Create governance proposal
  async createProposal({ playerId, tokenId, title, description, actions, votingPeriod }) {
    try {
      const token = await Token.findOne({ tokenId: tokenId });
      if (!token) {
        throw new Error('Token not found');
      }

      const player = await Player.findById(playerId);
      if (!player) {
        throw new Error('Player not found');
      }

      const balance = token.type === 'governance' ? player.tokens.governance : 0;
      if (!token.canCreateProposal(balance)) {
        throw new Error('Insufficient balance to create proposal');
      }

      // Create proposal (simplified)
      const proposal = {
        proposalId: `prop_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        tokenId: tokenId,
        creator: playerId,
        title: title,
        description: description,
        actions: actions,
        votingPeriod: votingPeriod || token.governance.votingPeriod,
        status: 'active',
        createdAt: new Date(),
        votesFor: 0,
        votesAgainst: 0,
        totalVotes: 0
      };

      return proposal;
    } catch (error) {
      console.error('Error creating proposal:', error);
      throw error;
    }
  }

  // Vote on proposal
  async voteOnProposal({ playerId, proposalId, support, votingPower }) {
    try {
      // This would typically query a proposals collection
      // For now, we'll simulate voting
      const vote = {
        proposalId: proposalId,
        voter: playerId,
        support: support, // true for yes, false for no
        votingPower: votingPower,
        timestamp: new Date()
      };

      return vote;
    } catch (error) {
      console.error('Error voting on proposal:', error);
      throw error;
    }
  }

  // Calculate transfer fees
  calculateTransferFees(token, amount) {
    const networkFee = 0.001; // Fixed network fee
    const platformFee = amount * (token.utility.transactionFee / 100);
    
    return {
      network: networkFee,
      platform: platformFee,
      total: networkFee + platformFee
    };
  }

  // Calculate staking rewards
  calculateStakingRewards(amount, days, apy) {
    const dailyRate = apy / 365;
    return amount * dailyRate * days;
  }
}

module.exports = new TokenService();
