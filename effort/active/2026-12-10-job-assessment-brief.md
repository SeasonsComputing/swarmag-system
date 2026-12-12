# Job Assessment — Brief

Drafted 2026-12-10 from a CA + AI Architect session, from the job assessment discovery
(`effort/discovery/2026-12-10-job-assessment-brief.md`) and the workflows and jobs discovery
(`effort/discovery/2026-11-20-workflows-jobs-brief.md`). Feature. Depends on the Job Domain brief
(`2026-12-10-job-domain-brief.md`); the Job Planning brief (`2026-12-10-job-planning-brief.md`)
works on the same Job page.

## The user story

A job is assessed in two places (`project-user-stories.md` §2.1–2.2):

1. **Initial assessment, in-house.** The rep selects the Services the customer needs, seeds the
   job's Workflows from the templates their facets select, and schedules the onsite visit with its
   assessor.
2. **Onsite assessment, in the field.** The assessor meets the customer at the site, records the
   Sites found, settles where to spray, where not to, and what, and tailors the job's Workflows to
   what the site shows.

A prospect: onboarding completed, one drone fertilizer application requested for a five-acre hay
pasture. The assessor meets the prospect at a cattle gate, follows through a pasture of grazing
cattle past a pond, and reaches the fenced hay field the customer calls the south east hay pasture.
Its gate and its field are new Sites; the pond is a place not to spray.

## The model

1. **Initial assessment starts from Onboarding or from a new Job.** For a prospect or a new
   customer, Onboarding continues after Sites into the initial assessment steps (backlog B-25). An
   existing customer's new job starts on the Job page, whose cards hold the same subjects through
   the same editors. Scheduling the onsite visit moves the job from `open` to `assessing`.
2. **The Job page is the Job Builder, one page for assessment and planning.** It builds the job as
   the domain model defines it. The status decides what the cards fill:
   assessment fills material kinds and asset types, planning fills products and assets (the
   materials brief), and the notepad writes to the phase's own record.
3. **Seeding is by facets.** The Services' facets filter the Workflow library, and the rep chooses
   from the result, in order (the Job Domain brief's sequence).
4. **The assessor is a person picked** with the User picker, defaulting to the session user
   (backlog B-28).
5. **A Site's precise location is customer data.** A customer has an address; Sites are zero or
   more. What the prospect gave at onboarding is kept; otherwise the assessor records the Site
   onsite, by address or by the device's location. Onsite assessment records every Site it finds,
   not only the job's: they serve later work. The job keeps its own copy of each Site it works,
   with this job's facts about it (the Job Domain brief); the customer's Sites and the job's do
   not change each other.
6. **The visit settles where, where not, and what,** with the tools the app has: notes and photos
   for where not to spray, pinned locations, the job's Sites, and the assessment's material kinds.
7. **Specialization is in the Workflow Builder,** opened from the Workflows card on the job's
   copy. The job's Workflows are its own copies of templates (the Job Domain brief); the
   library is never edited from a job.
8. **Connected first.** The job's screens are independent of storage (the job assessment discovery,
   The model). Onsite with connectivity, assessment saves as any Admin surface does; the offline
   path is not this brief's.
9. **Completing the assessment** moves the job to `planning`. Its actual times are recorded in the
   field and never backfilled. It requires at least one Site with its area, so planning can
   estimate materials; the assessment holds none before the visit.

## Target design

### Entry and exit

As the Workflow Builder is entered (`effort/completed/2026-11/2026-11-15-workflow-builder-brief.md`,
amendment "Build, then save"; `24848b7`): Jobs is a collection, entered on its lister; the Job page
belongs to one Job. The Job page builds the Job in memory, as the Workflow Builder builds a Workflow,
and Save writes it; navigating never writes a Job.

- **Jobs**, an item in the Admin Helm's Jobs menu beside Onboarding and Workflows, opens the Job
  Lister as a sheet at `/jobs`. Opening a Job enters the Job page at `/jobs/$jobId`.
- **Open** on the Job page shows the same lister over the page.
- **New** opens the Job page on an unsaved Job, its customer chosen first. The first Save creates
  the Job as `open`; leaving before it writes nothing.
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
| Customer           | add, remove Site  | the customer's Sites (picker), or a new Site with Add to customer           |
| Crew               | add, remove       | a person (User picker); their crew role                                     |
| Workflows          | add, move, remove | the Workflow picker, filtered by the Services' facets; the Workflow Builder |
| Assets & Materials | add, remove       | kinds and asset types, or products and assets with amounts                  |

- **The Job card** holds two date blocks side by side (`inline-wrap`): the onsite assessment's date
  and time with its assessor, and the job run's date and time with its duration. Its Services
  are a `cluster-wrap` of badges with add. The act for the current status sits on it: Schedule
  visit, Complete assessment, Mark plan ready.
- **The Customer card** shows the customer and the job's Sites. Adding one copies a customer's
  Site into the job; New records a Site on the job, and its Add to customer option records it on
  the customer too.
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

## Governing documents

The AI Architect brings each governing document to this model before dispatch: the user stories
§2.1–2.2, architecture-front §10.1.5 and §11.2, and the UX archetypes where the Job page is the Job
Builder.

## Open

1. **The map and zones.** Onsite assessment and planning are meant to work over a map of the sites,
   from NAIP imagery or a drone survey, with zones for where to spray and where not to. Whether the
   map comes into this milestone.
2. **A date and time control.** `ux/ui` has none, and the Job card's two date blocks need one. It
   mirrors Kobalte's API (the Kobalte convention); its basis is to be chosen, likely in a brief of
   its own.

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
- **The assessment's locations.** An assessment held its own locations, at least one. The job's
  Sites replace them, each the job's copy of a place, so what is known in house is the customer's
  Sites, copied when added.

_End of Brief_
