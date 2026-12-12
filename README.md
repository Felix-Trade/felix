# Felix for AI chat clients

- `widgets/` ChatGPT widget templates and a gallery with fictional data: `node widgets/build.mjs`, then open
  `widgets/dist/gallery.html`.
- `chatgpt/` how the hosted Felix MCP links each tool to its widget.
- `.claude-plugin/marketplace.json` and `plugins/felix/` the Claude Code plugin: the Felix MCP server plus five skills
  (build a strategy, backtest, deploy in simulation, monitor, stop).
- `.agents/plugins/marketplace.json` and `plugins/felix/.codex-plugin/` the same plugin for Codex: the same MCP server
  and the same five skills.

This repo holds manifests, skills, widget templates and docs only. No Felix server code, keys or account data.

Create your keys once, locally, before first use (read the terms it shows first):

```sh
npx -y --package felix-mcp@2.0.152 felix-keys onboard --accept-terms --client none
```

Install in Claude Code:

```sh
claude plugin marketplace add Felix-Trade/felix
claude plugin install felix@felix
```

Install in Codex:

```sh
codex plugin marketplace add Felix-Trade/felix
codex plugin add felix@felix
```

From a local checkout, pass `./` instead of `Felix-Trade/felix`.
