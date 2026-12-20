# Development experiments

## 01 · Two task authors and independent review

**Question.** Can city and exploration planning proceed from the same base without competing for files or making unapproved game decisions?

**Scope.** The lead captured the playable Stage 3 baseline in `ca2aa76`. The baseline reviewer found no blocking issues against `37cff82`. Its static review flagged two follow-ups. Check how to label a visible route within reach of unreported threats outside sight. Decide whether players should be able to save waypoint changes that leave the physical path unchanged.

**Run.** Two agents received independent briefs in sibling worktrees based on `ca2aa76`. The city author delivered `f9816a9` and the exploration author delivered `f5db26c`. Each changed one proposed task document. A separate reviewer approved both exact commits, identified a shared art-proof output directory and flagged the possibility that a temporary return prompt could imply permanent delivery. The lead took responsibility for shared proofs and kept the prompt question in the playtest.

**Observed.** Two task commits, zero overlapping files, zero textual merge conflicts, zero author revisions. Each worktree installed its own dependencies from the frozen lockfile and passed typechecking. Offline installation lacked registry metadata on this machine. The local promotion helper rejected a missing note, a mismatched base and a dirty working tree in a disposable repository, then accepted an approved fast-forward. The final integration review is attached to the candidate as a local Git note upon promotion.

**Limits.** This pilot exercised coordination and review on documents. It gives no estimate of parallel coding speed or product quality. We did not measure agent cost, elapsed author time or human attention.

## Plan for the second run

Before implementation, agree on the [city fixture](tasks/city-placement.md) and [return semantics](tasks/knowledge-return.md). Stage 4 remains the playable priority. Keep the city experiment opt-in. Record start and finish times, author effort when available, human decisions, blocked minutes, contract revisions, reviewer findings, integration time and owner playtest rework. Compare against a similar single-author task before drawing conclusions about speed.

## 02 · Parallel gameplay implementation

**Question.** Can two authors build independently against the current player view while the lead handles shared interaction and rendering? Both started at `09592d4` on 19 December 2026. The owner authorized the experiment. We used the proposed temporary Vesper prompt and illustrative farm versus dock comparison. No further owner decisions or changes to the simulation contract were needed.

| Assignment | Author window (UTC) | Candidate | Independent reviewer | Result |
| --- | --- | --- | --- | --- |
| Vesper return | 20:14:13–20:15:26 | `467c4bd` | return_review | Approved. Verify playback, skip and the full finding after integration. |
| Market preview | 20:14:04–20:16:27 | `f60b1d9` | district_review | Approved. Verify focus, camera, input and rendering in the combined game. |

The two author windows overlapped for 73 seconds. The longer assignment took 143 seconds. The authors changed 11 files with no overlap, merge conflicts or review rejections. The lead requested rounded corners while the market preview was being drawn. Both authors ran their own typecheck, tests and build. The reviewers inspected the exact diffs and tests without executing the game.

The lead prepared the shared wiring and browser journey while the authors worked. The first approved merge was at 20:16:14 UTC and the second at 20:17:22. The 68 seconds between merges included active integration work. The combined Docker check began at 20:17:31. Both new browser scenarios passed on their first run. Connected proofs at two densities check that cancellation restores the original pixels. The lead also tested a pending movement order during the market trial.

**Integration review.** The reviewer requested changes to `41d63fb` after the original 21 browser scenarios passed. Holding Enter on Cancel could reopen the preview on the next repeat. An unfinished drag could also override the restored camera. The lead guarded the returning focus target and discarded the pending drag on exit. The expanded browser scenario passed both checks at 20:19:57 UTC. This was one integration revision across two input paths, with no change to either author’s contract. Add focus transfer and interrupted gestures to future review briefs.

**Interpretation.** Independent read-only features worked well with a named owner for shared files. Both authors still depended on the lead for a playable result. Fix component signatures, test selectors and camera behavior up front again. For a future experiment with a state change, land and test the command and event contract before splitting UI and rule work. No comparable serial run, per-agent cost, precise blocked time or owner playtest feedback is available. The overlap alone cannot establish a speedup.

## 03 · Inventory, construction and art

Three authors worked from `7a78663`. Independent reviewers approved each task before integration. review_item2 approved `b9ced55`, review_city2 approved `8da69ab` and review_art2 approved `4f3f6ed`. The tasks merged cleanly. City typechecking depended on shared command, UI and renderer wiring. The inventory reviewer called out the missing inspection hint after acquisition. The lead restored a right-click cue and tested repeated Enter through Journal dismissal.

