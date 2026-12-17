# Job Page Layout — Brief

Drafted 2026-12-15 from a CA + AI Architect look-and-feel review of the Job page. Feature. It
reworks the Job page built by the Job Initial Assessment brief
(`effort/completed/2026-12/2026-12-15-job-initial-assessment-brief.md`). **Closed 2026-12-17: shipped in `894a409`, amended
after ACE's reviews (Amendments 1 and 2), the CA's review of the build (Amendment 3), and the CA's style pass (Amendment 4).** It follows the Read Model brief
(`effort/completed/2026-12/2026-12-15-read-model-brief.md`).

## The target

The Job page in planning, pictured in `~/Downloads/job_page_settled_layout.png`:

```
open → assessing → (planning) → preparing → executing → finalizing → closed
┌─ Job card ─────────────────────────────────┐ ┌─ Notepad ──────────┐
├─ Services ───────────┐ ┌─ Workflows ───────┤ │ Pinned             │
├─ Sites ──────────────┐ ┌─ Crew ────────────┤ │ Risks              │
├─ Assets ─────────────┐ ┌─ Materials ───────┤ │ Notes              │
└────────────────────────────────────────────┘ └────────────────────┘
```

The page is built in the design language and `ux/ui`; the Workflow Builder is the precedent for its
parts. The picture shows arrangement and content; its colours and type come from the tokens, never
from the picture.

1. **The status chain** joins the statuses with arrows. The current status is a `UiBadge` in its
   Job status colour; the statuses before it are in secondary text, those after it dim. A
   cancelled job's chain ends at the status it was cancelled from, followed by its `cancelled`
   badge. _[Cancelled: amended by 1.2.]_
2. **The cards** are plain `UiCard`s: no gradient stripe and no elevation. In a Builder the stripe
   marks the selection, and the Job page has none. Each card is headed by its label as a section
   legend, with its add action, a bare labelled `UiActionButton`, at the right. _[Actions:
   amended by 1.3. Look: amended by 4.1.]_
3. **The Job card is full width** and is the Builder's root card, as the Workflow Builder's
   Workflow card is: a tile, `JOB` above the job's title, and the status's act at the right. The
   title is the job's label (The job's label, below); a new job without a customer reads
   `New Job`, as New opens `New User` or `New Workflow`. _[Amended by 2.1.]_ Below
   a hairline are three columns, each under a section legend: Customer (name and address), Onsite
   assessment (date and time, assessor), and Job run (date and time, duration, planner), each
   value under its label as `PanelDetail` sets it. A count sits at the bottom right: sites,
   Workflows, crew roles. _[Amended by 4.2–4.4.]_
4. **Six half-width cards follow, in pairs,** top to bottom and left to right: Services and
   Workflows, Sites and Crew, Assets and Materials. Assets and Materials are separate cards:
   equipment and consumables are separate records in assessment and in planning.
   - **Services:** a row per Service, its code, name, and category, with remove. A job's Services
     are unordered. Add chooses from the Services lister.
   - **Workflows:** the Workflow Builder's Task rows: a numbered tile, the name, its task count,
     its basis version, then move up, move down, and remove. _[Amended by 1.3.]_
   - **Sites:** each Site is a group headed by its address, with edit and remove; its zones are
     rows beneath it, a `work` or `avoid` badge in a named colour, the label, and the acreage of a
     work zone or the first note of an avoid zone. Sites are divided by a hairline, not framed. A
     count of acres to work sits at the bottom right.
   - **Crew, Assets, and Materials:** each row is led by what the work needs, a crew role, an
     asset type, or a material kind, then what fills it: the person, the asset, or the product
     with its amount and target area. An unfilled need reads `needed`.
5. **The notepad** is the Workflow Builder's info panel: the phase as context above Notes, and Add
   note and Add photo in the header. It groups the job's notes by the aggregation that holds them,
   each group labelled by its role: Pinned in the order pinned, then Risks, then Notes, newest
   first within each. Each entry shows its phase and time. A risk is a Note in the assessment's
   `risks`; Add risk joins the header during assessment.
6. **Landscape keeps the Workflow Builder's proportions,** the notepad aside beside the cards.
   **Portrait** stacks as the Workflow Builder does; the aside as a full-device sheet is a later
   Foundation brief.

## The job's label

A Job has no editable name. It is an aggregate whose parts arrive in phases, so its label is
built from what the phases have settled and grows with them. `api.createJobTitle`
(architecture-front §7.2.3) is built here, pure and client-side; the Job Lister's rows and the Job
card's title use it. _[Its input: amended by 1.1.]_

**Who · what · when,** three segments at most, joined by `·`; a segment the job lacks is left
out, never a placeholder.

1. **Who:** the customer's name.
2. **What:** the work, one phrase from the Services: one Service, its name; several in one
   category, the category; several across categories, the count (`3 services`); none, omitted.
3. **When:** the one date that matters now, by status: `open` and `assessing`, the visit's date;
   `planning` and after, the run's date once scheduled, else omitted. Written `Dec 17`, with the
   year only when it is not this year.
4. **Left out:** Sites and zones, which the cards show; status, which its badge shows; times
   and people.
5. **Length:** the label is never shortened in the function. Where room runs out, the display
   truncates the middle segment with an ellipsis; who and when stay whole. _[Amended by 4.5.]_

```
open        Hollis Ranch
assessing   Hollis Ranch · Aerial fertilizer · Dec 17
planning    Hollis Ranch · Aerial fertilizer
preparing   Hollis Ranch · Aerial fertilizer · Jan 5
            Hollis Ranch · Aerial drone · Jan 5          two aerial Services
            Hollis Ranch · 3 services · Jan 5 2027
```

## What the page shows today

