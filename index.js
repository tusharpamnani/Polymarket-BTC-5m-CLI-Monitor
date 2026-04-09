const blessed = require('blessed');
const contrib = require('blessed-contrib');
const state = require('./state');
const fs = require('fs');

// Adapter selection
const EXCHANGE = process.env.EXCHANGE || 'binance';
const AdapterClass = require(`./adapters/${EXCHANGE}`);
const adapter = new AdapterClass();

const screen = blessed.screen({
  smartCSR: true,
  title: 'Crypto Trading Terminal'
});

const grid = new contrib.grid({ rows: 12, cols: 12, screen: screen });

// Panels layout
// Top Row: Price Chart (70% width), Order Book (30% width)
const chart = require('./panels/chart')(grid, 0, 0, 6, 8);
const orderbook = require('./panels/orderbook')(grid, 0, 8, 6, 4);

// Mid Row: Scanner (50%), Portfolio (50%)
const scanner = require('./panels/scanner')(grid, 6, 0, 4, 6);
const portfolio = require('./panels/portfolio')(grid, 6, 6, 4, 6);

// Bottom Row: Order Entry (Full width)
const orderentry = require('./panels/orderentry')(grid, 10, 0, 2, 12);

// Focus management
const focusable = [chart, orderbook, scanner, portfolio, orderentry];
let focusIndex = 0;

screen.key(['tab'], () => {
  focusIndex = (focusIndex + 1) % focusable.length;
  focusable[focusIndex].focus();
});

screen.key(['q', 'C-c'], () => {
  adapter.stop();
  return process.exit(0);
});

screen.key(['s'], () => {
  const prompt = blessed.prompt({
    parent: screen,
    top: 'center',
    left: 'center',
    height: 'shrink',
    width: 'shrink',
    border: 'line',
    label: ' Change Symbol '
  });

  prompt.input('Enter new symbol (e.g. ETHUSDT):', state.symbol, (err, value) => {
    if (value) {
      state.updateSymbol(value);
      initSymbol(value);
    }
    screen.render();
  });
});

async function initSymbol(symbol) {
  adapter.unsubscribe();
  await adapter.fetchHistory(symbol);
  await adapter.fetchTicker(symbol);
  adapter.subscribe(symbol);
}

// Initial Run
(async () => {
  adapter.startScanner();
  await initSymbol(state.symbol);
  screen.render();
})();

process.on('SIGINT', () => {
  adapter.stop();
  process.exit(0);
});
