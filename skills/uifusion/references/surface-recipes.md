# Surface recipes: design for the decision

Use the closest row **per route**. Choose the relevant failure, not every possible feature. For an unfamiliar domain ask: what must users distinguish, what mistake would cost them the most, and what evidence would show recovery? Treat implementation suggestions as defaults, not new business rules.

| User job | First composition & interaction | Prove with a specific journey |
|---|---|---|
| Discover a service or event | Promise, artifact or sample, real constraints (date, audience, cost), next action. A booking date can be the hero. | Follow the primary link on mobile; handle sold-out or unavailable inventory without inventing scarcity. |
| Compare products | Search/category → result count, filters, comparison-ready list with stable image crops and comparable units. On small screens show active filters above results. | Refine, open detail, go back to same position. No matches: clear one filter, not the whole search. |
| Buy or subscribe | Put variant, availability, total, term, renewal, cancellation and meaningful alternatives by the action. Show final payable amount before confirmation. | Change quantity, retain address, recover from declined payment. Double submit must not duplicate an order; don't retry an uncertain charge blindly. |
| Sign in / recover account | Use the product's auth method and password manager semantics; visible reveal/hide, paste and accessible alternative to cognitive puzzles. | Paste a code, handle expiration and resend limits, return to intended route. No sensitive values in URLs, logs or screenshots. |
| Onboard / configure / enroll | Explain the benefit beside each requirement. Ask only for needed info, allow correction and meaningful skip. Long tasks: progress, saved state, review. | Back and forward preserve answers. Resume safely. Deny an optional permission; still complete the core task. |
| Schedule / travel | Date, timezone, capacity, duration and total alongside a list alternative to the calendar. Explain unavailable dates with text. | Keyboard selection, daylight-saving boundary, locale week start, expired slot and alternative without losing parties or dates. |
| Monitor / operate | Scope, recency, exception queue or trend, linked records. Use common baselines, units and labels. Pair visual comparisons with text/data access. | Filter range updates scoped quantities, chart and records. Distinguish zero, unknown, stale and denied. Open via keyboard, close to same record. |
| Search / directory / map | Search near scope; link list and viewport without surprise reloads. Include a list alternative for spatial browsing. | Deny geolocation, enter place manually, narrow results and restore a selection with Back. No hover-only marker data. |
| Publish / read / learn | Title, context, article/problem, meaningful headings, reading measure, citations, examples. Use a local outline where depth warrants it. | Jump to a nested heading under sticky chrome. At 320px code scrolls locally, not the page. Copy exact code or recover progress. |
| Edit / create / collaborate | Maximize the canvas or document; reveal tools in context. Separate saved state, pending local edits and shared state. | Undo, redo, keyboard equivalent to drag, network loss and edit conflict. Reconcile without silently overwriting. |
| Chat / AI assistant | Intent-sized composer, relevant history, output status and provenance. Make simulated responses explicit; support stop/retry. | Stream while scrolled up without stealing focus. Keep input through failure, announce completion not every token. Review before sending or executing external actions. |
| Settings / permissions | Group by consequence. Show current scope, inheritance, reason for disabled choices, and whether changes save immediately. | Change one value, fail save, resolve or roll back. Removing access requires named target, authority check on server and safe focus return. |
| Public / regulated service | Plain language, source, eligibility and deadline before collecting data. Show review and clear human escalation when needed. | Submit with errors, focus linked summary, correct one field, review unchanged data. Use fictional records in review. Do not claim compliance from the UI. |
| Media, creative or immersive | Let the work dominate. Provide controls, transcript/captions when applicable, static alternative and clear exit. Avoid audio surprise. | Pause, keyboard controls, reduced motion, unsupported canvas or slow network. Essential task stays available. |

## Turn a row into buildable states

Identify the durable object (booking, document, filter, selection) and the boundary between *viewing*, *drafting* and *committing*. For each important action record **trigger | visible result | source of truth | failure + retained input | recovery | verification**. Prefer observable assertions to a list of component names. Use isolated test data and the actual product contract; do not introduce a new API, persistence policy or approval flow by assumption.

### Worked path: edit an inspection report in a narrow window

**Illustrative brief:** A supervisor corrects a finding before submitting a report. The saved draft and the submitted report are distinct server states. The existing app can report conflicting edits and look up submission status. If the real system lacks those capabilities, surface that gap instead of promising automatic recovery.

- **Wide:** use the finding number as the alignment anchor in a list and detail editor. Show the report location, revision and current save status once, beside the editable context. Keep the high-consequence submit action separate from routine draft saves.
- **Narrow:** switch to one pane when the title, decision and actions no longer fit. Keep the current finding number and draft status in the detail heading. Return to the same list row with its updated summary, scroll and focus. Preserve edits during resize. Keep the focused field and error visible above the software keyboard.

| Input | Visible response | Truth and retained state | Recovery and proof |
|---|---|---|---|
| Open finding 12 from a filtered list | Heading identifies report and finding. | Read the saved revision; selection and filters belong to view state. | Back returns to 12. A removed finding yields an explanation and a route back, not another record. |
| Edit the note, then save | Unsaved → saving → saved only on acknowledgement. | Keep entered text distinct from the confirmed revision. | Fail one save. Retain the text, indicate unsaved work and retry safely. Reopen to verify the confirmed value. |
| A second editor changed the same finding | Explain the conflict next to the note, not just in a disappearing toast. | Keep both versions available for review; no silent overwrite. | Reconcile against the current revision. Check that unrelated edits survived. |
| Submit; connection drops after sending | State that submission is unconfirmed. Offer a status check, not another immediate submit. | A local click is not a receipt. Query the authoritative record. | Exercise both outcomes: accepted → one receipt; definitively rejected → explain why and restore correction. Unknown stays unresolved. |

**Counterexample:** Saving and submitting with two identical unlabeled checkmarks removes crucial information. Label the distinct actions, show the last confirmed state and make correction possible before adding a success animation.

**Example — reschedule an appointment.** A returning patient wants a later slot. Lead with current date and timezone, then the next available days, then time choices. The mobile layout stacks the original appointment above the list, not in an inaccessible sidebar. Show comparisons as explicit dates; on review show both times. Preserve the old reservation until the server accepts. If another person takes the proposed time, explain what changed, keep the selected day, refresh alternatives and place focus near them. Verify the original booking still appears on reload. Don't mock a successful mutation in a live product.

**Example — empty vs unavailable.** No saved reports: offer creation. A search found none: retain query and offer reset. Permission denied: identify owner or request path. Load failed: keep last known data with timestamp and Retry. Render these as different states, not one smiling empty illustration.
