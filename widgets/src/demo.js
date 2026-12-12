/* Synthetic, fictional data for local previews and screenshots only. Never shipped inside a widget template. */
(function () {
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function walk(n, start, vol, drift) {
    var out = [start], v = start;
    for (var i = 1; i < n; i++) { v = v * (1 + drift + (rnd() - 0.5) * vol); out.push(+v.toFixed(2)); }
    return out;
  }
  var now = Date.parse("2026-12-12T01:30:00Z");
  var iso = function (ms) { return new Date(ms).toISOString(); };
  var spark = walk(96, 98200, 0.006, 0.00022);
  var days = 120, eq = walk(days, 10000, 0.018, 0.0016), bench = walk(days, 10000, 0.03, 0.0006);
  var t0 = now - days * 86400000;
  window.FELIX_DEMO = {
    market: {
      kind: "market", market_type: "perpetual", symbol: "BTC-USD", name: "Bitcoin", price: spark[spark.length - 1],
      change_24h_pct: ((spark[spark.length - 1] / spark[0]) - 1) * 100, high_24h: Math.max.apply(null, spark), low_24h: Math.min.apply(null, spark),
      volume_24h_usd: 2.84e9, funding_rate_8h_pct: 0.0102, open_interest_usd: 1.62e9, bid: spark[spark.length - 1] - 1, ask: spark[spark.length - 1] + 1,
      spark: spark, as_of: iso(now)
    },
    prediction: {
      kind: "market", market_type: "prediction", name: "Will the Fed cut rates at the January meeting?", closes_at: "2027-01-28T19:00:00Z",
      outcomes: [{ name: "Yes", price: 0.37 }, { name: "No", price: 0.63 }], spark: walk(60, 0.29, 0.05, 0.004).map(function (v) { return Math.min(0.95, v); }),
      volume_usd: 4.1e6, liquidity_usd: 820000, spread_cents: 1, as_of: iso(now)
    },
    positions: {
      kind: "positions", mode: "paper", account_label: "Simulation account", equity_usd: 10482.16, available_usd: 6210.4,
      unrealized_pnl_usd: 182.44, realized_today_usd: 64.1, as_of: iso(now),
      positions: [
        { market: "BTC-USD", side: "long", size_usd: 2500, entry: 97140, mark: 98612.5, pnl_usd: 37.9, pnl_pct: 1.52, agent: "Trend rider" },
        { market: "ETH-USD", side: "short", size_usd: 1200, entry: 3912.4, mark: 3861.1, pnl_usd: 15.74, pnl_pct: 1.31, agent: "Trend rider" },
        { market: "SOL-USD", side: "long", size_usd: 600, entry: 231.8, mark: 228.95, pnl_usd: -7.38, pnl_pct: -1.23 },
        { market: "Fed cut in January: Yes", side: "long", size_usd: 400, entry: 0.31, mark: 0.37, pnl_usd: 77.42, pnl_pct: 19.35 }
      ]
    },
    backtest: {
      kind: "backtest", strategy_name: "RSI pullback with trend filter", markets: ["BTC-USD"], interval: "4h", from: iso(t0), to: iso(now),
      starting_capital_usd: 10000,
      equity: eq.map(function (v, i) { return { t: iso(t0 + i * 86400000), v: v }; }),
      benchmark: bench.map(function (v, i) { return { t: iso(t0 + i * 86400000), v: v }; }),
      metrics: { total_return_pct: ((eq[eq.length - 1] / eq[0]) - 1) * 100, max_drawdown_pct: 8.4, sharpe: 1.62, trades: 41, win_rate_pct: 56 },
      costs: { fee_bps_per_side: 4.5, slippage_bps_per_side: 2, funding_included: false, set_by: "request" },
      coverage: { requested_bars: 720, actual_bars: 720 }
    },
    agent: {
      kind: "agent", agent_id: "3117bf9a-5c2e-4c8d-9a61-2f0d7b1e44a0", name: "Trend rider", mode: "paper", status: "running", actions_enabled: true,
      budget_usd: 5000, pnl_usd: 246.8, pnl_pct: 4.94, open_positions: 2, markets: ["BTC-USD", "ETH-USD"], cycle_seconds: 300,
      started_at: iso(now - 6 * 86400000 - 4 * 3600000), updated_at: iso(now),
      pnl_series: walk(80, 1, 0.5, 0).map(function (v, i) { return +(i * 3.1 + (v - 1) * 60).toFixed(2); }),
      decisions: [
        { t: iso(now - 4 * 60000), decision: "Hold", market: "BTC-USD", reason: "RSI 54, trend filter up; no new entry." },
        { t: iso(now - 9 * 60000), decision: "Short", market: "ETH-USD", reason: "Lost the 20-period average on rising volume." },
        { t: iso(now - 34 * 60000), decision: "Hold", market: "BTC-USD", reason: "Position within risk limit; stop unchanged." },
        { t: iso(now - 64 * 60000), decision: "Buy", market: "BTC-USD", reason: "RSI 31 pullback inside an uptrend." }
      ]
    },
    order_preview: {
      kind: "order_preview", mode: "live", actions_enabled: true, side: "buy", market: "BTC-USD", base: "BTC", order_type: "market", size_usd: 250, qty: "0.00254",
      est_price: 98614.2, est_fee_usd: 0.11, est_slippage_bps: 15, leverage: 2, stop_loss: 95660, take_profit: 103540, liquidation_price: 49800,
      expires_at: null, confirm: { tool: "place_order", arguments: { preview_id: "demo", size_usd: 250, side: "buy" } }
    }
  };
  window.FELIX_DEMO.order_preview_sim = Object.assign({}, window.FELIX_DEMO.order_preview, { mode: "paper" });
  window.FELIX_DEMO.agent_paused = Object.assign({}, window.FELIX_DEMO.agent, { status: "paused", mode: "live", name: "Funding carry",
    pnl_usd: -38.2, pnl_pct: -1.53, budget_usd: 2500, markets: ["HYPE-USD"], open_positions: 1, decisions: [{ t: iso(now - 41 * 60000), decision: "Paused", market: "HYPE-USD", reason: "Daily loss limit reached; no new entries until reset." },
      { t: iso(now - 96 * 60000), decision: "Hold", market: "HYPE-USD", reason: "Funding below threshold; carry kept." }],
    pnl_series: window.FELIX_DEMO.agent.pnl_series.map(function (v, i) { return +(-i * 0.48 + Math.sin(i / 5) * 6).toFixed(2); }) });
})();
