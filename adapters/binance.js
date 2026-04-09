const axios = require('axios');
const WebSocket = require('ws');
const state = require('../state');

class BinanceAdapter {
  constructor() {
    this.wsBase = 'wss://stream.binance.com/ws';
    this.restBase = 'https://api.binance.com/api/v3';
    this.depthSocket = null;
    this.klineSocket = null;
    this.scannerInterval = null;
  }

  async fetchHistory(symbol) {
    try {
      const resp = await axios.get(`${this.restBase}/klines`, {
        params: { symbol: symbol.toUpperCase(), interval: '1m', limit: 50 },
      });
      const candles = resp.data.map(d => ({
        openTime: d[0],
        open: parseFloat(d[1]),
        high: parseFloat(d[2]),
        low: parseFloat(d[3]),
        close: parseFloat(d[4]),
        vol: parseFloat(d[5]),
      }));
      state.updateCandles(candles);
      state.log('fetched klines', candles.length);
    } catch (e) {
      state.log('err history', e.message);
    }
  }

  async fetchTicker(symbol) {
    try {
      const resp = await axios.get(`${this.restBase}/ticker/24hr`, {
        params: { symbol: symbol.toUpperCase() },
      });
      state.updateTicker({
        high: parseFloat(resp.data.highPrice),
        low: parseFloat(resp.data.lowPrice),
        price: parseFloat(resp.data.lastPrice),
        percent: parseFloat(resp.data.priceChangePercent),
      });
      state.updatePrice(parseFloat(resp.data.lastPrice));
    } catch (e) {
      state.log('err ticker', e.message);
    }
  }

  async startScanner() {
    const fetchMovers = async () => {
      try {
        const resp = await axios.get(`${this.restBase}/ticker/24hr`);
        const all = resp.data.filter(t => t.symbol.endsWith('USDT'));
        all.sort((a, b) => Math.abs(parseFloat(b.priceChangePercent)) - Math.abs(parseFloat(a.priceChangePercent)));
        const top10 = all.slice(0, 10).map(t => ({
          symbol: t.symbol,
          percent: parseFloat(t.priceChangePercent),
          price: parseFloat(t.lastPrice),
        }));
        state.updateMovers(top10);
      } catch (e) {
        state.log('err scanner', e.message);
      }
    };
    fetchMovers();
    this.scannerInterval = setInterval(fetchMovers, 5000);
  }

  subscribe(symbol) {
    this.unsubscribe();
    const symLower = symbol.toLowerCase();
    
    this.depthSocket = new WebSocket(`${this.wsBase}/${symLower}@depth20@100ms`);
    this.depthSocket.on('message', data => {
      const msg = JSON.parse(data);
      const bids = msg.bids.slice(0, 10).map(b => [parseFloat(b[0]), parseFloat(b[1])]);
      const asks = msg.asks.slice(0, 10).map(a => [parseFloat(a[0]), parseFloat(a[1])]);
      const firstAsk = asks[0] ? asks[0][0] : 0;
      const firstBid = bids[0] ? bids[0][0] : 0;
      const spread = (firstAsk && firstBid) ? (firstAsk - firstBid) : 0;
      state.updateOrderbook({ bids, asks, spread });
    });

    this.klineSocket = new WebSocket(`${this.wsBase}/${symLower}@kline_1m`);
    this.klineSocket.on('message', data => {
      const msg = JSON.parse(data);
      if (msg.k) {
        const k = msg.k;
        const newCandle = {
          openTime: k.t,
          open: parseFloat(k.o),
          high: parseFloat(k.h),
          low: parseFloat(k.l),
          close: parseFloat(k.c),
          vol: parseFloat(k.v),
        };
        const currentCandles = [...state.candles];
        if (currentCandles.length > 0 && currentCandles[currentCandles.length - 1].openTime === newCandle.openTime) {
          currentCandles[currentCandles.length - 1] = newCandle;
        } else {
          currentCandles.push(newCandle);
          if (currentCandles.length > 50) currentCandles.shift();
        }
        state.updateCandles(currentCandles);
        state.updatePrice(newCandle.close);
      }
    });

    state.log('subscribed to', symbol);
  }

  unsubscribe() {
    if (this.depthSocket) this.depthSocket.terminate();
    if (this.klineSocket) this.klineSocket.terminate();
    state.log('unsubscribed');
  }

  stop() {
    this.unsubscribe();
    if (this.scannerInterval) clearInterval(this.scannerInterval);
  }
}

module.exports = BinanceAdapter;
