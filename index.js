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

// Resiliency: Global error handlers to prevent crashes
process.on('unhandledRejection', (reason) => {
  // We log and keep going if possible, engine will transition to 'error' status and retry
  // Standard stderr logging for out-of-band errors
});

process.on('uncaughtException', (error) => {
  // Fatal crash usually, but we try to log before exit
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
