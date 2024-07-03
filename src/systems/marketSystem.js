// Market system for the Noodles RPG game

const { logger } = require('../utils/logger');
const { eventManager, EVENT_TYPES } = require('../utils/events');

/**
 * Market listing types
 */
const LISTING_TYPES = {
  FIXED_PRICE: 'fixed_price',
  AUCTION: 'auction',
  BID: 'bid'
};

/**
 * Market listing status
 */
const LISTING_STATUS = {
  ACTIVE: 'active',
  SOLD: 'sold',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired'
};

/**
 * Market system class
 */
class MarketSystem {
  constructor() {
    this.listings = new Map(); // listingId -> listing data
    this.playerListings = new Map(); // playerId -> listingIds array
    this.marketStats = {
      totalListings: 0,
      totalSales: 0,
      totalVolume: 0,
      averagePrice: 0,
      lastUpdated: Date.now()
    };
    this.setupEventHandlers();
  }

  /**
   * Setup event handlers
   */
  setupEventHandlers() {
    // NFT events
    eventManager.registerHandler(EVENT_TYPES.NFT_LISTED, this.handleNFTListed.bind(this));
    eventManager.registerHandler(EVENT_TYPES.NFT_SOLD, this.handleNFTSold.bind(this));
    
    // Token events
    eventManager.registerHandler(EVENT_TYPES.TOKEN_TRANSFERRED, this.handleTokenTransferred.bind(this));
  }

  /**
   * Create a new market listing
   */
  createListing(listingData) {
    const listing = {
      listingId: this.generateListingId(),
      nftId: listingData.nftId,
      sellerId: listingData.sellerId,
      price: listingData.price,
      currency: listingData.currency || 'gold',
      type: listingData.type || LISTING_TYPES.FIXED_PRICE,
      status: LISTING_STATUS.ACTIVE,
      createdAt: Date.now(),
      expiresAt: listingData.expiresAt || null,
      description: listingData.description || '',
      tags: listingData.tags || [],
      metadata: listingData.metadata || {}
    };

    this.listings.set(listing.listingId, listing);

    // Add to player listings
    if (!this.playerListings.has(listing.sellerId)) {
      this.playerListings.set(listing.sellerId, []);
    }
    this.playerListings.get(listing.sellerId).push(listing.listingId);

    // Update market stats
    this.marketStats.totalListings++;
    this.marketStats.lastUpdated = Date.now();

    // Emit listing created event
    eventManager.emit('market.listing_created', {
      listingId: listing.listingId,
      nftId: listing.nftId,
      sellerId: listing.sellerId,
      price: listing.price,
      currency: listing.currency
    });

    logger.info('Market listing created', {
      listingId: listing.listingId,
      nftId: listing.nftId,
      sellerId: listing.sellerId,
      price: listing.price
    });

    return listing;
  }

  /**
   * Buy a listing
   */
  buyListing(listingId, buyerId, price = null) {
    const listing = this.listings.get(listingId);
    if (!listing) {
      throw new Error('Listing not found');
    }

    if (listing.status !== LISTING_STATUS.ACTIVE) {
      throw new Error('Listing is not active');
    }

    if (listing.sellerId === buyerId) {
      throw new Error('Cannot buy your own listing');
    }

    const finalPrice = price || listing.price;
    if (price && price < listing.price) {
      throw new Error('Price too low');
    }

    // Update listing status
    listing.status = LISTING_STATUS.SOLD;
    listing.buyerId = buyerId;
    listing.soldAt = Date.now();
    listing.finalPrice = finalPrice;

    // Update market stats
    this.marketStats.totalSales++;
    this.marketStats.totalVolume += finalPrice;
    this.marketStats.averagePrice = this.marketStats.totalVolume / this.marketStats.totalSales;
    this.marketStats.lastUpdated = Date.now();

    // Emit listing sold event
    eventManager.emit('market.listing_sold', {
      listingId: listing.listingId,
      nftId: listing.nftId,
      sellerId: listing.sellerId,
      buyerId: listing.buyerId,
      price: finalPrice,
      currency: listing.currency
    });

    logger.info('Market listing sold', {
      listingId: listing.listingId,
      nftId: listing.nftId,
      sellerId: listing.sellerId,
      buyerId: listing.buyerId,
      price: finalPrice
    });

    return listing;
  }

  /**
   * Cancel a listing
   */
  cancelListing(listingId, playerId) {
    const listing = this.listings.get(listingId);
    if (!listing) {
      throw new Error('Listing not found');
    }

    if (listing.sellerId !== playerId) {
      throw new Error('Not authorized to cancel this listing');
    }

    if (listing.status !== LISTING_STATUS.ACTIVE) {
      throw new Error('Listing is not active');
    }

    listing.status = LISTING_STATUS.CANCELLED;
    listing.cancelledAt = Date.now();

    // Emit listing cancelled event
    eventManager.emit('market.listing_cancelled', {
      listingId: listing.listingId,
      nftId: listing.nftId,
      sellerId: listing.sellerId
    });

    logger.info('Market listing cancelled', {
      listingId: listing.listingId,
      nftId: listing.nftId,
      sellerId: listing.sellerId
    });

    return listing;
  }

