// Builds one self-contained HTML template per widget (inline CSS + JS, no external requests) plus a local gallery
// that renders every card with fictional data. Usage: node widgets/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "src/felix.css"), "utf8");
const js = readFileSync(join(here, "src/felix.js"), "utf8");
const demo = readFileSync(join(here, "src/demo.js"), "utf8");
const out = join(here, "dist");
mkdirSync(out, { recursive: true });

const CSP = "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'none'; connect-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";
const page = (title, body, scripts) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<title>${title}</title><style>${css}</style></head>
<body>${body}<script>${scripts}</script></body></html>
`;

export const WIDGETS = {
  market: "Felix market",
  positions: "Felix positions",
  backtest: "Felix backtest",
  agent: "Felix agent",
  order_preview: "Felix order preview",
};
for (const [kind, title] of Object.entries(WIDGETS)) {
  writeFileSync(join(out, `${kind}.html`), page(title, '<div id="root"></div>', `${js}\nFelixWidgets.mount(${JSON.stringify(kind)});`));
}

const cards = [
  ["market", "market", "Market card"], ["prediction", "market", "Market card, prediction market"],
  ["positions", "positions", "Positions and P&L"], ["backtest", "backtest", "Backtest result"],
  ["agent", "agent", "Agent status, simulation"], ["agent_paused", "agent", "Agent status, paused live agent"],
  ["order_preview", "order_preview", "Order preview, live (typed confirmation)"], ["order_preview_sim", "order_preview", "Order preview, simulation"],
];
// The gallery uses only fictional fixtures, even if a preview host injects a bridge.
const galleryCss = readFileSync(join(here, "src/gallery.css"), "utf8");
const galleryJs = readFileSync(join(here, "src/gallery.js"), "utf8");
const gallery = page("Felix widgets", `<style>${galleryCss}</style><main>
<header>
  <div class="intro"><h1>Felix in chat</h1><p class="lead">Fictional data. Nothing here is sent.</p></div>
  <details class="themes">
    <summary aria-label="Appearance">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path class="moon" d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/>
        <g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g>
      </svg>
      <span class="theme-name">Dark</span><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="m2 4 4 4 4-4"/></svg>
    </summary>
    <div class="choices">${["Dark", "Light"].map((label, i) => `<button type="button" data-theme-choice="${label.toLowerCase()}" aria-pressed="${i === 0}">${label}<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m2 8 4 4 8-8"/></svg></button>`).join("")}</div>
  </details>
</header>
<nav aria-label="Widget examples">${[["market","Markets"],["positions","Positions"],["backtest","Backtest"],["agent","Agents"],["order_preview","Orders"]].map(([id, label]) => `<a href="#s-${id}">${label}<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8m-7 0h7V3"/></svg></a>`).join("")}</nav>
${cards.map(([id, , label]) => `<section class="slot" id="s-${id}" tabindex="-1" aria-labelledby="l-${id}"><h2 id="l-${id}">${label}</h2><div id="w-${id}"></div></section>`).join("\n")}</main>`,
`${demo}\n${js}\nFELIX_DEMO.order_preview.expires_at = FELIX_DEMO.order_preview_sim.expires_at = new Date(Date.now() + 90000).toISOString();\n` +
cards.map(([id, kind]) => `FelixWidgets.render(document.getElementById("w-${id}"), ${JSON.stringify(kind)}, FELIX_DEMO[${JSON.stringify(id)}]);`).join("\n") + "\n" + galleryJs);
writeFileSync(join(out, "gallery.html"), gallery);
console.log(`built ${Object.keys(WIDGETS).length} widgets + gallery`);
