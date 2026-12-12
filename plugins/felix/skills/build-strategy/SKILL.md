---
name: build-strategy
description: Turn a trading idea described in plain words into a Felix strategy. Use when the user wants to create, write or change a trading strategy or bot rule.
---

# Build a strategy

1. Restate the idea as concrete rules in a few lines: market, entry, exit, position size, stop.
   - If the position size is missing, ask for it in one short line. It is the only detail worth a question.
   - Fill other unstated details with common defaults (RSI 14, simple moving average, enter on the cross) and list
     them in the restatement. Do not ask about each one.
   - Never invent a rule the user did not give. A default for an indicator setting is fine; a new entry or exit rule
     is not.
2. Once the size is known, call `generate_strategy` with the rules in plain words as `prompt`. Start the prompt with a
   short plain name, for example "Name: BTC RSI dip." (letters, digits and spaces only).
3. Show the returned `strategy_id`, the rules Felix understood, and any `rule_warnings`. If a warning says a rule was
   not understood or was changed, say so plainly and offer to reword it.
4. Stops and take profits: the generated code may only check them on its own schedule (for example every 4 hours).
   Do not regenerate to fix that. Tell the user plainly how often the code checks them. In simulation that schedule is
   the only stop there is.
5. Regenerate at most once, and only when a rule is wrong. Each new version gets a new `strategy_id`, and only the one
   that is backtested should be deployed.
6. Offer the next step: a backtest (the `backtest` skill). Do not deploy from here.

Rules:
- This is research, not advice. Never call a strategy profitable or promise returns.
- Never place orders or move money in this skill.
