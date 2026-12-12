---
name: backtest
description: Backtest a Felix strategy on historical data and explain the result honestly, with costs and coverage. Use after a strategy exists, or when the user asks how a strategy would have done.
---

# Backtest a strategy

1. You need a `strategy_id` (from `generate_strategy` or `list_agents`). Use the markets and bar interval from the
   strategy, and always pass `markets`: when it is left out Felix may test a different market. If
   `effective_params.markets` does not match what the strategy trades, or `execution_health.market_mismatch` is
   present, say in one plain line that the test ran on the wrong market and rerun it with `markets` before judging
   the rules. If neither applies, say nothing about markets. If the user gave no history length, use about one year and say so.
2. Costs: leave `fee_bps_per_side` and `slippage_bps_per_side` out unless the user gives numbers. Felix then applies
   its own realistic default, which includes the exchange fee and the Felix fee. A `fee_bps_per_side` you pass
   replaces both, so never pass a guess. If the user gives only the exchange fee, add the Felix fee from `get_fees`.
3. Leave `capital` out unless the user gives it, and report the starting capital the result used.
4. Call `backtest` with `strategy_id`, `markets`, `interval` and `bars`. For a long history use `start_backtest`,
   then `wait_for_operation` with the returned operation id.
5. Report: simulated return, max drawdown, number of trades, win rate, the date range actually covered and the cost
   assumptions from `effective_params.cost_assumption`. Repeat every item in `data_warnings` and `evidence_warnings`
   word for word. If the result has `indicator_bars_note`, repeat it as one plain line; if not, say nothing about it.
6. With fewer than about 20 trades, say the sample is too small to judge and offer a longer history or
   `walk_forward_backtest`.
7. Keep the `replay_attestation` from the result; a live deployment needs it later.

Rules:
- Say "simulated" for every result. Past simulated results do not predict future returns.
- Never call a result profitable or recommend sizing up because of it.
