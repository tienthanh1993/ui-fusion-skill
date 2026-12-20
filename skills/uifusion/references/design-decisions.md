# Design decisions, fidelity and critique

Use the smallest section that resolves the design question. Treat the examples as illustrative briefs, not templates, test results or product facts. Deliver the requested work, not a planning worksheet.

## Start with the change budget

| Request | Preserve | Change first | Stop when |
|---|---|---|---|
| “Make it feel better” / “Nhìn vẫn như mẫu có sẵn” | User's task, language, useful brand cues, data and working paths | Find the first place an important object competes with decoration, the next choice is unclear or the design loses its subject. Compare two structures there. | One route has a clear identity at both sizes, plus a demonstrable improvement without a new blocker. |
| Match this reference | Supplied content, silhouette, optical hierarchy, state and crop | Resolve geometry, type and assets; disclose unavailable fonts or unknown interactions. | Remaining differences can be located and explained. Do not invent variants. |
| Fix a defect / work inside an established system | Neighboring screens and public contracts | Reproduce, isolate the constraint, fix its narrowest owner. | Same input and state no longer fail; a neighboring use still works. |
| Review only | Source, data and account state | Prioritize findings with visible evidence or a safe reproduction. Mark hypotheses separately. | The owner can reproduce each high-impact issue and tell whether a fix worked. |

When the scope is ambiguous, distinguish a creative choice (make a reversible proposal) from missing authority or facts (ask before a consequential action). A request for a more luxurious look is not permission to rename plans, change prices or hide cancellation.

## Consistency across screens and apps

Start from the user's journey, not a list of screens to populate. Include a companion app only when the brief, routes or shared product model connect it to the task. Inspect the relevant navigation, components, tokens, session boundaries and data sources in scope. If another app is unavailable, state the expected handoff and mark that side unverified.

For each step, identify **role and entry → record and decision → action and owner → next view or return**. Reuse an existing route or component when it already serves the job. Keep one authoritative operation for each change; a shortcut can open that operation without introducing a second editor or independent state. Don't create infrastructure or merge separate product domains just to make screens match.

### Decide what belongs

| Question | Decision |
|---|---|
| Would two visible controls do the same thing to the same record for this person at this step? | Prefer one obvious action. Merge competing copies even if the labels differ. A keyboard shortcut, a mobile alternative or a deliberate second entry on a long page can be useful. Check visibility, tab order and destination. |
| Does this section change a decision, explain status, help navigation or support recovery? | Keep it near that decision. Move secondary detail to its owner or link to it. Omit unrelated stats, recommendations, decoration and repeated explanations. Flag existing or required content outside the edit scope instead of silently deleting it. |
| Are two similar controls actually different? | Keep distinct consequences explicit, such as **Save draft** and **Submit**. Keep summaries where users need to verify a choice, error summaries and inline errors, required disclosures and accessible alternatives. |
| Does the same concept change meaning between views? | Use the established noun, status, units, timezone and action semantics. Align icons, type, spacing, focus, feedback and motion through existing components and semantic tokens. Allow localized wording, native navigation and role-specific density. Don't share private fields or edit rights to achieve parity. |

### Example: rescheduling one booking

Assume a patient can request a change and a scheduler confirms it. Use the actual product rules if they differ.

| View | Job and state | What stays out |
|---|---|---|
| Patient's bookings | Identify booking B42 and the confirmed time. **Reschedule** opens that booking's existing editor. | A second **Change time** button beside **Reschedule**, a clinic revenue card. |
| Review | Show the original and proposed times with timezone. Send one request. Return to B42 with the original list context. | A second editable copy of the booking or a success message before acknowledgement. |
| Scheduler queue | Open the same B42 request. Distinguish pending from confirmed. Offer approval only to an authorized role. | Patient-only prompts and unrelated account settings. |

Use one disposable record and the same revision. Check that a pending request doesn't replace the confirmed time. Reject an unavailable slot: the old booking survives, the patient can choose again and the queue doesn't gain duplicates. After approval, refresh both views according to the product's sync rules. Both should show the new confirmed time once. Check Back, focus and retained filters where applicable; don't transfer another role's private session state.

