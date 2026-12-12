---
name: deploy-simulation
description: Run a Felix strategy as an agent in simulation with simulated money. Use when the user wants to try a strategy forward in time without real money.
---

# Deploy in simulation

1. Use the exact `strategy_id` that was backtested and the same `markets`. Do not generate a new version here.
2. Agree a simulated budget and limits with the user: `budget_usd`, `max_position_usd` (no more than the budget) and
   `max_daily_loss_usd`.
3. If the strategy's trade size is larger than the budget, say so and let the user choose: raise the simulated budget
   to cover one trade, or build a smaller version (the `build-strategy` skill) and backtest it before deploying.
4. Stops in simulation: Felix does not enforce `stop_loss_pct` / `take_profit_pct` for simulation agents. The stop and
   target run only inside the strategy's own code, on its schedule (for example every 4 hours). Tell the user this
   before deploying. Do not pass these fields in simulation and never describe a simulation stop as server-monitored.
5. Call `deploy_agent` with `mode: "paper"` set explicitly, plus `strategy_id`, `markets`, `budget_usd`,
   `max_position_usd`, `max_daily_loss_usd` and a new `idempotency_key`. Always pass `mode: "paper"`, on every
   version: older Felix versions treat a missing mode as live.
6. Confirm the reply says `mode: "paper"`, and show the agent's name and `agent_id`. Say it uses simulated money.
   If the reply has `loss_contingency_note`, `indicator_bars_note` or `markets_note`, repeat each one as a single
   plain line. If they are absent, say nothing about them. Call a stop server-monitored only when the reply has
   `loss_contingency_monitored: true`, which never happens in simulation.
7. If the deploy is refused and its hint names the markets the strategy's code reads, tell the user in one line and
   ask before deploying again with those markets. Never add a market the user did not agree to.
8. Offer monitoring (the `monitor` skill) and remind the user they can stop it at any time (the `stop` skill).

Never in this skill:
- `mode: "live"`, `confirmed_budget_usd`, a replay attestation or `acknowledge_unvalidated`.
- Real money. If the user asks to go live, explain that live needs a backtest attestation and the owner's exact budget
  typed by them in the Felix confirmation step, and that it is outside this skill.
