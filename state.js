const EventEmitter = require('events');

class State extends EventEmitter {
  constructor() {
    super();
    this.symbol = 'BTCUSDT';
    this.price = 0;
    this.orderbook = { bids: [], asks: [], spread: 0 };
    this.ticker = {};
    this.candles = [];
    this.movers = [];
    this.alerts = [];
    this.alertConfig = [];
    this.debug = process.env.DEBUG === '1';
  }

  updateSymbol(symbol) {
    this.symbol = symbol.toUpperCase();
    this.emit('symbol_change', this.symbol);
  }

  updatePrice(price) {
    this.price = price;
    this.emit('price_update', price);
  }

  updateOrderbook(orderbook) {
    this.orderbook = orderbook;
    this.emit('orderbook_update', orderbook);
  }

  updateTicker(ticker) {
    this.ticker = ticker;
    this.emit('ticker_update', ticker);
  }

  updateCandles(candles) {
    this.candles = candles;
    this.emit('candles_update', candles);
  }

  updateMovers(movers) {
    this.movers = movers;
    this.emit('movers_update', movers);
  }

  addAlert(alert) {
    this.alerts.push({ ...alert, time: new Date() });
    if (this.alerts.length > 20) this.alerts.shift();
    this.emit('alert', alert);
  }

  setAlertConfig(config) {
    this.alertConfig = config;
    this.emit('alert_config_change', config);
  }

  log(msg, data) {
    if (this.debug) {
      const fs = require('fs');
      const logMsg = `[${new Date().toISOString()}] ${msg}: ${JSON.stringify(data)}\n`;
      fs.appendFileSync('debug.log', logMsg);
    }
  }
}

module.exports = new State();