  /**
   * Get listing by ID
   */
  getListing(listingId) {
    return this.listings.get(listingId);
  }

  /**
   * Get all listings
   */
  getAllListings(options = {}) {
    let listings = Array.from(this.listings.values());

    // Filter by status
    if (options.status) {
      listings = listings.filter(listing => listing.status === options.status);
    }

    // Filter by seller
    if (options.sellerId) {
      listings = listings.filter(listing => listing.sellerId === options.sellerId);
    }

    // Filter by currency
    if (options.currency) {
      listings = listings.filter(listing => listing.currency === options.currency);
    }

    // Filter by price range
    if (options.minPrice !== undefined) {
      listings = listings.filter(listing => listing.price >= options.minPrice);
    }
    if (options.maxPrice !== undefined) {
      listings = listings.filter(listing => listing.price <= options.maxPrice);
    }

    // Filter by tags
    if (options.tags && options.tags.length > 0) {
      listings = listings.filter(listing => 
        options.tags.some(tag => listing.tags.includes(tag))
      );
    }

    // Sort by creation time (newest first)
    listings.sort((a, b) => b.createdAt - a.createdAt);

    // Limit results
    if (options.limit) {
      listings = listings.slice(0, options.limit);
    }

    return listings;
  }

  /**
   * Get player listings
   */
  getPlayerListings(playerId, status = null) {
    const listingIds = this.playerListings.get(playerId) || [];
    let listings = listingIds.map(id => this.listings.get(id)).filter(Boolean);

    if (status) {
      listings = listings.filter(listing => listing.status === status);
    }

    return listings;
  }

  /**
   * Search listings
   */
  searchListings(query, options = {}) {
    let listings = this.getAllListings(options);

    if (query) {
      const searchTerm = query.toLowerCase();
      listings = listings.filter(listing => 
        listing.description.toLowerCase().includes(searchTerm) ||
        listing.tags.some(tag => tag.toLowerCase().includes(searchTerm))
      );
    }

    return listings;
  }

  /**
   * Get market statistics
   */
  getMarketStatistics() {
    const activeListings = this.getAllListings({ status: LISTING_STATUS.ACTIVE });
    const recentSales = this.getAllListings({ status: LISTING_STATUS.SOLD })
      .filter(listing => Date.now() - listing.soldAt < 24 * 60 * 60 * 1000) // Last 24 hours
      .sort((a, b) => b.soldAt - a.soldAt)
      .slice(0, 10);

    return {
      ...this.marketStats,
      activeListings: activeListings.length,
      recentSales: recentSales.length,
      recentSalesVolume: recentSales.reduce((sum, listing) => sum + listing.finalPrice, 0),
      averageListingPrice: activeListings.length > 0 ? 
        activeListings.reduce((sum, listing) => sum + listing.price, 0) / activeListings.length : 0
    };
  }

  /**
   * Get trending items
   */
  getTrendingItems(limit = 10) {
    const recentSales = this.getAllListings({ status: LISTING_STATUS.SOLD })
      .filter(listing => Date.now() - listing.soldAt < 7 * 24 * 60 * 60 * 1000) // Last 7 days
      .sort((a, b) => b.soldAt - a.soldAt);

    // Group by NFT type and count sales
    const itemCounts = {};
    recentSales.forEach(listing => {
      const itemType = listing.metadata.itemType || 'unknown';
      itemCounts[itemType] = (itemCounts[itemType] || 0) + 1;
    });

    // Sort by count and return top items
    return Object.entries(itemCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, limit)
      .map(([itemType, count]) => ({ itemType, sales: count }));
  }

  /**
   * Get price history for NFT type
   */
  getPriceHistory(itemType, days = 30) {
    const cutoffTime = Date.now() - (days * 24 * 60 * 60 * 1000);
    const sales = this.getAllListings({ status: LISTING_STATUS.SOLD })
      .filter(listing => 
        listing.metadata.itemType === itemType && 
        listing.soldAt > cutoffTime
      )
      .sort((a, b) => a.soldAt - b.soldAt);

    // Group by day
    const dailyPrices = {};
    sales.forEach(listing => {
      const day = new Date(listing.soldAt).toISOString().split('T')[0];
      if (!dailyPrices[day]) {
        dailyPrices[day] = [];
      }
      dailyPrices[day].push(listing.finalPrice);
    });

    // Calculate average price per day
    return Object.entries(dailyPrices).map(([date, prices]) => ({
      date,
      averagePrice: prices.reduce((sum, price) => sum + price, 0) / prices.length,
      sales: prices.length,
      minPrice: Math.min(...prices),
      maxPrice: Math.max(...prices)
    }));
  }

  /**
   * Handle NFT listed event
   */
  handleNFTListed(eventData) {
    const { nftId, ownerId, price, currency } = eventData.data;
    
    // Create market listing
    this.createListing({
      nftId,
      sellerId: ownerId,
      price,
      currency: currency || 'gold',
      type: LISTING_TYPES.FIXED_PRICE,
      description: `NFT ${nftId}`,
      tags: ['nft'],
      metadata: { itemType: 'nft' }
    });
  }

