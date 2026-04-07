# Polymarket BTC 5m CLI Monitor

A production-grade Node.js terminal application that streams and displays real-time Polymarket BTC 5-minute "Up or Down" market data.

## Features
- **Real-time Streaming**: Refreshes data and BTC price every 1 second.
- **In-place UI**: Clean terminal display using ANSI escape codes (no flicker).
- **Auto-Discovery**: Automatically finds the currently active 5-minute recurring market.
- **Robust Error Handling**: Graceful fallback UI for API downtime and errors.

## Installation & Running

1. **Install Dependencies**:
   ```bash
   npm install
   ```
2. **Launch CLI**:
   ```bash
   node index.js
   ```

## Architecture
- **`api.js`**: Core fetching logic for Polymarket Gamma (Market discovery), CLOB (Prices/Orderbook), and Binance (BTC Reference Price).
- **`engine.js`**: Orchestrates the refresh loop, handles state transitions, and manages time-to-expiry calculation.
- **`renderer.js`**: Stateless UI layer focused on sleek, zero-flicker terminal output.

## Assumptions & Tradeoffs
1. **Price Reference**: I use the Binance Public API for the live BTC price. This provides higher availability and more frequent updates (sub-second) than internal Polymarket price proxies, ensuring the user always has a low-latency "Current Price" reference.
2. **Polling vs WebSockets**: I implemented a 1-second polling mechanism. While Polymarket supports WebSockets for orders, polling maintains code simplicity and robustness for a lightweight CLI, while still hitting the 1s refresh requirement.
3. **PTB Identification**: The "Price to Beat" (PTB) is extracted dynamically from the market question metadata (e.g., `"Will Bitcoin ($BTC) be above $70,000 at 5:00 PM?"`). This ensures the CLI adapts even if the target BTC levels change between windows.

## Design Decisions
- **Zero-Flicker**: I avoid `console.clear()` in the loop and instead use `ansi-escapes` to overwrite specific lines.
- **Modules**: Logic is strictly separated, making the data layer easily swappable for a different price provider or market source.
- **User UX**: The UI uses vibrant colors and clear separation of concerns (Target vs Probability vs Time).
