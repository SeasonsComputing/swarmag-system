# Job Definition — Brief

Drafted 2026-12-17 from a CA + AI Architect session. Feature. It supersedes the Job Assessment
brief of 2026-12-10 (`effort/completed/2026-12/2026-12-10-job-assessment-brief.md`), whose model
and design history stand as background, and builds on the Job Initial Assessment and Job Page
Layout briefs (`effort/completed/2026-12/`). A fresh ACE thread takes it. **Closed 2026-12-18:
shipped at tag `m8-job-definition-build`, amended after ACE's reviews (Amendments 1 and 2), the
CA's reviews of the build (Amendments 3 and 4), and the AA's review (Amendment 5).**

**It ends at the CA's review: stop, report, and wait.** The onsite assessment follows in a brief of
its own.

## The user story

A job is assessed in two places (`project-user-stories.md` §2.1–2.2): in-house, where the rep
chooses the Services and books the visit, and onsite, where the assessor settles the job's sites,
where to work, where not to, and with what, and tailors the job's Workflows to what the site shows.
This brief takes the Job page through the in-house part, on the object both share.

## The model

1. **`JobDefinition` is the Job page's application model:** the job as the rep and the assessor
   define it, independent of the domain model and of the persistence model. It holds the job's
   parts, `services[]` first; each brief adds the parts it builds (`workflows[]`, the assessment's
   sites, notes, and times, `materials[]`; `crew[]` and `assets[]` with Job Planning). Opening
   reads the stored records into it; Save maps it back onto them. It reads and writes the parts it
   holds without loss.
2. **The Builder's operations work over it,** as today: the stored hub, stored, busy, dirty,
   discard, and Save as the one write (architecture-front §11.2.3).
3. **Editors write through a handler and never know the source.** A step, a card, or a dialog is
   given a handler for the part it edits. On the Job page the handler writes into the
   `JobDefinition`; in Onboarding the same step is given a handler over the wizard's own draft,
   which its Finish writes, so Onboarding completes without a `JobDefinition`. The shared steps'
   client (`InitialAssessmentClient`) is the precedent.
4. **The job's status decides what may be edited.** The rule is the `JobDefinition`'s: from the
   status, it decides whether the handler it gives for a part edits, and an editor offers its
   actions only when its handler edits. The assessment's parts are editable while the job is `open`
   or `assessing`; once the onsite assessment is complete they are read only.
5. **The job is written by Save or by a status's verb, and by nothing else.** Editing, including
   Finish in the Initial assessment's steps, changes the job held in memory. A verb (Book visit,
   Start assessment, Complete assessment, Mark plan ready) validates the job and reports what is
   missing, or writes it and moves the status chain forward. With unsaved changes, the verb asks
   first: a `UiConfirmDialog` saying the job's changes must be saved before it moves on, with
   Cancel and Save; Save writes the job, then the verb moves it.

## Target design

The brief takes a job from New to `assessing`, its Workflows chosen, ready for the onsite
assessment: the `JobDefinition`, the customer, the Services, the Workflows, and Book visit.

1. **The customer and the Services are editable while the job is `open` or `assessing`,** and read
   only from `planning` on (model 4). A customer chosen in error, two ranches whose owners share a
   name, is corrected, not deleted: once a customer is set, the Customer section offers a change
   action that opens the same Customers dialog, writing through the `JobDefinition`; Save writes
   it. Choose customer stays as it is while the job has none.
2. **`services[]` is the `JobDefinition`'s.** The Job page's Services handler reads and writes it.
   The Services card and the Initial assessment's Services step edit the same Services through it.
   Initial assessment still commits on Finish, and Cancel leaves the job unchanged.
3. **Save writes the job and never moves its status.** It replaces the job's Services whenever they
   changed, however they changed, and writes the visit as entered.
4. **Book visit is the `open` status's verb** (model 5), on the Job card beside Initial assessment,
   which edits the Services and the visit and shows the edit icon. Book visit requires a customer,
   at least one Service, an assessor, and the visit's date and time; it reports what is missing, or
   writes the job and moves it to `assessing`, and the status chain moves with it. With unsaved
   changes it asks first, as model 5 states.
