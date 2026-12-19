# Development experiments

## 01 · Two task authors and independent review

**Question.** Can city and exploration planning proceed from the same base without competing for files or making unapproved game decisions?

**Scope.** The lead captured the playable Stage 3 baseline in `ca2aa76`. The baseline reviewer found no blocking issues against `37cff82`. Its static review flagged two follow-ups. Check how to label a visible route within reach of unreported threats outside sight. Decide whether players should be able to save waypoint changes that leave the physical path unchanged.

**Run.** Two agents received independent briefs in sibling worktrees based on `ca2aa76`. The city author delivered `f9816a9` and the exploration author delivered `f5db26c`. Each changed one proposed task document. A separate reviewer approved both exact commits, identified a shared art-proof output directory and flagged the possibility that a temporary return prompt could imply permanent delivery. The lead took responsibility for shared proofs and kept the prompt question in the playtest.

**Observed.** Two task commits, zero overlapping files, zero textual merge conflicts, zero author revisions. Each worktree installed its own dependencies from the frozen lockfile and passed typechecking. Offline installation lacked registry metadata on this machine. The local promotion helper rejected a missing note, a mismatched base and a dirty working tree in a disposable repository, then accepted an approved fast-forward. The final integration review is attached to the candidate as a local Git note upon promotion.

**Limits.** This pilot exercised coordination and review on documents. It gives no estimate of parallel coding speed or product quality. We did not measure agent cost, elapsed author time or human attention.

## Next run

Before implementation, agree on the [city fixture](tasks/city-placement.md) and [return semantics](tasks/knowledge-return.md). Stage 4 remains the playable priority. Keep the city experiment opt-in. Record start and finish times, author effort when available, human decisions, blocked minutes, contract revisions, reviewer findings, integration time and owner playtest rework. Compare against a similar single-author task before drawing conclusions about speed.
