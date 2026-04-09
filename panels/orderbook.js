const contrib = require('blessed-contrib');
const state = require('../state');

module.exports = function (grid, row, col, rowSpan, colSpan) {
  const table = grid.set(row, col, rowSpan, colSpan, contrib.table, {
    label: ' Live Order Book ',
    keys: true,
    interactive: true,
    columnSpacing: 2,
    columnWidth: [15, 15],
    border: { type: 'line', fg: 'white' },
    fg: 'white',
    selectedBg: 'blue'
  });

  state.on('orderbook_update', (orderbook) => {
    if (!orderbook || !orderbook.bids || !orderbook.asks) return;

    const tableData = [];
    
    // Asks (Red) - Top 10
    const asks = [...orderbook.asks].reverse().slice(0, 10);
    asks.forEach(a => {
      if (a && a[0] !== undefined) {
        tableData.push([`{red-fg}${a[0].toFixed(2)}{/red-fg}`, (a[1] || 0).toFixed(4)]);
      }
    });

    const spread = orderbook.spread || 0;
    tableData.push(['{yellow-fg}- Spread:{/yellow-fg}', `{yellow-fg}${spread.toFixed(2)}{/yellow-fg}`]);

    // Bids (Green) - Top 10
    const bids = orderbook.bids.slice(0, 10);
    bids.forEach(b => {
      if (b && b[0] !== undefined) {
        tableData.push([`{green-fg}${b[0].toFixed(2)}{/green-fg}`, (b[1] || 0).toFixed(4)]);
      }
    });

    table.setData({
      headers: ['Price', 'Quantity'],
      data: tableData
    });
    table.screen.render();
  });

  return table;
};
