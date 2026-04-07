// renderer.js - Using pure ANSI escape codes to avoid ESM/CommonJS issues with ansi-escapes
const pc = require('picocolors');

class TerminalUI {
  constructor() {
    this.lastLineCount = 0;
  }

  /**
   * Clears the previously rendered block to allow for in-place update.
   * \x1B[nA moves cursor up n lines, \x1B[0J clears from cursor to end of screen.
   */
  clear() {
    if (this.lastLineCount > 0) {
      process.stdout.write(`\x1B[${this.lastLineCount}A\x1B[0J`);
    }
  }

  /**
   * Renders the current state of the market data.
   */
  render(state) {
    this.clear();

    const { ptb, livePrice, upProb, downProb, timeRemaining, status, targetTime } = state;

    let output = '\n';
    
    // Header
    output += pc.cyan(' Polymarket BTC 5m "Up or Down" Monitor ') + pc.gray(`[Refreshes 1s]\n`);
    output += pc.gray('─'.repeat(50)) + '\n';

    if (status === 'error') {
      output += pc.red(' ✖  API Unavailable / Retrying...') + '\n';
    } else if (status === 'searching' || !targetTime || targetTime === 'N/A') {
      output += pc.yellow(' ⟳  Scanning Polymarket for BTC 5m series...') + '\n';
      output += pc.gray('\n No active BTC window found at this moment.\n This usually happens between 5-minute cycles.\n');
    } else {
      // PTB & Price
      const ptbNum = parseFloat(ptb) || 0;
      const livePriceNum = parseFloat(livePrice) || 0;
      const priceDiff = livePriceNum - ptbNum;
      const priceColor = priceDiff >= 0 ? pc.green : pc.red;
      const sign = priceDiff >= 0 ? '+' : '';

      output += ` Target Time: ${pc.cyan(targetTime)}\n`;
      output += ` Price to Beat: ${pc.bold(pc.white('$' + ptbNum.toLocaleString()))}\n`;
      output += ` Live Price:    ${pc.bold(priceColor('$' + livePriceNum.toLocaleString()))} ${pc.gray(`(${sign}${priceDiff.toFixed(2)})`)}\n`;

      output += pc.gray('─'.repeat(25)) + '\n';

      // Probabilities (Shares pricing)
      output += ` ${pc.green('UP (Yes)')} Prob:   ${pc.bold((upProb * 100).toFixed(1) + '%')}  ${pc.gray(`($${upProb.toFixed(3)})`)}\n`;
      output += ` ${pc.red('DOWN (No)')} Prob:  ${pc.bold((downProb * 100).toFixed(1) + '%')}  ${pc.gray(`($${downProb.toFixed(3)})`)}\n`;

      output += pc.gray('─'.repeat(25)) + '\n';

      // Time Remaining
      const timeStr = timeRemaining > 0 
        ? `${Math.floor(timeRemaining / 60)}m ${timeRemaining % 60}s` 
        : pc.red('EXPIRED / RESOLVING');
      
      output += ` Time Remaining: ${pc.bold(pc.yellow(timeStr))}\n`;
    }

    output += pc.gray('─'.repeat(50)) + '\n';
    
    // History Section
    if (state.tickHistory && state.tickHistory.length > 0) {
      output += ` ${pc.gray('TICK HISTORY (Rolling)')}\n`;
      state.tickHistory.forEach(tick => {
        const hColor = (tick.live - tick.ptb) >= 0 ? pc.green : pc.red;
        output += pc.gray(` [${tick.time}] `) + 
                  `PTB: ${pc.white('$' + tick.ptb.toLocaleString())} | ` +
                  `Live: ${hColor('$' + tick.live.toLocaleString())} ${pc.gray(`(${tick.diffStr})`)} | ` +
                  `Up: ${pc.green(tick.upProb + '%')} Down: ${pc.red(tick.downProb + '%')} | ` +
                  `Expires: ${pc.yellow(tick.remaining + 's')}\n`;
      });
      output += pc.gray('─'.repeat(50)) + '\n';
    }

    output += pc.gray(` Last sync: ${new Date().toLocaleTimeString()} | Status: ${status} | `) + pc.gray('Ctrl+C to Exit\n');

    process.stdout.write(output);
    this.lastLineCount = output.split('\n').length;
  }
}

module.exports = new TerminalUI();
