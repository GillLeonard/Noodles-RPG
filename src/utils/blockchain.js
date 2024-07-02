// Blockchain utilities for the Noodles RPG game

const Web3 = require('web3');
const { logger } = require('./logger');

/**
 * Blockchain configuration
 */
const BLOCKCHAIN_CONFIG = {
  // Network configuration
  networks: {
    mainnet: {
      rpcUrl: process.env.MAINNET_RPC_URL || 'https://mainnet.infura.io/v3/YOUR_PROJECT_ID',
      chainId: 1,
      name: 'Ethereum Mainnet'
    },
    polygon: {
      rpcUrl: process.env.POLYGON_RPC_URL || 'https://polygon-rpc.com',
      chainId: 137,
      name: 'Polygon'
    },
    bsc: {
      rpcUrl: process.env.BSC_RPC_URL || 'https://bsc-dataseed.binance.org',
      chainId: 56,
      name: 'BSC'
    },
    testnet: {
      rpcUrl: process.env.TESTNET_RPC_URL || 'http://localhost:8545',
      chainId: 1337,
      name: 'Local Testnet'
    }
  },
  
  // Contract addresses
  contracts: {
    nftContract: process.env.NFT_CONTRACT_ADDRESS || '0x0000000000000000000000000000000000000000',
    tokenContract: process.env.TOKEN_CONTRACT_ADDRESS || '0x0000000000000000000000000000000000000000',
    marketplaceContract: process.env.MARKETPLACE_CONTRACT_ADDRESS || '0x0000000000000000000000000000000000000000',
    stakingContract: process.env.STAKING_CONTRACT_ADDRESS || '0x0000000000000000000000000000000000000000'
  },
  
  // Gas configuration
  gas: {
    defaultGasLimit: 300000,
    maxGasPrice: '100000000000', // 100 gwei
    gasPriceMultiplier: 1.1
  },
  
  // Transaction configuration
  transaction: {
    timeout: 300000, // 5 minutes
    retryAttempts: 3,
    retryDelay: 1000
  }
};

/**
 * Web3 instance manager
 */
class Web3Manager {
  constructor() {
    this.instances = new Map();
    this.currentNetwork = process.env.BLOCKCHAIN_NETWORK || 'testnet';
  }

  /**
   * Get Web3 instance for network
   */
  getWeb3(network = this.currentNetwork) {
    if (!this.instances.has(network)) {
      const config = BLOCKCHAIN_CONFIG.networks[network];
      if (!config) {
        throw new Error(`Unsupported network: ${network}`);
      }
      
      const web3 = new Web3(config.rpcUrl);
      this.instances.set(network, web3);
    }
    
    return this.instances.get(network);
  }

  /**
   * Switch network
   */
  switchNetwork(network) {
    if (!BLOCKCHAIN_CONFIG.networks[network]) {
      throw new Error(`Unsupported network: ${network}`);
    }
    
    this.currentNetwork = network;
    logger.info(`Switched to network: ${network}`);
  }

  /**
   * Get current network
   */
  getCurrentNetwork() {
    return this.currentNetwork;
  }

  /**
   * Get network configuration
   */
  getNetworkConfig(network = this.currentNetwork) {
    return BLOCKCHAIN_CONFIG.networks[network];
  }
}

/**
 * Contract manager
 */
class ContractManager {
  constructor(web3Manager) {
    this.web3Manager = web3Manager;
    this.contracts = new Map();
  }

  /**
   * Get contract instance
   */
  getContract(contractName, network = this.web3Manager.getCurrentNetwork()) {
    const key = `${contractName}_${network}`;
    
    if (!this.contracts.has(key)) {
      const web3 = this.web3Manager.getWeb3(network);
      const contractAddress = BLOCKCHAIN_CONFIG.contracts[contractName];
      
      if (!contractAddress || contractAddress === '0x0000000000000000000000000000000000000000') {
        throw new Error(`Contract address not configured for ${contractName}`);
      }
      
      // Load contract ABI (in production, this would be loaded from a file)
      const abi = this.getContractABI(contractName);
      
      const contract = new web3.eth.Contract(abi, contractAddress);
      this.contracts.set(key, contract);
    }
    
    return this.contracts.get(key);
  }