The first combined run passed 22 browser scenarios. Owner feedback on the farm identified a scale problem despite the working controls and valid atlas. The lead replaced the oversized cottage with seeded crop plots, shared strips and two small structures. Connected proofs now compare a preview with its finished layout and check that neighboring construction preserves existing buildings. Include an ordinary structure and the fortress together in future art briefs. A frame in isolation was insufficient to judge scale.

settlement_review approved the first integration `667c555` and noted that a gold footprint can still require more control or another turn. The panel explains the restriction and disables construction. A second owner inspection revealed that differently angled crop patches overlapped and left grass gaps. The revised layout uses parallel furrows, shared edges and irregular outer margins. The new test checks coverage on a square of four farms.

## 04 · Independent city art review

The lead added a dense Highkeep fixture with 19 districts and a scale check. The first art reviewer, city_art_eye, could tell markets apart from farms and found no clipping. Four identical bright triangles of awnings on oval paving competed with the fortress even though individual silhouettes passed. The lead varied vendor positions, broke up paving, softened highlights on the cloth and shaded the hall. Future city reviews include an occupied market and both densities. The final visual verdict is recorded in a local Git note on the reviewed commit.

An open design question is how to connect yards and fields across district boundaries. The owner observed an implausible gap of meadow around the market between farms. Assess paths and surface continuity separately from building scale. Decorative paths currently confer no haul or movement benefits.

The code reviewer found that remembered markets in the optional study renderer stayed bright. Its map has no separate veil. The lead restored explicit dimming there for paving, buildings and farm plots and added a visible–remembered–visible facade test. The painted renderer still uses its shared veil.

## 05 · Districts and buildings

The lead owned the construction rules, panel, integration and developed-city fixtures. Two authors worked from `00618b1`. asset_review approved the packed building frames in `293108f` and the independent path drawing and tests in `02c1d30`. Neither task modified shared scene code. The reviewer flagged the cost of rebuilding path geometry, which the lead restricted to published view and planning changes. GPU performance remains unmeasured.

The playable question is whether two slots create an interesting choice when services overlap. Try the same market with and without road access. Try placing a well where another one already covers part of its neighborhood. The city fixture includes empty and improved districts so reviewers can judge their visual differences. Check the local review notes for final verdicts.

## 06 · Streets through districts

One author handled the road layer, placement rules and construction UI together. The developed-city fixture now covers a crossroads between stalls, a farm beside the road and a bend through the southern fields. The browser playtest places a market on a road and extends the network through an existing farm. The route test checks the saved path and haul cost independently. The independent reviewer found that adjacent markets with a wagon road through just one could draw duplicate footpaths. The off-road market now owns that approach. The art review prompted a comparison of the same improved market before, during and after construction. Compare how much room the centered lanes leave for future denser districts. Approval and follow-up observations are recorded in the local code and art review notes.

## 07 · Highkeep neighborhoods

Two authors supplied independent housing and trade painters against `03090b3`. urban_assets_review approved `55c06b2` and `479eb82` for integration and flagged the duplicate list of workshop frame names as a maintenance risk. The lead combined both sets with seeded plots, shared lanes, the construction panel and a playable 30-district fixture. The first proof showed strong horizontal stripes on the paving and too much stone around cottages. The second softened mortar and reduced the paved footprint around gardens.

Compare the west bank, central junction and eastern workshops without labels. The question is whether the change in density and the two kinds of forge are legible at 1×. Commercial awnings and open market stalls share colors. Check the local code and art review notes for the exact verdicts and remaining concerns.

## 08 · Continuous rooflines

Four open corner plots per district and a path across every shared edge left the first city looking sparse. The lead revised the coupled placement and path passes together. Compare the full road grid with the same districts after withdrawing three street tiles in the showcase. The compact blocks expose more of the density change. Test an extension through the tenements southeast of Highkeep and check that the well remains in place. Straight roads and deliberate loops remain possible. More roof overlap can make individual buildings harder to count, especially at 1×. See local review notes for observations at both scales.

The first independent art review found that the southern tenements read as a mass of roofs at 1×. The eastern furnaces still repeat and the selection outline partially covers the well. The code reviewer found that opposite road halves mirrored their shared offset. Horizontal and vertical regression tests reproduced six-pixel jumps at the seam. Converting the shared offset to each arm’s local direction made both tests pass. The browser scenario also cancels the branch before rebuilding it.

## 09 · Road scale

