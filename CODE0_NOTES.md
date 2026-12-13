# Code0 Development Notes

## Task 1: Run model with step snapshots

**Prompt I gave Code0:** Create server/src/models/Run.js with a snapshot design, indexes, and an explanation of why snapshots beat live references.

**How Code0 helped:** Explored the existing models first, then generated Run.js matching their conventions (timestamps, validation messages, _id: false on subdocuments) with indexes and a clear rationale.

**What I independently verified:** Compared fields and indexes against my spec, confirmed the model loads without errors, and checked it follows the style of Runbook.js.

**What I changed or fixed:** No changes needed; output matched my spec.

**Final outcome:** Run.js committed.

**Screenshots:**
![Prompt and exploration](docs/screenshots/Task1-1.png)
![Code0 summary](docs/screenshots/Task1-2.png)
![Generated Run.js](docs/screenshots/Task1-3.png)

## Task 2: Run service, controller and routes

**Prompt I gave Code0:** Implement the run feature (start, list, get, resolve step, complete, abort) following the project's routes -> controllers -> services layering, with timing logic as pure helper functions and 409 rules for out-of-order, double-resolve and finished runs.

**How Code0 helped:** Explored the existing models, middleware and conventions first. Then created run.service.js, run.controller.js and run.routes.js, with the timing rules (durationSec, next step's startedAt, totalDurationSec) as small exported helpers.

**What I independently verified:**
- Started a run from the UI and confirmed the runbook's steps were snapshotted into stepResults
- Resolved steps in order and checked durations were whole seconds
- Tried resolving a later step first and got a 409
- Refreshed mid-run and confirmed the state and timers were restored
- Tried completing before all steps were resolved and confirmed it was rejected


**What I changed or fixed:** Code0's startRun loaded runbooks without an ownership check, so any logged-in user could start a run from another user's runbook. I spotted it in its summary, asked it to scope the query by createdBy and return 404, and had it add a test.

**Final outcome:** Run endpoints working end to end with the frontend; committed as "feat: add run endpoints with step timing and ordering rules (Code0)".

**Screenshots:**
![Prompt](docs/screenshots/Task2-1.png)
![Code0 exploration and summary](docs/screenshots/Task2-2.png)
![Timing helpers in run.service.js](docs/screenshots/Task2-3.png)

## Task 3: Tests for run logic
**Prompt I gave Code0:** Using the same node:test setup already in server/test, add tests for the pure timing helpers in run.service.js only: secondsBetween, applyStepResolution, applyRunCompletion, validateStepCanResolve (out-of-order and already-resolved -> 409), validateRunCanModify (completed/aborted -> 409). Use plain objects and fixed dates. No server, no database, no curl, no Supertest. Run npm test and report the output.

**How Code0 helped:** Wrote node:test suites for the startRun ownership rule and the pure timing helpers (secondsBetween, validateStepCanResolve, applyStepResolution, applyRunCompletion, validateRunCanModify), using plain objects and fixed dates.

**What I independently verified:** Ran `npm test` myself: 13 tests, 13 passing. Checked that the ownership tests cover another user's runbook and a nonexistent one (both 404).

**What I changed or fixed:** Code0's Task 2 code let any logged-in user start a run from any runbook. I caught it in its summary, had it scope the query by createdBy, and it added regression tests. I also stopped a stalled turn where it tried to start the server and curl it, and redirected it to pure unit tests.

**Final outcome:** 13/13 tests passing, committed.