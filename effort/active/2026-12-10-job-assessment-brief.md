# Job Assessment — Brief

Drafted 2026-12-10 from a CA + AI Architect session, from the job assessment discovery
(`effort/discovery/2026-12-10-job-assessment-brief.md`) and the workflows and jobs discovery
(`effort/discovery/2026-11-20-workflows-jobs-brief.md`). Feature. Depends on the Job Domain brief
(`effort/completed/2026-12/2026-12-10-job-domain-brief.md`); the Job Planning brief
(`2026-12-10-job-planning-brief.md`) works on the same Job page.

## The user story

A job is assessed in two places (`project-user-stories.md` §2.1–2.2):

1. **Initial assessment, in-house.** The rep selects the Services the customer needs, seeds the
   job's Workflows from the templates their facets select, and schedules the onsite visit with its
   assessor.
2. **Onsite assessment, in the field.** The assessor meets the customer at the site, settles the
   job's sites, where to work, where not to, and with what, and tailors the job's Workflows to
   what the site shows.

A prospect: onboarding completed, one drone fertilizer application requested for a five-acre hay
pasture. The assessor meets the prospect at a cattle gate, follows through a pasture of grazing
cattle past a pond, and reaches the fenced hay field the customer calls the south east hay pasture.
The job's site is the ranch road address; the hay field is its work zone, the pond an avoid zone.

## The model

1. _[Superseded by Amendment 2: the initial assessment moved to the Job Initial Assessment brief.]_
   **Initial assessment is a set of steps, in a wizard and a manager,** as the customer steps are.
   For a prospect or a new customer, Onboarding continues after Billing into them (backlog B-25);
   on the Job page, the Job card's Initial assessment button opens them in the Initial Assessment
   Manager: customer, Services, Workflows, and the onsite visit with its assessor. They write into
   the job held in memory; the page's Save writes it, and scheduling the visit moves it to
   `assessing`. The button reopens them later to change them.
2. **The Job page is the Job Builder, one page for assessment and planning.** It builds the job as
   the domain model defines it. The status decides what the cards fill:
   assessment fills material kinds and asset types _(asset types superseded: Amendment 1)_, planning fills products and assets (the
   materials brief), and the notepad writes to the phase's own record.
3. **Seeding is by facets.** The Services' facets filter the Workflow library, and the rep chooses
   from the result, in order (the Job Domain brief's sequence).
4. **The assessor is a person picked** with the User picker, defaulting to the session user
   (backlog B-28).
5. **The assessment settles the job's sites** (the Job Domain brief). A site is the address giving
   access to its zones, the zones to work and the zones to avoid; a zone is named, with its area
   entered and notes. The customer has an address and no sites.
6. **The visit settles where, where not, and what,** with the tools the app has: notes and photos
   for where not to work, pinned notes, the job's sites and zones, and the assessment's material
   kinds.
7. **Specialization is in the Workflow Builder,** opened from the Workflows card on the job's
   copy. The job's Workflows are its own copies of templates (the Job Domain brief); the
   library is never edited from a job.
8. **Connected first.** The job's screens are independent of storage (the job assessment discovery,
   The model). Onsite with connectivity, assessment saves as any Admin surface does; the offline
   path is not this brief's.
9. **Completing the assessment** moves the job to `planning`. Its actual times are recorded in the
   field and never backfilled. It requires a site with a work zone that has its area, so planning
   can estimate materials; the assessment holds none before the visit.
10. **The Job page holds the job in memory,** as the Workflow Builder holds its Workflow
    (architecture-front §11.2.3): a `JobDefinition` is the job, its assessment, its plan, and its
    Workflow copies; it is the client its dialogs write through, and its Save is the one write.
11. **Adding a Workflow** deep-copies the template, its Tasks, and their Questions into the
    `JobDefinition`, each copy naming its basis, at its place in the job's order; Save writes them.
    **Removing** drops the copy. **Refreshing** is removing and adding again.

## Target design

### Entry and exit

As the Workflow Builder is entered (`effort/completed/2026-11/2026-11-15-workflow-builder-brief.md`,
amendment "Build, then save"; `24848b7`): Jobs is a collection, entered on its lister; the Job page
belongs to one Job. The Job page builds the Job in memory, as the Workflow Builder builds a Workflow,
and Save writes it; navigating never writes a Job.

- **Jobs**, an item in the Admin Helm's Jobs menu beside Onboarding and Workflows, opens the Job
  Lister as a sheet at `/jobs`. Opening a Job enters the Job page at `/jobs/$jobId`.
- **Open** on the Job page shows the same lister over the page.
- **New** opens the Job page on a new job held in memory, as the Workflow Builder's New does;
  nothing comes first, and leaving before Save writes nothing. The Job card's Initial assessment
  button opens its steps (model 1).
