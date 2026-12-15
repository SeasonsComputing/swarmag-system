<img src="../../swarmag-ops-logo.png" title="" alt="swarmAg Operations System" data-align="center">

# swarmAg Operations System — Parking Lot

Living document. Each entry is something real, identified in the course of other work,
that is explicitly **not** being worked on right now — deferred on purpose, not forgotten.
See `EFFORT.md` §3 for what distinguishes this from the backlog and the roadmap, and the
rule against resolving an entry as a drive-by fix in an unrelated session.

**Format per entry:** a heading carrying a permanent ID (`P-n`, never reused) and the open
question, then a `**Parked:**` line carrying the date and where it surfaced, then
`**What it is:**`, `**Why parked:**`, and `**Picking this up:**`. Entries are flat and
chronological, appended as they are parked, and carry no priority — an undecided item has
nothing to order. Cite a selector, symbol, or document section — never a line number,
which rots silently.

## P-1 · Should equipment identity be a structured call sign rather than a free-form name?

**Parked:** ~2026-05-08 — during UX foundational work (session
`2a7c772d-99ba-45e3-b6bb-c7909ba5a1f3`). _Stale: re-verify the current state of
`source/domain/abstractions/` before acting._

**What it is:** Audit `Asset` (and equipment-adjacent abstractions — drone, vehicle,
battery, attachment) in `source/domain/abstractions/` for whether identity is a
structured, human-memorable call sign (e.g. `Raven-2`, `Falcon-B`) or a free-form display
string, whether `name` fields are typed/constrained, and whether fleet identity, subsystem
identity, and maintenance identity are expressed as distinct concepts or collapsed into
one.

**Why parked:** Explicitly deferred until after UX foundational work completed. Naming is
an interface — in field operations (radios, checklists, dispatch, telemetry, crew
coordination under pressure) ambiguous identifiers create real friction. The model to
study: military aviation tail numbers/call signs, railroads, telecom — domains that solved
shared mental state under operational load.

**Picking this up:** Foundation Mode (domain meaning). An audit producing proposed domain
model changes for CA review. Do not modify domain abstractions directly without an
explicit go.

## P-2 · How, and when, is a soft-deleted user's personal data erased?

**Parked:** 2026-07-14 — during Edge Functions Remediation verification
(`effort/completed/2026-07/2026-07-14-user-create-hang-handoff.md`).

**What it is:** `UserOrchestra.delete()`
(`source/back/supabase-edge/orchestration/user-orchestra.ts`) soft-deletes a user by
setting `deleted_at`/`updated_at` only. It never scrubs `primary_email`, `phone_number`,
`display_name`, or `notes` — full PII stays queryable in `public.users` indefinitely,
distinguished only by a timestamp flag. Auth identity revocation (`deleteAuthUser`) is
clean and complete; the domain-row PII retention is not. Confirmed live by querying a
just-"deleted" test user and getting their email back in plaintext.

**Why parked:** This is a real GDPR (Art. 17 right to erasure) / CCPA exposure question if
the business has EU or California users, but it is a legal/policy decision as much as a
code change — retention windows, what counts as a formal erasure request versus a routine
admin "delete" click, DPA obligations — not something to resolve inside an unrelated
bug-fix or feature session. Needs its own scoped conversation with explicit sign-off.

**Picking this up:** Likely Foundation Mode (touches domain meaning / data lifecycle),
starting with a decision on: (1) whether "delete" and "erase" should be distinct
operations in the UI/API, (2) what retention window (if any) applies before PII is
scrubbed, (3) whether anonymization replaces PII fields in place or the row is fully
removed once referential integrity no longer requires it.

## P-3 · Should leads become a domain abstraction, so the inbound pipeline can be automated?

**Parked:** 2026-07-19 — CA executive decision during Phase 3 design.

**What it is:** The sales pipeline truly begins before the prospect: leads arrive via
voicemail, text, and email, and a rep transforms them into prospects for return calls. The
domain has no Lead abstraction — today this is deliberately manual: the rep checks the three
inboxes three times a day and runs the onboarding wizard when a lead has enough substance
(an email address, since User requires one and provisions auth).

**Why parked:** CA verdict — love the idea; automate it, measure it, track it, all
excellent features. Not now.

