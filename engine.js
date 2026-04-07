/**
 * @file engine.js
 * @description Logic engine that manages state, polling intervals, and error transitions.
 */
const api = require('./api');
const ui = require('./renderer');

class MarketEngine {
  constructor() {
    this.state = {
      ptb: '0',
      livePrice: 0,
      upProb: 0,
      downProb: 0,
      timeRemaining: 0,
      targetTime: 'N/A',
      activeMarket: null,
      status: 'searching',
      lastUpdate: Date.now()
    };
    this.refreshInterval = 1000;
  }

  async start() {
    console.clear(); 
    // Initial discovery
    await this.refreshDiscovery();
    
    // Main loop
    setInterval(async () => {
      await this.tick();
    }, this.refreshInterval);
  }

  async refreshDiscovery() {
    try {
      this.state.status = 'searching';
      const market = await api.findActiveBTCMarket();
      if (market) {
        this.state.activeMarket = market;
        this.state.ptb = market.ptb;
        this.state.targetTime = market.targetTime;
        this.state.status = 'ready';
      }
    } catch (err) {
      this.state.status = 'error';
    }
  }

  async tick() {
    try {
      // 1. Check if we need to rediscover (e.g. current market expired)
      const now = Date.now();
      if (!this.state.activeMarket || new Date(this.state.activeMarket.endDate) < now) {
        await this.refreshDiscovery();
      }

      // 2. Fetch live data
      const [livePrice, outcomePrices] = await Promise.all([
        api.getLiveBTCPrice(),
        this.state.activeMarket ? api.getMarketPrices(this.state.activeMarket.tokenIds) : { up: 0, down: 0 }
      ]);

      // 3. Update state
      if (livePrice) this.state.livePrice = livePrice;
      this.state.upProb = outcomePrices.up;
      this.state.downProb = outcomePrices.down;
      
      if (this.state.activeMarket) {
        const remaining = Math.max(0, Math.floor((new Date(this.state.activeMarket.endDate) - now) / 1000));
        this.state.timeRemaining = remaining;
      }

      this.state.lastUpdate = now;
      this.state.status = 'ready';
    } catch (err) {
      this.state.status = 'error';
    } finally {
      // 4. Render
      ui.render(this.state);
    }
  }
}

module.exports = new MarketEngine();