- **The page's dialogs** edit the Job in memory; Save writes their changes with the rest.
- **Delete** on a row soft-deletes a Job that should not exist; deleting the open Job returns to
  the lister. A real job that stops is `cancelled` and keeps its history; backlog B-27 keeps a
  Customer with Jobs from deletion.
- Leaving with unsaved changes asks first.

### The page

```
  open ── assessing ── ●planning ── preparing ── executing ── finalizing ── closed
┌─ Job ───────────────────────────────────────────┐ ┌─ Notes · planning  ＋ 📷 ┐
│ ┌ Onsite assessment ┐ ┌ Job run ──────────────┐ │ │ 📌 Keep clear of the     │
│ │ date · assessor   │ │ date · duration       │ │ │    pond, 50 ft buffer.   │
│ └───────────────────┘ └───────────────────────┘ │ │ Crew enters by the east  │
│ Services               [ act for the status ]   │ │ gate.                    │
└─────────────────────────────────────────────────┘ │ Cattle gate stays closed.│
┌─ Customer ─────────────┐ ┌─ Crew ───────────────┐ │                          │
└────────────────────────┘ └──────────────────────┘ │                          │
┌─ Workflows ────────────┐ ┌─ Assets & Materials ─┐ │                          │
└────────────────────────┘ └──────────────────────┘ └──────────────────────────┘
```

- **The status chain** sits in the shell above the cards: the statuses in order, the current one
  marked. It shows where the job stands and acts on nothing. `cancelled` is not on the chain. It
  is built as the Job page's own; it moves into `ux/shell` when a second page needs one.
- **The cards** are a vertical stack: the Job card full width, then two `inline-wrap` pairs,
  Customer beside Crew, Workflows beside Assets & Materials. On a portrait tablet the pairs wrap
  to one column: Job, Customer, Crew, Workflows, Assets & Materials.
- **The notepad** is an aside beside the cards, sticky and in full disclosure, as the Workflow
  Builder's info panel.

### The cards

The page edits as the Workflow Builder does: a card carries its structure actions, add, move,
and remove, and opens dialogs to choose what to add and to edit a record's content.

| Card               | On the card       | Its dialogs                                                                 |
| ------------------ | ----------------- | --------------------------------------------------------------------------- |
| Job                | the status's act  | Services (picker); assessor or planner; schedule                            |
| Customer           | add, remove site  | the Customer Manager; a site's address and its work and avoid zones         |
| Crew               | add, remove       | a person (User picker); their crew role                                     |
| Workflows          | add, move, remove | the Workflow picker, filtered by the Services' facets; the Workflow Builder |
| Assets & Materials | add, remove       | kinds and asset types, or products and assets with amounts _(Amendment 1)_  |

- **The Job card** holds two date blocks side by side (`inline-wrap`): the onsite assessment's date
  and time with its assessor, and the job run's date and time with its duration. Its Services
  are a `cluster-wrap` of badges with add. The act for the current status sits on it: Schedule
  visit, Complete assessment, Mark plan ready.
- **The Customer card** shows the customer and the assessment's sites. A site's dialog edits its
  address and its zones: each zone's label, area, and notes, in the work or the avoid list.
- **The Workflows card** lists the job's Workflows in sequence. Adding one copies its template;
  opening one opens the Workflow Builder on it.
- **The Initial assessment steps** in Onboarding are the same editors as the Job card's Services,
  the Workflows card, and the Job card's onsite assessment block.

### The notepad

- **One list** merges the assessment's notes and, once planning begins, the plan's, newest first,
  each showing its phase and time. The records stay separate; only the display merges them. New
  notes go to the current status's record; the assessment's notes are read-only in planning.
- **Add note and photo** sit in the notepad's header, which names the phase they write to.
- **Pinned notes** come first, in the order pinned. Pinning moves a note to its record's pinned
  list; its time stays as written (the Job Domain brief).

### Also

- **`api.Jobs`** is wired.
- Rides along: backlog B-27, a Customer with Jobs is not deletable.

## Amendment — ACE review (2026-12-14)

The CA's decisions on ACE's review:

1. **Asset types come from the job's Services,** not the assessment. A Service defines the asset
   types its work requires (domain model §2.1); the assessment records material kinds (§2.4).
   During assessment the Assets & Materials card shows the Services' asset types, read only;
   planning chooses assets of those types.
2. **Save writes through `makeAggregateSave`** (CONVENTIONS §17.2). The Job page's Save and
   Onboarding's Finish write their records in order; a retry after a failed write updates the
   pending records and never creates others.
3. **B-27's guard is in the Customers client** in `front/api`: deleting a Customer a Job references
   is refused there, so every caller meets it. A soft delete never reaches the schema's `RESTRICT`.
