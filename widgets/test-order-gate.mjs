import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
// Order-confirm gate checks. Usage: node widgets/test-order-gate.mjs [path to felix.js or extracted dist script]
const src = readFileSync(process.argv[2] || new URL("./src/felix.js", import.meta.url), "utf8");
const calls = [];
const window = { addEventListener() {}, openai: { callTool: (n, a) => { calls.push([n, a]); return Promise.resolve({}); } } };
const ctx = vm.createContext({ window, document: {}, Date, Number, String, Math, isFinite, Object, Array, Promise, setInterval() {}, clearInterval() {} });
vm.runInContext(src, ctx);
const W = window.FelixWidgets;
const base = { kind: "order_preview", actions_enabled: true, side: "buy", market: "BTC-USD", size_usd: 250, order_type: "market",
  confirm: { tool: "place_order", arguments: { preview_id: "p1", size_usd: 250, side: "buy", instrument: "BTC-USD" } } };
const html = (d) => { const root = { innerHTML: "", querySelector: () => null, querySelectorAll: () => [] }; W.render(root, "order_preview", d); return root.innerHTML; };
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok", name); };
t("only exact paper is one click", () => {
  assert.equal(W.oneClick({ mode: "paper" }), true);
  for (const m of [undefined, null, "", "live", "LIVE", "live_mock", "real", "Paper", "simulation", " paper"]) assert.equal(W.oneClick({ mode: m }), false, String(m));
});
t("paper card one-click label, no typed warning", () => { const h = html({ ...base, mode: "paper" }); assert.match(h, />Place simulated order</); assert.doesNotMatch(h, /disabled>/); });
for (const m of [undefined, "live_mock", "real", "future_mode"]) t(`mode ${m} needs typed confirm`, () => {
  const h = html({ ...base, mode: m }); assert.match(h, />Review and confirm</); assert.match(h, /confirm the exact size below/); assert.doesNotMatch(h, /Place simulated order/); });
t("live shows real-money warning", () => assert.match(html({ ...base, mode: "live" }), /real order with real money/));
t("valid confirm passes", () => assert.equal(W.confirmCheck(base), true));
const bad = {
  "tool not allowlisted": { tool: "withdraw", arguments: { size_usd: 250 } },
  "tool missing": { arguments: { size_usd: 250 } },
  "prototype tool": { tool: "constructor", arguments: { size_usd: 250 } },
  "size missing": { tool: "place_order", arguments: { preview_id: "p1" } },
  "size differs": { tool: "place_order", arguments: { size_usd: 2500 } },
  "size string junk": { tool: "place_order", arguments: { size_usd: "250x" } },
  "size numeric string": { tool: "place_order", arguments: { size_usd: "250" } },
  "size hex string": { tool: "place_order", arguments: { size_usd: "0xFA" } },
  "size exponent string": { tool: "place_order", arguments: { size_usd: "2.5e2" } },
  "size sub-cent drift": { tool: "place_order", arguments: { size_usd: 250.004 } },
  "size Infinity": { tool: "place_order", arguments: { size_usd: Infinity } },
  "size NaN": { tool: "place_order", arguments: { size_usd: NaN } },
  "side differs": { tool: "place_order", arguments: { size_usd: 250, side: "sell" } },
  "market differs": { tool: "place_order", arguments: { size_usd: 250, instrument: "ETH-USD" } },
  "market key differs": { tool: "place_order", arguments: { size_usd: 250, market: "SOL-USD" } },
  "arguments array": { tool: "place_order", arguments: [250] },
  "no arguments": { tool: "place_order" },
};
for (const [name, c] of Object.entries(bad)) t(`reject: ${name}`, () => {
  const d = { ...base, mode: "paper", confirm: c };
  assert.equal(W.confirmCheck(d), false);
  const h = html(d); assert.match(h, /data-act="review" disabled>/); assert.match(h, /does not match this preview/);
});
t("shown size missing rejects", () => assert.equal(W.confirmCheck({ ...base, size_usd: null }), false));
t("shown size as string rejects", () => assert.equal(W.confirmCheck({ ...base, size_usd: "250" }), false));
t("place_manual_order allowed", () => assert.equal(W.confirmCheck({ ...base, confirm: { tool: "place_manual_order", arguments: { size_usd: 250 } } }), true));
t("fractional exact size allowed", () => assert.equal(W.confirmCheck({ ...base, size_usd: 12.5, confirm: { tool: "place_order", arguments: { size_usd: 12.5 } } }), true));
t("no confirm object rejects", () => assert.equal(W.confirmCheck({ ...base, confirm: undefined }), false));
t("actions disabled shows no button", () => assert.doesNotMatch(html({ ...base, mode: "paper", actions_enabled: false }), /data-act="review"/));
assert.equal(calls.length, 0);
console.log(`PASS ${n}`);