Report concrete discrepancies: “B42 is confirmed in the queue but still pending after a refresh in the patient app.” Include role, route, fixture state, expected versus observed result and a retest. [Scenario checks](scenario-audits.md#check-a-shared-contract) can verify specific visible facts. Review relevance and intentional differences with the actual task; matching screenshots can't establish either.

## From a vague request to evidence (open briefs)

1. **Name the decision under pressure.** “Premium” on a watch page can mean careful material close-ups; for a claims portal it may mean reliable status and precise next steps. “Modernize” may mean less scrolling to act. Ask what a person should notice first, not for a list of adjectives.
2. **Inventory evidence.** Start with the user's references, brand guide, actual product objects, voice, current screens, supported platforms, tokens, longest strings and support complaints. Separate supplied facts from proposed copy. For research use relevant public primary sources when available; record which observed pattern informed which choice. Do not upload private screenshots to search services. If evidence is unavailable, say so rather than inventing a trend or user study.
3. **Choose a composition.** Sketch in words: first object → reason to care → next action → escape. Give each region a role. Set scale from expected viewing distance, content variability and input method. On narrow screens change order, visibility of secondary panels and crop, not just column count. Keep DOM order meaningful.
4. **Define contrast beyond color.** Compare dense vs quiet regions, image vs diagram, display vs body, active vs ambient. Decide what to remove. A repeated contrasting box around every object removes the contrast. Check the silhouette at thumbnail size, then read at actual size.
5. **Give motion a job.** Examples: preserve spatial continuity, show a value changing, acknowledge a tap. A state must still be understandable on a static frame. For real controls use prompt feedback; 140–240ms can suit small transitions but isn't a waiting requirement. No hidden content that needs JS or motion to become available. Offer pause/stop where appropriate.

## Worked choice: two structures, same job

**Example brief:** “Làm trang lịch chiếu tối nay. Tôi cần phim có phụ đề Việt, kết thúc trước 21:30.” Assume one cinema, local time and these fictional, available screenings. Hold the films, brand, links, copy and viewport constant. Compare rough arrangements, not two finished builds.

| Screening | Starts → ends | Subtitles |
|---|---|---|
| Bến lạ | 18:10 → 20:00 | Việt |
| Gió ngang | 18:30 → 20:10 | Anh |
| Ngân hà | 19:50 → 21:45 | Việt |

| Candidate | Wide | Narrow | Where it breaks |
|---|---|---|---|
| Cinema wall, organized by film | Three original stills with title, times, subtitle language and action below each. Let the images set the rhythm. | One still and caption per film, all details before its action. | Good for discovering a director. Here the viewer has to remember end times across scrolls. If stills are missing, most of the idea is gone. |
| Ticket strip, organized by time | One ruled list. Align start/end times, then title, subtitle language and availability. Put the action past a short perforated rule like a ticket stub. | Pair start/end above each wrapping title. Keep subtitle language and action with that film. Drop the rule before compressing labels. | Weak for visual discovery. Do not hide the title or accessible link name to make all rows one line. |

**Choose the strip** because the exclusion criteria matter more than the poster. A display face is optional; the paired times in tabular figures, repeated vertical alignment and one signal color on the action do most of the work. Keep end times explicit (`Kết thúc 20:00`). Repeat the same arrangement in the selected ticket summary. Remove the decorative rule in forced colors if distracting. No countdown or carousel.

**Try to disprove the choice.** At desktop and 320 CSS px, can someone identify *Bến lạ* as the only match without opening three detail pages? Try a long title, visible keyboard focus and a missing still. Mark *Bến lạ* sold out while reviewing it. Show which screening changed, preserve date and filters, and explain that no other screening meets both constraints. Never silently substitute the English subtitles or a later finish. Back should return to the same day and item. If discovery is actually the priority, reopen the choice.

Transfer this method, not the style: **fixed evidence → two reading orders → reason to select one → visible constraint it must survive → retest**. For a design-only request deliver the chosen layout and acceptance checks as proposals, not measured results.

## Different directions for the same domain

A ferry operator does not need a single layout for all jobs. Keep brand, data and task fixed when comparing alternatives *for the same screen*.

| Context | Organizing idea | Concrete choices | Reject if |
|---|---|---|---|
| Day-tripper exploring islands | Chart index | Broad horizon image cut along a route line, destination names as anchors, schedule beside the fare. Keep the vessel visible in portrait. | It obscures departure times or assumes perfect network access. |
| Passenger at the pier | Departure board | High-contrast time column with tabular digits, gate, destination and explicit delay text. Sort by time; keep the nearest relevant sailing in view. | A hero pushes the next departure down or status relies on red alone. |
| Dispatcher on a wide monitor | Route exceptions | Synchronized list and detail with timestamp, selected route and keyboard next/previous. In a narrow window open detail as a route, retain list position. | Filtering resets the incident being investigated without explanation. |

**When asked for variants** change the thesis: schedule-led vs map-led for the same destination search. Keep comparable records and viewport. Describe the tradeoff (quick repeated lookup vs geographic discovery), choose a default using the brief, then implement that selection unless alternatives were requested as deliverables.

## Matching and redesign

- Record source viewport, pixel density, margins, alignment anchors, line breaks, color roles, image focal point and state. Distinguish device pixels from CSS pixels. A single screenshot does not establish interactions, breakpoints, hidden states or typeface licensing.
- Rebuild in passes: semantic content and structure → constraints and font metrics → imagery and contrast → edges, shadow and motion. Compare at the same viewport, device scale, theme, zoom, fonts, locale, scroll and fixture data. Never use a screenshot as a substitute for usable UI.
- For a supplied still, align an overlay to known edges. If an uncropped 1560px-wide image is known to show 780 CSS px, a 48px image inset corresponds to 24 CSS px. If crop or scale is unknown, compare proportions; don't claim pixel-exact geometry. Measure a few stable anchors (first baseline, image boundary, action edge). Infer layout rules, not an absolutely positioned replica. Reflow at a nearby size.
- For matching **audit folders**, use [verification & review](verify-and-review.md) to locate changes. Stabilize clocks and fixture data before capture. Look at both originals, even for a small diff. A moved container shifts every child: correct the parent first. Different wrapping only after fonts load suggests a font or width mismatch. A missing focus ring may affect very few pixels but block keyboard use. Never overwrite the baseline to make a gate green.
- For an existing design system, map intent to roles (`canvas`, `surface`, `text`, `subtle`, `border`, `action`, `danger`, `focus`) → component states. Example: a destructive button consumes `action.danger.bg` and `action.danger.fg` as a tested pair in both schemes; no global swap of the brand accent. Preserve public APIs; check a dense toolbar, a dialog and a translated label before changing a shared component. Document migration for a breaking change.

## Review without a fabricated score

Inspect at three scales. At thumbnail size, is the main object identifiable from the silhouette or does the chrome dominate? At actual size, read the decision, label and consequence in order. Under pressure, try the longest record, a cramped pane and the failure state. Take one pass to remove an unnecessary frame, highlight or explanatory sentence **if** the result remains as clear. Repeat the check on a secondary surface.

For a runnable flow, include first use, return and recovery. For a supplied image, report only visible evidence. If an independent reviewer is available, show sanitized frames without revealing the intended answer. Ask what the product does and what they'd do next, then compare with the brief. Don't describe a self-review as blind or independent.

| Priority | Example | Proof of improvement |
|---|---|---|
| Blocker | Payment submitted twice; modal traps users with no escape | Reproduce, fix, retry and inspect retained state or resulting test records |
| Task friction | Toolbar hides the selected filter; focus disappears behind a sticky header | Replay the exact width, route, input and scroll position |
| Craft | Dense repeated panels or awkward crop competes with primary object | Compare before/after at actual size and thumbnail |
| Preference | A house-style warning conflicts with the brand's typography | Keep the documented choice if readable; record the rationale |

Use observations, not arbitrary scores. If scoring is requested, define anchored criteria, show evidence per criterion and mark unknowns as untested. A blocker cannot be averaged away by visual polish.

**Example report, illustrative only.** Instead of “Make the mobile cards cleaner,” write: “At 320px the film title takes two lines. Its end time disappears after the start time, so a viewer cannot tell whether the film finishes before 21:30. Give the time range its own wrapping line. Retest a long title and the sold-out state; the language and link must remain visible.” From a screenshot alone you can describe missing text, not the CSS cause. After a fix, include the actual before/after evidence or label the retest as pending.