5. **The Services card** lists the job's Services, one line per row: the code, the name, and the
   category as a `UiBadge variant='color'`: `Ground`, green, for `ground-machinery-services`, and
   `Aerial`, blue, for `aerial-drone-services`. The Job page maps each category to its word and
   colour beside `JobStatusColors`. Named colours identify a category (design language §4.4).
6. **The card's actions.** As in every Builder, structure changes on the page: each row's remove is
   `trash`, bare, in its trailing slot. Choosing the Services is the card's editor: an icon-only
   `pencil-1` with `decoration='ring'`, end-aligned on the legend line, opens the Services choice
   over the page, writing through the handler. Every paired card takes the same edit action for its
   own editor as its brief builds it. Changes are held until Save, and discard restores them.
7. **The counts line** counts the Services from the `JobDefinition`.
8. **The Visit step becomes the Onsite step,** titled Schedule onsite: both the assessment and the
   work take place onsite. It holds the assessment's assessor, date, and time, and an optional work
   start, when the customer wants the work done, in Onboarding and on the Job page alike. The
   `JobDefinition` holds it; Save writes it as the plan's `scheduledStart`, creating the job's plan
   when it has none. The Job card's Work column shows it as Scheduled start, else `Unscheduled`. _[Amended by 1.1.]_
9. **Onboarding** is unchanged in behavior: its steps write through a handler over its own draft,
   and its Finish writes the customer and a job already `assessing`, its visit booked.

10. **`workflows[]` is the `JobDefinition`'s:** the job's own Workflow copies, in order, each with its
    Tasks and their Questions and the crew role of each Task's place (domain-model §2.5). Opening
    reads them whole; Save writes them and their order.
11. **The Workflows card's editor chooses templates.** Its ringed `pencil-1`, on the legend line as in
    item 6, opens the template library over the page: the Workflows with no basis, as a searchable
    Collection whose search starts narrowed to the keywords of the job's Services
    (`createCollectionSearch`); clearing it shows the whole library. Choosing a template adds a copy
    at the end of the job's order: the Workflow, its Tasks, and their Questions, each naming its
    basis, held until Save. _[Amended by 1.2.]_
12. **The card's rows change the structure on the page:** each row moves up and down and removes,
    `trash`, bare; activating a row opens the Workflow Builder on the job's copy. Refreshing a copy
    is removing it and adding its template again. _[Amended by 1.3.]_
13. **Editable while `open` or `assessing`** (model 4). _[Amended by 1.4.]_

**Stop here for the CA's review.**

## Next

The onsite assessment, in its own brief, designed with the CA: Start assessment, the job's Sites
with their work and avoid zones, the notepad, material kinds with the Services' asset types shown
read only, and Complete assessment, moving the job to `planning`.

## Governing documents

The user stories §2.1–2.2; domain-model §2.3–2.5; architecture-front §11.2; UX design archetypes
§5.3 (Builder); UX design language §4.4.

## Open

None. _(Opens 1–3 settled by Amendment 1.)_

## Amendment 1 — ACE review (2026-12-17)

The CA's decisions on ACE's review:

1. **Work scheduled, and the plan it creates.** The Onsite step's optional field is Work scheduled:
   when the work is scheduled, the plan's `scheduledStart`, not the work's actual start, which is
   recorded when the crew begins. Beside it is the work's duration estimate; the two are optional
   together, and entering one requires the other. Save creates the job's plan from them, its planner
   the person saving, whom planning may reassign. The domain is unchanged. The Job card's Work
   column shows the plan as the Assessment column shows the visit: Scheduled start, Planner, and
   Duration, each with its empty value (`Unscheduled`, `Unassigned`, `Unestimated`).
2. **Choosing several at once.** The Services choice and the template library each take several
   choices, tap after tap, before closing.
3. **A Workflow row has four icons:** move up, move down, `pencil-1`, and `trash`. Choosing feels like
   choosing: the copies are never shown as copies. `pencil-1` opens the Workflow Builder on the
   job's Workflow; with unsaved changes it asks first, as model 5's verbs do, then the Builder opens
   the stored Workflow and edits it as it does today. The row itself does not activate.
4. **The Workflows are editable from `open` through `planning`;** a job changes its copies through
   assessment and planning (domain-model §2.5). The customer and the Services stay `open` and
   `assessing` (item 1).
