# Workflow Template Builder — Brief

**Closed 2026-12-08: shipped in four stages (`e4faec2`, `2a9f321`, `79a4caf`, `bec70fb`), then
through the amendments to `87e8f46` and the closing commit, verified by the CA on screen.** Nothing
deferred is left open: starting a Workflow from an existing one is backlog B-60; launching an edit
of internal Questions is B-58; search and facet filters in the libraries are the Collection Search
brief's; the Job Builder and seeding are M-8's, and the Runner is M-9's. Dispatched 2026-12-07;
nine amendments follow Open. Drafted 2026-11-15 and revised
2026-12-07 from CA + AI Architect exploration sessions. The M-7 feature. Foundation mode: the
Builder is a feature in `front/app-admin/jobs/workflows/`, and it needs three domain additions and
two junction reads. Depends on the Workflow Domain brief
(`effort/completed/2026-11/2026-11-15-workflow-domain-brief.md`) and the Dashboard Feature brief
(`effort/completed/2026-11/2026-11-15-dashboard-feature-brief.md`). This brief is the spec. The CA
tunes the look on screen. Produced in four stages (Production scope).

## The model

**A Workflow is a stack of Tasks. A Task is a stack of Questions.**

- **The Builder arranges; the Managers author and acquire.** The Builder changes links only. Every
  record's content is edited in its own Manager, the one place that record is edited.
- **Edit always edits the thing.** Tasks and Questions are shared by reference; editing one changes
  it everywhere it is used.
- _[Superseded by the amendment "Clone belongs to jobs".]_ **Clone is how creative work happens.**
  Clone creates a new item. It lives in the Managers; Job Assessment and Job Plan specialize a
  Workflow the same way.
- **Delete follows the standard soft-delete rules.** A stack shows a deleted reference as deleted.

## Target design

### Domain and contracts

**Question notes.** A Question carries notes, as a Task and a Workflow do: its author's notes,
apart from `helpText`, which is for the crew.

```ts
export type BaseQuestion = Instantiable & {
  notes: CompositionMany<Note>
  type: QuestionType
  prompt: string
  helpText?: string
  required?: boolean
}
```

`questions` gains `notes JSONB NOT NULL DEFAULT '[]'` with its array check, as `tasks` has it.

**Task facets.** A Task carries facets, as a Workflow does:

```ts
export type Task = Instantiable & {
  notes: CompositionMany<Note>
  label: string
  description?: string
  facets: CompositionMany<string>
}
```

`tasks` gains `facets JSONB NOT NULL DEFAULT '[]'` with its array check, as `workflows` has it.

**The photo Question.** `photo` is a Question type. Its answer is one photo, held as a Note
attachment like every photo: `notes[0].attachments[0]`, of kind `photo`. A photo Answer has no
`value`.

```ts
export const QUESTION_TYPES = [
  'internal',
  'text',
  'number',
  'boolean',
  'photo',
  'single-select',
  'multi-select'
] as const

/** Photo capture question; its answer is the first Note's first attachment. */
export type PhotoQuestion = BaseQuestion & {
  type: 'photo'
}

export type Question = InternalQuestion | ScalarQuestion | PhotoQuestion | SelectQuestion
```

The `questions` type check admits `photo`. _[Superseded by the amendment "Verify at the seams".]_
Domain validation checks shape: a `photo` Answer has no `value`, and an attachment at
`notes[0].attachments[0]`, if present, is of kind `photo`. Content sufficiency belongs to the
editing surface: the Runner (M-9) holds a required photo Question until its photo is attached, as it
holds a `requiresNote` option until its Note exists.

**Junction counts.** A junction is one relation, read from either end. One maker builds one client
per junction table: the owner end reads and changes membership; the partner end reads.

```ts
export interface ApiJunctionContract {
  partners(owner: Id): Promise<readonly Id[]>
  partnersOf(owners: readonly Id[]): Promise<ReadonlyMap<Id, readonly Id[]>>
  replace(owner: Id, partners: readonly Id[]): Promise<void>
  /** Count the partners this owner holds. */
  partnerCount(owner: Id): Promise<number>
  /** Count the owners that hold this partner. */
  ownerCount(partner: Id): Promise<number>
}
```

Each count is one exact-count request that returns no rows, filtered on an indexed column. The
addition is backward compatible: every junction client gains both from the maker.

### Entry and exit

