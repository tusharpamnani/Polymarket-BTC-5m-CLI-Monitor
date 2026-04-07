# Polymarket BTC 5m CLI Monitor

A Node.js terminal app that monitors Polymarket's BTC 5-minute "Up or Down" prediction markets in real time.

---

## 🚀 Quick Start

1. **Clone and Install**:
   ```bash
   npm install
   ```

2. **Run the Monitor**:
   ```bash
   npm start
   ```

> [!IMPORTANT]
> **Geographic Restrictions**: The Polymarket API is restricted in several regions (including the US and India). If you encounter connection timeouts or 403 errors, ensure you are accessing from a supported region or using an appropriate VPN.

---

## ✨ Key Features

- **⚡ 1s Real-Time Streaming**: Continuous polling of Binance and Polymarket CLOB for sub-second accurate price and probability data.
- **🖼️ Flicker-Free UI**: Built using pure ANSI escape sequences, achieving a stable, in-place dashboard without the redraw artifacts of `console.clear()`.
- **🔍 Auto-Discovery Engine**: Seamlessly tracks the transient 5-minute market series (`btc-updown-5m`). When one window expires, the monitor automatically transitions to the next available one.
- **🎯 Intelligent PTB (Price to Beat)**: Locks the Price to Beat for the duration of each market window and refreshes on cycle change.
- **🛡️ Resilience & Safety**: 
    - Full error boundary implementation for unhandled rejections and fatal exceptions.
    - Graceful UI status transitions (Searching -> Ready -> Retrying) during network instability.

---

## 🏗️ Technical Architecture

### 1. Data Layer (`api.js`)
Handles all external communication.
- **Gamma API**: Used for market discovery and metadata extraction (ID, End Date, Question).
- **CLOB API**: Connects to the Central Limit Order Book via the `/book` endpoint. Instead of using stale midpoint estimates, it fetches the raw Bid/Ask spread and calculates a true mid-price for precise probability mapping.
- **Binance API**: Provides highly liquid, low-latency BTC/USDT price data as the primary reference.

### 2. State Engine (`engine.js`)
The central orchestrator. 
- Manages the 1000ms polling loop.
- Handles **In-Memory State**: Ensures the "Price to Beat" remains locked during the market's duration once captured.
- Performs time-to-expiry calculations and manages market-switching logic.

### 3. Progressive UI (`renderer.js`)
- Uses **Pure ANSI Codes** (`\x1B[nA`) for terminal manipulation. This removes the `ansi-escapes` dependency and resolves common CommonJS/ESM interop issues.
- Responsive design that adjusts based on the internal state (e.g., hiding countdowns between cycles).

---

## 🛠️ Development & Debugging

A standalone utility is provided in `scripts/debug.js` to inspect specific token order books without launching the full state machine. This is useful for verifying CLOB liquidity and spread behavior.

```bash
# Debug Mode (Verbose API logs)
# Windows (PowerShell)
$env:DEBUG="1"; $env:HISTORY_LINES="15"; npm start

# Linux/macOS
DEBUG=1 HISTORY_LINES=15 npm start
```

---

## 📦 Dependencies

- **`axios`**: For robust HTTP request management with custom timeouts.
- **picocolors**: For high-performance CLI styling with minimal overhead.

**Note**: No global installs required. `npm start` runs `node index.js`.
