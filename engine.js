/**
 * @file engine.js
 * @description Logic engine that manages state, polling intervals, and error transitions.
 */
const api = require('./api');
const ui = require('./renderer');
const DEBUG = process.env.DEBUG === '1';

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
    this.historyLimit = parseInt(process.env.HISTORY_LINES) || 10;
    this.state.tickHistory = [];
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
        // If this is a new market ID, set PTB based on current live price
        if (!this.state.activeMarket || this.state.activeMarket.id !== market.id) {
          if (DEBUG) console.log(`DEBUG: New market detected. Capturing PTB.`);
          const currentPrice = await api.getLiveBTCPrice();
          // Prioritize actual PTB from API, fallback to live price if '0'
          this.state.ptb = (market.ptb && market.ptb !== '0') ? market.ptb : (currentPrice ? currentPrice.toFixed(2) : '0');
          this.state.activeMarket = market;
        }
        this.state.targetTime = market.targetTime;
        this.state.status = 'ready';
      } else {
        this.state.status = 'Between cycles';
      }
    } catch (err) {
      if (DEBUG) console.error(`DEBUG: Discovery failed: ${err.message}`);
      this.state.status = 'error';
    }
  }

  async tick() {
    try {
      const now = Date.now();
      // 1. Check for expiration
      if (!this.state.activeMarket || new Date(this.state.activeMarket.endDate) < now) {
        await this.refreshDiscovery();
      }

      // 2. Fetch live data
      const tokenIds = this.state.activeMarket?.tokenIds;
      const [livePrice, outcomePrices] = await Promise.all([
        api.getLiveBTCPrice(),
        tokenIds ? api.getMarketPrices(tokenIds) : { up: 0, down: 0 }
      ]);

      // 3. Update state
      if (livePrice) this.state.livePrice = livePrice;
      this.state.upProb = outcomePrices.up;
      this.state.downProb = outcomePrices.down;
      
      if (this.state.activeMarket) {
        const remaining = Math.max(0, Math.ceil((new Date(this.state.activeMarket.endDate) - now) / 1000));
        this.state.timeRemaining = remaining;
      }

      this.state.lastUpdate = now;
      this.state.status = this.state.activeMarket ? 'ready' : 'searching';

      // 4. Capture History Snapshot (only if we have an active market)
      if (this.state.activeMarket && livePrice) {
        const ptbNum = parseFloat(this.state.ptb) || 0;
        const diff = livePrice - ptbNum;
        const sign = diff >= 0 ? '+' : '';
        const remaining = this.state.timeRemaining;
        
        const snapshot = {
          time: new Date().toLocaleTimeString('en-GB'), // HH:MM:SS
          ptb: ptbNum,
          live: livePrice,
          diffStr: `${sign}$${Math.abs(diff).toFixed(2)}`,
          upProb: (this.state.upProb * 100).toFixed(0),
          downProb: (this.state.downProb * 100).toFixed(0),
          remaining: remaining
        };

        this.state.tickHistory.push(snapshot);
        if (this.state.tickHistory.length > this.historyLimit) {
          this.state.tickHistory.shift();
        }
      }

    } catch (err) {
      if (DEBUG) console.error(`DEBUG: Tick failed: ${err.message}`);
      this.state.status = 'error';
    } finally {
      // 5. Render
      ui.render(this.state);
    }
  }
}

module.exports = new MarketEngine();
