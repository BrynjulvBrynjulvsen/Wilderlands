# Parallel development and review

The owner sets design direction and accepts the playtest. The lead coordinates architecture, contracts, shared files and integration. Start with two authors and an independent reviewer. Use a single author for tightly coupled changes. Agents share a machine, Git metadata, Docker and ports even in separate worktrees.

## 1. Agree on a small outcome

Use [the task template](tasks/TEMPLATE.md). Before starting code, settle design choices that affect the outcome. Identify the smallest player-visible test and freeze the inputs, commands, facts, ordering and save implications it depends on. If two authors need to edit the same contract, land that contract first or serialize the work.

[City placement](tasks/city-placement.md) and [the Vesper return](tasks/knowledge-return.md) are proposed examples. Both can consume the existing player view. The lead owns session wiring, App, shared map layers, shortcuts, the main browser journey and documentation. Coordinate the order of integration and check the combined interaction. Only the lead runs shared art proof generation after integration. Generated proofs remain ignored.

## 2. Isolate each author

From a clean main, record the full base hash. Use a fresh branch and a separate sibling directory per task. The example assumes a new task ID. Repeat with the same base for the second author.

```sh
base=$(git rev-parse main)
git worktree add -b task/return-01 ../wilderlands-worktrees/return-01 "$base"
cd ../wilderlands-worktrees/return-01
git status --short --branch
git rev-parse HEAD
pnpm install --frozen-lockfile
```

Send the author the absolute worktree path, branch, base, brief and allowed paths. A spawned agent can start in the lead's directory. Set the working directory explicitly on every command and verify it before writing. Give each worktree its own dependencies and outputs. Use separate dev ports if needed. Leave the owner's server and Docker context alone. Serialize Docker smoke runs. The Docker build includes top-level `e2e/*.spec.ts` files. Keep new scenarios self-contained or agree on any additional imports with the lead.

Authors commit only assigned files locally and hand back the full hash, scope, checks, gaps, assumptions and a short playtest. Follow [README verification](../README.md#checks). Flag blocked integration or contract changes early. Never switch another worktree, merge, publish or clean up someone else's edits.

## 3. Review before integration

Give a fresh reviewer the brief, project instructions, base and exact candidate commit independently of the author's explanation. Ask for a read-only review. Check scope, readability, the player outcome and failure cases. Use the rules and rendering checklists in [AGENTS.md](../AGENTS.md). Distinguish tests inspected from tests run. Return a verdict for each hash, blockers with evidence, follow-ups and verification gaps. A reviewer may cover two small independent tasks.

```sh
git diff --stat "$base" "$candidate"
git diff --check "$base" "$candidate"
git diff "$base" "$candidate"
```

Return blockers to the author. Review the new commit before accepting it. A stalled reviewer or an unavailable agent leaves the review pending. Record non-blocking findings in the experiment log.

### City art review

When city features or their shared rendering change visibly, assign a separate read-only art reviewer alongside the integration reviewer. The lead generates `pnpm art:city` and the connected proofs from the exact candidate. Supply the base and candidate hashes, paths to the renders and the [visual checklist](ART_DIRECTION.md#independent-city-art-review). A reviewer must open the images. A passing test alone cannot establish cohesion.

Ask for a first impression at 1× before inspecting 2×. Require observations tied to specific locations, a verdict for the exact commit and any verification gaps. Record the art verdict in a separate local Git note on the approved candidate and summarize findings in the experiment log. Address blockers and repeat on the new candidate before promotion. Keep game design and final taste decisions with the owner.

## 4. Integrate and promote

The lead creates a local integration branch from main. Merge only approved hashes, one at a time. Resolve overlapping assumptions with the authors. Run the combined checks and repeat the player scenario. A clean textual merge alone tells us little about turn ordering or UI conflicts.

```sh
git switch -c integration/return-01 main
git merge --no-ff --no-edit "$approved_task_hash"
pnpm typecheck && pnpm test && pnpm build
pnpm smoke:docker
git diff --check main HEAD
git rev-parse main HEAD
```

Ask an independent reviewer to assess the combined diff against main, including lead changes. After explicit approval, record the exact full hashes from the verdict and the actual reviewer name. Never substitute a moving branch tip for a reviewed hash. Set the shell variables from that verdict before running these commands.

```sh
git notes --ref=wilderlands-review add -m "Approved $base $candidate by $reviewer" "$candidate"
git switch main
sh scripts/promote.sh integration/return-01
```

The helper requires clean main, a fast-forward and a matching local note. A different base or candidate needs renewed review and verification. The helper guards against accidental promotion. Local Git notes can be edited and plain Git can bypass the helper. Keep a human-readable [experiment log](EXPERIMENT_LOG.md) alongside the code. Only retire a worktree after checking its status and confirming all commits are integrated. Never force removal. Do not push.