  /**
   * Get contract ABI
   */
  getContractABI(contractName) {
    // In production, load from compiled contract files
    const abis = {
      nftContract: [
        {
          "inputs": [{"internalType": "address", "name": "to", "type": "address"}, {"internalType": "uint256", "name": "tokenId", "type": "uint256"}],
          "name": "mint",
          "outputs": [],
          "stateMutability": "nonpayable",
          "type": "function"
        },
        {
          "inputs": [{"internalType": "uint256", "name": "tokenId", "type": "uint256"}],
          "name": "ownerOf",
          "outputs": [{"internalType": "address", "name": "", "type": "address"}],
          "stateMutability": "view",
          "type": "function"
        }
      ],
      tokenContract: [
        {
          "inputs": [{"internalType": "address", "name": "to", "type": "address"}, {"internalType": "uint256", "name": "amount", "type": "uint256"}],
          "name": "transfer",
          "outputs": [{"internalType": "bool", "name": "", "type": "bool"}],
          "stateMutability": "nonpayable",
          "type": "function"
        },
        {
          "inputs": [{"internalType": "address", "name": "account", "type": "address"}],
          "name": "balanceOf",
          "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
          "stateMutability": "view",
          "type": "function"
        }
      ]
    };
    
    return abis[contractName] || [];
  }
}

/**
 * Transaction manager
 */
class TransactionManager {
  constructor(web3Manager) {
    this.web3Manager = web3Manager;
  }

  /**
   * Send transaction
   */
  async sendTransaction(transaction, privateKey, network = this.web3Manager.getCurrentNetwork()) {
    try {
      const web3 = this.web3Manager.getWeb3(network);
      const account = web3.eth.accounts.privateKeyToAccount(privateKey);
      
      // Estimate gas
      const gasEstimate = await transaction.estimateGas({ from: account.address });
      const gasLimit = Math.floor(gasEstimate * 1.2); // Add 20% buffer
      
      // Get gas price
      const gasPrice = await this.getGasPrice(web3);
      
      // Build transaction
      const tx = {
        from: account.address,
        gas: gasLimit,
        gasPrice: gasPrice,
        data: transaction.encodeABI()
      };
      
      // Sign and send transaction
      const signedTx = await account.signTransaction(tx);
      const receipt = await web3.eth.sendSignedTransaction(signedTx.rawTransaction);
      
      logger.info('Transaction sent successfully', {
        txHash: receipt.transactionHash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed
      });
      
      return receipt;
    } catch (error) {
      logger.error('Transaction failed', { error: error.message });
      throw error;
    }
  }

  /**
   * Get gas price
   */
  async getGasPrice(web3) {
    try {
      const gasPrice = await web3.eth.getGasPrice();
      const maxGasPrice = web3.utils.toWei(BLOCKCHAIN_CONFIG.gas.maxGasPrice, 'gwei');
      
      if (gasPrice > maxGasPrice) {
        return maxGasPrice;
      }
      
      return Math.floor(gasPrice * BLOCKCHAIN_CONFIG.gas.gasPriceMultiplier);
    } catch (error) {
      logger.warn('Failed to get gas price, using default', { error: error.message });
      return web3.utils.toWei('20', 'gwei'); // Default gas price
    }
  }