The Workflow Template Builder is the first Builder Work Page (`ux-design-archetypes.md` §5.3): it
authors templates; the Job Builder (M-8) specializes them for a job. The design across both is
`effort/discovery/2026-11-20-workflows-jobs-brief.md`.

- _[Superseded by the amendment "Build, then save".]_ **Workflows** is a command in the Admin
  Helm's Jobs menu. It navigates to the Builder's own authenticated route stack,
  `makeAuthenticatedShell` holding `Routes.page('/workflows', …)`, outside the dashboard shell.
- _[Superseded by the amendment "Build, then save".]_ The Builder opens on the Workflow of this
  user's last Builder session on this device, or on a new Workflow when there is none or it has
  been deleted. The last session is remembered locally, per device.

### The Admin Helm

The Admin Helm toolbar groups commands by what the administrator is doing, in the order of a job's
life. A group is a toolbar menu, as Field Binder's is.

_[Superseded by the amendment "Helm placement".]_

```
Jobs ▾           Workflows                       (M-8 adds Jobs, Assessment, Planning)
Customers ▾      Customers, Onboarding
Catalog ▾        Asset Types, Assets, Chemicals, Services, Tasks, Questions, Facets
Users
Library
Field Binder ▾   (unchanged)
Theme · Background Tasks
Administration ▾ About, Logout
```

- **Tasks** and **Questions** are workbench routes (`/tasks`, `/questions`) for their Managers, as
  the other catalog Managers are.
- **Background Tasks** is the `@tasks` command, relabelled so it is not read as the Task Manager.
- **Library** browses documents only. Its catalog launchers move to the Catalog menu.
- The toolbar is arranged for the administrator and need not follow the `app-admin/` folders;
  each Manager launches on its own.

### The frame

The Builder composes its own `ShellFrame`. The header spans the frame; the stack and the info panel
sit side by side beneath it.

- **Brand:** the Workflow's name and its version (`v4.2`), through the Brand's `title` and
  `subtitle`.
- **Helm:** New Workflow (`+`), Exit.
  - _[Superseded by the amendment "Build, then save".]_ **New Workflow** starts a Workflow at `1.0`
    and opens it.
  - **Exit** navigates to `/`.
- The header stays fixed; the stack scrolls; the footer follows the stack in flow.

### The stack

A vertical stack of cards, indented with guide lines, as the board draws it.

- The **Workflow card** is the root. It is always expanded. It shows the name, its Task and
  Question counts beside it, and the version.
- Each **Task card** shows its position, label, and Question count beside the label, with controls
  to move up, move down, and remove. It is expanded only while it or one of its Questions is
  selected; it has no expand control.
- Each **Question row** shows its type as a `UiBadge` in a named color and its prompt, with controls
  to move up, move down, and remove.
- **Add follows selection.** **+ Task** shows only while the Workflow card is selected; **+
  Question** shows only on the selected Task card. Each opens its library, the libraries' only
  entry.
- The **selected** Workflow or Task card is a `UiCard` with `decoration='gradient'` and
  `elevation='raised'`, drawn slightly zoomed. A connector to the parent sits outside the zoomed
  card.
- **Remove** takes the item out of this stack. It deletes nothing.
- A deleted reference shows a "Deleted" `UiBadge` in a named color: a record status, not a state
  variant. A deleted Task has no add or move controls.
- _[Superseded by the amendment "Stage 4 review", item 4.]_ The stack controls are custom, not
  `UiActionButton`.
- Elements this brief does not name, the Question type colors among them, map onto shipped
  controls and named colors; the CA tunes them on screen.

### The info panel

The info panel sits beside the stack, sticky, so it stays in view while the stack scrolls; it does
not move with the selected card. It is read-only: it shows the selected item and launches that
record's Manager to edit it.

**Read-only display.** A single value is a `PanelDetail`; a set is its editor with `readOnly`.

- _[Superseded by the amendment "Stage 4 review", item 2.]_ **The panel** is a `PanelForm` with
  `variant='tonal-light'` and no feedback. Its content is `UiFieldset` groups, as in the Manager's
  form.
- **`PanelDetail`** (`ux/shell/panel/`) shows a label above its value, as `UiField` shows a label
  above its control. _[Superseded by the amendment "Stage 4 review", item 1.]_
- **Notes** are `NotesEditor` with `readOnly`: a `UiCollectionCursor` in its read-only look, with
  navigation only, showing each Note in place with its text and attachments. An attachment opens
  as it does in the Attachments tab.
