# Model routing

Use the table for the active provider when assigning roles for authorised work. Follow the project's upstream workflow and use a fresh reviewer for each review axis. Report unavailable models so the coordinator can resolve the assignment.

## Codex

| Work | Role / model | Reasoning |
| --- | --- | --- |
| Bounded read-only investigation | `streetflux_explorer` / `gpt-6-luna` | high |
| Main implementation, meaningful tests and routine fixes | `streetflux_implementer` / `gpt-6.2-sol` | medium |
| Independent Standards and Spec reviews, each fresh | `streetflux_reviewer` / `gpt-6.2-sol` | high |

Select the named role where supported. For hosted delegation with explicit model and effort controls, pass the listed model and effort with fresh context.

## Claude Code

| Work | Role / model | Effort |
| --- | --- | --- |
| Bounded read-only investigation | `explorer` / `claude-haiku-5-5` | high |
| Main implementation, meaningful tests and routine fixes | `implementer` / `claude-sonnet-5-5` | medium |
| Independent Standards and Spec reviews, each fresh | `reviewer` / `claude-sonnet-5-5` | high |

As in Codex, the Claude Code reviewer uses the implementer's model at higher effort. Confirm the specified model is available in the target runtime before dispatch.
