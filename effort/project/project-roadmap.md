<img src="../../swarmag-ops-logo.png" title="" alt="swarmAg Operations System" data-align="center">

# swarmAg Operations System — Roadmap

The intended execution sequence for decided work — see `EFFORT.md` §3 for what this document
is and how it relates to the backlog and parking lot.

Each milestone carries an ID (`M-n`), never reused; references written as
`roadmap §n` mean `M-n`. A closed milestone is locked, and its ID is permanent. A milestone not yet
closed is a position: new milestones are created as the project needs them and numbered into
place, and later ones renumbered, with live references updated in the same change.

**Format per entry:** what it comprises, why it sits where it does, and what backlog items
block or ride with it. An entry marked **(open)** has no settled position yet — stated as open
rather than guessed at.

A milestone lists its **Enablers** ahead of its **Features**; work landing in the same window
without enabling it is listed as **Rides along**.

## M-0 · Platform Foundation — Closed 2026-06-28

Everything built before application features, from the first commit (2025-12-09) to the first
feature design, `effort/completed/2026-06/2026-06-28-user-contact-customer-design.md`:

- **Physical architecture** — static PWA bundles on Netlify's CDN, bound to their Supabase backend
  at package time; Postgres under row-level security, called directly by the applications;
  Supabase Auth for passwordless sign-in; edge functions for privileged orchestration only; and
  IndexedDB on the field device, designed to carry a job's working set offline and return only an
  append-only log, so field work never needs a two-way sync (built in §9).
- **Governance** — `CONSTITUTION.md`, `AGENTS.md`, `CONVENTIONS.md` (grown from an 82-line style
  guide), and the Three-Role Model with its operating modes and production gate.
- **Domain** — the domain model and data dictionary; abstractions, protocols, validators, and
  adapters for every topic; the canonical schema generated from the domain; genesis prompts that
  regenerate it.
- **Core** — `@core/std` primitives and relations, `makeAdapter`, the API contracts, client makers
  for Supabase, IndexedDB, HTTP, and RPC, and runtime `Config` with injected providers.
- **Back end** — Supabase edge functions behind committed entrypoint shims, passwordless OTP
  authentication, and administrator-only User orchestration.
- **UX toolkit** — the design language (layered tokens and themes, typography, rhythm), the Ui
  control catalog over Kobalte, the icon catalog, and the shell: bootstrap, routing, and the
  dashboard with its widget contract.
- **DevOps** — architecture guards, packaging, the stage environment, and deployment of the three
  app bundles.

## M-1 · Users & Customers Reference Implementations — Closed 2026-10-11

