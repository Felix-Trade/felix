/* Felix widgets: one renderer per card. Data comes from the host (window.openai.toolOutput, the tool's
 * structuredContent) or, for local previews only, from window.FELIX_DEMO. Every string from a tool is untrusted and
 * is escaped before it reaches the page. The widgets make no network requests of their own. */
(function () {
  "use strict";
  var host = window.FELIX_DEMO ? null : window.openai || null;

  // ------------------------------------------------------------------ formatting
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(v) { var n = typeof v === "number" ? v : Number(v); return isFinite(n) ? n : null; }
  function usd(v, opts) {
    var n = num(v); if (n === null) return "–";
    opts = opts || {};
    var abs = Math.abs(n), d = opts.dp != null ? opts.dp : abs >= 1000 ? 0 : 2;
    if (opts.compact && abs >= 1e9) return (n < 0 ? "-" : "") + "$" + (abs / 1e9).toFixed(2).replace(/\.?0+$/, "") + "B";
    if (opts.compact && abs >= 1e6) return (n < 0 ? "-" : "") + "$" + (abs / 1e6).toFixed(abs >= 1e8 ? 0 : 1).replace(/\.0$/, "") + "M";
    if (opts.compact && abs >= 1e3) return (n < 0 ? "-" : "") + "$" + (abs / 1e3).toFixed(abs >= 1e4 ? 0 : 1).replace(/\.0$/, "") + "K";
    var s = abs.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
    var sign = n < 0 ? "-" : opts.signed && n > 0 ? "+" : "";
    return sign + "$" + s;
  }
  function price(v) {
    var n = num(v); if (n === null) return "–";
    var a = Math.abs(n), d = a >= 1000 ? 2 : a >= 1 ? 3 : 4;
    return n.toLocaleString("en-US", { minimumFractionDigits: Math.min(d, 2), maximumFractionDigits: d });
  }
  function axisPrice(v) {
    var a = Math.abs(v);
    return v.toLocaleString("en-US", { maximumFractionDigits: a >= 100 ? 0 : a >= 1 ? 2 : 4 });
  }
  function pct(v, signed, dp) {
    var n = num(v); if (n === null) return "–";
    return (signed && n > 0 ? "+" : "") + n.toFixed(dp == null ? 2 : dp) + "%";
  }
  function tone(v) { var n = num(v); return n === null || n === 0 ? "fx-flat" : n > 0 ? "fx-up" : "fx-down"; }
  function when(iso) {
    var d = new Date(iso); if (isNaN(d)) return "";
    return d.toISOString().slice(11, 16) + " UTC";
  }
  function day(iso) {
    var d = new Date(iso); if (isNaN(d)) return "";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  }
  function ago(iso, now) {
    var d = new Date(iso); if (isNaN(d)) return "";
    var s = Math.max(0, Math.round(((now || Date.now()) - d.getTime()) / 1000));
    if (s < 60) return s + "s ago"; if (s < 3600) return Math.round(s / 60) + "m ago";
    if (s < 86400) return Math.round(s / 3600) + "h ago"; return Math.round(s / 86400) + "d ago";
  }
  function modePill(mode) {
    var m = String(mode || "").toLowerCase();
    if (m === "paper") return '<span class="fx-pill sim">Simulation</span>';
    if (m === "live") return '<span class="fx-pill live">Live</span>';
    if (m === "live_mock") return '<span class="fx-pill mock">Live test (no real orders)</span>';
    return '<span class="fx-pill plain">Mode unknown</span>';
  }
  function statusPill(status) {
    var s = String(status || "").toLowerCase();
    var map = { running: ["run", "Running"], paper: ["run", "Running"], live: ["run", "Running"], paused: ["pause", "Paused"],
      stopped: ["stop", "Stopped"], error: ["err", "Error"] };
    var hit = map[s] || ["plain", "Status unknown"];
    return '<span class="fx-pill ' + hit[0] + '">' + hit[1] + "</span>";
  }
  function brand() { return '<span class="fx-brand">felix<b>.trade</b></span>'; }
  function stat(label, value, cls) {
    return '<div class="fx-stat"><dt>' + esc(label) + '</dt><dd class="' + (cls || "") + '">' + value + "</dd></div>";
  }
  function row(label, value) { return '<div class="fx-row"><span>' + esc(label) + "</span><span>" + value + "</span></div>"; }

  // ------------------------------------------------------------------ charts (inline SVG, no libraries)
  var uid = 0, chartW = 680;
  function lineChart(series, o) {
    o = o || {};
    var W = chartW, H = Math.round((o.height || 200) * (chartW < 520 ? 0.85 : 1)), padL = 4, padR = o.axisRight === false ? 4 : 56, padT = 12, padB = o.xLabels ? 24 : 6;
    var all = []; series.forEach(function (s) { s.points.forEach(function (p) { all.push(p); }); });
    if (!all.length) return '<div class="fx-note">No chart data.</div>';
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
    if (o.base != null) { lo = Math.min(lo, o.base); hi = Math.max(hi, o.base); }
    var span = hi - lo || Math.abs(hi) || 1; lo -= span * 0.08; hi += span * 0.08;
    var n = series[0].points.length;
    var x = function (i) { return padL + (i / Math.max(1, n - 1)) * (W - padL - padR); };
    var y = function (v) { return padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB); };
    var id = "g" + (++uid), svg = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(o.label || "Chart") + '">';
    svg += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (o.fill || "var(--chart)") +
      '" stop-opacity=".22"/><stop offset="1" stop-color="' + (o.fill || "var(--chart)") + '" stop-opacity="0"/></linearGradient></defs>';
    if (o.axisRight !== false) {
      for (var g = 0; g < 4; g++) {
        var gv = lo + ((hi - lo) * (g + 0.5)) / 4, gy = y(gv);
        svg += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + gy + '" y2="' + gy + '" stroke="var(--line)" stroke-dasharray="2 4"/>';
        svg += '<text class="fx-axis" x="' + (W - padR + 8) + '" y="' + (gy + 4) + '">' + esc((o.fmt || axisPrice)(gv)) + "</text>";
      }
    }
    if (o.base != null) {
      var by = y(o.base);
      svg += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + by + '" y2="' + by + '" stroke="var(--line-strong)"/>';
    }
    series.slice().reverse().forEach(function (s, idx) {
      var d = s.points.map(function (v, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1); }).join("");
      if (idx === series.length - 1 && o.area !== false) {
        svg += '<path d="' + d + "L" + x(n - 1).toFixed(1) + " " + (H - padB) + "L" + x(0) + " " + (H - padB) + 'Z" fill="url(#' + id + ')"/>';
      }
      svg += '<path d="' + d + '" fill="none" stroke="' + (s.color || "var(--chart)") + '" stroke-width="' + (s.width || 2) +
        '" stroke-linejoin="round" stroke-linecap="round"' + (s.dash ? ' stroke-dasharray="' + s.dash + '"' : "") + "/>";
    });
    if (o.xLabels) {
      o.xLabels.forEach(function (lab) {
        svg += '<text class="fx-axis" x="' + x(lab.i) + '" y="' + (H - 6) + '" text-anchor="' + (lab.i === 0 ? "start" : lab.i >= n - 1 ? "end" : "middle") + '">' + esc(lab.text) + "</text>";
      });
    }
    var last = series[0].points[n - 1];
    svg += '<circle cx="' + x(n - 1) + '" cy="' + y(last) + '" r="3.5" fill="' + (series[0].color || "var(--chart)") + '" stroke="var(--surface)" stroke-width="2"/>';
    svg += '<line class="fx-cross" x1="0" x2="0" y1="' + padT + '" y2="' + (H - padB) + '" stroke="var(--fg-faint)" stroke-width="1" opacity="0"/>';
    svg += "</svg>";
    var meta = { W: W, n: n, padL: padL, padR: padR };
    return '<div class="fx-chart" data-chart=\'' + esc(JSON.stringify(meta)) + '\'>' + svg + '<div class="fx-tip"></div></div>';
  }
  function bindCharts(root, tipFor) {
    root.querySelectorAll(".fx-chart[data-chart]").forEach(function (el) {
      var meta = JSON.parse(el.getAttribute("data-chart")), svg = el.querySelector("svg"), tip = el.querySelector(".fx-tip"),
        cross = el.querySelector(".fx-cross");
      if (!tipFor) return;
      function move(ev) {
        var r = svg.getBoundingClientRect(), scale = meta.W / r.width, px = (ev.clientX - r.left) * scale;
        var i = Math.round(((px - meta.padL) / (meta.W - meta.padL - meta.padR)) * (meta.n - 1));
        i = Math.max(0, Math.min(meta.n - 1, i));
        var cx = meta.padL + (i / Math.max(1, meta.n - 1)) * (meta.W - meta.padL - meta.padR);
        cross.setAttribute("x1", cx); cross.setAttribute("x2", cx); cross.setAttribute("opacity", ".5");
        tip.innerHTML = tipFor(i); tip.style.left = Math.max(60, Math.min(r.width - 60, cx / scale)) + "px"; tip.style.opacity = 1;
      }
      svg.addEventListener("pointermove", move);
      svg.addEventListener("pointerleave", function () { tip.style.opacity = 0; cross.setAttribute("opacity", "0"); });
    });
  }

  // ------------------------------------------------------------------ host actions (never automatic)
  function callTool(name, args) {
    if (host && typeof host.callTool === "function") return host.callTool(name, args);
    return Promise.resolve({ demo: true });
  }

  // ------------------------------------------------------------------ cards
  var R = {};

  R.market = function (d) {
    if (d.market_type === "prediction") {
      var outs = (d.outcomes || []).slice(0, 4).map(function (o, oi) {
        var p = Math.max(0, Math.min(1, num(o.price) || 0));
        return '<div><dt>' + esc(o.name) + '</dt><dd>' + Math.round(p * 100) + '¢ <span class="fx-faint">· ' + Math.round(p * 100) +
          '% implied</span></dd><div class="fx-bar"><span style="width:' + (p * 100).toFixed(1) + '%' + (oi ? ";background:var(--fg-faint)" : "") + '"></span></div></div>';
      }).join("");
      return '<div class="fx-card"><div class="fx-head"><div><div class="fx-eyebrow"><span>Prediction market</span>' +
        (d.closes_at ? "<span>· Closes " + esc(day(d.closes_at)) + "</span>" : "") + '</div><h2 class="fx-title">' + esc(d.name) +
        "</h2></div>" + brand() + '</div><div class="fx-depth">' + outs + "</div>" +
        (d.spark && d.spark.length ? lineChart([{ points: d.spark }], { height: 120, fmt: function (v) { return Math.round(v * 100) + "¢"; }, label: "Yes price history" }) : "") +
        '<dl class="fx-stats three">' + stat("Volume", usd(d.volume_usd, { compact: true })) + stat("Liquidity", usd(d.liquidity_usd, { compact: true })) +
        stat("Spread", pct(d.spread_cents, false, 1).replace("%", "¢")) + "</dl>" +
        '<p class="fx-note">Prices are the last traded or quoted value' + (d.as_of ? " at " + esc(when(d.as_of)) : "") + ". Research, not advice.</p></div>";
    }
    var ch = num(d.change_24h_pct);
    var head = '<div class="fx-head"><div><div class="fx-eyebrow"><span>' + esc(d.market_type === "spot" ? "Spot" : "Perpetual") + "</span><span>· " +
      esc(d.symbol) + '</span></div><h2 class="fx-title">' + esc(d.name) + "</h2></div>" + brand() + "</div>";
    var big = '<div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap"><div class="fx-big">$' + esc(price(d.price)) +
      '</div><div class="' + tone(ch) + '" style="font-weight:600">' + pct(ch, true) + ' <span class="fx-faint" style="font-weight:500">24h</span></div></div>';
    var chart = d.spark && d.spark.length ? lineChart([{ points: d.spark, color: ch < 0 ? "var(--red)" : "var(--up)" }],
      { height: 150, fill: ch < 0 ? "var(--red)" : "var(--up)", label: d.symbol + " price, last 24 hours",
        xLabels: [{ i: 0, text: "24h ago" }, { i: d.spark.length - 1, text: "Now" }] }) : "";
    var stats = '<dl class="fx-stats">' + stat("24h high", "$" + price(d.high_24h)) + stat("24h low", "$" + price(d.low_24h)) +
      stat("24h volume", usd(d.volume_24h_usd, { compact: true })) +
      (d.funding_rate_8h_pct != null ? stat("Funding (8h)", pct(d.funding_rate_8h_pct, true, 4), tone(d.funding_rate_8h_pct)) : "") +
      (d.open_interest_usd != null ? stat("Open interest", usd(d.open_interest_usd, { compact: true })) : "") + "</dl>";
    var book = d.bid != null && d.ask != null ? '<div class="fx-depth"><div><dt>Best bid</dt><dd class="fx-up">$' + price(d.bid) +
      '</dd></div><div><dt>Best ask</dt><dd class="fx-down">$' + price(d.ask) + "</dd></div></div>" : "";
    return '<div class="fx-card">' + head + big + chart + stats + book + '<p class="fx-note">' + (d.as_of ? "As of " + esc(when(d.as_of)) + ". " : "") +
      "Research, not advice.</p></div>";
  };

  R.positions = function (d) {
    var ps = d.positions || [];
    var rows = ps.map(function (p) {
      return "<tr><td><div style=\"font-weight:600\">" + esc(p.market) + '</div><div class="fx-faint" style="font-size:12px">' +
        esc(p.agent ? "Agent " + p.agent : "Manual") + '</div></td><td><span class="fx-side ' + (p.side === "short" ? "short" : "long") + '">' +
        (p.side === "short" ? "Short" : "Long") + '</span></td><td class="r">' + usd(p.size_usd, { dp: 0 }) + '</td><td class="r fx-hide-sm">' + price(p.entry) +
        '</td><td class="r fx-hide-sm">' + price(p.mark) + '</td><td class="r ' + tone(p.pnl_usd) + '" style="font-weight:600">' +
        usd(p.pnl_usd, { signed: true }) + '<div style="font-size:11.5px;font-weight:500">' + pct(p.pnl_pct, true) + "</div></td></tr>";
    }).join("");
    return '<div class="fx-card"><div class="fx-head"><div><div class="fx-eyebrow">' + modePill(d.mode) + "<span>" + esc(d.account_label || "") +
      '</span></div><h2 class="fx-title">Positions</h2></div>' + brand() + "</div>" +
      '<div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap"><div class="fx-big">' + usd(d.equity_usd) +
      '</div><div class="fx-dim">account value</div></div><dl class="fx-stats">' +
      stat("Unrealized P&L", usd(d.unrealized_pnl_usd, { signed: true }), tone(d.unrealized_pnl_usd)) +
      stat("Realized today", usd(d.realized_today_usd, { signed: true }), tone(d.realized_today_usd)) +
      stat("Available", usd(d.available_usd)) + stat("Open positions", String(ps.length)) + "</dl>" +
      (ps.length ? '<div class="fx-section">Open</div><table class="fx-table"><thead><tr><th>Market</th><th>Side</th><th class="r">Size</th>' +
        '<th class="r fx-hide-sm">Entry</th><th class="r fx-hide-sm">Mark</th><th class="r">P&amp;L</th></tr></thead><tbody>' + rows + "</tbody></table>"
        : '<p class="fx-note">No open positions.</p>') +
      '<p class="fx-note">Marks update on refresh' + (d.as_of ? "; as of " + esc(when(d.as_of)) : "") + ".</p></div>";
  };

  R.backtest = function (d) {
    var eq = (d.equity || []).map(function (p) { return num(p.v); });
    var bench = (d.benchmark || []).map(function (p) { return num(p.v); });
    var m = d.metrics || {}, c = d.costs || {}, cov = d.coverage || {};
    var n = eq.length, labs = n ? [{ i: 0, text: day(d.equity[0].t) }, { i: Math.floor((n - 1) / 2), text: day(d.equity[Math.floor((n - 1) / 2)].t) },
      { i: n - 1, text: day(d.equity[n - 1].t) }] : [];
    var series = [{ points: eq, width: 2.2 }];
    if (bench.length === n) series.push({ points: bench, color: "var(--fg-faint)", width: 1.4, dash: "4 4" });
    var chart = lineChart(series, { height: 220, fmt: function (v) { return usd(v, { compact: true, dp: 0 }); }, xLabels: labs,
      base: num(d.starting_capital_usd), label: "Simulated equity curve" });
    var warn = [];
    if (cov.requested_bars && cov.actual_bars && cov.actual_bars < cov.requested_bars) warn.push("Only " + cov.actual_bars + " of the " + cov.requested_bars + " requested bars were available.");
    if (c.funding_included === false) warn.push("Perpetual funding is not included.");
    if (c.set_by === "felix_default") warn.push("Costs are Felix defaults; set fee and slippage to match how you trade.");
    return '<div class="fx-card"><div class="fx-head"><div><div class="fx-eyebrow"><span>Backtest</span><span>· ' + esc((d.markets || []).join(", ")) +
      "</span><span>· " + esc(d.interval || "") + '</span></div><h2 class="fx-title">' + esc(d.strategy_name || "Strategy") + "</h2></div>" + brand() + "</div>" +
      '<div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap"><div class="fx-big ' + tone(m.total_return_pct) + '">' + pct(m.total_return_pct, true, 1) +
      '</div><div class="fx-dim">simulated return, ' + esc(day(d.from)) + " to " + esc(day(d.to)) + "</div></div>" + chart +
      '<div class="fx-legend"><span><i></i>Strategy</span>' + (series.length > 1 ? '<span><i class="bench"></i>Buy and hold</span>' : "") + "</div>" +
      '<dl class="fx-stats">' + stat("Max drawdown", pct(m.max_drawdown_pct, false, 1), "fx-down") + stat("Sharpe", num(m.sharpe) === null ? "–" : num(m.sharpe).toFixed(2)) +
      stat("Trades", num(m.trades) === null ? "–" : String(num(m.trades)), "fx-trade-count") + stat("Win rate", pct(m.win_rate_pct, false, 0)) +
      stat("Fees + slippage", (num(c.fee_bps_per_side) || 0) + " + " + (num(c.slippage_bps_per_side) || 0) + " bps") + "</dl>" +
      (warn.length ? '<div class="fx-warn">' + warn.map(esc).join(" ") + "</div>" : "") +
      '<p class="fx-note">Past simulated results do not predict future returns. Simulation fills leave out queue position and market impact.</p></div>';
  };

  R.agent = function (d) {
    var feed = (d.decisions || []).slice(0, 5).map(function (x) {
      return '<li><time datetime="' + esc(x.t) + '">' + esc(when(x.t).replace(" UTC", "")) + "</time><div><b>" + esc(x.decision) + "</b> " +
        esc(x.market || "") + '<span class="why">' + esc(x.reason || "") + "</span></div></li>";
    }).join("");
    var canStop = d.actions_enabled && /^(running|paper|live|paused)$/i.test(String(d.status || ""));
    var pnlSpark = d.pnl_series && d.pnl_series.length ? lineChart([{ points: d.pnl_series, color: num(d.pnl_usd) < 0 ? "var(--red)" : "var(--up)" }],
      { height: 90, axisRight: false, base: 0, fill: num(d.pnl_usd) < 0 ? "var(--red)" : "var(--up)", label: "Agent P&L since start" }) : "";
    return '<div class="fx-card" data-agent="' + esc(d.agent_id) + '"><div class="fx-head"><div><div class="fx-eyebrow">' + modePill(d.mode) + statusPill(d.status) +
      '</div><h2 class="fx-title">' + esc(d.name || "Agent") + '</h2><div class="fx-faint fx-mono" style="margin-top:2px">' + esc(String(d.agent_id || "").slice(0, 8)) +
      "</div></div>" + brand() + "</div>" +
      '<div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap"><div class="fx-big ' + tone(d.pnl_usd) + '">' + usd(d.pnl_usd, { signed: true }) +
      '</div><div class="fx-dim">' + pct(d.pnl_pct, true) + " on " + usd(d.budget_usd) + " budget</div></div>" + pnlSpark +
      '<dl class="fx-stats">' + stat("Markets", esc((d.markets || []).join(", ")), "fx-markets") + stat("Open positions", num(d.open_positions) === null ? "–" : String(num(d.open_positions))) +
      stat("Checks every", num(d.cycle_seconds) ? (num(d.cycle_seconds) >= 60 ? Math.round(num(d.cycle_seconds) / 60) + " min" : num(d.cycle_seconds) + " s") : "–") +
      stat("Running for", d.started_at ? esc(ago(d.started_at, Date.parse(d.updated_at) || undefined).replace(" ago", "")) : "–") + "</dl>" +
      (feed ? '<div class="fx-section">Recent decisions</div><ul class="fx-feed">' + feed + "</ul>" : "") +
      (String(d.status).toLowerCase() === "paused" ? '<div class="fx-warn">Paused agents can still hold open positions. Check positions before deciding what to do next.</div>' : "") +
      (canStop ? '<div class="fx-actions"><button class="fx-btn danger" data-act="stop">Stop agent</button><span class="fx-dim" data-stop-hint style="font-size:12.5px"></span></div>' : "") +
      '<div class="fx-status" role="status" aria-live="polite"></div>' +
      '<p class="fx-note">Updated ' + esc(d.updated_at ? when(d.updated_at) : "time unavailable") + ".</p></div>";
  };
  R.agent.bind = function (root, d) {
    var btn = root.querySelector('[data-act="stop"]'); if (!btn) return;
    var status = root.querySelector(".fx-status"), armed = false;
    btn.addEventListener("click", function () {
      if (!armed) { armed = true; btn.textContent = "Confirm stop"; root.querySelector("[data-stop-hint]").textContent = "Stops new decisions. Open positions stay open."; return; }
      btn.disabled = true; status.textContent = "Stopping…";
      callTool("stop_agent", { agent_id: d.agent_id }).then(function (r) {
        status.textContent = r && r.demo ? "Preview only. Nothing was sent." : "Stop requested. Ask for the agent status to confirm it stopped.";
      }, function () { status.textContent = "The stop request did not go through. Nothing changed; try again from the chat."; btn.disabled = false; });
    });
  };

  // Fail closed (Security 12-12): only mode exactly "paper" may send in one click; every other mode, including a
  // missing or unknown one and "live_mock", needs the typed size. The confirm call must be an order tool whose
  // arguments match what the card shows, or the button stays disabled.
  var ORDER_TOOLS = { place_order: true, place_manual_order: true };
  function sameText(a, b) { return String(a).trim().toLowerCase() === String(b).trim().toLowerCase(); }
  function confirmCheck(d) {
    var c = d && d.confirm;
    if (!c || typeof c !== "object" || typeof c.tool !== "string" || !Object.prototype.hasOwnProperty.call(ORDER_TOOLS, c.tool)) return false;
    var a = c.arguments;
    if (!a || typeof a !== "object" || Array.isArray(a)) return false;
    // Exact match on finite JS numbers only: no strings ("0xFA", "2.5e2"), no rounding to cents.
    var shown = d.size_usd, sent = a.size_usd;
    if (typeof shown !== "number" || typeof sent !== "number" || !Number.isFinite(shown) || !Number.isFinite(sent) || shown <= 0 || sent !== shown) return false;
    if (a.side != null && (d.side == null || !sameText(a.side, d.side))) return false;
    var market = a.instrument != null ? a.instrument : a.market;
    if (market != null && (d.market == null || !sameText(market, d.market))) return false;
    return true;
  }
  function oneClick(d) { return d.mode === "paper"; }

  R.order_preview = function (d) {
    var live = String(d.mode).toLowerCase() === "live", typed = !oneClick(d), valid = confirmCheck(d);
    var side = d.side === "sell" || d.side === "short" ? "short" : "long";
    var rows = row("Order", esc(d.order_type === "limit" ? "Limit at $" + price(d.limit_price) : "Market")) +
      row("Size", usd(d.size_usd) + (d.qty != null ? ' <span class="fx-faint">· ' + esc(d.qty) + " " + esc(d.base || "") + "</span>" : "")) +
      row("Expected price", "$" + price(d.est_price)) +
      row("Estimated fees", usd(d.est_fee_usd)) +
      row("Slippage allowance", esc(d.est_slippage_bps) + " bps") +
      (d.leverage ? row("Leverage", esc(d.leverage) + "x") : "") +
      (d.stop_loss ? row("Stop loss", "$" + price(d.stop_loss)) : "") +
      (d.take_profit ? row("Take profit", "$" + price(d.take_profit)) : "") +
      (d.liquidation_price ? row("Liquidation price", "$" + price(d.liquidation_price)) : "");
    return '<div class="fx-card"><div class="fx-head"><div><div class="fx-eyebrow">' + modePill(d.mode) + '<span>Order preview</span></div>' +
      '<h2 class="fx-title"><span class="fx-side ' + side + '" style="font-size:13px;vertical-align:2px;margin-right:6px">' + (side === "short" ? "Sell" : "Buy") +
      "</span>" + esc(d.market) + "</h2></div>" + brand() + "</div>" + '<div class="fx-rows">' + rows + "</div>" +
      (live ? '<div class="fx-warn">This places a real order with real money. Felix sends nothing until you confirm the exact size below.</div>'
        : typed ? '<div class="fx-warn">Felix sends nothing until you confirm the exact size below.</div>' : "") +
      '<div class="fx-actions" data-step="review">' +
      (d.actions_enabled ? '<button class="fx-btn primary" data-act="review"' + (valid ? "" : " disabled") + ">" +
        (typed ? "Review and confirm" : "Place simulated order") + "</button>" : "") +
      (d.actions_enabled && !valid ? '<span class="fx-dim" style="font-size:12.5px">The confirmation does not match this preview. Ask for a new preview.</span>' : "") +
      '<span class="fx-dim" data-expiry style="font-size:12.5px"></span></div>' +
      '<div class="fx-status" role="status" aria-live="polite"></div>' +
      '<p class="fx-note">Preview only until confirmed. The final fill can differ from the expected price within the slippage allowance.</p></div>';
  };
  R.order_preview.bind = function (root, d) {
    var live = String(d.mode).toLowerCase() === "live", typed = !oneClick(d), act = root.querySelector(".fx-actions"), status = root.querySelector(".fx-status");
    var exp = Date.parse(d.expires_at), expEl = root.querySelector("[data-expiry]"), done = false, timer;
    function expired() { return isFinite(exp) && Date.now() > exp; }
    function tick() {
      if (!isFinite(exp) || done) return;
      var s = Math.round((exp - Date.now()) / 1000);
      if (s <= 0) { expEl.textContent = "Preview expired. Ask for a new one."; root.querySelectorAll("button").forEach(function (b) { b.disabled = true; }); clearInterval(timer); return; }
      expEl.textContent = "Preview valid for " + s + "s";
    }
    tick(); timer = setInterval(tick, 1000);
    function send() {
      if (expired() || !confirmCheck(d)) return;
      done = true; clearInterval(timer); expEl.textContent = "";
      root.querySelectorAll("button,input").forEach(function (b) { b.disabled = true; });
      status.textContent = "Sending…";
      var c = d.confirm || {};
      callTool(c.tool, c.arguments).then(function (r) {
        status.textContent = r && r.demo ? "Preview only. Nothing was sent." : "Sent. Ask for the order status to see the fill.";
      }, function () { status.textContent = "The order was not confirmed as sent. Check open orders before trying again."; });
    }
    var review = root.querySelector('[data-act="review"]'); if (!review || !confirmCheck(d)) return;
    review.addEventListener("click", function () {
      if (!typed) return send();
      var want = Number(d.size_usd).toFixed(2);
      act.innerHTML = '<label class="fx-dim" style="font-size:12.5px" for="fx-amt">Type ' + esc(want) + ' to confirm</label>' +
        '<input id="fx-amt" class="fx-input" inputmode="decimal" autocomplete="off" placeholder="' + esc(want) + '">' +
        '<button class="fx-btn primary" data-act="send" disabled>' + (live ? "Place live order" : "Place order") + '</button><button class="fx-btn" data-act="cancel">Cancel</button>' +
        '<span class="fx-dim" data-expiry style="font-size:12.5px"></span>';
      expEl = act.querySelector("[data-expiry]"); tick();
      var input = act.querySelector("input"), go = act.querySelector('[data-act="send"]');
      input.focus();
      input.addEventListener("input", function () { go.disabled = expired() || Number(input.value).toFixed(2) !== want || input.value.trim() === ""; });
      go.addEventListener("click", send);
      act.querySelector('[data-act="cancel"]').addEventListener("click", function () {
        done = true; clearInterval(timer); act.innerHTML = ""; status.textContent = "Cancelled. Nothing was sent.";
      });
    });
  };

  // ------------------------------------------------------------------ mount
  function render(root, kind, data) {
    var r = R[kind];
    if (!data || typeof data !== "object") {
      root.innerHTML = '<div class="fx-card fx-wait" role="status"><span>Waiting for data…</span><div aria-hidden="true"></div></div>';
      return;
    }
    var waiting = root.querySelector(".fx-wait");
    try {
      chartW = Math.max(300, Math.min(720, Math.round((root.clientWidth || 680) - 36)));
      root.innerHTML = r(data);
      if (waiting) root.firstElementChild.classList.add("fx-arrived");
      if (r.bind) r.bind(root, data);
      bindCharts(root, kind === "backtest" ? function (i) {
        var p = data.equity[i], b = data.benchmark && data.benchmark[i];
        return esc(day(p.t)) + " · <b>" + usd(p.v, { dp: 0 }) + "</b>" + (b ? ' <span class="fx-faint">vs ' + usd(b.v, { dp: 0 }) + "</span>" : "");
      } : kind === "market" && data.market_type !== "prediction" ? function (i) { return "$" + price(data.spark[i]); } : null);
    } catch (e) {
      root.innerHTML = '<div class="fx-card"><p class="fx-note">This card could not be shown. The same details are in the text reply.</p></div>';
    }
  }
  function mount(kind, el) {
    var root = el || document.getElementById("root");
    var theme = host && host.theme; if (theme) document.documentElement.setAttribute("data-theme", theme);
    var data = (host && host.toolOutput) || (window.FELIX_DEMO && window.FELIX_DEMO[kind]);
    render(root, kind, data);
    window.addEventListener("openai:set_globals", function (ev) {
      var g = ev && ev.detail && ev.detail.globals;
      if (g && g.theme) document.documentElement.setAttribute("data-theme", g.theme);
      if (g && g.toolOutput) render(root, kind, g.toolOutput);
    });
  }
  window.FelixWidgets = { mount: mount, render: render, confirmCheck: confirmCheck, oneClick: oneClick };
})();
