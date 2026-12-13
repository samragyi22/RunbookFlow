## Task 1: Run model with step snapshots

**Prompt I gave Code0:** Create server/src/models/Run.js with a snapshot design, indexes, and an explanation of why snapshots beat live references.

**How Code0 helped:** Explored the existing models first, then generated Run.js matching their conventions (timestamps, validation messages, _id: false on subdocuments) with indexes and a clear rationale.

**What I independently verified:** Compared fields and indexes against my spec, confirmed the model loads without errors, and checked it follows the style of Runbook.js.

**What I changed or fixed:** No changes needed; output matched my spec.

**Final outcome:** Run.js committed.

**Screenshots:** 
![Prompt and exploration](<Task1 - 1.png>)
![Code0 summary](Task1-2.png)
![Generated Run.js](Task1-3.png)
![alt text](image.png)

