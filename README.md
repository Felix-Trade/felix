# Felix for AI chat clients

Build, backtest, run in simulation, monitor and stop trading agents with Felix from Claude Code or Codex.

## Install

Claude Code:

```sh
claude plugin marketplace add Felix-Trade/felix
claude plugin install felix@felix
```

Codex:

```sh
codex plugin marketplace add Felix-Trade/felix
codex plugin add felix@felix
```

Then create your keys once, locally. Running this accepts the Felix terms at https://felix.trade/legal/terms.

```sh
npx -y --package felix-mcp@2.0.152 felix-keys onboard --accept-terms --client none
```

From a local checkout, pass `./` instead of `Felix-Trade/felix`.

## What is in this repo

- `.claude-plugin/marketplace.json` and `plugins/felix/` the Claude Code plugin: the Felix MCP server plus five skills
  (build a strategy, backtest, deploy in simulation, monitor, stop).
- `.agents/plugins/marketplace.json` and `plugins/felix/.codex-plugin/` the same plugin for Codex: the same MCP server
  and the same five skills.
- `widgets/` ChatGPT widget templates and a gallery with fictional data: `node widgets/build.mjs`, then open
  `widgets/dist/gallery.html`.
- `chatgpt/` how the hosted Felix MCP links each tool to its widget.

This repo holds manifests, skills, widget templates and docs only. No Felix server code, keys or account data.