  /**
   * Wait for transaction confirmation
   */
  async waitForConfirmation(txHash, network = this.web3Manager.getCurrentNetwork()) {
    const web3 = this.web3Manager.getWeb3(network);
    const startTime = Date.now();
    
    while (Date.now() - startTime < BLOCKCHAIN_CONFIG.transaction.timeout) {
      try {
        const receipt = await web3.eth.getTransactionReceipt(txHash);
        if (receipt && receipt.status) {
          return receipt;
        }
      } catch (error) {
        // Transaction not yet mined
      }
      
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    throw new Error('Transaction confirmation timeout');
  }
}

/**
 * NFT utilities
 */
const nftUtils = {
  /**
   * Mint NFT
   */
  async mintNFT(to, tokenId, metadataURI, privateKey, network = 'testnet') {
    try {
      const web3Manager = new Web3Manager();
      const contractManager = new ContractManager(web3Manager);
      const transactionManager = new TransactionManager(web3Manager);
      
      const nftContract = contractManager.getContract('nftContract', network);
      const transaction = nftContract.methods.mint(to, tokenId);
      
      const receipt = await transactionManager.sendTransaction(transaction, privateKey, network);
      
      logger.info('NFT minted successfully', {
        to,
        tokenId,
        metadataURI,
        txHash: receipt.transactionHash
      });
      
      return receipt;
    } catch (error) {
      logger.error('NFT minting failed', { error: error.message });
      throw error;
    }
  },

  /**
   * Transfer NFT
   */
  async transferNFT(from, to, tokenId, privateKey, network = 'testnet') {
    try {
      const web3Manager = new Web3Manager();
      const contractManager = new ContractManager(web3Manager);
      const transactionManager = new TransactionManager(web3Manager);
      
      const nftContract = contractManager.getContract('nftContract', network);
      const transaction = nftContract.methods.transferFrom(from, to, tokenId);
      
      const receipt = await transactionManager.sendTransaction(transaction, privateKey, network);
      
      logger.info('NFT transferred successfully', {
        from,
        to,
        tokenId,
        txHash: receipt.transactionHash
      });
      
      return receipt;
    } catch (error) {
      logger.error('NFT transfer failed', { error: error.message });
      throw error;
    }
  },

  /**
   * Get NFT owner
   */
  async getNFTOwner(tokenId, network = 'testnet') {
    try {
      const web3Manager = new Web3Manager();
      const contractManager = new ContractManager(web3Manager);
      
      const nftContract = contractManager.getContract('nftContract', network);
      const owner = await nftContract.methods.ownerOf(tokenId).call();
      
      return owner;
    } catch (error) {
      logger.error('Failed to get NFT owner', { error: error.message });
      throw error;
    }
  }
};

/**
 * Token utilities
 */
const tokenUtils = {
  /**
   * Transfer tokens
   */
  async transferTokens(from, to, amount, privateKey, network = 'testnet') {
    try {
      const web3Manager = new Web3Manager();
      const contractManager = new ContractManager(web3Manager);
      const transactionManager = new TransactionManager(web3Manager);
      
      const tokenContract = contractManager.getContract('tokenContract', network);
      const transaction = tokenContract.methods.transfer(to, amount);
      
      const receipt = await transactionManager.sendTransaction(transaction, privateKey, network);
      
      logger.info('Tokens transferred successfully', {
        from,
        to,
        amount,
        txHash: receipt.transactionHash
      });
      
      return receipt;
    } catch (error) {
      logger.error('Token transfer failed', { error: error.message });
      throw error;
    }
  },

  /**
   * Get token balance
   */
  async getTokenBalance(address, network = 'testnet') {
    try {
      const web3Manager = new Web3Manager();
      const contractManager = new ContractManager(web3Manager);
      
      const tokenContract = contractManager.getContract('tokenContract', network);
      const balance = await tokenContract.methods.balanceOf(address).call();
      
      return balance;
    } catch (error) {
      logger.error('Failed to get token balance', { error: error.message });
      throw error;
    }
  }
};

/**
 * Blockchain utilities
 */
const blockchainUtils = {
  /**
   * Get block information
   */
  async getBlock(blockNumber, network = 'testnet') {
    try {
      const web3 = new Web3Manager().getWeb3(network);
      const block = await web3.eth.getBlock(blockNumber);
      return block;
    } catch (error) {
      logger.error('Failed to get block information', { error: error.message });
      throw error;
    }
  },

  /**
   * Get transaction information
   */
  async getTransaction(txHash, network = 'testnet') {
    try {
      const web3 = new Web3Manager().getWeb3(network);
      const transaction = await web3.eth.getTransaction(txHash);
      return transaction;
    } catch (error) {
      logger.error('Failed to get transaction information', { error: error.message });
      throw error;
    }
  },

  /**
   * Get account balance
   */
  async getBalance(address, network = 'testnet') {
    try {
      const web3 = new Web3Manager().getWeb3(network);
      const balance = await web3.eth.getBalance(address);
      return web3.utils.fromWei(balance, 'ether');
    } catch (error) {
      logger.error('Failed to get account balance', { error: error.message });
      throw error;
    }
  },

  /**
   * Validate address
   */
  isValidAddress(address) {
    try {
      const web3 = new Web3Manager().getWeb3();
      return web3.utils.isAddress(address);
    } catch (error) {
      return false;
    }
  },

  /**
   * Convert Wei to Ether
   */
  fromWei(value, unit = 'ether') {
    try {
      const web3 = new Web3Manager().getWeb3();
      return web3.utils.fromWei(value, unit);
    } catch (error) {
      logger.error('Failed to convert Wei to Ether', { error: error.message });
      throw error;
    }
  },

  /**
   * Convert Ether to Wei
   */
  toWei(value, unit = 'ether') {
    try {
      const web3 = new Web3Manager().getWeb3();
      return web3.utils.toWei(value, unit);
    } catch (error) {
      logger.error('Failed to convert Ether to Wei', { error: error.message });
      throw error;
    }
  }
};

/**
 * Create blockchain manager instances
 */
const web3Manager = new Web3Manager();
const contractManager = new ContractManager(web3Manager);
const transactionManager = new TransactionManager(web3Manager);

module.exports = {
  BLOCKCHAIN_CONFIG,
  Web3Manager,
  ContractManager,
  TransactionManager,
  nftUtils,
  tokenUtils,
  blockchainUtils,
  web3Manager,
  contractManager,
  transactionManager
};
