# Job Page Layout — Brief

Drafted 2026-12-15 from a CA + AI Architect look-and-feel review of the Job page. Feature. It
reworks the Job page built by the Job Initial Assessment brief
(`effort/completed/2026-12/2026-12-15-job-initial-assessment-brief.md`).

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
   badge.
2. **The cards** are plain `UiCard`s: no gradient stripe and no elevation. In a Builder the stripe
   marks the selection, and the Job page has none. Each card is headed by its label as a section
   legend, with its add action, a bare labelled `UiActionButton`, at the right.
3. **The Job card is full width** and is the Builder's root card, as the Workflow Builder's
   Workflow card is: a tile, `JOB` above the job's title, and the status's act at the right. The
   title is the job's label (The job's label, below); a new job without a customer reads
   `New Job`, as New opens `New User` or `New Workflow`. Below
   a hairline are three columns, each under a section legend: Customer (name and address), Onsite
   assessment (date and time, assessor), and Job run (date and time, duration, planner), each
   value under its label as `PanelDetail` sets it. A count sits at the bottom right: sites,
   Workflows, crew roles.
4. **Six half-width cards follow, in pairs,** top to bottom and left to right: Services and
   Workflows, Sites and Crew, Assets and Materials. Assets and Materials are separate cards:
   equipment and consumables are separate records in assessment and in planning.
   - **Services:** a row per Service, its code, name, and category, with remove. A job's Services
     are unordered. Add chooses from the Services lister.
   - **Workflows:** the Workflow Builder's Task rows: a numbered tile, the name, its task count,
     its basis version, then move up, move down, and remove.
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
card's title use it.

**Who · what · when,** three segments at most, joined by ` · `; a segment the job lacks is left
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
   truncates the middle segment with an ellipsis; who and when stay whole.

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
out what is read; it adds no reads and no writes. A card whose data the page does not read yet
shows its heading and its empty cue (`PanelEmpty`), never sample rows:

- **Crew, Assets, Materials, and the Job run** wait for the Job Planning brief.
- **Zones, pinned notes, and risks** wait for the onsite assessment in the Job Assessment brief.
- **The status's act** stays as it ships: Initial assessment while `open` or `assessing`.

## Governing documents

The AI Architect brings each governing document to this brief before dispatch:
ux-design-archetypes §5.3 (Builder) and the UX components guide for the controls named here.

_End of Brief_