- **Facets** are `FacetsEditor` with `readOnly`: `Bucket / Facet` badges in their namespace's
  color, as labels.
- **Read-only props are a union.** In read-only mode an editor takes its data only, with no
  `onChange`, `drill`, or `attach`. `UiCollectionCursor` declares `readOnly` the same way, and
  offers no New or Delete. Existing callers are unchanged.

_[Superseded by the amendment "Stage 2 review", item 4: the editors draw their own fieldsets.]_

```tsx
<PanelForm variant='tonal-light' header={…}>
  <UiFieldset legend='Question'>
    <PanelDetail label='Type'><UiBadge variant='color' color='blue'>Single select</UiBadge></PanelDetail>
    <PanelDetail label='Help text'>{question.helpText}</PanelDetail>
  </UiFieldset>
  <UiFieldset legend='Notes'>
    <NotesEditor notes={() => question.notes} readOnly />
  </UiFieldset>
</PanelForm>
```

**Every item reads the same way,** top to bottom:

- **Header:** the item's kind and position (`TASK 2`, `QUESTION 2.1`), its title (name, label, or
  prompt), and **Edit**, which launches its Manager.
- **Shared notice:** for a Task or Question used in more than one place, "Shared: used in N
  Workflows" or "… N Tasks", and that editing changes it everywhere. N is `ownerCount`.
- **Fieldsets:** the item's details, then its sets.

| Item     | Details                                   | Sets           | Edit launches    |
| -------- | ----------------------------------------- | -------------- | ---------------- |
| Workflow | version, Tasks and Questions, description | facets, notes  | Workflow Manager |
| Task     | Questions, description                    | facets, notes  | Task Manager     |
| Question | type (its badge), required, help text     | options, notes | Question Manager |

Options are a list, each marked where it `requiresNote`.

### The Managers

The Workflow Manager lives with the Builder in `jobs/workflows/`; the Task Manager in `jobs/tasks/`
and the Question Manager in `jobs/questions/`. Each can be launched on its own, as Onboarding uses
the Customer Manager; the Builder hosts each locally in a `sheet`-sized frameless dialog with a
`label`.

- _[Superseded by the amendment "Clone belongs to jobs".]_ **Workflow Manager:** the Workflow's
  metadata (name, description, facets, notes), Clone, and choosing which Workflow the Builder opens.
  It never edits the stack.
- _[Superseded by the amendment "Clone belongs to jobs".]_ **Task Manager:** label, description,
  facets, notes, and Clone.
- _[Superseded by the amendment "Clone belongs to jobs".]_ **Question Manager:** prompt, type, help
  text, required, options, notes, and Clone. `photo` is one of the types.
- _[Superseded by the amendment "Choose and edit split".]_ **As the libraries,** the Task and
  Question Managers are opened with `pick` labelled **Add**, collapsed, with Add and Cancel in the
  header: Add puts the chosen item in the stack at the chosen place; New creates one and adds it.
