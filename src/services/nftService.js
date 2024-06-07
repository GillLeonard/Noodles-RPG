const NFT = require('../models/NFT');
const Item = require('../models/Item');
const Player = require('../models/Player');
const { ethers } = require('ethers');

class NFTService {
  // Mint a new NFT
  async mintNFT({ itemId, playerId, contractAddress }) {
    try {
      // Get item template
      const item = await Item.findById(itemId);
      if (!item) {
        throw new Error('Item not found');
      }

      // Generate unique token ID
      const tokenId = await this.generateTokenId(contractAddress);

      // Create NFT metadata
      const metadata = {
        name: item.name,
        description: item.description,
        image: item.image || item.icon,
        animation_url: item.animationUrl,
        properties: {
          itemType: item.itemType,
          category: item.category,
          rarity: item.rarity,
          level: item.equipment?.level || 1
        }
      };

      // Upload metadata to IPFS
      const ipfsHash = await this.uploadToIPFS(metadata);

      // Create NFT record
      const nft = new NFT({
        tokenId,
        contractAddress,
        name: item.name,
        description: item.description,
        image: item.image || item.icon,
        animationUrl: item.animationUrl,
        properties: new Map(Object.entries(metadata.properties)),
        itemType: item.itemType,
        category: item.category,
        rarity: item.rarity,
        gameStats: {
          level: item.equipment?.level || 1,
          attributes: item.equipment?.attributes || {},
          combatStats: item.equipment?.combatStats || {},
          durability: {
            current: item.equipment?.durability?.maximum || 100,
            maximum: item.equipment?.durability?.maximum || 100
          }
        },
        equipmentSlot: item.equipment?.slot || null,
        crafting: {
          materials: item.crafting?.materials || [],
          craftingLevel: item.crafting?.craftingLevel || 1,
          enhancementLevel: 0,
          enhancementMaterials: item.enhancement?.enhancementMaterials || []
        },
        owner: playerId,
        blockchain: {
          network: 'ethereum',
          transactionHash: await this.mintOnBlockchain(contractAddress, tokenId, ipfsHash),
          blockNumber: await this.getCurrentBlockNumber(),
          isMinted: true
        },
        ipfs: {
          metadataHash: ipfsHash
        }
      });

      return await nft.save();
    } catch (error) {
      console.error('Error minting NFT:', error);
      throw error;
    }
  }

  // Transfer NFT ownership
  async transferNFT(nft, newOwnerId, transactionHash = null) {
    try {
      // Add current owner to previous owners
      nft.previousOwners.push({
        owner: nft.owner,
        acquiredAt: nft.lastTransferredAt,
        transactionHash: transactionHash
      });

      // Update ownership
      nft.owner = newOwnerId;
      nft.lastTransferredAt = new Date();

      // Remove from market if listed
      if (nft.market.isListed) {
        nft.market.isListed = false;
        nft.market.price = 0;
        nft.market.listingDate = null;
        nft.market.expirationDate = null;
      }

      // Record blockchain transaction
      if (transactionHash) {
        nft.blockchain.transactionHash = transactionHash;
        nft.blockchain.blockNumber = await this.getCurrentBlockNumber();
      }

      return await nft.save();
    } catch (error) {
      console.error('Error transferring NFT:', error);
      throw error;
    }
  }

  // List NFT on market
  async listNFT(nft, price, currency = 'ETH', duration = 7) {
    try {
      nft.market.isListed = true;
      nft.market.price = price;
      nft.market.currency = currency;
      nft.market.listingDate = new Date();
      nft.market.expirationDate = new Date(Date.now() + duration * 24 * 60 * 60 * 1000);

      return await nft.save();
    } catch (error) {
      console.error('Error listing NFT:', error);
      throw error;
    }
  }

  // Remove NFT from market
  async unlistNFT(nft) {
    try {
      nft.market.isListed = false;
      nft.market.price = 0;
      nft.market.listingDate = null;
      nft.market.expirationDate = null;

      return await nft.save();
    } catch (error) {
      console.error('Error unlisting NFT:', error);
      throw error;
    }
  }

  // Buy NFT from market
  async buyNFT(nft, buyerId, transactionHash) {
    try {
      const sellerId = nft.owner;

      // Transfer ownership
      await this.transferNFT(nft, buyerId, transactionHash);

      // Process payment (simplified - would integrate with payment system)
      await this.processPayment(buyerId, sellerId, nft.market.price, nft.market.currency);

      return nft;
    } catch (error) {
      console.error('Error buying NFT:', error);
      throw error;
    }
  }

  // Enhance NFT
  async enhanceNFT(nft, materials) {
    try {
      if (!nft.canBeEnhanced()) {
        throw new Error('NFT cannot be enhanced');
      }

      // Validate materials
      const requiredMaterials = nft.crafting.enhancementMaterials;
      for (const required of requiredMaterials) {
        const provided = materials.find(m => m.itemId === required.itemId);
        if (!provided || provided.quantity < required.quantity) {
          throw new Error(`Insufficient materials for enhancement`);
        }
      }

      // Enhance the NFT
      nft.crafting.enhancementLevel += 1;

      // Increase stats based on enhancement level
      const statIncrease = nft.crafting.enhancementLevel * 2;
      Object.keys(nft.gameStats.attributes).forEach(attr => {
        nft.gameStats.attributes[attr] += statIncrease;
      });

      Object.keys(nft.gameStats.combatStats).forEach(stat => {
        nft.gameStats.combatStats[stat] += statIncrease;
      });

      return await nft.save();
    } catch (error) {
      console.error('Error enhancing NFT:', error);
      throw error;
    }
  }

