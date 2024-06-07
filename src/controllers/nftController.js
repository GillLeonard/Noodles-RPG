const NFT = require('../models/NFT');
const Item = require('../models/Item');
const Player = require('../models/Player');
const nftService = require('../services/nftService');

// Get all NFTs owned by player
const getPlayerNFTs = async (req, res) => {
  try {
    const playerId = req.user.id;
    const { page = 1, limit = 20, itemType, rarity, status } = req.query;

    const filter = { owner: playerId };
    
    if (itemType) filter.itemType = itemType;
    if (rarity) filter.rarity = rarity;
    if (status) filter.status = status;

    const nfts = await NFT.find(filter)
      .populate('owner', 'username')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await NFT.countDocuments(filter);

    res.json({
      success: true,
      nfts: nfts.map(nft => nftService.getNFTSummary(nft)),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching player NFTs:', error);
    res.status(500).json({ error: 'Failed to fetch NFTs' });
  }
};

// Get specific NFT details
const getNFT = async (req, res) => {
  try {
    const { nftId } = req.params;
    const playerId = req.user.id;

    const nft = await NFT.findOne({
      _id: nftId,
      owner: playerId
    }).populate('owner', 'username');

    if (!nft) {
      return res.status(404).json({ error: 'NFT not found' });
    }

    res.json({
      success: true,
      nft: nftService.getNFTDetails(nft)
    });
  } catch (error) {
    console.error('Error fetching NFT:', error);
    res.status(500).json({ error: 'Failed to fetch NFT' });
  }
};

// Mint new NFT
const mintNFT = async (req, res) => {
  try {
    const { itemId, quantity = 1 } = req.body;
    const playerId = req.user.id;

    // Check if item exists and is NFT-able
    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    if (!item.isNFT) {
      return res.status(400).json({ error: 'Item cannot be minted as NFT' });
    }

    // Check if player has enough items
    const player = await Player.findById(playerId);
    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    // Mint NFTs
    const mintedNFTs = [];
    for (let i = 0; i < quantity; i++) {
      const nft = await nftService.mintNFT({
        itemId,
        playerId,
        contractAddress: item.nftContract
      });
      mintedNFTs.push(nft);
    }

    res.status(201).json({
      success: true,
      message: `Successfully minted ${quantity} NFT(s)`,
      nfts: mintedNFTs.map(nft => nftService.getNFTSummary(nft))
    });
  } catch (error) {
    console.error('Error minting NFT:', error);
    res.status(500).json({ error: 'Failed to mint NFT' });
  }
};

// Transfer NFT to another player
const transferNFT = async (req, res) => {
  try {
    const { nftId } = req.params;
    const { toPlayerId, transactionHash } = req.body;
    const fromPlayerId = req.user.id;

    // Validate recipient
    const toPlayer = await Player.findById(toPlayerId);
    if (!toPlayer) {
      return res.status(404).json({ error: 'Recipient player not found' });
    }

    // Get NFT
    const nft = await NFT.findOne({
      _id: nftId,
      owner: fromPlayerId
    });

    if (!nft) {
      return res.status(404).json({ error: 'NFT not found' });
    }

    if (!nft.isTransferable) {
      return res.status(400).json({ error: 'NFT is not transferable' });
    }

    // Transfer NFT
    await nftService.transferNFT(nft, toPlayerId, transactionHash);

    res.json({
      success: true,
      message: 'NFT transferred successfully'
    });
  } catch (error) {
    console.error('Error transferring NFT:', error);
    res.status(500).json({ error: 'Failed to transfer NFT' });
  }
};

// List NFT on market
const listNFT = async (req, res) => {
  try {
    const { nftId } = req.params;
    const { price, currency = 'ETH', duration = 7 } = req.body;
    const playerId = req.user.id;

    const nft = await NFT.findOne({
      _id: nftId,
      owner: playerId
    });

    if (!nft) {
      return res.status(404).json({ error: 'NFT not found' });
    }

    if (!nft.isTradeable) {
      return res.status(400).json({ error: 'NFT is not tradeable' });
    }

    if (nft.market.isListed) {
      return res.status(400).json({ error: 'NFT is already listed on market' });
    }

    // List NFT
    await nftService.listNFT(nft, price, currency, duration);

    res.json({
      success: true,
      message: 'NFT listed on market successfully',
      nft: nftService.getNFTSummary(nft)
    });
  } catch (error) {
    console.error('Error listing NFT:', error);
    res.status(500).json({ error: 'Failed to list NFT' });
  }
};

// Remove NFT from market
const unlistNFT = async (req, res) => {
  try {
    const { nftId } = req.params;
    const playerId = req.user.id;

    const nft = await NFT.findOne({
      _id: nftId,
      owner: playerId
    });

    if (!nft) {
      return res.status(404).json({ error: 'NFT not found' });
    }

    if (!nft.market.isListed) {
      return res.status(400).json({ error: 'NFT is not listed on market' });
    }

    // Unlist NFT
    await nftService.unlistNFT(nft);

    res.json({
      success: true,
      message: 'NFT removed from market successfully',
      nft: nftService.getNFTSummary(nft)
    });
  } catch (error) {
    console.error('Error unlisting NFT:', error);
    res.status(500).json({ error: 'Failed to unlist NFT' });
  }
};

// Buy NFT from market
const buyNFT = async (req, res) => {
  try {
    const { nftId } = req.params;
    const { transactionHash } = req.body;
    const buyerId = req.user.id;

    const nft = await NFT.findOne({
      _id: nftId,
      'market.isListed': true
    }).populate('owner');

    if (!nft) {
      return res.status(404).json({ error: 'NFT not found or not listed' });
    }

    if (nft.owner._id.toString() === buyerId) {
      return res.status(400).json({ error: 'Cannot buy your own NFT' });
    }

    // Check if listing has expired
    if (nft.market.expirationDate && new Date() > nft.market.expirationDate) {
      return res.status(400).json({ error: 'NFT listing has expired' });
    }

    // Process purchase
    await nftService.buyNFT(nft, buyerId, transactionHash);

    res.json({
      success: true,
      message: 'NFT purchased successfully',
      nft: nftService.getNFTSummary(nft)
    });
  } catch (error) {
    console.error('Error buying NFT:', error);
    res.status(500).json({ error: 'Failed to buy NFT' });
  }
};

// Enhance NFT
const enhanceNFT = async (req, res) => {
  try {
    const { nftId } = req.params;
    const { materials } = req.body;
    const playerId = req.user.id;

    const nft = await NFT.findOne({
      _id: nftId,
      owner: playerId
    });

    if (!nft) {
      return res.status(404).json({ error: 'NFT not found' });
    }

    if (!nft.canBeEnhanced()) {
      return res.status(400).json({ error: 'NFT cannot be enhanced' });
    }

    // Enhance NFT
    const enhancedNFT = await nftService.enhanceNFT(nft, materials);

    res.json({
      success: true,
      message: 'NFT enhanced successfully',
      nft: nftService.getNFTDetails(enhancedNFT)
    });
  } catch (error) {
    console.error('Error enhancing NFT:', error);
    res.status(500).json({ error: 'Failed to enhance NFT' });
  }
};

// Repair NFT
const repairNFT = async (req, res) => {
  try {
    const { nftId } = req.params;
    const { repairAmount = 100 } = req.body;
    const playerId = req.user.id;

    const nft = await NFT.findOne({
      _id: nftId,
      owner: playerId
    });

    if (!nft) {
      return res.status(404).json({ error: 'NFT not found' });
    }

    if (nft.itemType !== 'equipment') {
      return res.status(400).json({ error: 'Only equipment can be repaired' });
    }

    // Repair NFT
    await nftService.repairNFT(nft, repairAmount);

    res.json({
      success: true,
      message: 'NFT repaired successfully',
      nft: nftService.getNFTDetails(nft)
    });
  } catch (error) {
    console.error('Error repairing NFT:', error);
    res.status(500).json({ error: 'Failed to repair NFT' });
  }
};

// Get market listings
const getMarketListings = async (req, res) => {
  try {
    const { page = 1, limit = 20, itemType, rarity, minPrice, maxPrice, currency } = req.query;

    const filter = { 'market.isListed': true, status: 'active' };
    
    if (itemType) filter.itemType = itemType;
    if (rarity) filter.rarity = rarity;
    if (currency) filter['market.currency'] = currency;
    
    if (minPrice || maxPrice) {
      filter['market.price'] = {};
      if (minPrice) filter['market.price'].$gte = parseFloat(minPrice);
      if (maxPrice) filter['market.price'].$lte = parseFloat(maxPrice);
    }

    const nfts = await NFT.find(filter)
      .populate('owner', 'username')
      .sort({ 'market.listingDate': -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await NFT.countDocuments(filter);

    res.json({
      success: true,
      nfts: nfts.map(nft => nftService.getMarketListing(nft)),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching market listings:', error);
    res.status(500).json({ error: 'Failed to fetch market listings' });
  }
};

// Burn NFT
const burnNFT = async (req, res) => {
  try {
    const { nftId } = req.params;
    const playerId = req.user.id;

    const nft = await NFT.findOne({
      _id: nftId,
      owner: playerId
    });

    if (!nft) {
      return res.status(404).json({ error: 'NFT not found' });
    }

    // Burn NFT
    await nftService.burnNFT(nft);

    res.json({
      success: true,
      message: 'NFT burned successfully'
    });
  } catch (error) {
    console.error('Error burning NFT:', error);
    res.status(500).json({ error: 'Failed to burn NFT' });
  }
};

module.exports = {
  getPlayerNFTs,
  getNFT,
  mintNFT,
  transferNFT,
  listNFT,
  unlistNFT,
  buyNFT,
  enhanceNFT,
  repairNFT,
  getMarketListings,
  burnNFT
};
