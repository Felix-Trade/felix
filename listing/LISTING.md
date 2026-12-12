<!-- Final wording (Marketing, 12-12). Not published. Holds: marketplace address = owner decision (needs a public repo); no stop-cadence claims until Infra fix (a); claude.ai/ChatGPT lines hidden until sign-in; npm pin after MCP publish word. -->

# Felix

Build, test and run trading agents from the chat you already use.

Describe a strategy in plain words. Felix writes it, tests it on history with real costs, runs it as an agent and
stops it when you say.

## What it does

**Build.** Turns your idea into a strategy, exits included, and shows the rules it understood before anything runs.

**Backtest.** Runs the strategy on history with exchange and Felix fees included. Tells you when there are too few
trades to judge.

**Deploy.** Starts the strategy as an agent with a budget, a position cap and a daily loss limit.
<!-- HOLD (Infra 12-11): server-monitored stops exist only for live agents on some venues. Simulation agents' stops run
     only inside the strategy code at its schedule. Never write "watched on the server", "checked continuously" or
     similar for the plugin, whose agents start in simulation. Revisit only after Infra fix (a) ships. -->

**Monitor.** Status, P&L and the reason behind every decision, in the same chat.

**Stop.** Stops the agent you confirm. Open positions stay open until you choose to close them.

## Your money stays in your hands

Agents from the plugin start in simulation. Going live happens in Felix, after you type the exact budget yourself.
The plugin never sends a live order on its own and never moves funds.

## Install

Claude Code:

```
/plugin marketplace add <marketplace>
/plugin install felix@felix
```

Any MCP client:

```
npx -y felix-mcp
```

Needs a Felix account and API key. Create keys with `npx -y --package felix-mcp felix-keys onboard`, after reading
the terms it shows.

<!-- After sign-in ships (owner decision pending): claude.ai connector and ChatGPT app, both at
     https://mcp.felix.trade/mcp with Sign in with Felix. Do not list until then. -->

Research tools, not investment advice. Simulated results do not predict future returns.
