# Development harness

StreetFlux uses selected [Matt Pocock skills](https://github.com/mattpocock/skills) as its development workflow, with project context and executable feedback alongside them.

## Installed skills

| Skill | Use |
| --- | --- |
| codebase-design | Design simple interfaces that hide meaningful complexity. |
| tdd | Build behaviour in small tested slices. |
| domain-modeling | Refine domain terms and record significant decisions. |
| diagnosing-bugs | Establish a reproduction, investigate, and verify the fix. |
| improve-codebase-architecture | Explicitly requested architecture survey once code exists. |
| grilling | Supporting dependency for the architecture survey's design discussion. |

All supporting files shipped in these skill directories are included. The skills are project-local, not installed globally. No automatic update service is configured. Skills should become available to Codex on the next turn.

Upstream revision: `4ae2317ddb22b046e26455e4f9c9b3aaaf62212d`, fetched 2026-11-01. See [the pinned source](https://github.com/mattpocock/skills/tree/4ae2317ddb22b046e26455e4f9c9b3aaaf62212d), [license](../.agents/skills/LICENSE.mattpocock), and [integrity manifest](skills-lock.json).

## Local adaptations

Only `tdd/SKILL.md` differs from the fetched skill files:

1. Reuse agreed test interfaces instead of repeatedly requesting confirmation. Material new product or architecture decisions still need resolution; routine test placement can proceed.
2. Allow behaviour-preserving refactoring after a passing slice, followed by rerunning relevant tests. Feature review uses project criteria without requiring the uninstalled upstream `code-review` skill.

The rest of the selected skills retain upstream wording. References to a "Skill tool" mean loading the named installed skill through the available Codex mechanism, or reading its SKILL.md when no dedicated loader exists. Bash debugging helpers are optional examples; use PowerShell or Python equivalents on Windows when appropriate.

The broader upstream setup, ticket-publishing, implementation orchestration, and review packs are not installed. Initial work tracking is local Markdown in `docs/plans/`; the glossary is at the repository root and ADRs belong in `docs/adr/` when a real decision warrants one. No issue-tracker credentials or labels are needed for this selection.

## Updating

Fetch a chosen upstream revision into a temporary directory. Compare the six selected skill directories, inspect changed instructions and dependencies, retain the license, and reapply or deliberately revise the two TDD adaptations. Update the revision and file hashes in `skills-lock.json` only after reviewing those changes. Do not overwrite local changes blindly or install a duplicate global/plugin copy for this project.

Run `python scripts/check_harness.py` after edits. A hash mismatch is a reminder to review an intentional skill change and update the manifest, not proof of malicious content.

## What is verified now

The harness checker validates local document links, skill entrypoints, and hashes for the installed files. It does not evaluate agent behaviour, validate real planning data, or test an application. Once the first slice exists, add build, type, behaviour, UI, and dependency checks appropriate to the chosen stack.
