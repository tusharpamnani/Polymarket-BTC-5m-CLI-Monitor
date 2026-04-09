const contrib = require('blessed-contrib');
const state = require('../state');

module.exports = function (grid, row, col, rowSpan, colSpan) {
  const table = grid.set(row, col, rowSpan, colSpan, contrib.table, {
    label: ' Portfolio / P&L (Mock) ',
    keys: true,
    columnSpacing: 1,
    columnWidth: [10, 10, 10, 15],
    border: { type: 'line', fg: 'white' },
    fg: 'white',
    selectedBg: 'blue'
  });

  table.setData({
    headers: ['Asset', 'Entry', 'Price', 'P&L'],
    data: [
      ['BTC', '45000', '48000', '+3000 (6.6%)'],
      ['ETH', '2800', '2900', '+100 (3.5%)'],
      ['USDT', '1.00', '1.00', '0.00']
    ]
  });

  return table;
};