**Picking this up:** Foundation domain addition — `Lead` (source: voicemail|text|email,
captured contact fragments, service interest, status: new|contacted|converted|dead),
auth-free, cheap to create, converting into User + prospect Customer via the onboarding
wizard's stage 1 ("from lead"). Then the features the entity unlocks: inbox
integration/automation, pipeline measurement (lead→prospect conversion, response latency),
a Leads widget on the sales dashboard, and retiring the auth-identity-at-genesis wrinkle
(leads carry no login).

## P-4 · How should the table header be built so its gradient has no seams at fractional column widths?

**Parked:** 2026-07-22 — CA, during the panel decomposition.

**What it is:** Vertical lines appear between columns in a table's header row at certain
widths. They are not borders — no table cell declares an inline border anywhere, verified
by inspection. `[data-ui='table-head']` carries `background: var(--sa-table-bg-head)`
(`--sa-gradient-brand`, a 135° gradient), and that gradient is painted **per cell** rather
than once across the row group. When a column boundary lands on a whole pixel the seam is
invisible; when it lands mid-pixel it renders as a line. Reproduced in the style guide by
forcing fractional cell widths — boundaries at `.797`, `.5`, `.609` all seam; integer
boundaries do not.

Surfaced when the manager's columns moved from `2fr 1fr` to `1.7fr 1.3fr`, which was the
CA's requested 30% wider editor. That change did not cause the defect — `2fr 1fr` happened
to produce integer cell widths at common viewport sizes, so the artifact was latent, not
new.

**Why parked:** Every obvious fix collides with a deliberate decision already documented
in the sticky-header comment on `[data-ui='table-head']` in `ui.css`.
`border-collapse: separate` is load-bearing for the sticky header (in the collapsed model,
cell borders belong to the table and stay behind when the head sticks), and the head's
`clip-path` exists because neither `overflow: clip` on the table nor `border-radius`
rounds a row group. Moving the gradient to the table, to the row, or to the cells each
breaks one of those. It is cosmetic, width-dependent, and predates that session.

**Picking this up:** Foundation Mode — it is `ui.css`, the design-language layer. Start
from the sticky-header construction as a whole rather than patching the gradient onto the
current one; the constraint set (sticky head + rounded top corners + continuous gradient +
separate borders) may want a different structure rather than a fix. Do not "solve" it by
choosing `fr` values that happen to yield integer widths — that is luck, not a fix, and it
silently breaks at the next container size.

## P-5 · Which commands belong in the header HelmWidget, and where does app-specific navigation go?

**Parked:** 2026-07-22 — CA, during dashboard HelmWidget responsive work.