  // Repair NFT
  async repairNFT(nft, repairAmount = 100) {
    try {
      if (nft.itemType !== 'equipment') {
        throw new Error('Only equipment can be repaired');
      }

      nft.gameStats.durability.current = Math.min(
        nft.gameStats.durability.maximum,
        nft.gameStats.durability.current + repairAmount
      );

      return await nft.save();
    } catch (error) {
      console.error('Error repairing NFT:', error);
      throw error;
    }
  }

  // Burn NFT
  async burnNFT(nft) {
    try {
      nft.status = 'burned';
      nft.isTransferable = false;
      nft.isTradeable = false;
      nft.blockchain.isBurned = true;

      return await nft.save();
    } catch (error) {
      console.error('Error burning NFT:', error);
      throw error;
    }
  }

  // Get NFT summary for list views
  getNFTSummary(nft) {
    return {
      id: nft._id,
      tokenId: nft.tokenId,
      name: nft.name,
      image: nft.image,
      itemType: nft.itemType,
      category: nft.category,
      rarity: nft.rarity,
      level: nft.gameStats.level,
      enhancementLevel: nft.crafting.enhancementLevel,
      marketValue: nft.calculateMarketValue(),
      isListed: nft.market.isListed,
      price: nft.market.price,
      currency: nft.market.currency,
      status: nft.status,
      createdAt: nft.createdAt,
      owner: nft.owner
    };
  }

  // Get detailed NFT information
  getNFTDetails(nft) {
    return {
      id: nft._id,
      tokenId: nft.tokenId,
      contractAddress: nft.contractAddress,
      name: nft.name,
      description: nft.description,
      image: nft.image,
      animationUrl: nft.animationUrl,
      properties: Object.fromEntries(nft.properties),
      itemType: nft.itemType,
      category: nft.category,
      rarity: nft.rarity,
      gameStats: nft.gameStats,
      equipmentSlot: nft.equipmentSlot,
      crafting: nft.crafting,
      owner: nft.owner,
      previousOwners: nft.previousOwners,
      market: nft.market,
      blockchain: nft.blockchain,
      ipfs: nft.ipfs,
      status: nft.status,
      isTransferable: nft.isTransferable,
      isTradeable: nft.isTradeable,
      totalStats: nft.totalStats,
      marketValue: nft.calculateMarketValue(),
      createdAt: nft.createdAt,
      updatedAt: nft.updatedAt,
      lastTransferredAt: nft.lastTransferredAt
    };
  }

  // Get market listing information
  getMarketListing(nft) {
    return {
      id: nft._id,
      tokenId: nft.tokenId,
      name: nft.name,
      image: nft.image,
      itemType: nft.itemType,
      category: nft.category,
      rarity: nft.rarity,
      level: nft.gameStats.level,
      enhancementLevel: nft.crafting.enhancementLevel,
      price: nft.market.price,
      currency: nft.market.currency,
      listingDate: nft.market.listingDate,
      expirationDate: nft.market.expirationDate,
      owner: nft.owner,
      marketValue: nft.calculateMarketValue()
    };
  }

  // Generate unique token ID
  async generateTokenId(contractAddress) {
    const lastNFT = await NFT.findOne({ contractAddress })
      .sort({ tokenId: -1 })
      .select('tokenId');
    
    const lastTokenId = lastNFT ? parseInt(lastNFT.tokenId) : 0;
    return (lastTokenId + 1).toString();
  }

  // Upload metadata to IPFS
  async uploadToIPFS(metadata) {
    try {
      // This would integrate with IPFS service
      // For now, return a mock hash
      const crypto = require('crypto');
      return crypto.createHash('sha256').update(JSON.stringify(metadata)).digest('hex');
    } catch (error) {
      console.error('Error uploading to IPFS:', error);
      throw error;
    }
  }

  // Mint NFT on blockchain
  async mintOnBlockchain(contractAddress, tokenId, ipfsHash) {
    try {
      // This would integrate with blockchain service
      // For now, return a mock transaction hash
      const crypto = require('crypto');
      return '0x' + crypto.randomBytes(32).toString('hex');
    } catch (error) {
      console.error('Error minting on blockchain:', error);
      throw error;
    }
  }

  // Get current block number
  async getCurrentBlockNumber() {
    try {
      // This would integrate with blockchain service
      // For now, return a mock block number
      return Math.floor(Math.random() * 1000000) + 1000000;
    } catch (error) {
      console.error('Error getting block number:', error);
      throw error;
    }
  }

  // Process payment
  async processPayment(buyerId, sellerId, amount, currency) {
    try {
      // This would integrate with payment system
      // For now, just log the transaction
      console.log(`Payment: ${buyerId} pays ${sellerId} ${amount} ${currency}`);
    } catch (error) {
      console.error('Error processing payment:', error);
      throw error;
    }
  }

  // Get NFT statistics
  async getNFTStats(playerId) {
    try {
      const stats = await NFT.aggregate([
        { $match: { owner: playerId, status: 'active' } },
        {
          $group: {
            _id: null,
            totalNFTs: { $sum: 1 },
            totalValue: { $sum: { $toDouble: '$marketValue' } },
            byType: {
              $push: {
                type: '$itemType',
                value: { $toDouble: '$marketValue' }
              }
            },
            byRarity: {
              $push: {
                rarity: '$rarity',
                value: { $toDouble: '$marketValue' }
              }
            }
          }
        }
      ]);

      return stats[0] || {
        totalNFTs: 0,
        totalValue: 0,
        byType: [],
        byRarity: []
      };
    } catch (error) {
      console.error('Error getting NFT stats:', error);
      throw error;
    }
  }
}

module.exports = new NFTService();