- **User Manager** (`project-user-stories.md` §6) → generalized `AbstractionManager`.
- **Onboarding Wizard** (§1.1's "Prospect genesis") → generalized `Wizard`.
- **Customer Manager** (§3) → both workbenches over one shared `panel/` step contract.

Users and Customers stand as this project's **reference implementations** for Abstractions meant to be copied for the remaining ~80% of the app, not iterated on again in their own right. Onboarding wizard is the reference implementation for complex ux workflows.

Closed with its productions shipped and reviewed. Its remaining items moved to the milestones that
build them (`EFFORT.md` §7):

1. ~~Notes Editor completed & integrated into User Manager~~ — delivered 2026-10-08 (§4).
2. ~~Notes Editor integrated with Customer Manager feature completion~~ — delivered 2026-10-08
   (§4), including account notes and a Billing step.
3. Additional-contact assignment (`project-user-stories.md` §1.1) is portal users; moved to §9
   Customer Portal.
4. Onboarding's Initial Job Assessment stage needs Services, Workflows, and seeding (§7); moved to
   §8 Job Definition.

## M-2 · Shell/App Split — Closed 2026-09-21

`ux/shell/` split into `ux/shell/` and `front/app/`; CA then promoted `ux/` itself to a
top-level `source/ux/` namespace with its own `@ux/` import alias, sibling to `front/` rather
than nested under it — the literal conclusion of treating `ux/` as a third-party library.
`effort/completed/2026-09/2026-09-15-shell-app-split-brief.md`.

## M-3 · Customer Manager — Closed 2026-10-19

Post-genesis Customer editing through `AbstractionManager`, reusing Onboarding's Customer steps.
Both workbenches now host a sequence of one or more steps over one shared `panel/` step contract.
Shipped 2026-09-30: `effort/completed/2026-09/2026-09-22-customer-manager-brief.md`.

Additional-contact assignment (`project-user-stories.md` §1.1) is not built; it is slotted in §9
Customer Portal.

**The account manager field,** a User, set during Onboarding to the session user and changeable
in Customer Manager through a shared User picker — shipped 2026-10-19 (`2172f90`) and verified by
the CA: `effort/completed/2026-10/2026-10-08-account-manager-brief.md`.

1. **Soft-deleted references** — completed 2026-10-18:
   `effort/completed/2026-10/2026-10-13-soft-deleted-references-brief.md`. A deleted account manager is
   still shown, so references had to resolve soft-deleted targets.
2. **Account manager production** — completed 2026-10-19, including the session user
   (`SessionUserContract` and `UserProvider`, the brief's decision 11 and Addendum 5).

**Continues on its own:** stage test authorization
(`effort/completed/2026-10/2026-10-13-stage-test-authorization-brief.md`), so `users-api-test.ts` and
`session-coordinator-test.ts` can run.

## M-4 · Notes Editor — Closed 2026-10-18

Stock, parameterized Index-Detail archetype `NotesEditor`, lands in `front/app/shell/`. It is
an application feature, not toolkit, so it belongs in `front/app/`, not `ux/`. It is built for
inclusion in a workbench archetype, which rules out other surfaces such as a simple popup
dialog.

Two capabilities, each landing with the milestone that first needs it:

- **Attachments** — with §5 Mechanical Productions, for operator and maintenance documents on
  assets.
- **Device media recording** — with onsite Job Assessment (§8). Assessment, planning, and
  running all need it.

**Tags:** decided 2026-10-06. There is no tag capability: `Note.tags` is removed, and Service and
Workflow classification moves to curated facets. The Notes Editor shows no tags.

**Sequence:**

1. **Tags → facets** — completed 2026-10-08: `effort/completed/2026-10/2026-10-06-tags-classification-brief.md`.
2. **Notes Editor brief** — completed 2026-10-08: `effort/completed/2026-10/2026-10-08-notes-editor-brief.md`.
3. **Notes Editor production** — shipped 2026-10-08 (`7e56e39`), with the brief.
4. ~~**Milestone verification**~~ — verified by the CA in User Manager and Customer Manager.

Rode with it, delivered 2026-10-08: User Manager consumes it, so User Management is closed; the
Sites step's local `NoteEditor` and User Manager's flattening text area are replaced; Customer
account notes are editable (the backlog entry "Customer Manager cannot edit account-level notes",
now removed).

## M-5 · Mechanical Productions — Closed 2026-10-30

Standard production from the Users/Customers reference implementations — no design conversation
needed, pick up whenever convenient once §2 lands. Named "Asset Manager"/"Chemical Manager" here
deliberately, not "Maintenance": that's `project-user-stories.md` §3/§4's own theme name, but it
describes a larger destination (schedules, inventories, parts — parking lot: P-8) than the stock
CRUD shipping first. A `project-user-stories.md` iteration rides with this milestone, once §1 is
closed, to scope both themes properly before that fuller work is picked up.

**Enablers** — make the reference implementations copy-ready before this milestone replicates
them; each fix lands once instead of chasing every copy:

- **Workbench draft services** — closed 2026-10-21,
  `effort/completed/2026-10/2026-10-19-workbench-draft-services-brief.md`: one shared dirty check, draft
  services that load no JSX, and each host owning its aggregate draft check.
- **Fresh editor feedback** — closed 2026-10-21,
  `effort/completed/2026-10/2026-10-19-fresh-editor-feedback-brief.md`: a list action clears the stale
  banner in `AbstractionManager`, which every new manager uses.
- **Stage test authorization** — closed 2026-10-23,
  `effort/completed/2026-10/2026-10-13-stage-test-authorization-brief.md`: new managers arrive with
  integration tests that run against stage.
- **Host-owned list errors** — added and closed 2026-10-21, `665034a`: `AbstractionManager`
  presents the collection's load failure from `listError`; copied managers supply it, not the
  banner.
- **Junction client** — closed 2026-10-28, `7d45a4b`,
  `effort/completed/2026-10/2026-10-28-junction-client-brief.md`:
  `makeJunctionSupabaseClient` in `core/cli`, so a manager edits a many-to-many from its owning
  side; the Service Manager is its first consumer.

**Rides along:**

- **Dictionary guard** — closed 2026-10-28, `44b9e40`,
  `effort/completed/2026-10/2026-10-27-dictionary-guard-brief.md`: `isDictionary` in `core/std`, taught to
  the domain genesis and retrofitted into the domain guards; HelmWidget and dashboard state read
  through `@core/std`; CONVENTIONS 1.3.
- **Nominal types** — closed 2026-10-27, `cefda19`,
  `effort/completed/2026-10/2026-10-27-nominal-types-brief.md`: the `NominalType` idiom in `core/std`, the
  `toId` and `toWhen` checkers, and Preferences binding an explicit row `Id`; CONVENTIONS 1.2.
  Making `Id` nominal is held in P-12; document storage does not depend on it.
- **File header conformance** — closed 2026-10-20,
  `effort/completed/2026-10/2026-10-09-file-header-conformance-brief.md`: copied files carry their headers.
- **CONVENTIONS reconciliation** — closed 2026-10-20,
  `effort/completed/2026-10/2026-10-03-core-reconciliation-brief.md`: CONVENTIONS becomes the programming
  guide, and `architecture-core.md` is cut to the system.
- **Containers in CONVENTIONS** — closed 2026-10-20,
  `effort/completed/2026-10/2026-10-09-containers-conventions-brief.md`: types, interfaces, classes, and
  module singletons as containers.
- **Architecture documents cut to the system** — closed 2026-10-20,
  `effort/completed/2026-10/2026-10-20-architecture-system-cut-brief.md`: `architecture-back`, `-devops`,
  and `-front` keep the system; portable material moves to CONVENTIONS.
- **UX toolkit decomposition** — closed 2026-10-20,
  `effort/completed/2026-10/2026-10-20-ux-toolkit-decomposition-brief.md` (B-3):
  `architecture-front.md`'s toolkit material moves by rank to the archetypes, the components guide,
  CONVENTIONS, and the `ux/` headers.
- **EFFORT milestones** — closed 2026-10-20,
  `effort/completed/2026-10/2026-10-19-effort-milestones-brief.md`: codifies milestones, reconciliation,
  deferrals, and enablers in `EFFORT.md`. It makes nothing here copy-ready; it lands in the same
  window so the method is written down as practiced.

File header conformance, the CONVENTIONS reconciliation, and Containers in CONVENTIONS ride along
for the same reason: mechanical productions are built on conformant conventions, and together
these settle CONVENTIONS and bring the code into conformance in the same window.

**Features:**

- **Asset Type Manager** — shipped 2026-10-27 (`f709525`); same brief.
- **Asset Manager** (`project-user-stories.md` §3.1–3.2) — shipped 2026-10-27 (`f709525`);
  `effort/completed/2026-10/2026-10-21-asset-chemical-managers-brief.md`.
- **Chemical Manager** (`project-user-stories.md` §4) — shipped 2026-10-27 (`f709525`); same brief.
  The labels editor moved to M-6, with document storage.
- **Service Manager** — shipped 2026-10-29 (`a527ef0`),
  `effort/completed/2026-10/2026-10-28-service-manager-brief.md`: missed from the mechanical productions;
  the first many-to-many (required asset types).
- **Document storage** — moved to M-6 2026-10-30. M-4 assigned it here, but it proved a design
  effort, not a mechanical production (`EFFORT.md` §7).

Closed 2026-10-30 with its managers shipped and verified: Asset Type, Asset, and Chemical
(`f709525`) and Service (`a527ef0`) are routed in Admin, with their topic tests. Its remaining
items moved: the Chemical labels editor and document storage to M-6. The `project-user-stories.md`
iteration for the fuller Asset and Chemical themes was not done; it waits with that work, parked as
P-8.

## M-6 · Document Storage — Closed 2026-11-13

Created 2026-10-30, when document storage proved a design effort of its own. Admin
attaches and shares documents; field capture and its upload are the Ops application's (M-9).

**Enablers:**

- **The kernel and IndexedDB provider** — closed 2026-10-30, `4381df5`,
  `effort/completed/2026-10/2026-10-23-document-storage-brief.md`: the contract and `DocumentAddresses` in
  `core/std`, the kernel and `makeDocumentStoreIndexedDbClient` in `core/cli`, and key paths and
  indexes in the IndexedDB wrapper.
- **The document store platform** — closed 2026-11-08, `1249a05`,
  `effort/completed/2026-11/2026-11-08-document-store-platform-brief.md`: `DocumentStore` constructed
  over a provider class per binding; optional supplied ids on namespace and bucket `create`,
  idempotent on an existing id; each IndexedDB document store a database of its own, named by
  a config key; and the URL validators in `core/std`.
- **Manager** — closed 2026-11-10, `795707a`, `effort/completed/2026-11/2026-11-10-manager-brief.md`:
  `Manager`, the Collection-Detail
  manager over any identified items, with collection actions; `AbstractionManager` narrowed to it
  for domain records. The Field Binder's workbench is its first non-record consumer.
- **Lister** — closed 2026-11-10, `b980b19`, `effort/completed/2026-11/2026-11-10-lister-brief.md`:
  `Lister`, a standalone list whose Items
  the consumer activates, over `CollectionContract`, which `ManagerContract` extends. The Field
  Binder's viewer is its first consumer.
- **Durable upload lifecycle and root binding** — closed 2026-11-11, `07a6ce5` and the closing
  commit, `effort/completed/2026-11/2026-11-11-upload-brief.md`: `Uploads` in `core/cli`, composed per
  inbox/server pair, and `SupabaseDocumentProvider` bound to a configured native root from one
  storage target contract. This is distinct from the closed Upload feature below.
- **Stage on its storage roots** — closed 2026-11-12: the attachment and Field Binder roots are
  provisioned, the materialized policies applied, and the legacy namespace buckets disposed of.
  The CA ran it and accepted attaching in Admin.
- **Background Tasks** — closed 2026-11-13, `548d0e1`,
  `effort/completed/2026-11/2026-11-10-background-tasks-brief.md`: application-bound Helm commands and task
  reporting; uses attachment delivery first and supplies the Binder's command fitting.

**Features**, in order; each builds and tests on IndexedDB until the Supabase provider makes the
store shared:

1. **Attachments** — closed 2026-11-10, `ea870d0`,
   `effort/completed/2026-11/2026-11-09-attachments-brief.md`: staging and placement,
   `Attachments` in `front/api` with its catalog, the inbox, the editors (attachments on notes,
   and the URL app control with the Chemical labels editor and the SDS field), and Admin capture,
   against a second IndexedDB store, `DocumentServer`.
2. **Upload** — closed 2026-11-10, `3a07a9c`,
   `effort/completed/2026-10/2026-10-30-document-upload-brief.md`: `Attachments.drain()` and Admin's
   `DocumentDrain` loop, one tab at a time, draining `DocumentInbox` into `DocumentServer`.
3. **The Supabase provider** — closed 2026-11-10, `81ce07c`,
   `effort/completed/2026-10/2026-10-30-document-store-supabase-brief.md`: `SupabaseDocumentProvider`
   over Storage's API with names in its metadata, swapped into `api` for `DocumentServer`; storage
   provisioning, reset, and usage tasks; the staff roles' storage policies; SDK 2.119.0.
4. **The Field Binder** — closed 2026-11-13, `7227120` through `a70a928`,
   `effort/completed/2026-11/2026-11-04-field-binder-brief.md`: Admin manages an
   independent remote source through its own upload pair; the reader opens a completely prepared
   local mirror. Files enter by upload. Depends on root binding and Helm menus above; Ops route
   and preparation-trigger integration is M-9's.
5. **Upload Tasks** — closed 2026-11-13, `914d0c5`,
   `effort/completed/2026-11/2026-11-12-upload-tasks-brief.md`: both uploads run
   as background tasks; a chosen document is a row at once, staging and delivery report progress,
   and a Binder entry is delivered when its document is on the server. Its two `core/cli`
   changes, both approved, are a supplied id on `Uploads.stage` and `Uploads.stagedAddress`. Supersedes the Field Binder's entry
   shape, Manager Add and Edit, and Save sequence, and the attachment-only `DocumentDrain`.

**Rides along:**

- **Attachment look** — closed 2026-11-10, `ed03399`,
  `effort/completed/2026-11/2026-11-10-attachment-look-brief.md`: one row look for the notes and
  attachments tables through `LabelCell`, `CollectionPanel.renderLabel`, `UiText.size`, and the
  Attachments tab's fieldset and Add Attachment action.
- **Helm menus** — closed 2026-11-13, `d6186c9`,
  `effort/completed/2026-11/2026-11-13-helm-menus-brief.md`: the Helm becomes a toolbar of commands and
  menus, each menu a titled popover; Tasks is a menu of reports; overflow and `labelMode` go.
  Carries the Field Binder menu's Manage, Open, and Synchronize.

Closed 2026-11-13 with its enablers and features shipped and verified. The CA accepted attaching,
upload delivery, the Helm, and the Field Binder's Manager and reader on screen in Admin. The
verification pass ran on `c9b0916`: `deno task check` and `deno task fmt:check` passed, and the unit
suite, excluding `users-api-test.ts` and `session-coordinator-test.ts`, passed 224 tests (14 steps)
with none failed and 3 ignored. Its remaining items are settled in the closed briefs and moved:
the Field Binder's Ops side and field capture to M-9, the portal's to M-10; the sweep of
unreferenced documents stays backlog B-42, the document store CLI B-44, and loading text B-48.

## M-7 · Workflow, Task, Question & Service — Closed 2026-12-09

`project-user-stories.md` §3. `Service` shipped with its manager
(`effort/completed/2026-10/2026-10-28-service-manager-brief.md`). Needs the Workflow Template
Builder, the first Builder Work Page (`ux-design-archetypes.md` §5.3), and the most
depended-upon: Job Definition's workflow seeding can't be built until this exists. The design
across templates and jobs is `effort/discovery/2026-11-20-workflows-jobs-brief.md`.

**Enablers:**

- **Workflow Domain** — closed 2026-11-16, `40bc505` to `9cb1ec9`,
  `effort/completed/2026-11/2026-11-15-workflow-domain-brief.md`: Answer carries the Question's
  type at capture; Note text is optional; `Workflow.version` is a string; `api.Workflows`,
  `api.Tasks`, and `api.Questions`; the ordered junction family with `api.WorkflowTasks` and
  `api.TaskQuestions`.
- **Dashboard Feature** — closed 2026-11-18, `581391a`,
  `effort/completed/2026-11/2026-11-15-dashboard-feature-brief.md`: `ShellFrame` composed by the
  dashboard and the Builder; `makeAuthenticatedShell`; a Manager given `pick` returns the persisted
  Item. `ShellFrame` is accepted through the Workflow Builder.
- **UiMultiSelect max** — closed 2026-12-04, `ddbb761`,
  `effort/completed/2026-12/2026-12-03-multi-select-max-brief.md`: `max` bounds the selection,
  `max={1}` is Kobalte single selection, and a larger `max` disables the unchosen options at the
  limit; the Facet Manager's single-selection lists.
- **Collection Search** — closed 2026-12-09, `21876ba` to `09d9a0b`,
  `effort/completed/2026-12/2026-12-06-collection-search-brief.md`: narrowing is query input; every
  Manager of a labelled abstraction and the Workflow Lister search through `CollectionContract`'s
  `search`, filled by `createCollectionSearch` from a declared query of the term, catalog facets,
  and enum facets; the Builder's pickers read the same queries; an empty Collection offers New.

**Features:**

- **Facets Editor & Facet Manager** — closed 2026-12-05, `c5eaf8d`,
  `effort/completed/2026-12/2026-12-03-facets-editor-manager-brief.md`: the FacetsEditor, badges in
  a list frame with Add Facet opening a drill picker over the facet navigator's levels; the Facet
  Manager on the Library toolbar, editing namespaces, buckets, and facets; `PanelEmpty` and
  `PanelEmptyFrame`; `UiLayout`'s wrap point; a disabled `UiMultiSelect`; per-theme table row tone
  and hover. Its interim naming hint is B-56.
- **Workflow Template Builder** — closed 2026-12-08, `e4faec2` to `87e8f46`,
  `effort/completed/2026-11/2026-11-15-workflow-builder-brief.md`: the Workflow Lister at
  `/workflows` opens the Builder at `/workflows/$workflowId`, a stack of Workflow, Task, and
  Question cards beside a sticky read-only info panel; structure is built in memory and one Save
  writes it with one minor; the Task and Question pickers search and create; `Manager` takes
  `edit?: T | 'new'`; Questions carry notes, Tasks carry facets, and photo is a Question type;
  junction counts from either end; read-only controls; `app-admin/` grouped by topic under the
  Admin Helm; `PanelEmpty` offers its list's action. Depends on the Facets Editor & Facet Manager.
- **Template Copy and Workflow Start** — closed 2026-12-09, `09d9a0b`,
  `effort/completed/2026-12/2026-12-09-template-copy-brief.md`: `ManagerContract.copy` and Copy in
  the Task and Question Managers, a copied Task keeping its Questions; Workflows opens the Builder's
  page on the last Workflow on this device, or a new one.

**Rides along:**

- **Facets** — closed 2026-12-04, `215153b`,
  `effort/completed/2026-10/2026-10-06-facets-workflow-seeding-brief.md`: the facet catalog as one
  record of verbose Registry paths, seeded at genesis; `Facets` and its levels over an indexed
  snapshot, with a baseline check on every save; `FacetsState` and `AssetTypesState` as session
  services; `facets` on AssetType and Chemical; `DocumentIdentities`. Editing facets on Workflow
  is the Facets Editor & Facet Manager's; seeding is M-8's.
- **Registry Refactor** — closed 2026-11-28, `1bb7b9d`,
  `effort/completed/2026-11/2026-11-24-registry-refactor-brief.md`: the Registry grammar (name, id,
  and verbose forms; declarations; exclusive lineage) and `RegistryCatalogContract` in `core/std`;
  the document store rebuilt on them with `toDocumentId`, and `DocumentAddresses` removed. The
  facet catalog builds on it.

Seeding filters the Workflow library by the selected Services' facets, and the rep chooses from the
result. Design input: `effort/completed/2026-10/2026-10-06-facets-workflow-seeding-brief.md`.

Assessment and planning build a job in the Job Builder (M-8); the job's own Workflows are copies of
templates, specialized in the Workflow Builder.

## M-8 · Job Definition

Admin-side (`project-user-stories.md` §2.1–2.4): initial and onsite assessment, planning, and
the plan ready for the crew. Design: `effort/discovery/2026-12-10-job-assessment-brief.md` and
`effort/discovery/2026-11-20-workflows-jobs-brief.md`. Depends on M-7 for Service and Workflow
seeding.

**Enablers:**

- **Job Domain** — closed 2026-12-13, `c0ffc85`,
  `effort/completed/2026-12/2026-12-10-job-domain-brief.md`: a job's Workflows are its own:
  adding a template deep-copies it, each copied Workflow, Task, and Question naming its basis, and
  the library is the records with none; the job's Workflows ordered while it is defined, the manifest frozen when work starts; a Job's Services;
  pinned notes on the assessment and the plan.
- **Solid 2** — closed 2026-12-14, `f42ac30`,
  `effort/completed/2026-12/2026-12-13-solid-2-brief.md`: the platform on Solid 2, Kobalte 2,
  TanStack Router 2 and Query 6, and `@solidjs/vite-plugin`; no feature, behavior unchanged; it
  enables Kobalte 2's date and time controls for the Job card.
- **Junction Association** — closed 2026-12-14, `e2cb9e6`,
  `effort/completed/2026-12/2026-12-14-junction-association-brief.md`: a junction is an association
  class, read and written as rows; either end of an unordered junction reads, counts, and replaces by
  key object; an ordered end alone writes order; it carries `WorkflowTask.role` for the Job page's
  Workflow copy.
- **Read Model** — closed 2026-12-15, `11d2e36d`,
  `effort/completed/2026-12/2026-12-15-read-model-brief.md`: a fourth client family,
  `ApiReadContract` and `makeReadSupabaseClient` over `security_invoker` views; `JobHub`, a domain
  View, read through `api.JobHubs` for lists of jobs.

**Features:**

- **Job Initial Assessment** — closed 2026-12-15, `7a2ba22`,
  `effort/completed/2026-12/2026-12-15-job-initial-assessment-brief.md`: Services and Visit, shared
  by Onboarding for a new customer and by Jobs → New for an existing one; Onboarding's Finish
  writes the customer and the job; the Job page holds a `JobDefinition` whose Save books the visit,
  moving the job to `assessing`. It completes the Onboarding Wizard, whose Initial Job Assessment
  stage M-1 moved here.
- **Job Definition** — closed 2026-12-18, `930b04c0`, `effort/completed/2026-12/2026-12-17-job-definition-brief.md`: the Job page's
  `JobDefinition` as its application model, editors writing through handlers, the job's status
  deciding what may be edited; the customer, Services, and Workflows cards; the Onsite step with its
  work start; Save that only writes, and Book visit taking a job to `assessing`. It supersedes the
  Job Assessment brief of 2026-12-10, now in `effort/completed/2026-12/`.
- **Workflow Lister** — closed 2026-12-19, `e465381f`, `effort/completed/2026-12/2026-12-18-workflow-lister-brief.md`:
  the Job page's Workflows sheet selecting as the library picker does, Done applying it to the
  `JobDefinition`; the search field growing in place with Add and Clear, and the selection stepper.
- **Job Assessment** — the onsite assessment, its brief to be designed: Start assessment, Sites and
  zones, the notepad, material kinds, and Complete assessment.
- **Job Page Layout** — closed 2026-12-17, `894a409`,
  `effort/completed/2026-12/2026-12-15-job-page-layout-brief.md`: the settled Job page,
  the Job card as the Builder's root card over paired cards and the notepad, and the job's label,
  who · what · when, for the Job Lister and the Job card.
- **Job Planning** — `effort/active/2026-12-10-job-planning-brief.md`: schedule, assets, materials,
  and crew assignment; the Crew card as the assignment screen; the planner marking the plan
  ready, moving the job to `preparing`.

Rides with it: backlog B-27 "A Customer with Jobs can be deleted" (`normal`) — the first Job that
references a Customer is where the delete guard lands.

## M-9 · Ops Application

The `app-ops` app, at minimum its Helm for the Jobs that are its subject plus the Job Runner.
It closes when a crew member can open an assigned Job and run it offline.

The first app to need the access model, so it lands here: app entry by role, the capability
module, the `SubjectWidget`, and RLS for the job-reaching tables
(`effort/pending/2026-10-10-access-model-brief.md`).

**Job Runner** — Ops-side (§2.5–2.7): offline field execution. `architecture-front.md`'s normative tree already
names `job-runner/` as its own directory, distinct from `job-assessment/`/`job-planning/` —
the architecture anticipated this as a separate concern, not a sub-case of Job Definition.

**Test** — the Job Runner's own components run in memory, so a test cannot drift from the field:
answers, notes, and progress are local state, nothing is written, and a reset runs it again from
the first Task. It opens in a phone-sized frame from two places. The Workflow Builder tests one
Workflow, unsaved structure included: does it read right. The Job page tests the job's Workflows,
in sequence as starting work records them, and from the Crew
card each person's part: will the crew's day work. The Builder's comes first. Its first form was
the Ops app's `WorkflowRunner` over an in-memory sample workflow (`777238a`,
`project/swarmag-system-ops.md` §4.2), lost in the 2026-03-14 documentation restructure.

**Not a synchronization problem — the architecture already ruled that out.**
`architecture-core.md` §9 and invariant §11.1.5 already decide this: Job Plan is locked/immutable
the moment execution starts, `JobWorkLogEntry` is append-only, and log upload is explicitly "not
synchronization — a one-way append operation." No conflict resolution, no last-write-wins, no
distributed transaction coordination — the design deliberately avoids needing any of that. What's
actually missing is implementation of that already-decided pattern: `api.deepCloneJob`, the local
clients (`JobsLocal`/`JobAssessmentsLocal`/`JobPlansLocal`/`JobLogsLocal`), and
`api.uploadJobLogs` — none built yet, but none requiring a design decision either. This is Job
Runner's own prerequisite plumbing, not a separate milestone with its own feature payload.

**Field documents** — from M-6: each job clone's inbox, in `DocumentInbox`; the job runner's photo
answer, captured on the phone (a file input with `capture`); and the job upload that drains the
job's inbox into `DocumentServer` back at base, beside `api.uploadJobLogs`
(`effort/completed/2026-10/2026-10-29-attachments-brief.md`,
`effort/completed/2026-10/2026-10-30-document-upload-brief.md`). Whether a job's inbox is a namespace or a
bucket is designed here.

**The Field Binder, Ops side** — every Ops device mirrors the binder into its `FieldBinder` store
when behind its version, and a crew opens a document offline
(`effort/completed/2026-11/2026-11-04-field-binder-brief.md`).

## M-10 · Customer Portal

The `app-customer` app, at minimum its Helm and a customer job report, plus portal users in
Customer Manager, which carries §1's additional-contact assignment.
Design outline: `effort/pending/2026-10-08-customer-portal-brief.md`.

Gate: RLS for every customer- and job-reaching table is locked down before the first `customer`
User exists. Under today's `_all` policies such a User could read and write every table.

## M-11 · Dashboard Widget Development

The read-only dashboard widgets each app wants: a shared widget catalog plus per-app instances —
specialization direction, building diverse content atop already-generalized primitives (contrast
with §2's generalization direction). Last, because it decorates apps that already work. Houses:

- **ux/ui/charts** - 4 chart types available to dashboard widgets
- **Prospect Pipeline Visibility** (§1.2) — a prospects-by-age widget plus aging charts, buildable
  off `Customer.status = 'prospect'` alone. The simplest entry in this milestone: no new
  archetype needed, doesn't depend on the parked `Lead` abstraction.

## Orthogonal to project themes

Features not belonging to any theme are added to whatever session happens to touch its territory.

- **DevOps hygiene** — B-19 "`source/devops/` is not held to CONVENTIONS" (`normal`) bundled with
  B-20 "`edge-deploy` lacks the target-resolution and verification parity `app-deploy.sh` already
  has" (`high`) — same territory, same session.
- **Doc hygiene** — B-1 "`architecture-devops.md` buries what an agent scan needs" (`normal`),
  B-2 "`domain-archetypes.md` and the domain genesis prompt restate CONVENTIONS" (`normal`).
- **Guard gaps** — B-14 "`guard:css` does not verify that a referenced token resolves" (`normal`),
  B-16 "`guard:leaf` does not sweep the repository root" (`normal`), B-17 "`guard:leaf` fails on
  git-ignored files" (`low`), B-18 "`guard:css` misreads multiline selectors and misses selector-list
  branches" (`normal`), B-15 "No guard enforces conformity to established conventions" (`low`).
- **Shared UI controls do not use one state model** (`high`) — rides with no milestone for now.
  Real and fully scoped, but not assigned to any of the above; pick up on its own schedule.
- **Collection-Detail surfaces do not draw the Selection** (`normal`) — small UX gap on every
  shipped and future `AbstractionManager` above its container threshold.
- **Auth bundle** — B-7 "A stale session survives genesis..." and B-8 "Eject should ban, not delete..."
  (both `normal`, downgraded/bundled 2026-09-12 — see backlog for why), sharing one unresolved
  verification with the DevOps `edge-deploy` entry above.
- **Login has no way back to code entry, and takes the code in one plain field** (`normal`).
- **Testing** — not a slot, a practice change: every milestone from here forward scopes its own
  test coverage as part of its own brief, rather than shipping and being driven-and-reported
  afterward. `CONVENTIONS.md` §18's convention only covers domain/adapter/API today; extending it
  to the UX layer is foundation work belonging with whichever milestone needs it first (most
  likely §2 or §3).
- **Style guide into `ux/`** — B-31 "`app-style-guide` belongs in `ux/`, not `front/`" (`low`).
  Unblocked now that the Customer Manager production has landed.
- **UX gaps** — B-6 "The overlay controls over-specify their triggers" (`normal`), B-10 "PanelHeaderTitle's
  heading-depth mapping is already at its hardcoded ceiling" (`normal`).
- **Data gaps** — B-23 "A unique-key conflict with a soft-deleted record reports a general failure"
  (`normal`), B-24 "Timestamps read from Postgres are not in the form the app writes" (`normal`).

_End of Roadmap Document_