**What it is:** The header HelmWidget should eventually contain only universal application
commands — for example Support, About, and Logout. This keeps the shared header compact
and keeps per-action presentation (each action's own configured `labelMode`) legible
across all applications, rather than crowding the terminal field with app-specific links.
Application-specific navigation belongs in a separate dashboard body concept, not in
HelmWidget and not in a header/body variant of it. Admin would move links such as Users
and Onboarding to that future body surface; Ops would use its own composition when it has
applicable links. Customer deliberately has no such body surface when it has no
app-specific navigation.

**Why parked:** The current header behavior is stable enough, while the body surface needs
an intentional contract and seed-composition design. It should not be introduced as an
incidental rearrangement of current links.

**Picking this up:** Foundation Mode. Define the separate body action surface, its
responsive presentation, and the app dashboard seed compositions together. Then move
Admin-only header actions to that surface and add the corresponding Ops composition only
when it has real app-specific destinations. The dashboard seed's validation is decided with it: dashboard
state reads its seed with `ApiError` 400, which its handlers test to reach `Config.fail`, and
whether seed validation fails as a client error at all is open
(`effort/completed/2026-10/2026-10-27-dictionary-guard-brief.md`, design moment 4).

## P-6 · Should onboarding warn before creating a likely duplicate customer?

**Parked:** 2026-09-01 — Ted, during onboarding Sites-stage bug investigation.

**What it is:** `customers` has no uniqueness constraint on anything identifying — not
`name`, not the contact email/phone buried in `primary_contact` JSONB, nothing beyond the
trivially-unique `id` every `create()` call mints fresh. The onboarding wizard has no
search-before-create step either. Nothing anywhere stops the same real-world customer from
being onboarded twice as two separate, unrelated `Customer` rows, each silently
accumulating its own sites/notes/job history.

**Why parked:** Confirmed this is not the same category of gap as `users_primary_email_unique`
— that constraint exists because email is the access mechanism (Auth/OTP identity), and one
email must resolve to exactly one login. A customer's name/contact fields play no such role;
nothing in the system keys access off them, and two distinct real customers can legitimately
share a name, so there's no field that could safely be declared unique the way email is for
users. Ted's read: not an issue at current onboarding volume/team size — parked on judgment,
not on missing information.

**Picking this up:** If it ever becomes real, the fix is soft (a search-before-create nudge —
"a customer named X already exists, is this them?"), not a hard constraint, since no natural
unique key exists for customer identity. Bias toward prevention at creation time over
building merge tooling later — reconciling two already-diverged records after the fact is a
much harder problem than catching it once at the point of entry, and most systems at any
scale never build real merge tooling once duplicates exist.

## P-7 · Is Region always a US state, or does it need to be country-aware?

**Parked:** 2026-09-07 — Ted, during Group D's live onboarding E2E pass on stage.

**What it is:** `Region` (Customer billing address and Site address both) is a plain
`UiInput`, so a user can type anything — no state abbreviation enforcement, no
autocomplete, nothing stopping "Texas" and "TX" from both existing across different
records for the same real state. A picklist would be the more correct control for a field
with a small, known, enumerable domain.

**Why parked:** Real fork buried inside what sounds like a small UI swap. `Country` on the
same forms is free text too, which at minimum implies the system doesn't assume US-only
today — so is `Region` always US states specifically (a fixed 50-plus-territories list),
or does it need to generalize into a country-aware region picker if international address
support is ever real rather than theoretical? Picking the wrong one now means redoing it
once an international customer actually shows up, or over-building region-picker
generality for a system that may only ever serve US customers. That's a product-scope
question, not a control-design one — CA's call, not inferred from the field's current
shape.

**Picking this up:** Settle the US-only-vs-international question first; the control
choice (a `UiSingleSelect` of US state abbreviations, versus something country-aware)
follows directly once that's answered. Touches both `customers/customer-step-billing.tsx`'s
`CustomerInput` and `customers/customer-step-sites.tsx`'s `SiteTextInput` — same shape, two call
sites, per the existing free-text-field pattern in each.

## P-8 · How should equipment and chemical maintenance be built, as its own project?

**Parked:** 2026-09-15 — Ted, during roadmap review, distinguishing the stock Manager work
in `project-roadmap.md` §5 from a bigger idea the theme's "Maintenance" name was standing in
for.

**What it is:** `project-user-stories.md` §3/§4 named their themes "Asset Maintenance" and
"Chemical Maintenance," but the near-term roadmap work under those themes is an ordinary
`AbstractionManager` — the same stock CRUD shape as Users/Customers. "Maintenance" was a
placeholder for something larger: schedules, inventories, and parts specialized to the needs
of equipment and chemicals, possibly warranting its own centralized, dedicated workbench
container rather than living inside either Manager.

Its shape is internal workflows on the Workflow, Task, and Question model, as the domain has
always intended: a drone check-up is a workflow much like drone flight prep. Maintenance
workflows per asset type; inventory workflows per kind of chemical.

A direction under consideration (CA, 2026-10-20): recurring internal work as recurring Jobs for a
swarmAg customer, reusing crew assignment, the work log, offline execution, and the job runner. A
drone check-up would run and be logged like a customer job, proving the job model on routine
work. Open details:

- **Recurrence.** The domain has no schedule or recurrence concept; something must generate the
  next Job.
- **Life cycle.** A customer Job runs assessment, plan, then work. A routine check-up may skip
  assessment or carry a standing plan.
- **swarmAg as a customer.** Pricing and billing fields go unused on internal Jobs, which must
  stay out of customer-facing reports and the portal.

**Assets on internal work (CA and AI Architect, 2026-10-28, scoping the Service Manager):** assets
reach a job in one chain: a service requires asset types (assessment), planning assigns actual
assets of those types (`job_plan_assets`), and the job runner deploys them. An internal job has an
internal service, without a customer or price, and that service requires its in-house asset types:
a machine-cleaning tool is a delivery asset of a maintenance service. Assets need no in-house or
purpose attribute: the same chain narrows them for customer and internal work. Whether an internal
service is a `Service` with a flag or a category such as `maintenance-services` is an opening
question.

**Stories (CA and AI Architect, 2026-11-20):** moved here from `project-user-stories.md` §3/§4.

- **Vehicle maintenance**
  1. **Scheduled service** — Trucks, trailers, the skidsteer, and the toolcat come due for
     service by hours or miles; what is coming due surfaces before it is overdue.
  2. **Out of service** — A vehicle in service is in `maintenance`; planning cannot assign it
     until it returns to `active`.
  3. **Service procedure** — Service follows a maintenance procedure, run and logged like any
     workflow, so the vehicle's history records what was done and by whom.
- **Tool and machine maintenance**
  1. **After each job** — Spray tanks, nozzles, and hoppers are cleaned and inspected after
     chemical use, following a procedure.
  2. **Drones** — Battery cycles, motor hours, and firmware are tracked; a drone due for service
     goes to `maintenance`.
  3. **Attachments** — Vehicle tool attachments are inspected and serviced on their own schedule.
  4. **Retire** — An asset at the end of its life is `retired`; its history stays.
- **Chemical maintenance**
  1. **Inventory** — The office knows what is on hand for each chemical, and where it is stored;
     a job's planned and applied amounts draw it down.
  2. **Receiving** — New stock is recorded on arrival, and its labels and SDS are current in the
     field binder.
  3. **Reorder** — Stock running low for the jobs ahead surfaces before it runs out.
  4. **Disposal** — Empty containers are rinsed and disposed of following a procedure, and the
     disposal is recorded.

Maintenance procedures are workflow templates, authored in the Workflow Template Builder; recurring
internal Jobs would assemble and assign them in the Job Builder
(`effort/discovery/2026-11-20-workflows-jobs-brief.md`).

**Why parked:** Its shape is known (internal workflows); its scope, its archetype, and whether it
needs a dedicated workbench are undecided. The prudent near-term move is the stock Manager
(`project-roadmap.md` §5); Maintenance proper is a later project. Conflating the two would have
made the near-term item sound bigger than it is and buried a real future idea inside mechanical
stamp-out.

**Picking this up:** After this release, as a standalone project with its own roadmap and
milestones. It is a major feature, like the Lead abstraction, and is scoped in its own
conversation. §5 builds only the stock Asset and Chemical Managers.

## P-9 · Should customer and staff requests become one abstraction that staff fulfill?

**Parked:** 2026-10-08 — CA + AI Architect session designing the Customer Portal
(`effort/pending/2026-10-08-customer-portal-brief.md`).

**What it is:** One abstraction for anything a customer, or a rep, asks staff to do: schedule a
mesquite follow-up or a spray, send swarmAg a message, grant a portal user access ("can you give
Sara customer portal access?"). Requesters only ever create Requests; staff review them and turn
them into real changes (a Job, an account update, a portal User). A sketch: kind, requester,
Customer, status, staff response. It would give the Customer Portal a single, narrow, auditable
write path, so portal users never write real records directly.

**Why parked:** The portal's first release is read only (CA, 2026-10-08): a dashboard of customer
widgets and a report page with maps by site. Requests are what a later portal release would write
through. Its shape, kinds, statuses, and who fulfills what are all undecided.

**Picking this up:** When the portal first needs to write. Decide the abstraction's shape and its
first kinds, and whether portal-access requests come first, since they also serve staff (option (c)
of the brief's Open 1). Consider its relation to the Lead abstraction (P-3): a Lead is an
inbound request from someone not yet a customer.

## P-10 · Should a charter become a way of authorizing work, and if so, in what form?

**Parked:** 2026-10-22 — at the close of the charter experiment
(`effort/completed/2026-10/2026-10-21-charter-experiment-brief.md`).

**What it is:** A charter authorizes an outcome, an intent with bounds, delegated and reserved
decisions, and obligations, instead of a scope per production; the agent scopes its own work and
review moves to the end. The experiment ran one on the tests and DevOps backlog.

**Why parked:** The experiment's record holds the evidence: the bounds held and the stop rule worked,
but the charter itself had defects found only in review, and independent forensic review was what
made the delegation safe. Whether that becomes a fifth operating mode (CONSTITUTION, AGENTS), a kind
of brief EFFORT recognizes, or nothing is undecided.

**Picking this up:** From the brief's "What we learn" and its amendments; decide the form, then
whether independent review is a required part of it.

## P-11 · How does a production genesis exclude stage-only seed identities?

**Parked:** 2026-10-23 — while settling the stage test authorization brief
(`effort/completed/2026-10/2026-10-13-stage-test-authorization-brief.md`).

**What it is:** Genesis applies one `schema.sql` to every target. Stage seeds a test administrator
that production must not have.

**Why parked:** Stage is the only environment, so the seed is correct today. How a production
genesis excludes it (a separate seed file, a target-aware step in `db-genesis.ts`, or a verifier
check) depends on how production is set up.

**Picking this up:** When production is created, before its first genesis.

## P-12 · How does swarmAg adopt `core` and `ux` once they ship as Seasons Computing libraries?

**Parked:** 2026-10-27, while rescoping the nominal types brief
(`effort/completed/2026-10/2026-10-27-nominal-types-brief.md`, Amendment 1).

**What it is:** `core/` and `ux/` move to repositories of their own as Seasons Computing's
essential tools. swarmAg then consumes them as third-party libraries in place of its `@core/` and
`@ux/` source trees.

**Why parked:** The libraries do not exist yet. How swarmAg takes them (package source,
versioning, the alias replacement) depends on how they ship. Changes held for them land in swarmAg
through this adoption:

- **Nominal `Id`:** swarmAg's adoption sites are designed in the nominal types brief's deferred
  moments: the empty Id and the form-owned asset draft (1), pickers resolving against their
  options' records (2), and the cast guard (5). The type checker lists the sites (8 when measured).
  `toId` then takes the guard-first form (`if (isId(value)) return …; return notValid(…)`); its
  current form narrows nothing and is valid only while `Id` is `string`.
- **`When` as `Temporal.Instant`:** waits on stable Safari and Supabase's hosted runtime (the
  nominal types brief's design history).
- **A URL type:** the domain has no type for a URL, as it has `Id` and `When`, so its validators
  cannot know which attributes are URLs and check them as non-empty strings. A URL type, with
  data-dictionary metadata identifying URL attributes, lets genesis validate them with `expectUrl`
  (`core/std/validators.ts`). Until then the URL app control checks them at the UX seam (the
  attachments brief, `effort/completed/2026-11/2026-11-09-attachments-brief.md`, decision 10).

**Picking this up:** When `core` or `ux` first ships from its own repository.

## P-13 · How should the Collection and Index archetypes support large datasets?

**Parked:** 2026-10-28, while scoping the Service Manager's required asset types. Deferred, not
abandoned: the abstraction manager brief
(`effort/completed/2026-08/2026-08-05-abstraction-manager-brief.md`) gave the manager "a home for" list
traversal (sort, direction, page index, page size, search), "not an implementation", and the
list-query brief (`effort/completed/2026-10/2026-10-11-list-query-brief.md`) built declared search fields
and keyset paging. Nothing tracked the deferral until now.

**What it is:** general-purpose support for large datasets in the Collection and Index archetypes,
for every CRUD list rather than each surface:

- **Traversal:** sort, direction, and paging in `AbstractionManager`'s home for them.
- **Large multi-selects** (junction partners, pickers): selected items first, fixed when the editor
  opens and never reordered while editing; clear all; type to filter. `UiMultiSelect` is an inline
  listbox and offers none of them.

**Why parked:** Catalogs are still small, and none of it is in this release. Asset types are
expected to run to dozens, the first real pressure.

**Picking this up:** When a catalog or collection outgrows a screen, or as one design across the
Collection, Index, and multi-select controls, so search and filtering behave the same everywhere.

## P-14 · Should the document store contract own pending documents?

**Parked:** 2026-11-09, while settling the attachments brief's ledger
(`effort/completed/2026-11/2026-11-08-attachments-brief.md`, decision 4).

**What it is:** two-phase document creation in the store contract. A document is created pending,
not yet visible, and later committed or discarded; recovery sweeps what is still pending:

```ts
document.create(parent, name, bytes, { id, pending: true })
document.commit(addresses)
document.discard(addresses)
document.pending(parent?)
```

Each consumer holds a document before its fate is decided: an attachment until its record saves,
a drained copy until the inbox releases it, a Field Binder version until it is current.

**Why parked:** one consumer, and `core/` is locked. Attachments holds pending documents in
`front/` without it, in a `Staging` namespace outside every bucket (architecture-core §10.3).

**Picking this up:** when the upload brief designs the drain, its second consumer.

## P-15 · How should the shell display a secondary window over the window that opened it?

**Parked:** 2026-11-14 — CA, while designing the Library: an Admin sheet, opened from the Helm,
that launches the Assets, Asset Types, Chemicals, and Services managers and browses Library
documents.

**What it is:** A secondary window displays over the window that opened it; that is decided.
The shell does otherwise: a secondary window replaces its opener. The shell
compiles every overlay route as a flat child of its shell route (`compileShell` and
`ShellOverlayRoute` in `ux/shell/runtime/shell-compiler.tsx`), so one overlay cannot be the
parent of another. Opening `/assets` from `/library` unmounts the Library, and closing the manager
redirects to `/`, not to the Library. The router is not the fault: TanStack nests routes, and a
mounted parent keeps rendering while its child displays over it, so `/library/assets` could draw
the manager over a live Library and close back to `/library`. What is missing is in the shell's
route grammar (`Routes`, CONVENTIONS §16.2) and its compiler, which know one level of overlay.

**Why parked:** For now the Library accepts the return to the dashboard, which keeps the
dashboard as the primary navigation (UX design archetypes §4.3).

**Picking this up:** Foundation Mode: `ux/shell` is locked, and nested windows amend the route
grammar and archetypes §4.3. Decide it beside P-5, since both concern where navigation lives;
the Library's Helm button is app-specific navigation that P-5 would move out of the Helm.

## P-16 · Should Digests be authored in a Report Builder, selecting their content by facet?

**Parked:** 2026-11-20 — CA and AI Architect, naming the Work Page archetypes
(`ux-design-archetypes.md` §5).

**What it is:** A third Builder, whose product is a Digest. Its body is the report's sections or
widgets in order; its info panel shows the selected section's source and filter. Facets are its
selection language: a section selects answers by meaning (every answer under a facet, for a job or
a season), not by naming workflows, so it keeps working as new workflows carrying the same facets
are authored, as seeding selects Workflows by Services' facets. The dashboard's JSON configuration
is the same kind of artifact, so the Report Builder is also the dashboard's authoring surface.

**Why parked:** The Workflow Template Builder (M-7) and Job Builder (M-8) come first, and facets
must first prove themselves in seeding.

**Picking this up:** After the Job Builder, as its own design conversation: what a section is, how
a facet query reads, and whether the dashboard and report share one configuration.

## P-17 · How should a zone's boundary be drawn on a map?

**Parked:** 2026-12-13 — at the close of the Job Domain brief
(`effort/completed/2026-12/2026-12-10-job-domain-brief.md`), its Open 1.

**What it is:** A Zone carries an optional boundary, a Polygon of Positions, beside its acreage.
Drawing the boundary over imagery would measure the acreage and show the crew where to work and
where not to. The imagery is NAIP aerial photography or a multispectral drone survey
(`architecture-core.md` §10.5 Survey Maps).

**Why parked:** The map is an enhancement, not a prerequisite. A zone is a named area whose acreage
is entered, and the Job Domain and Job Assessment work without a map. The imagery source, the map
control, and the GeoJSON conversion at the seam are undecided.

**Picking this up:** When survey maps are built, or when entered acreage proves too coarse for
planning materials. Choose the imagery source, then the map control behind a `ux/ui` primitive,
then deriving acreage from the boundary; the Job Domain brief's Amendment 5 set GeoJSON conversion
and boundary-derived acreage aside for the map.

## P-18 · How does an application supply `ux/ui`'s copy for its locale?

**Parked:** 2026-12-14 — in the M-8 close, reviewing the date and time controls.

**What it is:** Two `ux/ui` controls carry their own copy, each string a prop with an English
fallback: `UiDate`'s placeholders and month-navigation labels, and `UiCollectionCursor`'s Previous,
Next, New, Delete, and position readout. Kobalte's date picker brings no copy of its own for these.
`ux/ui` is portable beyond swarmAg, and a multinational application passes each string at each use.

**Why parked:** swarmAg is English-only, and overridable fallbacks serve it. One place an application
supplies the catalog's copy for its locale is a new abstraction, a decision of its own.

**Picking this up:** When an application needs a language other than English, or `ux/ui` moves to
its own repository. Choose whether one catalog-wide copy source replaces the per-use props, and
whether it rides on the locale Kobalte already reads (`UiTime`'s hour cycle follows it).

_End of Feature Parking Lot Document_
