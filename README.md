# Polymarket BTC 5m CLI Monitor

A Node.js terminal application that streams Polymarket’s BTC 5-minute “Up or Down” prediction markets in real time.

It continuously discovers active markets, tracks live BTC price, and derives probabilities directly from the order book.

---

## Quick Start

```bash
npm install
npm start
```

> **Geo Restriction**
> Polymarket APIs are restricted in some regions (including India).
> Run behind a VPN (e.g. WARP or EU server) if requests fail.

---

## What It Shows

* Target time window (5-minute interval)
* Price to Beat (PTB)
* Live BTC price with delta
* Up / Down probabilities
* Time remaining
* Rolling tick history

---

## How It Works

### 1. Market Discovery (Gamma API)

* Fetches active markets from Polymarket Gamma API
* Filters BTC “Up or Down” markets dynamically
* Selects the nearest-expiring active market
* Automatically switches when a new 5-minute window begins

---

### 2. Price to Beat (PTB)

* Not explicitly available in current market format
* Captured as the BTC price at the moment the market is detected
* Stored in memory and held constant for the duration of the window

---

### 3. Live BTC Price

* Pulled from Binance (`BTCUSDT`)
* Updates every second
* Used for:

  * PTB comparison
  * delta calculation

---

### 4. Probability Calculation (CLOB)

Instead of using the unreliable `/prices` endpoint:

* Queries the order book via:

  ```
  GET https://clob.polymarket.com/book?token_id=...
  ```

* Extracts:

  * Best Bid
  * Best Ask

* Computes probability using mid-price:

  ```
  probability = (bestBid + bestAsk) / 2
  ```

This avoids distortions caused by thin liquidity or skewed order books.

---

### 5. Real-Time Behavior

* Probabilities are derived from order book activity, not BTC price directly
* Early in the window → low liquidity → ~50/50
* Near expiry → rapid convergence toward certainty

---

### 6. Terminal Rendering

* Uses ANSI escape sequences for in-place updates
* No `console.clear()` flicker
* Stable, continuously updating dashboard

---

## Architecture

```
/src
  ├── api.js        # External API calls (Gamma, CLOB, Binance)
  ├── engine.js     # State management + polling loop
  ├── renderer.js   # Terminal UI rendering
  └── index.js      # Entry point
```

---

## Reliability

* Handles:

  * API failures
  * empty market windows
  * missing order book data
* Graceful fallback states:

  * Searching
  * Ready
  * Retrying
* Safe defaults for low-liquidity scenarios

---

## Debug Mode

```bash
# Windows (PowerShell)
$env:DEBUG="1"; npm start

# Linux/macOS
DEBUG=1 npm start
```

Shows:

* market selection
* token IDs
* raw bid/ask values

---

## Dependencies

* `axios` — HTTP requests
* `picocolors` — terminal styling

---

## Summary

This tool combines:

* dynamic market discovery
* real-time price feeds
* order book–based probability calculation

to produce a continuously updating terminal view of Polymarket’s BTC 5-minute markets.
