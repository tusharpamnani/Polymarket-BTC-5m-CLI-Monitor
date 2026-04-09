const state = require('../state');

module.exports = function (grid, row, col, rowSpan, colSpan) {
  const form = grid.set(row, col, rowSpan, colSpan, require('blessed').form, {
    label: ' Order Entry ',
    keys: true,
    mouse: true,
    border: 'line'
  });

  const symbolInput = require('blessed').textbox({
    parent: form,
    label: ' Symbol ',
    top: 1,
    left: 2,
    height: 3,
    width: 15,
    border: 'line',
    value: state.symbol
  });

  const sideInput = require('blessed').textbox({
    parent: form,
    label: ' Side (BUY/SELL) ',
    top: 1,
    left: 20,
    height: 3,
    width: 15,
    border: 'line',
    value: 'BUY'
  });

  const priceInput = require('blessed').textbox({
    parent: form,
    label: ' Price ',
    top: 4,
    left: 2,
    height: 3,
    width: 15,
    border: 'line',
    value: '0'
  });

  const qtyInput = require('blessed').textbox({
    parent: form,
    label: ' Quantity ',
    top: 4,
    left: 20,
    height: 3,
    width: 15,
    border: 'line',
    value: '0'
  });

  const submitBtn = require('blessed').button({
    parent: form,
    top: 7,
    left: 2,
    width: 12,
    height: 3,
    content: ' SUBMIT ',
    border: 'line',
    style: { bg: 'green', bold: true }
  });

  state.on('symbol_change', (newSym) => {
    symbolInput.setValue(newSym);
    form.screen.render();
  });

  submitBtn.on('press', () => {
    const order = {
      symbol: symbolInput.value,
      side: sideInput.value,
      price: priceInput.value,
      qty: qtyInput.value,
      time: new Date()
    };
    state.log('ORDER SUBMITTED (STUB)', order);
    state.addAlert({ msg: `Order Submitted for ${order.symbol}`, price: order.price });
  });

  // Cycle focus using tab
  const inputs = [symbolInput, sideInput, priceInput, qtyInput, submitBtn];
  let currentIdx = 0;

  form.on('keypress', (ch, key) => {
    if (key.name === 'tab') {
      currentIdx = (currentIdx + 1) % inputs.length;
      inputs[currentIdx].focus();
      return false;
    }
    if (key.name === 'enter') {
      if (inputs[currentIdx] === submitBtn) {
        submitBtn.press();
      } else {
        inputs[currentIdx].readInput();
      }
      return false;
    }
  });

  return form;
};