The page reads the job, its customer, its Services, the visit and its assessor, the assessment's
Sites and notes, and the job's Workflows (`jobs/builder/job-api.ts`, `JobView`). This brief lays
out what is read; it adds no reads and no writes _[the Lister's read: amended by 1.1]_. A card whose data the page does not read yet
shows its heading and its empty cue (`PanelEmpty`), never sample rows:

- **Crew, Assets, Materials, and the Job run** wait for the Job Planning brief.
- **Zones, pinned notes, and risks** wait for the onsite assessment in the Job Assessment brief.
  _[Pinned notes: amended by 1.3.]_
- **The status's act** stays as it ships: Initial assessment while `open` or `assessing`.

## Governing documents

The AI Architect brings each governing document to this brief before dispatch:
ux-design-archetypes §5.3 (Builder) and the UX components guide for the controls named here.

## Amendment 1 — ACE review (2026-12-15)

The CA's decisions on ACE's review:

1. **The label's input is a `JobHub`.** Lists of jobs read `api.JobHubs`, one round trip over the
   `job_hubs` view (the Read Model brief), and label each row with `api.createJobTitle(hub)`. The
   Job Lister reads `api.JobHubs` in place of its jobs and its per-customer reads. The Job page
   builds its `JobHub` from its `JobDefinition` and reads nothing more. _[The page: amended by
   2.1.]_ What: a Service's name and
   category; when: the assessment's `scheduledAt`, the plan's `scheduledStart`.
2. **A cancelled job replaces the chain.** The domain keeps no status history, so the chain cannot
   end where the job stopped. When cancelled, the chain is a short rule, the `cancelled` badge, and
   a short rule, centred: the rules frame the badge and are no wider than that needs.

   ```
   ──────  (cancelled)  ──────
   ```

3. **This effort is the layout and the label.**
   - A card offers only the actions that work today: Initial assessment while `open` or
     `assessing`, and choosing the customer. Add, remove, move, and the notepad's add actions come
     with the Job Assessment and Job Planning briefs; until then they are not drawn.
   - A Workflow row is its numbered tile and its name; the task count and the basis version come
     with the onsite assessment's Workflow work.
   - `JobView` keeps the assessment's `pinnedNotes` apart from its `notes`, so the notepad's Pinned
     group shows what the page already reads. Risks show their empty cue.

## Amendment 2 — ACE review (2026-12-15)

The CA's decisions on ACE's second review:

1. **An unsaved job reads `New Job`,** as an unsaved User or Workflow reads `New User` or
   `New Workflow`; its title is not derived. A stored job's title is `api.createJobTitle(hub)`,
   and the page reads its hub with `api.JobHubs.get` as part of the stored job it loads. The first
   Save creates the job and repopulates the page's `JobDefinition` from the API (the Builder rule,
   architecture-front §11.2.3), the hub included; nothing builds a `JobHub` from a draft.
2. **This brief follows the Read Model brief's delivery:** `api.JobHubs` and the `job_hubs` view,
   verified on stage.

## Amendment 3 — CA review of the build (2026-12-15)

Code only; the CA tunes the style himself.

1. **The Lister never reads a pending query.** `list` reads `jobs.data` only once the query has
   succeeded (`isSuccess`, or `.latest`), so a pending read does not suspend the page.
2. **One locale for dates.** `job-title.ts` formats with the device's locale, as the page does,
   not a fixed `'en-US'`.
3. **The category's text is `UiText.label`'s,** the shared kebab-to-display rule; no string trick
   strips or capitalises it in `job-title.ts`.
4. **`JobStatusColors` leaves `job-lister.tsx`** for `job-api.ts`, the Jobs feature API both the
   Lister and the Builder import.
5. **No defensive checks in `JobTitle`:** a stored hub always has its customer, so its name is
   rendered without a `Show` (CONVENTIONS §7.3).
6. **The title has one owner; its separator does not leak.** `job-title.ts` exports `JobTitles`, a
   module singleton (CONVENTIONS §8.3), in place of `createJobTitle`, `jobTitleParts`, and
   `JOB_TITLE_SEPARATOR`: `parts(hub)` returns `{ who, work?, when? }`, and `text(hub)` joins them
   with a separator private to the module. `api.createJobTitle` is `JobTitles.text`. `JobTitle`
   renders the parts, one element each, and its stylesheet draws the separator between them; it
   never rebuilds the string. The text serves the tooltip and the accessible name.

## Amendment 4 — CA style pass (2026-12-17)

The CA's style pass on the built page (`ae7718b7`, `afa19acc`); code only, as shipped.

1. **The cards carry the gradient decoration.** Each half-width card's legend has its icon:
   Services `target`, Workflows `stack`, Sites `drawing-pin`, Crew `person`, Assets `cube`,
   Materials `opacity`.
2. **The status chain sits inside the Job card,** below its header and above its three columns.
3. **The Job card's columns** are Customer; Assessment, whose Scheduled onsite reads relative to
   now, else `Unscheduled`, and whose Assessor reads `Unassigned` until one is chosen; and Work,
   whose Scheduled start reads `Unscheduled` until Job Planning schedules it, with duration and
   planner arriving with that brief. Each column's rows sit at the top of the shared row height.
4. **The counts line** counts the job's Services, Workflows, and Sites from its `JobDefinition`,
   then reads `0 crew · 0 assets · 0 materials`, placeholders until Job Planning fills them.
5. **The title fits its width:** it shrinks before its work segment truncates.
6. **Initial assessment** is a dense action, aligned to the end.
7. **The Job Lister searches by customer name and filters by status,** in the Job status colours;
   `JobHub` carries the customer's name and the job's status (domain-data-dictionary 12.13).

_End of Brief_
