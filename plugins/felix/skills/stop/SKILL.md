---
name: stop
description: Stop a Felix agent after the user confirms which one. Use when the user asks to stop, halt or turn off an agent.
---

# Stop an agent

1. Find the agent among the ones still running: call `list_agents` with `status: "paper"` and with `status: "live"`.
   Do not page through stopped history; a stopped agent cannot be stopped again.
2. Show the matching agent's name, mode (simulation or live) and status and ask the user to confirm it is the one to
   stop. If several match, list them and ask which.
3. After the user confirms, call `stop_agent` with its full `agent_id`.
4. Report what `stop_agent` returned: the new status and `open_position_count`. Call `agent_status` only if the reply
   is unclear.
5. Stopping ends new decisions. Open positions stay open unless the user also asks to close them; list them and ask
   before closing anything.

Rules:
- Stop only the agent the user confirmed. Never stop every agent unless the user says so in those words.
- Closing positions is a separate step that needs its own confirmation.