- A stack holds an item at most once (each junction's key is the pair). The library says so rather
  than failing.

### Saving

- **Content:** each Manager saves its record with the existing Draft and field state, and asks
  before leaving a changed Draft.
- _[Superseded by the amendment "Build, then save".]_ **Structure:** add, move, and remove are
  single link changes and take effect at once. There is nothing to hold.

### Versions

- _[Superseded by the amendment "Clone belongs to jobs".]_ The domain stores `version` as a nonempty
  string; `major.minor` is the Builder's reading of it, a label for people. A new Workflow, and a
  clone, start at `1.0`.
- **Minor:** raised whenever anything in the open Workflow's tree is saved from the Builder: the
  Workflow, one of its Tasks or Questions through a Manager, or a stack.
- **Major:** the Builder does not raise it.
- Editing a shared Task raises only the open Workflow's version. Accepted: an Answer's
  `questionId` names the exact Question; the version does not need to.

### The Builder's API

_[Superseded by the amendment "Clone belongs to jobs".]_ The UI uses an API for building Workflows,
composed over `api` in `jobs/workflows/`. `api` gives it CRUD, junction access, and the junction
counts; the Builder's API gives it stacks, clone, and the version rule.

```ts
const workflow = await Workflows.stack(workflowId) // a stack of Tasks
const preflight = await Tasks.stack(taskId) // a stack of Questions

workflow.items()
workflow.add(task, at?)
workflow.move(task, to)
workflow.remove(task)
```

## Production scope

Paths are under `source/`. ACE scopes the whole effort once and produces it in four stages, in
order. Each stage is produced on the CA's Proceed; the CA runs its checks, reviews, and commits it
before the next.

### Stage 1 — Domain and contracts

| Files                                              | Work                                                          |
| -------------------------------------------------- | ------------------------------------------------------------- |
| `domain/` workflow abstraction, adapter, validator | Question notes; Task facets; the `photo` Question type        |
| `domain/schema/schema.sql`                         | `questions.notes`; `tasks.facets`; the `questions` type check |
| `core/std/api-contracts.ts`                        | `partnerCount`, `ownerCount`                                  |
| `core/cli/make-supabase-client.ts`                 | the two counts in the junction maker                          |
| `tests/cases/…`                                    | Question notes, Task facets, photo Answers, junction counts   |

The schema is changed in its canonical source, `domain/schema/schema.sql`; `edge-sync` copies it to
the edge functions. The CA runs genesis on stage.

### Stage 2 — Read-only controls

| Files                                         | Work                         |
| --------------------------------------------- | ---------------------------- |
| `ux/shell/panel/panel-detail.tsx`             | `PanelDetail`                |
| `ux/ui/components/ui-collection-cursor.tsx`   | `readOnly` and its look      |
| `front/app/shell/notes/notes-editor.tsx`      | `readOnly`                   |
| `front/app/shell/retrieval/facets-editor.tsx` | `readOnly`                   |
| `front/app-style-guide/*`                     | a read-only specimen of each |

### Stage 3 — Admin regroup and Helm

| Files                                  | Work                                                      |
| -------------------------------------- | --------------------------------------------------------- |
| `front/app-admin/`                     | regroup as architecture-front §2 draws it; imports follow |
| `front/app-admin/app.tsx`              | `/tasks` and `/questions` routes                          |
| `front/app-admin/dashboard-admin.json` | the Admin Helm groups                                     |
| `front/app-admin/documents/library/*`  | `LibraryDialog` without the catalog launchers             |

The Helm gains entries only for Managers that exist; stage 4 adds Workflows, Tasks, and Questions
with their Managers.

### Stage 4 — The Builder

| Files                                      | Work                                                 |
| ------------------------------------------ | ---------------------------------------------------- |
| `front/app-admin/jobs/workflows/*`         | the Builder, the Workflow Manager, the Builder's API |
| `front/app-admin/jobs/{tasks,questions}/*` | the Task and Question Managers                       |
| `front/app-admin/app.tsx`                  | the Builder route; `/tasks` and `/questions`         |
| `front/app-admin/dashboard-admin.json`     | Workflows in Jobs; Tasks and Questions in Catalog    |
| `tests/cases/…`                            | the Builder's API: stacks, versions                  |

Out of scope:

- the Runner and its photo capture, including the Builder's Runner command (M-9)
- the Job Builder (M-8)
- seeding (M-8)
- search and facet filters in the libraries (the Collection Search brief)

Escalate any change outside this scope.

## Acceptance

**Stage 1**

- A Question and a Task store and return notes; a Task stores and returns facets; a Workflow is
  unchanged.
- _[Superseded by the amendment "Verify at the seams".]_ A `photo` Question validates. A `photo`
  Answer has no `value`; an attachment at `notes[0].attachments[0]`, if present, is of kind `photo`.
- `partnerCount` and `ownerCount` return the counts from either end of `TaskQuestions` and
  `WorkflowTasks`, and fetch no rows.
- The CA runs genesis on stage.

**Stage 2**

- `PanelDetail`, read-only `NotesEditor` and `FacetsEditor`, and the cursor's `readOnly` show as
  specified in the style guide; their existing callers are unchanged.

**Stage 3**

- `app-admin/` is grouped as architecture-front §2 draws it; every route still opens.
- The Admin Helm shows the Customers, Catalog, and Administration groups and Background Tasks;
  each command opens what it names.
- Library browses documents and has no catalog launchers.

**Stage 4**

- Jobs holds Workflows; Catalog holds Tasks and Questions; each opens what it names.
- _[Superseded by the amendment "Build, then save".]_ Workflows opens the Builder on this device's
  last session, or on a new Workflow.
- New Workflow starts a Workflow at `1.0`.
- The Workflow card is expanded; a Task card is expanded only while it or one of its Questions is
  selected; the selected card is decorated, raised, and zoomed.
-
  - Task shows only while the Workflow is selected; + Question only on the selected Task.
- _[Superseded by the amendment "Build, then save".]_ Tasks and Questions are added from their
  libraries, moved, and removed; each change persists at once.
- _[Superseded by the amendment "Clone belongs to jobs".]_ The info panel shows the selected item
  read-only as specified, with the shared notice when `ownerCount` is above one, and Edit launches
  its Manager; the Manager edits, clones, and saves, and asks before leaving a changed Draft.
- The Workflow Manager edits metadata and chooses the open Workflow; it never edits the stack.
- Saving raises the minor.
- A deleted Task or Question shows as deleted.
- The Builder's `ShellFrame` shows its brand and toolbar; the header stays fixed and the footer
  follows the body. This accepts `ShellFrame` and the Builder's route stack from the Dashboard
  Feature brief.
- Exit navigates to `/`.

**Every stage:** the CA verifies on screen in Admin where the stage shows there. Run
`deno task check`, `deno task fmt:check`, the permitted unit suite, and STYLE_AUDIT.

## Open

1. **Lessons flowing back.** Whether a job's specialization can be promoted into the template, or
   the administrator re-authors it by hand (stories §2.9 item 4). _Settled by the CA, 2026-12-08:
   by hand. A Workflow is user-defined, so a lesson is an edit to it in the Builder, as stories §2.9
   item 4 describes; promotion is not a feature._
2. **New while choosing.** Whether the Task and Question pickers offer New, creating a record and
   adding it, or records are created only in their Managers, as facets are. _Moved to the backlog
   as B-59 by the CA, 2026-12-08: the pickers gain New. Built by the amendment "Build, then save",
   item 9._

## Amendment — 2026-12-07 — Clone belongs to jobs

After ACE's review asked how deep a template clone goes.

1. **Clone belongs to jobs (M-8).** A job starts from a template and specializes it: a Job
   Workflow's modified Workflow is a clone of its basis (`domain-model.md` §2.5). That is what
   clone means in this domain. A template copied in the Builder would carry no basis and share its
   children, so it would not be a clone.
2. **The Builder and its Managers have no Clone.** The Workflow, Task, and Question Managers create,
   edit, and delete. An author who wants a variant of a shared Task builds a new Task and swaps it
   into the stack.
3. **Versions.** A new Workflow starts at `1.0`; the minor rule is unchanged.
4. **The Builder's API** gives the UI stacks and the version rule. Its tests cover stacks and
   versions.
5. **Acceptance.** The Manager edits and saves, and asks before leaving a changed Draft.
6. **Records.** Shared items stay shared; a variant is a new record the author builds. A job's
   clone is a new record with its own id (M-8).
7. **Later, if needed:** starting a new template from an existing one is a feature to layer in
   when authors need it, with its own decision on depth. _Moved to the backlog as B-60 by the CA,
   2026-12-08._

## Amendment — 2026-12-07 — Version writes

_[Superseded by the amendment "Build, then save".]_

After ACE's scope named multi-request structure and version writes as a risk.

1. **No transaction.** Raising the minor follows the change that raises it: the link or record is
   written first, then the Workflow's version.
2. **A failed version write** shows its error in the Builder; the change stands. The version is a
   label for people (Versions), so a missed raise is corrected by the next save.

## Amendment — 2026-12-07 — Verify at the seams

After the CA's stage 1 review asked whether genesis could produce the photo rule.

1. **Domain validation is shape only.** A photo Answer validates as every Answer does; `isAnswer`
   has no photo case. Domain validators check shape, never meaning: an attribute's Domain
   (`facet-path`, `document-address`) is verified where the value enters, and `domain/` stays
   regenerable from genesis.
2. **The Runner's capture is the seam (M-9).** It creates `notes[0]` with a `photo` attachment and
   holds a required photo Question until that photo exists.
3. **Stage 1 acceptance:** a `photo` Question validates, and a photo Answer validates as any Answer.
4. **Stage 1 review, repaired before commit.** `isAnswer` loses its photo case.
   `ApiJunctionContract`'s header and doc comment state owner-side membership with counts from
   either end, and the interface declares the counts in the order the header lists them.

## Amendment — 2026-12-07 — Stage 2 review

Repaired before stage 2 is committed.

1. **Read-only Notes reuse the Attachments tab.** `AttachmentList` gains `readOnly`: its rows, with
   kind icon, name, and size, open as they do now, with no rename, removal, or add. `NotesDisplay`
   renders a Note's attachments through it and keeps no opening code of its own. Stage 2's scope
   gains `front/app/shell/notes/attachment-list.tsx`.
2. **`PanelDetail` does not format.** It renders what the caller passes; a boolean is not turned
   into text. Callers pass display text, such as "Yes".
3. **The read-only cursor looks like the existing cursor** (the style guide's `UiCollectionCursor`
   specimens). Read-only only removes New and Delete; the `data-ui-read-only` nav rule leaves
   `ui.css`. `NotesDisplay` sits in a framed `UiFieldset` with the legend "Notes", as the specimens
   do, and renders each Note as `PanelDetail`s: Created, Note (long text), and Attachments, through
   `AttachmentList` read-only (item 1).
4. **For stage 4:** `FacetsEditor` and read-only `NotesEditor` draw their own fieldsets; a caller
   does not wrap them in another.

## Amendment — 2026-12-07 — Helm placement

The CA's placement, before stage 3.

1. **Catalog** holds the record Managers, sorted by label: Asset Types, Assets, Chemicals, Facets,
   Questions, Services, Tasks, Users.
2. **Documents** holds the server's documents: Library, and Field Binder (the Field Binder
   Manager). The **Field Binder** menu keeps this device's copy: Open, Synchronize, and its status.