  /**
   * Handle NFT sold event
   */
  handleNFTSold(eventData) {
    const { nftId, sellerId, buyerId, price } = eventData.data;
    
    // Find and update listing
    const listings = this.getAllListings({ sellerId });
    const listing = listings.find(l => l.nftId === nftId && l.status === LISTING_STATUS.ACTIVE);
    
    if (listing) {
      this.buyListing(listing.listingId, buyerId, price);
    }
  }

  /**
   * Handle token transferred event
   */
  handleTokenTransferred(eventData) {
    const { fromPlayerId, toPlayerId, amount, tokenId } = eventData.data;
    
    // Update market stats if this is a market transaction
    if (tokenId === 'market_fee') {
      this.marketStats.totalVolume += amount;
      this.marketStats.lastUpdated = Date.now();
    }
  }

  /**
   * Generate unique listing ID
   */
  generateListingId() {
    return `listing_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Clean up expired listings
   */
  cleanupExpiredListings() {
    const now = Date.now();
    let cleanedCount = 0;

    for (const [listingId, listing] of this.listings) {
      if (listing.status === LISTING_STATUS.ACTIVE && 
          listing.expiresAt && 
          listing.expiresAt < now) {
        listing.status = LISTING_STATUS.EXPIRED;
        listing.expiredAt = now;
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      logger.info('Expired listings cleaned up', { count: cleanedCount });
    }

    return cleanedCount;
  }

  /**
   * Get market analytics
   */
  getMarketAnalytics() {
    const allListings = Array.from(this.listings.values());
    const activeListings = allListings.filter(l => l.status === LISTING_STATUS.ACTIVE);
    const soldListings = allListings.filter(l => l.status === LISTING_STATUS.SOLD);

    return {
      totalListings: allListings.length,
      activeListings: activeListings.length,
      soldListings: soldListings.length,
      totalVolume: soldListings.reduce((sum, l) => sum + (l.finalPrice || 0), 0),
      averagePrice: soldListings.length > 0 ? 
        soldListings.reduce((sum, l) => sum + (l.finalPrice || 0), 0) / soldListings.length : 0,
      conversionRate: allListings.length > 0 ? soldListings.length / allListings.length : 0,
      topSellers: this.getTopSellers(),
      topBuyers: this.getTopBuyers(),
      priceDistribution: this.getPriceDistribution()
    };
  }

  /**
   * Get top sellers
   */
  getTopSellers(limit = 10) {
    const sellerStats = {};
    
    for (const listing of this.listings.values()) {
      if (listing.status === LISTING_STATUS.SOLD) {
        const sellerId = listing.sellerId;
        if (!sellerStats[sellerId]) {
          sellerStats[sellerId] = { sales: 0, volume: 0 };
        }
        sellerStats[sellerId].sales++;
        sellerStats[sellerId].volume += listing.finalPrice || 0;
      }
    }

    return Object.entries(sellerStats)
      .map(([sellerId, stats]) => ({ sellerId, ...stats }))
      .sort((a, b) => b.volume - a.volume)
      .slice(0, limit);
  }

  /**
   * Get top buyers
   */
  getTopBuyers(limit = 10) {
    const buyerStats = {};
    
    for (const listing of this.listings.values()) {
      if (listing.status === LISTING_STATUS.SOLD && listing.buyerId) {
        const buyerId = listing.buyerId;
        if (!buyerStats[buyerId]) {
          buyerStats[buyerId] = { purchases: 0, volume: 0 };
        }
        buyerStats[buyerId].purchases++;
        buyerStats[buyerId].volume += listing.finalPrice || 0;
      }
    }

    return Object.entries(buyerStats)
      .map(([buyerId, stats]) => ({ buyerId, ...stats }))
      .sort((a, b) => b.volume - a.volume)
      .slice(0, limit);
  }

  /**
   * Get price distribution
   */
  getPriceDistribution() {
    const soldListings = Array.from(this.listings.values())
      .filter(l => l.status === LISTING_STATUS.SOLD && l.finalPrice)
      .map(l => l.finalPrice);

    if (soldListings.length === 0) {
      return { ranges: [], total: 0 };
    }

    const min = Math.min(...soldListings);
    const max = Math.max(...soldListings);
    const range = max - min;
    const bucketSize = Math.max(1, Math.floor(range / 10));

    const ranges = [];
    for (let i = 0; i < 10; i++) {
      const start = min + (i * bucketSize);
      const end = start + bucketSize;
      const count = soldListings.filter(price => price >= start && price < end).length;
      ranges.push({ start, end, count });
    }

    return { ranges, total: soldListings.length };
  }
}

/**
 * Create market system instance
 */
const marketSystem = new MarketSystem();

module.exports = {
  MarketSystem,
  marketSystem,
  LISTING_TYPES,
  LISTING_STATUS
};