The road used 10–12 logical pixels including the shoulders and 2 × 2 logical pixels for individual flecks. That made one fleck four native pixels wide beside a tenement. The new surface uses four logical pixels, five to six with shoulders, and half a logical pixel for loose grit. The first narrow pass looked like parallel rails, so the final pass varies wear and breaks up the ruts. Footpaths remain half the width of the wagon surface.

Compare the road by Highkeep with the lane through the fields. The finer slices increase the number of graphics commands when rebuilding a road. The scene still reuses the layer between road changes. GPU cost remains unmeasured. See the local code and art review notes for the verdicts.

## 10 · Woodland construction

The lead wrote the [plan](WOODLAND_PLAN.md) before implementation. Two isolated authors supplied canopy clearance and recovery in `bee6437` and woodland frames in `189434f`, both approved by woodland_assets_review against `c7e7411`. The lead owns ground composition, project timing, city rules, interaction and the connected fixture. Check the code and art review notes for final observations.

The first proof hid a treehouse behind a crown and left empty strips along a woodland road. Keep supporting trees behind elevated homes and fill unused shoulders with smaller groups. A connected test now checks that cancel restores the exact forest pixels at both densities. The first browser run passed both new woodland journeys but found that an extra ground label crowded landmark reports in short windows. Limit that label to forest tiles without a site report.

The integration review caught a pending construction site that could leave the ward panel invisible while still capturing commands. The resolver, initial ward action and relocation controls now share the same occupancy check. A separate regression compares a forest road approach before, during and after extending onto neighboring meadow. The art review found both elevated homes and the mill legible, with subtle harvest thinning at normal zoom.

## Hex Northvale · 20 December 2026

Three independent branches started from the shared hex geometry contract. The rules, browser journeys and settlement renderer passed task review before integration. The browser harness copies the coordinate helper with the scenarios. The combined run exposed no failures across the 27 existing journeys. Added an odd-row movement and grid check. Review flagged potential growth in street clearance work on larger cities and the need to draw Highkeep after its approaches. The live terrain pass paints streets before landmarks. Larger-city cost remains unmeasured.

The independent integration review found no blockers. The city art reviewer examined the five live pairs, including the working forest and recovered crowns at both densities. Highkeep remained distinct, both treetop homes were visible and the eastern farm stayed readable under Domain. The junction east of the market was angular and harvest differences were subtle at 1×. Legacy art URLs share the unpainted atlas. Profile canvas upload cost before increasing map size.

Follow-up checks found two edge cases. End the visible frontier where knowledge runs out and keep the control tint. The grid button and shortcut now wait for camera initialization so a new game cannot accept an overlay action before the map is ready.

## Highkeep and district growth · 20 December 2026

The hex study had continuous hand-planned streets. The first live version curved each link independently and left sharp corners. Sharing the direction through a bend restored the riverside lane and eastern loop. Keep every wagon connection and let footpaths join longer runs. The market fork still hints at the hex grid. The cost of testing roofs against a larger network remains unmeasured.

The old castle stood for the settlement as a whole. A single spire with a low court made room for the surrounding city. The first tower looked isolated on grass. Borrowing nearby ground and roof styles lets the same tower stand alone at the start and belong to the developed city later. The original castle remains packed. See the [live comparisons](../art/README.md#highkeep-on-the-live-hex-map).

Choosing density at placement allowed immediate access to three slots. The playable rule now starts every district low. Each step costs one construction action, even if the district is already full. The [market playtest](../README.md#building-slots-playtest) separates the upgrade from the warehouse purchase. Base yields are unchanged. The [next experiment](GAME_DESIGN.md#district-density) asks whether service needs or other costs would give players a reason to retain lower density.

Independent working-preview review approved the starting, developed, woodland and tier comparisons at both display densities. The well among the stalls is easy to miss at 1× and the paved space south of the northern market may feel empty. Keep these locations in future reviews. Local Git notes record exact candidate verdicts.

Repeated browser builds exhausted the dedicated Colima disk. Removing unused test images while retaining a working image restored normal smoke runs. No change to the active Docker context or VM size was required.

Review of `2585d4b` found no blockers. The art reviewer traced the main road through the square into the eastern loop and distinguished all three market investments at 2×. Harvest thinning near the mill remains subtle. The code reviewer flagged that changing district insertion order can change decorative paths. Preserve district order in future saves to reproduce the current layout. Decide whether the same land uses built in a different sequence should converge on identical lanes before changing that ordering. Shipment routes are unaffected.