5. **A partial visit cannot reach Save:** the Onsite step requires its assessor, date, and time
   before Finish, so the job holds no visit or a whole one.
6. **Onsite is where the Services and Workflows are settled.** Model 4 already makes them editable
   while `assessing`; choosing them in-house first is optional, as the user story has it.

## Amendment 2 — ACE's second review (2026-12-17)

1. **`JobDefinition` is an object, and persistence is a mapping.** The object is the job, its
   Services, its Workflows with their Tasks and Questions, the visit, and the plan, with operations
   over them; every editor works on the object and nothing else. Opening reads the records into it;
   Save writes them back in one step, in whatever order and shape the stores require. A store's rule,
   a required field, a record that must exist first, a load by id, is Save's to satisfy, never a
   limit on the object or the UI. A suggested shape, old school: a read adapter from the records to
   the object, a write adapter from the object to the records, and a `validate()` on the object that
   holds the status rules, what may be edited and what each verb requires.
2. **The domain model describes the solution space; it is not a sequence the code enforces.**
   Domain-model §2.4's "plans are created after assessment" describes planning's work, not when a
   plan record may exist. The job's plan record begins when Work scheduled is entered (Amendment 1.1)
   and planning completes it.
3. **Once the plan exists,** Work scheduled and its duration change but do not clear; the Onsite step
   shows them as required.
4. **Adding a Task or Question in the Builder on a job's Workflow** follows domain-model §2.5: it is
   a template first, then copied into the job, so later edits stay the job's.

## Amendment 3 — CA review of the build (2026-12-17)

The AI Architect's quick draft of items 1–4 is in the working tree; review it and complete it within
this amendment, replacing what does not hold.

1. **The customer's change action** is a bare `pencil-1` beside the customer's name, not a control
   of its own below the address.
2. **The paired cards' edit action** is a stock `UiActionButton`, label visible, end-aligned:
   `Edit | ✎`, centred on the legend line. _[Replaces item 6's ringed `pencil-1`.]_
3. **A Services row has two lines:** the Service's name, its `trash` centred on that line; then its
   code and its category's full name as the badge. Rows are 8px apart, a divider between them.
4. **The search field holds at most two rows of tokens;** a toggle expands it over the table and
   collapses it (`createCollectionSearch`).
5. **The paired cards are a design of their own,** not fieldsets: a header with leading content (the
   icon and the title) and trailing content (Edit), over a body that scrolls below it. It replaces
   the fieldset overlay, the legend padding, and the absolute Edit. The Job card and the notepad keep
   plain `UiFieldset`s.

## Amendment 4 — CA review of the build, second pass (2026-12-17)

This amendment is a layout pass; writing notes stays with the onsite assessment's brief.

1. **The notepad's header** is `JOB`; it names no status, since the notepad serves every phase.
2. **A Builder's aside hides when the page wraps,** the Job page's notepad and the Workflow Builder's
   info panel alike; an expand action in the Helm shows it over the whole shell (UX design archetypes
   §5.3).
3. **`job-header-actions` is a `UiLayout`.** Before writing a custom grid or flex, check whether a
   `UiLayout` variant serves; review the code of this production for the same.
4. **The Workflows card numbers its rows as the design language's ordered list does**
   (`UiList variant='numbered'`), not with a sequence tile.
5. **The notepad's sections are divided as a form's are:** `PanelSections`, a hairline between each.

## Amendment 5 — AA review of the build (2026-12-18)

1. **Save does not sequence the schedules.** A work schedule saves with or without a booked visit;
   drop the "Schedule the onsite visit before the work" refusal (Amendment 2: the domain model
   describes, it does not sequence).
2. **The Work fieldset's third label is `Estimate`,** not `Duration estimate`.
3. **The console global stays `$swarmAg`;** this production does not rename it.
4. **The dashboard widget contract is unchanged.** Revert `cardDecoration` on `WidgetComponent`, its
   read in `Dashboard`, and the `demoWidget()` wrapper; the demo widgets sit in the standard card.
   Their title row (`DemoJobWidgetTitle`) stays.
5. **Tidy what this production wrote:** comment banners and PUBLIC trees aligned, no trailing
   whitespace, imports in their usual order, and no typos (`respresentation` in `job-api.ts`).

_End of Brief_
