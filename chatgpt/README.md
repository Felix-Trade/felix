# ChatGPT app: widget wiring

The five templates in `widgets/dist/` are self-contained HTML (inline CSS and JS, a strict Content-Security-Policy, no
network requests, no images, no storage). The hosted Felix MCP serves them as resources; this repo holds only the
templates and this contract.

| Template | Resource URI | Rendered for tools | structuredContent `kind` |
| --- | --- | --- | --- |
| `market.html` | `ui://felix/market-v1.html` | `get_quote`, `research_market` | `market` (perpetual, spot or prediction) |
| `positions.html` | `ui://felix/positions-v1.html` | `get_positions`, `get_pnl` | `positions` |
| `backtest.html` | `ui://felix/backtest-v1.html` | `backtest`, `get_backtest_operation` | `backtest` |
| `agent.html` | `ui://felix/agent-v1.html` | `agent_status`, `deploy_agent` | `agent` |
| `order_preview.html` | `ui://felix/order-preview-v1.html` | `preview_order` | `order_preview` |

Server side (hosted MCP, private repo):
- Register each template as a resource with MIME type `text/html+skybridge`, and link it from the tool descriptor with
  `_meta["openai/outputTemplate"]`. Declare an empty connect and resource domain list in `_meta["openai/widgetCSP"]`.
- Return a projected `structuredContent` with only the fields each card shows (see `widgets/src/demo.js` for the
  shapes), plus the same facts as plain text for hosts without UI. Never put keys, tokens, strategy source or full
  upstream objects in `structuredContent` or `_meta`.
- Mark only `stop_agent` and the order confirm tool as `openai/widgetAccessible`. The server re-checks authority on
  every call; a button in a widget is never the authorization.

Safety built into the templates:
- Every string from a tool is escaped before rendering; numbers go through number formatting.
- Buttons appear only when `actions_enabled` is true in the tool output. Nothing is called on load or on a timer.
- Stopping an agent takes two clicks. Only a simulation order (mode exactly `paper`) sends in one click. Every other
  mode, including a missing or unknown one and `live_mock`, needs the exact size typed, and a live one says "real money"
  in plain words. A preview is blocked after it expires.
- The order card sends only `place_order` or `place_manual_order`, and only when `confirm.arguments.size_usd` is a JSON number exactly
  equal to the size shown (no strings, no rounding) (and `side` and `instrument` or `market`, when present, match the card). Otherwise the button stays
  disabled. The server should always return `size_usd` in `confirm.arguments`.
- Mode labels: Simulation (`paper`), Live, Live test (`live_mock`). An unknown mode shows "Mode unknown", never
  Simulation.

Phasing (owner decision pending on sign-in): phase 1 is read-only cards (market, positions, backtest, agent) with
`actions_enabled` false. Stop and order confirm come later, after the sign-in design and a separate security review.