3. The Helm's top level is Jobs, Customers, Catalog, Documents, Field Binder, Theme, Background
   Tasks, and Administration (About, Logout).
4. **Left to right is most to least used.** Every top-level item opens a popup; a dialog opens only
   from a popup's item, never from the bar.

## Amendment — 2026-12-07 — Template attachments

After ACE stopped stage 4: the Managers edit Notes, and a Note's attachments need a placement.

1. **Placement follows architecture-core §10.4.** Workflow, Task, and Question Notes place their
   attachments in the `Library` namespace's fixed buckets `Workflows`, `Tasks`, and `Questions`.
2. **Stage 4's scope gains** `front/api/attachments.ts` and its tests.
3. **Library browsing is unchanged.** Its topics stay Chemicals, Assets, and Services.

## Amendment — 2026-12-07 — Stage 4 review

The CA's look-and-feel pass on stage 4, made by the CA and AI Architect while ACE is unavailable.

1. **A read-only view shows what the record has.** An absent value, short or long, and an empty
   set are omitted, label and section included; there is no "None". `PanelDetail` loses
   `longText`. Read-only Facets size to their badges; read-only Notes are unframed, as in editing.
2. **The info panel** is a `PanelForm` in the standard raised card, as the stack's cards are, not
   the tonal surface; its sections are `PanelSections`, beside the stack: the
   stack 38–48rem, the panel 22–26rem, the pair centered; one column below 62rem.