4. **The date and time controls mirror Kobalte's API,** and the conversion to `When` is at the domain
   seam: a time is entered in the device's time zone and stored in UTC. Settles Open 1.
5. **The assessment's actual start is an act.** Start assessment on the Job card sets `startedAt`
   when the assessor begins onsite; it is never backfilled from the schedule.

## Amendment 2 — Design iteration (2026-12-15)

**The initial assessment leaves this brief.** It is carried by the Job Initial Assessment brief
(`2026-12-15-job-initial-assessment-brief.md`): Services and Visit, shared by Onboarding and the
Job page, the `JobDefinition` and its Save, and the Job page's Customer field. This brief is now
the onsite assessment (architecture-front §11.2.1). Amendment 1's items 2 and 4 are carried there;
items 1 and 5 stay here.

### The people and their moments

**The sales rep, a new caller on the phone.** A farmer calls who isn't a customer yet. The
rep's goal is to get an assessor out there: who the customer is, what they want done, and
when someone can come. The rep onboards them: the customer, then services, then the visit.

**The sales rep, a known customer on the phone.** Same goal, same call, minus the intake.
The rep goes to Jobs, starts a new job, chooses the customer, then sets services and the visit.

**The rep, after the call.** The rep often changes hats at once and opens the job as the
assessor, to add what they know. The job is the same whichever way it was made, so the page
treats it as any other job.

### The Job page's layout

The CA's layout for the Job page, not yet settled; it is revisited before the next brief is
opened.

1. **The Job card is full width,** in three columns: Customer, Onsite assessment, Job run.
2. **Six half-width cards follow, in pairs,** top to bottom and left to right: Services and
   Workflows, Sites and Crew, Assets and Materials. Assets and Materials are separate cards:
   equipment and consumables are separate records in assessment and in planning.
3. **Landscape keeps the Workflow Builder's proportions,** the notepad aside beside the cards.
4. **Portrait.** Stacking the aside below the cards is weak: below the threshold, a fixed control
   in the header would open the aside as a full-device sheet, for any shell page with a main and
   aside layout. Main and Aside are `ux/shell`'s panel chrome, so this is a Foundation effort under
   strict scrutiny in design, code, and generalization, with its own brief. Until it lands, the
   Job page stacks as the Workflow Builder does.

## Governing documents

The AI Architect brings each governing document to this model before dispatch: the user stories
§2.1–2.2, architecture-front §10.1.5 and §11.2, and the UX archetypes where the Job page is the Job
Builder.

## Open

1. _(Settled: Amendment 4.)_ **A date and time control.** `ux/ui` has none, and the Job card's two date blocks need one. It
   mirrors Kobalte 2's date and time controls (the Kobalte convention), which the Solid 2 brief
   (`effort/completed/2026-12/2026-12-13-solid-2-brief.md`) makes available; its value type is to be settled here.

## Design history

- **The Onboarding Wizard's fourth stage.** Initial assessment was the Wizard's own last stage; it
  is shared steps, whose editors the Job page also uses.
- **An existing customer through the initial assessment steps.** Weighed and corrected: Onboarding
  is for a prospect or a new customer; an existing customer's new job starts on the Job page.
- **One Work Page or two.** Assessment and planning were weighed as two pages. One Job page serves
  both; the status decides what its cards fill.
- **Three cards across.** Job, Workflows, and Assets & Materials as one row gave each a third of the
  width; a full-width Job card over 50/50 pairs reads as context over its lists, and collapses well
  in portrait.
- **The notepad's sections.** Tabs or an accordion would hide one phase's notes; fixed Assessment
  and Plan sections put the writing at the bottom while planning. One list, newest first, with the
  add actions in the header and pinned notes on top, keeps both in view and the writing at the top.
- **A star on the Note.** A starred flag, and a `Note/Flag` facet on every Note, were weighed for
  pinning. A second notes list on the assessment and the plan leaves `Note` unchanged.
- **The status's act in the shell.** The act was weighed beside the status chain; the shell shows
  the chain alone, and the Job card acts.
- **Entering on the last Job, or a new one.** As Workflows once did. With nothing to resume, entry
  showed New's form, so reaching Open or Delete meant saving a record first: navigating left
  records nobody meant to create. Workflows moved to its lister in `24848b7`; Jobs enters the same
  way.
- **New saving the Job before the page opens.** A Job created to open the page is the same stray
  record; it also writes around the Job held in memory. New's Job is unsaved until Save.
- **The assessment's locations, then customer Sites.** Locations, then customer Sites copied into
  the job, were weighed. The job's sites are its own, each an address with work and avoid zones.
- **A map before zones.** Zones were held for a map; a zone is a named area whose area is entered,
  and a boundary drawn on a map is an enhancement, not a prerequisite.

_End of Brief_
