# Wilderlands

Read VISION.md, docs/IMPLEMENTATION_PLAN.md, docs/GAME_DESIGN.md and docs/ARCHITECTURE.md first. Use pnpm and strict TypeScript. Keep core rules pure and runnable in Node. Give each change one playable outcome and a scenario that tests it. Follow README.md for verification.

Review ordering, hidden information, save implications, exploits and repetitive actions for rules changes. For rendering, check frame allocations, batching, overdraw, texture ownership, cleanup, camera transforms, DPI, pixel alignment, playback input and tab suspension. Separate measured issues from hypotheses.

Keep design and decisions current. Report actual checks, gaps and the key trade-offs with a short playtest for the owner. Explain game engineering implications to an experienced engineer. Do not push or publish without authorization.

Use `pnpm smoke:docker` for desktop-independent browser tests with a local Docker engine. In restricted macOS sessions, avoid native headless Chromium and Computer Use. If Docker is unavailable, report the gap. Keep the user's active Docker context unchanged.

For interaction changes, follow the strategy controls section of docs/GAME_DESIGN.md. Consider familiar 1990s and early 2000s strategy game conventions, visible shortcuts, focus, and accidental repeated input.

## Terrain integration is required

Every new terrain feature, site and structure must blend into the surrounding landscape. Follow the [terrain integration rules](docs/ART_DIRECTION.md#terrain-integration) and include a [connected scene proof](art/README.md#required-checks-for-terrain-features) that shows how it meets nearby ground and overlaps other features.

For new or changed city visuals, extend the developed city fixture as needed and run `pnpm art:city`. Obtain a separate independent [city art review](docs/DEVELOPMENT_WORKFLOW.md#city-art-review) before promotion. Reviewers must inspect the rendered settlement at both densities.

## Readability is required

Apply these rules to new and changed code, including tests. During review, check that a reader can identify the intent, inputs, state changes and ordering constraints without tracing every expression.

- Name variables, parameters and callbacks for their roles. Include units where they matter. Use named fields for easily swapped arguments and descriptive alternatives to boolean flags.
- Split distinct decisions, transformations and side effects into explicitly named functions when that helps a reader follow the caller or reuse a rule. Keep short, obvious expressions inline.
- Prefer direct control flow and early returns over nested conditionals. Keep related operations together. Explain why order or a constraint matters when the code alone cannot show it.
- For behavior-preserving changes, verify the affected rules and edge cases. Avoid unrelated gameplay changes.

## Parallel work and review

Follow [the development workflow](docs/DEVELOPMENT_WORKFLOW.md) for parallel assignments and integration. Verify the assigned worktree, branch and base before editing. Stay within the task's write scope. Report shared changes to the lead. Only the lead integrates. Obtain independent agent review of the exact candidate before promotion to main. An author cannot approve their own work. Keep design choices and architectural changes with the owner and lead.
