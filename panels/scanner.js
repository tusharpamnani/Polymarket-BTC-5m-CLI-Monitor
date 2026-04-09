const fs = require('fs');
const contrib = require('blessed-contrib');
const state = require('../state');

module.exports = function (grid, row, col, rowSpan, colSpan) {
  const table = grid.set(row, col, rowSpan, colSpan, contrib.table, {
    label: ' Market Scanner ',
    keys: true,
    interactive: true,
    columnSpacing: 1,
    columnWidth: [10, 10, 10],
    border: { type: 'line', fg: 'white' },
    fg: 'white',
    selectedBg: 'blue'
  });

  const alertLog = grid.set(row + rowSpan / 2, col, rowSpan / 2, colSpan, require('blessed').list, {
    label: ' Alerts ',
    tags: true,
    border: 'line',
    scrollbar: { ch: ' ', track: { bg: 'cyan' }, style: { inverse: true } }
  });

  state.on('movers_update', (movers) => {
    if (!movers) return;
    const tableData = [];
    movers.forEach(m => {
      if (!m) return;
      const percent = m.percent || 0;
      const price = m.price || 0;
      const color = percent >= 0 ? '{green-fg}' : '{red-fg}';
      tableData.push([m.symbol || '?', `${color}${percent.toFixed(2)}%{/${percent >= 0 ? 'green' : 'red'}-fg}`, price.toFixed(4)]);
    });
    table.setData({
      headers: ['Symbol', '% Chg', 'Price'],
      data: tableData
    });
    table.screen.render();
  });

  state.on('price_update', (price) => {
    const alerts = state.alertConfig;
    alerts.forEach(a => {
      if (a.symbol === state.symbol) {
        if (a.type === 'above' && price >= a.threshold && !a.triggered) {
          state.addAlert({ msg: `${a.symbol} crossed ABOVE ${a.threshold}`, price });
          a.triggered = true;
        } else if (a.type === 'below' && price <= a.threshold && !a.triggered) {
          state.addAlert({ msg: `${a.symbol} crossed BELOW ${a.threshold}`, price });
          a.triggered = true;
        }
      }
    });
  });

  state.on('alert', (alert) => {
    alertLog.add(`[${new Date().toLocaleTimeString()}] {magenta-fg}${alert.msg}{/magenta-fg}`);
    alertLog.scrollTo(alertLog.getScrollHeight());
    alertLog.screen.render();
    
    // Flash effect
    const originalBorder = table.style.border.fg;
    table.style.border.fg = 'red';
    setTimeout(() => {
      table.style.border.fg = originalBorder;
      table.screen.render();
    }, 500);
  });

  // Watch alerts.json
  const loadAlerts = () => {
    try {
      if (fs.existsSync('alerts.json')) {
        const config = JSON.parse(fs.readFileSync('alerts.json', 'utf8'));
        state.setAlertConfig(config);
        state.log('alerts loaded', config.length);
      }
    } catch (e) {
      state.log('err loading alerts', e.message);
    }
  };

  loadAlerts();
  fs.watch('alerts.json', (event) => {
    if (event === 'change') {
      loadAlerts();
    }
  });

  return table;
};