3. **The Builder's header.** The Brand reads "Workflow Builder"; the Workflow's name and version
   live on its card. The toolbar is the Helm: New Workflow as a `HelmAction`, a labelled action
   new to the Helm, then Background Tasks and Exit. Every top-level Helm item carries its label as
   a hover tip.
4. **The stack follows the reference.** Every stack control is a dense `UiActionButton`: icon-only
   move up, move down, and remove (trash); labelled _[the labels superseded by the amendment "Choose
   and edit split": Add Task, Add Question]_ **New Task** on the Workflow card and **New Question**
   on the open Task card (its Task or one of its Questions selected); New Task always shows. The
   Workflow card shows a tile, the kicker, the name, the description, facets as `FacetBadges`
   (exported from `facets-editor.tsx`), the counts, and the version; the Task card a two-digit
   position badge and the label with its question count; each Question row its position, type badge,
   prompt, and a required mark. Tree guides in the accent color end on the last item. Clicking
   anywhere on a Question row selects it. Selected cards are not zoomed.
5. **Loading and failure** use the standard `UiSpinner` and, after a failed load, a dense Retry.
6. **Shared controls gained:** `HelmAction` (a labelled toolbar action), a `title` on popover
   triggers, `UiAlert`'s `icon` (the shared notice uses it), and the collection cursor's end glyphs
   aligned with the content edge.

## Amendment — 2026-12-08 — Choose and edit split

The CA's review of the Managers as the Builder's libraries: one Manager both chose and edited, so
choosing a record meant opening its editor, and Save meant two things.

1. **Choosing and editing are two dialogs,** as facets are chosen in a record and edited in the
   Facet Manager. **Add Task** and **Add Question** (once New Task and New Question) open a picker;
   Edit opens the Manager. The Builder no longer passes `pick`; the Manager keeps it. Add, choosing
   an existing record, takes `card-stack-plus`; New, creating one, keeps `plus`. Add Facet and the
   Field Binder's library picks follow.
2. **The picker** is the Field Binder's Library pick: a `sheet`-sized frameless `UiDialog` holding a
   `DrillNavigator` whose one level lists the library. It edits the stack's members as `FacetPicker`
   edits a record's facets: it opens with the members checked, choosing a row toggles its check, and
   **Save** beside Close removes the unchecked and adds the newly checked at the end of the stack,
   in the order checked, in one change, then closes the dialog. Save is enabled only when the checks
   have changed; Close with changed checks asks before discarding them, as a drill's Back does. Its
   header names whose members it edits (Workflow, Task) and what (Tasks, Questions). A Task row
   shows its label with its description on a second line, as the Task Manager's list does; a
   Question row its prompt after its type as a colored pill, as the stack and the Question Manager's
   list do; each sorted by name. _[Superseded by the amendment "Build, then save", item 9.]_ The
   picker has no New (Open item 2); a new record is created in its Manager, then added. Each level lives with its topic's data helpers in `task-data.ts` and
   `question-data.ts`.
3. _[Superseded by the amendment "Build, then save".]_ **Edit opens the Manager** without `pick`:
   Save only saves.
4. **Internal Questions are not authored.** The picker never lists one, and `changeQuestions` refuses
   one before writing. The Question Manager takes `questions?: 'authored' | 'internal'`, defaulting
   to `'authored'`: authored lists every Question but internal ones and offers every type but
   `internal`; internal lists only internal Questions, fixes the type, and hides the Type field.
   Nothing launches `'internal'` yet (backlog B-58).

## Amendment — 2026-12-08 — Build, then save

The CA's review of New Workflow: each click created a Workflow, and each stack change was written
as it was made. The CA's model is that an author builds a Workflow, then saves it, and enters through
the library of Workflows. Supersedes Entry and exit, Saving's Structure, the Builder's API sketch,
Version writes, and New Workflow under the Helm.

1. **Structure is held until Save.** Add, move, and remove show in the Builder at once; nothing is
   written until the Workflow is saved. **Save** in the Helm writes the changed stacks, then raises
   the minor once. A Task's Questions are its own stack, so saving them changes the Task everywhere
   it is used, as the shared notice says.
2. **The Builder's API is the Workflow being built,** and it is the Builder's state: the Builder
   renders its tree and enables Save from its dirty check. The UI keeps only the selection and the
   open dialog.

   ```ts
   const workflow = await Workflows.open(workflowId) // reads the tree; nothing more is written
   workflow.tasks.add(task, at?)                     // memory only, validated as before
   workflow.tasks.move(task, to)
   workflow.tasks.remove(task)
   workflow.questions(taskId).add(question, at?)
   workflow.tree()                                   // what the Builder renders
   workflow.dirty()                                  // the tree against the one last saved
   await workflow.save()                             // the changed stacks, then one minor
   ```

3. **Content keeps its Manager's Save.** A Manager save writes its record and raises the minor, as
   before, and the Workflow being built takes the saved record without losing unsaved structure.
4. **Leaving asks first.** Open, New, and Exit with unsaved structure ask before
   discarding it.
5. **New writes nothing until Save.** It opens the Workflow Manager on a new record; its
   Save creates the Workflow at `1.0`, and the Builder opens it.
6. **The Workflow Lister comes first.** **Workflows** in the Admin Helm opens the Workflow Lister,
   `Routes.sheet('/workflows', …)` in the dashboard shell, as the Field Binder opens. Activating a
   Workflow opens the Builder on it; **New** in its heading opens the Workflow Manager on a new
   record, then the Builder on the saved one; **Delete** on a row soft-deletes it without opening
   it. The Builder is `Routes.page('/workflows/$workflowId', …)`: the route names the Workflow, read
   through `useShellParam` beside `useShellNavigate`, and nothing is remembered between sessions. A
   deleted Workflow is not built. In the Builder's Helm, **Open** (`enter`) returns to the Lister
   and **New** opens the Workflow Manager on a new record. A Helm label names no noun, since the
   Builder holds one Workflow; a Manager's New names none, since its title does. A Job list opens a
   Job page the same way (M-8).
7. **Edit edits the selected record alone.** `Manager` takes `edit?: T | 'new'`: given a record, it
   opens that record's Detail with no Collection, no New, and no return to the Index; given
   `'new'`, a new record's. Save writes, then closes; Close keeps its dirty check. The Builder no
   longer opens a full Manager, and the Workflow Manager no longer takes `pick`.
8. **The pickers search.** A labelled `magnifying-glass` toggle, Search, discloses a search row under the
   header: Tasks match their label or description, Questions their prompt, and the placeholder says
   which. Hiding the row clears the search; checks survive filtering.
9. **The pickers create** (B-59). **New**, between Search and Save, shows the
   Manager on a new record in the picker's place (`edit='new'`; a Question is authored). Its Save
   creates the record and returns to the picker with it checked; the picker's Save adds it to the
   stack. An empty library offers New in its message (`No Tasks yet. Press (+) New to create the
   first Task.`) through `DrillLevel.emptyAction`; a search that matches nothing says so and offers
   nothing.

## Records

- **The Builder arranges; the Managers author and acquire.** Each record keeps one editor, and an
  edit made in its Manager reads as what it is: a change to a shared record.
- _[Superseded by the amendment "Clone belongs to jobs".]_ **Edit edits the thing; Clone is the
  creative move.** Shared items stay shared; a variant is always a new thing.
- _[Superseded by the amendment "Choose and edit split".]_ **Managers, not Listers, for the
  libraries.** The library selects or creates; a Manager opened with a return value does both.
- **The last session is the user's, on this device.** Shared data cannot say what one user was
  working on.
- _[Superseded by the amendment "Clone belongs to jobs".]_ **A clone is a new record with its own
  id.** Identity is the version: an Answer's `questionId` names the exact Question the crew saw, so
  a change of meaning made by cloning keeps history coherent and variants comparable.
- **The version is a label.** The minor follows every change a crew would see; M-9 records the
  version a job ran.
- **The Builder's API is the feature's.** It lives with the feature and uses `api`; `api` keeps the
  CRUD and junction clients.
- **Tasks carry facets; Questions are found by prompt.** Tasks are many and overlap across
  Workflows; facets find them. A Question is found by what it asks.
- **A photo is always a Note attachment.** The photo Question makes one the answer; the storage is
  the same for every type.
- **Read-only shows the record as the form does.** Same fieldsets, a label above each value; a set
  is its own editor, read-only.
- **Leaf folders are topics; the Helm is arranged for the UI.** A leaf owns one domain topic's
  Managers; the groups above organize the leaves, and the Helm is free to differ.
- **Choosing is not editing.** A picker adds library records and never edits one; a record is
  edited in its Manager, as a facet is chosen in a record and edited in the Facet Manager.
- **One junction, one client.** The owner end changes membership because order and sets belong to
  the owner; either end reads.

## Design history

- The Builder first took over the dashboard frame. The frame was extracted as `ShellFrame` instead,
  and the Builder composes its own on its own route stack (Dashboard Feature brief).
- The CA's prototype `workflow_builder_workbench.html` was the first spec; the mockup canvas
  replaced it.
- Index-Detail recursion was proposed for the stack and rejected; the stack uses selective
  disclosure.
- A Runner command in the Builder was planned and moved to M-9 with the Runner itself, a full page.
- The Builder's API was first placed in `front/api`. It belongs to the feature.
- `version` was weighed as an author's label and as a plain counter before `major.minor`.
- Lineage fields on a clone were considered and cut; a job's clone already carries its basis.
- The info panel first edited the selected item. It became read-only; the Managers edit.
- The Helm first carried Open, Clone, and Save. Open and Clone moved to the Managers; Save went
  with the info panel's editing.
- Task cards first expanded by a chevron. Selection drives expansion instead.
- The libraries were weighed as Listers. A Lister selects only; the library also creates.
- The info panel first floated beside the stack, then was attached at the right edge. It sits
  beside the stack, sticky, where the eye already is.
- Structure was first written on each change, with a minor per change. The CA's model is build,
  then save: one Save, one minor.
- Release was planned to raise the major version. Released and answered can be derived from job
  data if needed, so Release is not built.

_End of Brief_
