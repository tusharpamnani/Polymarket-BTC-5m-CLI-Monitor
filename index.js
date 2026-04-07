#!/usr/bin/env node
/**
 * @file index.js
 * @description Entry point for the Polymarket BTC 5m CLI.
 */
const engine = require('./engine');

// Handle graceful shutdown
process.on('SIGINT', () => {
  process.stdout.write('\nExiting monitor...\n');
  process.exit(0);
});

process.on('unhandledRejection', (reason) => {
  process.stderr.write(`\n✖ Unhandled rejection: ${reason}\n`);
});

process.on('uncaughtException', (error) => {
  process.stderr.write(`\n✖ Fatal exception: ${error.message}\n`);
  process.exit(1);
});

// Run
(async () => {
  try {
    await engine.start();
  } catch (err) {
    process.exit(1);
  }
})();
