/**
 * @file api.js
 * @description Data fetching layer for Polymarket BTC 5m markets and Binance price feed.
 */
const axios = require('axios');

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
      const resp = await this.client.get(`${this.gammaBase}/markets`, {
        params: {
          limit: 500,
          active: true,
          closed: false
        }
      });

      const now = Date.now();
      const markets = (resp.data || []).filter(m => {
        const q = (m.question || '').toLowerCase();
        const isBTC = q.includes('bitcoin') || q.includes('btc');
        const hasAbove = q.includes('above');
        const isActive = new Date(m.endDate) > now;
        return isBTC && hasAbove && isActive;
      });

      // Log what you actually got
      console.log('DEBUG: Found BTC markets:', markets.map(m => m.question));

      if (markets.length === 0) return null;

      // Sort by end date to get the one closest to now
      const validMarkets = markets.sort((a, b) => new Date(a.endDate) - new Date(b.endDate));
      const market = validMarkets[0];
      
      // Extract PTB from question using regex
      const ptbMatch = market.question.match(/(?:above|be|at)\s+(?:\$)?([0-9,.]+)/i);
      const ptbVal = ptbMatch ? ptbMatch[1].replace(/,/g, '') : '0';

      // Extract time from question
      const timeMatch = market.question.match(/([0-9]+:[0-9]+\s*[AP]M)/i);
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
   * Get the current midpoint/price for the "Up" and "Down" tokens.
   */
  async getMarketPrices(tokenIds) {
    if (!tokenIds || tokenIds.length < 2) return { up: 0, down: 0 };
    try {
      const upId = tokenIds[0]; // YES/UP
      const downId = tokenIds[1]; // NO/DOWN

      // Fetch midpoint prices from CLOB
      const [upResp, downResp] = await Promise.all([
        this.client.get(`${this.clobBase}/midpoint`, { params: { token_id: upId } }).catch(() => ({ data: { midpoint: 0 } })),
        this.client.get(`${this.clobBase}/midpoint`, { params: { token_id: downId } }).catch(() => ({ data: { midpoint: 0 } }))
      ]);

      return {
        up: parseFloat(upResp.data.midpoint || 0),
        down: parseFloat(downResp.data.midpoint || 0)
      };
    } catch (err) {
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
