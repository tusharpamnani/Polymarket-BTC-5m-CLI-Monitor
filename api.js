/**
 * @file api.js
 * @description Data fetching layer for Polymarket BTC 5m markets and Binance price feed.
 */
const axios = require('axios');
const DEBUG = process.env.DEBUG === '1';

class PolymarketClient {
  constructor() {
    this.gammaBase = 'https://gamma-api.polymarket.com';
    this.clobBase = 'https://clob.polymarket.com';
    this.binanceBase = 'https://api.binance.com';
    
    // Custom axios instance with timeout and retry logic handled by the engine
    this.client = axios.create({ timeout: 5000 });
  }

  /**
   * Find the most relevant active BTC 5-minute "Price to Beat" market.
   */
  async findActiveBTCMarket() {
    try {
      const now = Date.now();
      // Fetch active BTC markets with a high limit to capture all 5m windows
      const resp = await this.client.get(`${this.gammaBase}/markets`, {
        params: {
          limit: 1000,
          active: true,
          closed: false,
          tag_id: 235 // Bitcoin tag
        }
      });

      const allMarkets = resp.data || [];
      const candidates = allMarkets.filter(m => {
        const q = (m.question || '').toLowerCase();
        const isBTC = q.includes('bitcoin') || q.includes('btc');
        // Filter for specific 5-minute series or price-point markets
        const isTransient = q.includes('5m') || q.includes('5 minute') || q.includes('up or down') || q.includes('at') || q.includes(':');
        const isActive = new Date(m.endDate) > now;
        return isBTC && isActive && isTransient;
      });

      if (DEBUG) console.log(`DEBUG: Found ${candidates.length} candidate BTC markets.`);
      if (candidates.length === 0) return null;

      // Select the market with the nearest expiry (current or next 5m window)
      candidates.sort((a, b) => new Date(a.endDate) - new Date(b.endDate));
      const market = candidates[0];
      if (DEBUG) console.log(`DEBUG: Selected market: "${market.question}"`);

      // Robust PTB Extraction (from Question or Event Metadata)
      let ptbVal = '0';
      const ptbMatch = market.question.match(/(?:above|be|at|over|reach)\s+(?:\$)?([0-9,]+(?:\.[0-9]+)?)/i);
      if (ptbMatch) {
        ptbVal = ptbMatch[1].replace(/,/g, '');
      } else if (market.events && market.events.length > 0) {
        // Fallback to event metadata for "Up or Down" style markets
        try {
          const eventId = market.events[0].id;
          const eventResp = await this.client.get(`${this.gammaBase}/events/${eventId}`);
          const eventData = eventResp.data;
          if (eventData?.eventMetadata?.priceToBeat) {
            ptbVal = eventData.eventMetadata.priceToBeat.toString();
          }
        } catch (e) { /* ignore fallback error */ }
      }

      // Robust Target Time Extraction
      const timeMatch = market.question.match(/([0-9]+(?::[0-9]+)?\s*[AP]M(?:-[0-9]+(?::[0-9]+)?\s*[AP]M)?)/i) || 
                        market.question.match(/at\s+([0-9]+:[0-9]+)/i);
      const targetTime = timeMatch ? timeMatch[1] : 'N/A';

      return {
        id: market.id,
        conditionId: market.conditionId,
        question: market.question,
        ptb: ptbVal,
        targetTime: targetTime,
        tokenIds: JSON.parse(market.clobTokenIds || '[]'),
        endDate: market.endDate,
        slug: market.slug
      };
    } catch (err) {
      throw new Error(`Failed to discover markets: ${err.message}`);
    }
  }

  /**
   * Get the current midpoint price from the Order Book for the "Up" and "Down" tokens.
   */
  async getMarketPrices(tokenIds) {
    if (!tokenIds || tokenIds.length < 2) {
      if (DEBUG) console.log('DEBUG: Missing token IDs for order book fetch.');
      return { up: 0, down: 0 };
    }
    
    try {
      if (DEBUG) console.log(`DEBUG: Token IDs: UP=${tokenIds[0]}, DOWN=${tokenIds[1]}`);
      
      const fetchMidpoint = async (tokenId) => {
        try {
          const resp = await this.client.get(`${this.clobBase}/book`, {
            params: { token_id: tokenId }
          });
          const book = resp.data;
          const bestBid = book.bids && book.bids.length > 0 ? parseFloat(book.bids[0].price) : 0;
          const bestAsk = book.asks && book.asks.length > 0 ? parseFloat(book.asks[0].price) : 0;
          
          if (bestBid > 0 && bestAsk > 0) return (bestBid + bestAsk) / 2;
          return bestBid || bestAsk || 0;
        } catch (e) {
          return 0;
        }
      };

      const [upPrice, downPrice] = await Promise.all([
        fetchMidpoint(tokenIds[0]),
        fetchMidpoint(tokenIds[1])
      ]);

      if (DEBUG) console.log(`DEBUG: Outcome Prices -> UP: ${upPrice.toFixed(3)}, DOWN: ${downPrice.toFixed(3)}`);

      return { up: upPrice, down: downPrice };
    } catch (err) {
      if (DEBUG) console.error(`DEBUG: Order book fetch failed: ${err.message}`);
      return { up: 0, down: 0 };
    }
  }

  /**
   * Get live BTC price from Binance (used as the current price reference).
   */
  async getLiveBTCPrice() {
    try {
      const resp = await this.client.get(`${this.binanceBase}/api/v3/ticker/price`, {
        params: { symbol: 'BTCUSDT' }
      });
      return parseFloat(resp.data.price);
    } catch (err) {
      return null;
    }
  }
}

module.exports = new PolymarketClient();
