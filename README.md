# CLI Crypto Trading Terminal

Modular, general-purpose crypto trading terminal in Node.js.

## Architecture

The terminal is designed as a multi-panel UI with a central event-emitter-based state manager.

```
┌─────────────────────────────────┐
│         STATE MANAGER (state.js)│ (Event-Emitter)
└────────────────┬────────────────┘
                 │
      ┌──────────┴───────────┐
┌─────┴─────┐           ┌────┴─────┐
│ PANELS    │           │ ADAPTER  │
│ (UI)      │ <-------- │ (Data)   │
└───────────┘           └──────────┘
```

Each panel in `panels/` is a separate module that subscribes to state changes.
The `adapters/` folder contains exchange-specific logic.

## Supported Exchange Adapters
- **Binance** (Default)

To add a new exchange:
1. Create `adapters/myexchange.js`.
2. Implement required methods: `fetchHistory(symbol)`, `fetchTicker(symbol)`, `startScanner()`, `subscribe(symbol)`, `unsubscribe()`, `stop()`.
3. Set `EXCHANGE=myexchange` environmental variable.

## Keyboard Shortcuts

- `q` / `Ctrl+C`: Quit the terminal.
- `tab`: Cycle focus between panels (Chart, Order Book, Scanner, Portfolio, Order Entry).
- `s`: Change active trading symbol.
- Use arrow keys to navigate scrollable tables and lists.

## Features implemented

1. **Live Order Book**: Top 10 bids/asks with real-time spread calculation.
2. **Price Chart**: 1min candles with 24h high/low and current price.
3. **Market Scanner**: Live polling of top movers on USDT markets.
4. **Price Alerts**: Trigger alerts based on `alerts.json` configuration.

## Setup and Running

1. `npm install`
2. `npm start`
3. Optional: `DEBUG=1 npm start` to log raw API payloads to `debug.log`.

## Alerts Configuration (`alerts.json`)

```json
[
  { "symbol": "BTCUSDT", "type": "above", "threshold": 65000 },
  { "symbol": "ETHUSDT", "type": "below", "threshold": 3000 }
]
```
The file is hot-reloaded automatically when saved.
