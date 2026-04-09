const state = require('../state');
const contrib = require('blessed-contrib');

module.exports = function (grid, row, col, rowSpan, colSpan) {
  const line = grid.set(row, col, rowSpan, colSpan, contrib.line, {
    label: ' Price Chart (1m) ',
    style: { line: 'yellow', text: 'white', baseline: 'black' },
    xLabelPadding: 3,
    xPadding: 5,
    showLegend: true,
    wholeNumbersOnly: false,
    border: 'line'
  });

  state.on('candles_update', (candles) => {
    if (!candles || candles.length === 0) return;
    const priceStr = typeof state.price === 'number' ? state.price.toFixed(2) : '0.00';
    const data = {
      title: `${state.symbol} - ${priceStr}`,
      x: candles.map((c, i) => i.toString()),
      y: candles.map(c => c.close || 0),
      style: { line: 'cyan' }
    };
    line.setData([data]);
    line.screen.render();
  });

  state.on('ticker_update', (ticker) => {
    const hi = typeof ticker.high === 'number' ? ticker.high.toFixed(2) : '0.00';
    const lo = typeof ticker.low === 'number' ? ticker.low.toFixed(2) : '0.00';
    const price = typeof state.price === 'number' ? state.price.toFixed(2) : '0.00';
    line.setLabel(` Price Chart (1m) | ${state.symbol} | 24H H: ${hi} L: ${lo} | Current: ${price} `);
    line.screen.render();
  });

  return line;
};
