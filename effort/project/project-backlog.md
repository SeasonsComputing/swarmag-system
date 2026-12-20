<img src="../../swarmag-ops-logo.png" title="" alt="swarmAg Operations System" data-align="center">

# swarmAg Operations System — Backlog

Accepted work whose shape is already known — see `EFFORT.md` §3 for what distinguishes this
from the parking lot and the roadmap.

**Format per entry:** a heading carrying a permanent ID (`B-n`, never reused) and the defect or
gap stated as a sentence, an `**Observed:**` line
carrying the date and a priority of `high`, `normal`, or `low`, then what it is with its
evidence and where the fix belongs. `##` sections group entries by the layer that owns the
work, and a section appears once a second entry needs it. Cite a selector, symbol, or
document section — never a line number, which rots silently.

## Documentation

### B-1 · `architecture-devops.md` buries what an agent scan needs

**Observed:** 2026-08-16 · normal

Fourteen sections across 929 lines, ordered as a manual rather than as context. The map
is §2 Directory Structure, but the two sections a session actually reaches for —
Architectural Guards and the `deno.jsonc` task surface — sit six hundred lines below it,
behind packaging, environment files, the secret registry, and the secret scripts. A
reader that stops early gets procedure it may not act on and never reaches the rules it
must obey.

The document left the Application features context on 2026-08-15, because Feature Mode is
forbidden from acting on most of what it describes and a session that genuinely needs it
reclassifies as DevOps. It is still seeded for DevOps sessions, where the ordering problem
is live and unaddressed.

The fix is ordering, not deletion: lead with the map and the constraints, let procedure
follow. Nothing needs to be removed.

**Recurrence, 2026-08-28:** During an unrelated UX session, ACE tried to start a local dev
server twice (`app-admin-stage-local`, then `app-stage-local admin`) before CA interrupted
to explain there is no separate local frontend/backend environment — this is a greenfield,
single-developer project, and `localhost:5173` is local serving of the stage-bound
frontend, not an independent local dev permutation. CA's own words: "ACE went down the dev
server hole again," implying this is not the first time. This is a live specimen of the
exact failure this entry already describes — the constraint a session needed
("stage is the only environment") wasn't reached before the session acted on procedure it
shouldn't have. Also noted in
`effort/completed/2026-08/2026-08-23-devops-style-error-handling-brief.md`, since that brief's step 2
already touches this file.

### B-2 · `domain-archetypes.md` and the domain genesis prompt restate CONVENTIONS

**Observed:** 2026-10-20 · normal

CONVENTIONS 1.1 §9 Domain Shapes and §10 Makers and Contracts state how abstractions, protocols,
validators, and adapters are expressed with `core/`. `domain-archetypes.md` and
`effort/genesis/genesis-domain-sdk.md` restate parts of it; they can point to CONVENTIONS and keep
only what is specific to the domain. `domain-archetypes.md` still cites "`CONVENTIONS.md`
Functional files format", retired by CONVENTIONS 1.1 §6. Recorded at the close of
`effort/completed/2026-10/2026-10-03-core-reconciliation-brief.md`.

### B-39 · `project-user-stories.md` no longer reflects the product

**Observed:** 2026-10-31 · normal

Its themes predate decisions made since. §3 Asset Maintenance and §4 Chemical Maintenance describe
manager work that has shipped, while maintenance itself became a dedicated workbench, parked as
P-8. The Job Definition sections (§2.3–§2.9) are empty. Features decided since, such as the Field
Binder (`effort/completed/2026-11/2026-11-04-field-binder-brief.md`), have no story. The roadmap draws on
the user stories (`EFFORT.md` §3), so bring them current before the next milestone is
placed from them.

§2 Job Definition is current as of 2026-12-10, from the M-8 design meeting; the rest is not.

### B-40 · `EFFORT.md` prescribes practices the project does not follow

**Observed:** 2026-11-06 · low

Some of EFFORT's elements are not followed in practice, and are not missed. A methodology that
prescribes what is not done reads as if it were, so EFFORT should describe the practice: amend or
remove each such element. The elements are named by the CA at pickup.

The reverse also holds: the brief's practiced shape is described nowhere. §4 says what a brief is
for and how it moves, not how it is written. The closed briefs share a shape, and the attachments
brief of 2026-10-29, written without it, carried a shared `core/` contract change into a feature's
production as a sentence (withdrawn 2026-11-08). §4 should describe the shape:

- **One effort, one layer boundary,** stated under the status line as the brief's first rule
  ("changes within `front/` only"); a need beyond it is an escalation. Platform work and the
  feature that consumes it are separate briefs.
- **The status line** carries mode, milestone, and dependencies; provenance belongs in the design
  history, not the opening.
- **What triggered it:** the concrete problem.
- **What the repository holds:** verified facts with files and lines, before any design.
- **Decisions:** numbered, one decision and its reason each; open items stated apart.
- **Production scope:** a table of every file and its change, with **Records** naming the locked
  files the brief opens, and **Unchanged** and **Out of scope** stated.
- **Checks.**
- **After dispatch,** dated, named amendments, with inline markers where a passage is revised; the
  CA relays them to the AI Coding Engine.
- **Closure** settles every deferred item; the design history keeps the reasoning.

**Picking this up:** unblocked; a governance amendment, the CA's.

### B-33 · The domain SDK genesis prompt omits backend seed authority

**Observed:** 2026-10-23 · normal

`effort/genesis/genesis-domain-sdk.md` §1 lists the authority documents used for generation but
omits `documentation/architecture/architecture-back.md`. Backend §4.4 is the authority for the
bootstrap administrator and the dedicated stage test administrator, including the fixed test
identity shared by auth and domain seed rows. A cold schema generation following only the
prompt's declared source set cannot reconstruct that backend-owned seed meaning reliably.

Bring the backend seed authority into the prompt's source set in a separate authorized production.

The facet catalog's namespace ids are the same kind of fixed identity: they are declared in code
(`Facets.namespaces`, `front/api/facets.ts`) and seeded with the catalog, so a generation carries
them over and never rotates them. The Seed ID Protocol's assignment order also gains the facet
catalog: its record, buckets, and facets (`domain-seed-data.md` §3).

### B-55 · `EFFORT.md` has no path from a design that outgrows its feature brief

**Observed:** 2026-11-20 · normal

The Workflow Builder brief's design session reached past the feature: the life of a workflow
from template to crew, a Job Builder, per-workflow crew assignment, and clone semantics. A
feature brief cannot hold that, and `EFFORT.md` names no path for it. The session settled one:

1. **A story** sets the context: who does what, end to end.
2. **An architecture document** records the design that follows, in present tense.
3. **A Foundation brief** carries the amendments that bring the domain and types to that design,
   and the questions still open.
4. **Feature briefs** build against it and point to it rather than restating it.

Where stories live, and their form, is not yet decided.

**Picking this up:** codify the formulation in `EFFORT.md`, a governance document, in its own
authorized production and commit.

## Controls

### B-4 · Shared UI controls do not use one state model

**Observed:** 2026-08-16 · high

Design record: [UI Control State Normalization — Production Brief](../pending/2026-08-16-ui-control-state-normalization-brief.md).

### B-5 · Collection-Detail surfaces do not draw the Selection

**Observed:** 2026-08-14 · normal

`AbstractionManager` shows its index and subject panels together above its container
threshold, so a user editing the fourth record has the whole Collection on screen with
nothing marking which Item is open. Below the threshold the panels swap and the question
does not arise. Above it, the reader loses their place in a long Collection.

Collection-Detail is the one archetype that owes a Selection treatment.
`ux-design-archetypes.md` §3.1 makes a Selection drawable exactly when the Collection and
the Detail are met together, which is why Index-Detail needs nothing here and this surface
does. Below its threshold the manager becomes Index-Detail and the question dissolves.

There is no state to style. `UiTableRow` takes `onActivate` and emits
`data-ui-interactive` when a row is clickable, but nothing expresses Selection, and
`data-ui`, `data-ui-variant`, and `data-ui-interactive` are all `never` in its props, so a
consumer cannot supply one. The fix belongs in the catalog rather than in the manager — a
selected state on `UiTableRow` that any Collection-Detail surface opts into.

When it lands, it replaces two local selected-row rules that tint a revealed row for the
selection stepper: `[data-shell-selected]` in `ux/shell/workbench/collection-table.css` and
`[data-app-selected]` in `front/app/shell/retrieval/drill-navigator.css`.

### B-6 · The overlay controls over-specify their triggers

**Observed:** 2026-10-13 · normal

Design record: [Overlay Controls API — Brief](../pending/2026-10-13-overlay-trigger-brief.md).

### B-49 · The suite's field controls name their change callback two ways

**Observed:** 2026-11-14 · low

`UrlField` (`front/app/shell/retrieval/url-field.tsx`) reports an edit through `onValue`;
`UserPicker` (`front/app/shell/retrieval/user-picker.tsx`) reports a selection through
`onChange`. Both are controlled fields with `name`, `value`, and `error`, so one name serves both.
The rename touches each control and its callers.

**Picking this up:** with the next change to either control.

### B-56 · `UiField` has no trailing caption slot

**Observed:** 2026-12-05 · low

The Facet Manager shows Name's naming rule on the caption line, right-justified, in the UI font at
its compact size. With no slot for it, `facet-manager.tsx` positions a `facet-name-hint` element
over the field, and `facet-manager.css` places it. The Facets Editor & Facet Manager brief
(`effort/completed/2026-12/2026-12-03-facets-editor-manager-brief.md`, item 27) keeps that placement
as interim until `UiField` offers a trailing caption slot; the hint then moves into it and the two
rules go.

**Picking this up:** with the next `UiField` change.

## Auth

### B-7 · A stale session survives genesis and is not ejected

**Observed:** 2026-08-04 · normal

**Downgraded from high 2026-09-12:** genesis is rare and deliberate, and the only person who
can trigger it is currently the only user on the system, so the exposure window is small and
self-diagnosing today. Revisit before a second user or a real customer exists, since they would
hit this cold, with no context for why.

Supabase persists the session in `localStorage`, so a browser holding a session keeps it
after a genesis run wipes `auth.users`. The signed-in user is left holding a token for a
principal that no longer exists, and the app does not detect this or return them to login.

The session is structurally valid — correct signature, unexpired — so detection has to key
on the principal being unresolvable rather than on token validity. Related: genesis became
total on 2026-08-04, so this state is now reachable every time the database is regenerated
rather than only when auth happened to be cleared by hand.

**Bundled 2026-09-12** with "Eject should ban, not delete, the Auth identity" (below) and
the DevOps `edge-deploy` parity entry — one shared investigation serves all three; see the
eject entry for why.

### B-8 · Eject should ban, not delete, the Auth identity

**Observed:** 2026-09-12 · normal

Parked 2026-07-16 during the User Manager UX rework; promoted here once its investigation
bundled with two related entries.

`UserOrchestra.eject()` (`source/back/supabase-edge/orchestration/user-orchestra.ts`)
currently calls the same `deleteAuthUser` (`auth.admin.deleteUser`) as `delete()` — fully
removing the Supabase Auth identity. Per D5 in the edge-functions remediation design doc,
this makes reactivation genuinely impossible: setting the domain row's `status` back to
`active` doesn't restore an Auth identity, because there is nothing left to restore. The
correct model is closer to a ban: `auth.admin.updateUserById(id, { ban_duration: '<long>' })`
blocks future logins/token refreshes while preserving the identity, so reinstatement is just
unbanning.

**Bundled 2026-09-12 with two other entries sharing the same unresolved question**: "A
stale session survives genesis and is not ejected" (above) and "`edge-deploy` lacks the
target-resolution and verification parity `app-deploy.sh` already has" (DevOps). All three
turn on one fact nobody has verified yet: does Supabase invalidate an already-issued access
token immediately when its Auth identity is deleted or banned, or only on its next refresh?
Genesis deleting all of `auth.users` and eject deleting one identity are the same structural
event at different scope — verifying this once answers both the session-staleness detection
design and whether eject's redesign needs an explicit revocation call beyond the ban itself.
If eject's mechanism does change as a result, that redeploys `user-eject`, so the edge-deploy
parity fix belongs first — paying that tax a third time is exactly the pattern already on
record.

**Picking this up:** Foundation Mode (reopens D4/D5). Start with the shared verification
above, not the eject redesign directly. Then decide whether eject and a future explicit
reinstate both live in `user-orchestra.ts` as symmetric operations, and whether the editor's
status toggle should be disabled/warned against for ejected users until reinstatement is
real.

### B-9 · Login has no way back to code entry, and takes the code in one plain field

**Observed:** 2026-08-04 · normal

The login flow requests a one-time code and then advances to code entry. A user who
already holds a code — from an earlier request, a reload, or navigating away — has no way
back to the verify step without requesting a new one.

Requesting again is rate limited: `supabase/auth/stage.jsonc` sets
`smtp_max_frequency: 60` and `rate_limit_email_sent: 60`, so a user in this state waits a
minute for a code they already have.

Needs an affordance on the request step that jumps straight to code entry for an already
issued code.

Code entry is one plain text field (`front/app/shell/display/login.tsx`). It becomes a six-box code input,
the code's length being `otp_length = 6` (`architecture-devops.md` §13.3): one digit per box, focus
advancing as a digit is typed and returning on backspace, a pasted code filling every box, and the
platform's one-time-code autofill (`autocomplete='one-time-code'`) still offered. Where the control
lives, a `ux/ui` catalog control or local to the login, is decided when this is picked up.

## Shell

### B-10 · PanelHeaderTitle's heading-depth mapping is already at its hardcoded ceiling

**Observed:** 2026-08-29 · normal

`TitleSegment` (`panel-header-title.tsx`) picks `h2`/`h3`/`h4` via nested `Show`/fallback
rather than a level-to-tag mapping, so a 4th path segment would collapse onto the same `h4`
as the 3rd, losing the depth cue. Not speculative: `onboarding-stage-sites.tsx` already nests
Sites → Site → Notes → Note, a 3-segment path that's already at this ceiling today, and the
project's own game plan (Phase 4: Notes+attachments+buckets) points at one more nesting
level. `--sa-text-h5`/`--sa-heading-font-size-h5` already exist in `roles.css`/`themes.css`,
unused here — generalizing to a small `h2`-through-`h5` lookup (or `solid-js/web`'s
`Dynamic`) uses infrastructure the codebase already ships rather than adding a nesting layer
each time depth grows.

## Guards

### B-14 · `guard:css` does not verify that a referenced token resolves

**Observed:** 2026-08-06 · normal

`guard:css` forbids raw literals but never checks that a `var(--sa-*)` reference is
actually declared. An unresolvable custom property is not an error: the browser drops the
whole declaration silently, so the rule simply does not apply and nothing reports it.
Thirteen guards and a passing `deno task check` see nothing.

Two specimens so far. The first produced square site tiles for weeks. The second was found
by hand on 2026-08-06 and fixed the same day: `ui.css` referenced
`--sa-control-ring-error` where the declared token is `--sa-control-shadow-error`, so
checkbox and radio error states rendered their border with no ring.

The check is mechanical: collect every `var(--sa-*)` reference across the CSS files and
assert each is declared in `tokens.css`, `roles.css`, `themes.css` or `icons.css`.

One trap for whoever builds it: `--sa-icon` is declared in `icons.css` and is a glyph
binding rather than a provider token, so a guard that scans only the three provider files
reports it as undefined. It is legitimate and must be included.

### B-15 · No guard enforces conformity to established conventions

**Observed:** 2026-08-14 · low

Convention documented in a governing document reaches a human reviewer. It reaches a
generative implementer only if the alternative is unavailable, because a model reaches for
its prior rather than for the last instance in the tree. `guard-bare-html` does this for
native elements that have control replacements; nothing does it for anything established
in review.

Full component-first enforcement over compositions is probably not mechanizable. Two
narrower checks are, and both have specimens from the 2026-08-13 job-sites production:

**Dataset key against stylesheet rule, bidirectionally.** Every `data-{layer}='name'`
emitted in TSX should have a rule in the owning stylesheet, and every such rule should
have an emitter. `CollectionPanel` emitted `data-shell-selected` on every row with no
rule anywhere in the tree, so a selected state was plumbed and invisible. The reverse also
occurs: a `data-app` cascade outliving the markup it styled. Neither condition is an error
to any current check.

**A local type structurally shadowing a domain abstraction.** `OnboardingSite` restated
`CustomerSite` with `Location[]` and `Note[]` in place of `CompositionOne` and
`CompositionMany`, discarding cardinality — a domain-invariant violation
(`domain-model.md` §3.10). Mutable arrays are assignable to readonly ones, so the fork
type-checked and all thirteen guards passed. The check is mechanical: compare the
member-name set of every type declared under `source/front` or `source/back` against the
exported abstractions in `source/domain`, and fail on an exact match.

### B-16 · `guard:leaf` does not sweep the repository root

**Observed:** 2026-08-17 · normal

`guard:leaf` scans `source/` and `documentation/`, so an empty directory at the repository root is invisible to it. On 2026-08-15 three empty directories were present, each named after a file that a real refactor had deleted months earlier — `source/core/cfg/runtime-provider.ts`, `source/domain/protocols/common-protocol.ts`, and root `supabase-import-map.json`. The guard caught the first two and could not see the third.

The recurrence is the point. Deleted-file paths reappear as empty directories periodically; the Chief Architect counts two or three occurrences. The cause is unidentified — no live code references those names, and the repository's three `Deno.mkdir` calls all take genuine directory paths — so detection is worth more than a theory. Extending the sweep to the repository root catches all of them the moment they appear rather than whenever someone hits a red check.

`rmdir` is the safe removal: it refuses a non-empty directory, so it cannot take anything real with it.

### B-17 · `guard:leaf` fails on git-ignored files

**Observed:** 2026-10-08 · low

`guard:leaf` fails when macOS Finder leaves `.DS_Store` files in non-leaf directories (on
2026-10-08: `source/`, `source/ux/`, `source/ux/ui/`). They are git-ignored, so they never reach a
commit, but the guard walks the file system rather than the tracked tree, and `deno task check`
fails until someone deletes them. Skip git-ignored files (or list files through `git ls-files`).
Pair with the entry above, which also changes what the sweep covers.
Fixing it also settles the task-chain question: `check` stays read-only, and nothing sweeps
`.DS_Store` (CA, 2026-10-20).

**Finding, 2026-10-21:** honoring git-ignore needs `--allow-run=git` on the leaf task in
`deno.jsonc`, or an approved ignore-matcher dependency; the charter experiment could do neither
(`effort/completed/2026-10/2026-10-21-charter-experiment-brief.md`).

### B-32 · `guard:css` checks values line by line, so a literal in a wrapped declaration passes

**Observed:** 2026-10-21 · normal

The selector-parsing repair (B-18) reads complete rules, but value and token audits stay per
physical line: a spacing literal inside a `clamp()` the formatter wraps across lines passes, while
the same literal on one line fails. Broadening the audit would newly fail
`source/ux/shell/dashboard/dashboard.css:29`. Found by the charter experiment
(`effort/completed/2026-10/2026-10-21-charter-experiment-brief.md`); a new check, so its own decision.

## DevOps

### B-19 · `source/devops/` and `source/tests/` break CONVENTIONS where fixing changes behavior

**Observed:** 2026-08-23 · normal

Header, naming, and comment conformance shipped 2026-10-21 (charter experiment). What remains changes
runtime behavior, so it is its own production:

- **Silent catches (§15):** `guard-architecture.ts:236`, `guard-core-std-types.ts:51`,
  `guard-env.ts:55`, `guard-validation.ts:43`, `edge-sync.ts:92`, `gen-id-seeds.ts:32`,
  `db-genesis.ts:77`, and `smoke-ux.ts` (140, 204, 214, 219, 223, 227).
- **Broad error classification:** catches that report and exit but may mislabel an unexpected
  failure, in `db-genesis.ts`, `db-genesis-verify.ts`, `list-netlify-targets.ts`,
  `list-supabase-targets.ts`, and `validate-secrets.ts`.
- **Reporting (§19.1):** `guard-tokens.ts` bypasses `guardFail` and `guardPass`.
- **Imports (§3.3):** thirteen guards import their own namespace through the alias.

Design record: [DevOps Style Conformance & Shared Error Handling — Backlog Brief](../completed/2026-08/2026-08-23-devops-style-error-handling-brief.md).

### B-20 · `edge-deploy` lacks the target-resolution and verification parity `app-deploy.sh` already has

**Observed:** 2026-09-12 · high

`app-deploy.sh` (UX) accepts `--target {dev|stage|prod}` directly and resolves Netlify site
IDs internally. `edge-deploy` is a one-line shell wrapper — `edge-sync && supabase functions
deploy "$@"` — with no target-resolution logic of its own; the operator must run
`list-supabase-targets` by hand, extract a project ref, and pass `--project-ref` explicitly.
UX also has an automated smoke test (`smoke-ux.ts`, asserts and exits nonzero on failure);
edge has no equivalent — verification is a 40-line manual curl procedure with no asserted
pass/fail, checked in `deno.jsonc` directly: only `edge-sync`, `edge-serve`, and `edge-deploy`
exist, nothing named smoke.

**High, not normal, because this has already cost two separate rounds of documentation-only
fixes.** The original edge-functions-remediation effort (closed 2026-07-14) updated the arch
docs for this territory once already. A 2026-09 core-namespace rename (`core/client` →
`core/cli`, `core/service` → `core/svc`) required redeploying edge functions for validation,
and the same confusion recurred — surfaced as a 44-line addition to `README.md` (62% of its
own section, the largest single addition in the file) plus 84 lines added to
`architecture-devops.md`, both purely descriptive. Writing more prose a third time is not a
plan with a track record here; the two prior attempts already show prose alone doesn't
prevent the misfire.

**Picking this up:** give `edge-deploy` a `--target` flag that resolves the project ref
internally (mirroring `app-deploy.sh`), and build an `edge-smoke` task mirroring
`smoke-ux.ts` — asserted CORS/405/build-header checks, not a copy-pasted curl loop. Once both
exist, `README.md` and `architecture-devops.md`'s edge sections shrink to match their UX
counterparts' brevity, describing what the tooling checks rather than how to check it by hand.

**Bundled 2026-09-12** with the Auth entries "A stale session survives genesis..." and
"Eject should ban, not delete..." — a likely downstream trigger of their shared
investigation, not an independent reason to prioritize this on its own; see the eject
entry for why.

### B-45 · The edge deploy warns that `import_map` is no longer supported

**Observed:** 2026-11-10 · low

Every `deno task edge-deploy` prints "Specifying import_map through flags is no longer supported.
Please use deno.json instead." for each function. Nothing breaks: each function's generated
`deno.json` is what the runtime reads (`architecture-back.md` §3.4). The `import_map` lines in
`supabase/config.toml`'s function blocks, and `supabase/functions/import_map.json` as the CLI's
copy, are what the warning names; the CLI may drop them.

**Picking this up:** unblocked; `supabase/config.toml`, `edge-sync`, and `architecture-back.md`
§3.4 and §7.1 together.

### B-63 · Genesis rules do not drop functions

**Observed:** 2026-10-23 · normal

Nothing in the generation rules drops functions, so a genesis after a parameter rename fails
(`user_has_access`, `email` to `p_email`, in `43a4780`). `schema.sql` carries
`DROP FUNCTION IF EXISTS user_has_access(text)` by hand; the genesis rules should produce it.

## Testing

### B-34 · Running stage tests means assembling five variables from three places by hand

**Observed:** 2026-10-23 · normal

`architecture-devops.md` §12.4 needs `SUPABASE_RDBMS_URL`, `SUPABASE_PUBLIC_KEY`,
`SUPABASE_CLIENT_MODE`, `LOCAL_DB_NAME`, and `SUPABASE_SERVICE_ROLE_KEY`. The first two are
placeholders (`__SECRET__`) in the stage env file, with the real values in `secrets.jsonc` behind
`read-secret.ts`; the service key comes from the Supabase CLI; the client mode must be `edge`. The
first stage run took several attempts (`effort/completed/2026-10/2026-10-13-stage-test-authorization-brief.md`).
A script that sets the environment for a target would make it one command. The stage test environment also needs the Field Binder keys (`FIELD_BINDER_SERVER_ROOT`,
`FIELD_BINDER_INBOX_DB_NAME`, `FIELD_BINDER_DB_NAME`), which architecture-devops §12.4 omits.

### B-21 · No automated coverage above the domain/API layer — today's manual live pass proved it

**Observed:** 2026-09-07 · normal

Design record: [UI Behavior Tests — Brief](../pending/2026-10-21-ui-behavior-tests-brief.md).

### B-51 · `library-levels-test.ts` cannot run without stage configuration

**Observed:** 2026-11-15 · normal

`source/tests/cases/library-levels-test.ts`, added with the Library (`217b724`), imports
`LibraryLevels`, which loads the API configuration; without the stage keys the file calls
`Deno.exit(1)` before any test runs, so its tests have never run. A unit test of the levels should
not need stage configuration. Recorded at the close of
`effort/completed/2026-11/2026-11-15-look-and-feel-pass-brief.md`.

### B-53 · Answer structural validation and nested adapter round-trip lack tests

**Observed:** 2026-11-16 · normal

The Workflow domain brief records no focused tests for captured `Answer.type`, optional `value`,
and nested Answer/Note/Attachment adapter round-trips. The live workflow client test exercises
Workflow, Task, Question, and their ordered junctions; it does not exercise embedded Answers.

Add structural validation coverage for missing or invalid captured types, absent values, and
supported value shapes independently of Question type. Round-trip Answers containing Notes and
attachments through `AnswerAdapter` and the enclosing log-entry adapter. This work does not
require a Runner capture surface; Runner end-to-end verification remains M-9.

**Picking this up:** a bounded test production against the settled domain contracts.

## Core

### B-23 · A unique-key conflict with a soft-deleted record reports a general failure

**Observed:** 2026-10-18 · normal

Found by the CA during stage acceptance of the soft-deleted references production: deleting a
User, then creating another with the same email, fails with a general error. The constraint is
correct. A soft-deleted record still holds its natural key, because references resolve to it
(`architecture-core.md` §3.2.5); a second live record with the same key would make two records
answer to one identity. The message is what fails the person.

- **Keys today:** `users_primary_email_unique` and `facets_scheme_code_unique` in `schema.sql`.
- **The status is already right:** `Supabase.errorToStatus` (`core/db/supabase.ts`) maps `23505`
  to 409. The message reaching User Manager does not name the key, or say that a deleted record
  holds it.
- **The fix, as an idiom:** a unique natural key spans soft-deleted records, and a conflict says
  so, for example "A deleted user already has this email." The rule is one sentence in
  `architecture-core.md` §3.2.5; the wording lands at the edge (`user-create`) and client
  boundaries, for every unique key.

### B-24 · Timestamps read from Postgres are not in the form the app writes

**Observed:** 2026-10-11 · normal

PostgREST returns `TIMESTAMPTZ` as `2026-10-11T15:08:14.27+00:00`: an offset, and zero to six
fractional digits. The app writes `toISOString()` form, and `isWhen` accepts only that, with a `Z`.
Nothing fails today because no read path validates a timestamp column. Evidence:
`effort/completed/2026-10/2026-10-11-canonical-when-brief.md`.

Two decisions follow, each where it is first needed:

- **`isWhen` accepts the offset form** when a Job screen first sends a column timestamp back
  through `expectWhen`. Postgres parses either form. Picking this up: roadmap §8 Job Definition.
- **The deep clone writes one timestamp form into IndexedDB,** so the in-memory list evaluator
  compares `When` values correctly. Picking this up: roadmap §9 Ops Application.

## Customer

### B-52 · Primary Contact email is optional in the domain but required in the UX

**Observed:** 2026-11-16 · normal

The CA requires an email for every Customer primary contact. `CustomerStepContact` now marks
Email required and validates it even when blank, while `Contact.email` and domain-data-dictionary
§8.1 still permit omission. Domain validation therefore accepts contacts the UX no longer allows.

Make `Contact.email` required in the dictionary and abstraction, require it in the contact guard,
and align affected protocols, fixtures, and tests. Contact is embedded JSONB, so this introduces
no standalone email column. Review existing contact data and the schema lifecycle at pickup;
the current UX change does not alter the domain contract or persisted records.

**Picking this up:** Foundation scope for the domain alignment.

### B-26 · There is no Customer Portal

**Observed:** 2026-10-08 · normal

Design record: [Customer Portal — Brief](../pending/2026-10-08-customer-portal-brief.md).

### B-27 · A Customer with Jobs can be deleted

**Observed:** 2026-09-24 · normal

Customer Manager ships Delete as a soft delete through `api.Customers.delete`. Delete is for a
Customer that should not exist — entered by mistake, a duplicate, an abandoned prospect. A real
customer no longer doing business is set `inactive`, which keeps it and its history visible.

Once Jobs exist, a Customer with Jobs has history and must not be deletable; only inactivated.
Nothing guards this today because no Jobs exist yet. Picking this up: with Job Definition
(roadmap §8), where the first Job references a Customer.

## Job

### B-28 · Assessor and planner are chosen with the User picker

**Observed:** 2026-10-08 · normal

`JobAssessment.assessorId` and `JobPlan.plannerId` name a person. The person creating the record
sets themself (CA, 2026-10-08): each is a User picker field defaulting to the session user,
changeable. The assessor is often assigned when the assessment is scheduled
(`project-user-stories.md` §2: "assign assessor/crew"). The picker is built by
[Account Manager & User Picker — Brief](../completed/2026-10/2026-10-08-account-manager-brief.md).
The assessor's picker shipped with the
[Job Initial Assessment — Brief](../completed/2026-12/2026-12-15-job-initial-assessment-brief.md);
the planner's comes with Job Planning.

**Picking this up:** with roadmap §8 Job Definition.

### B-29 · Job work records stamp the session user

**Observed:** 2026-10-08 · normal

The work log entry's `userId` and `JobWork.startedById` record who acted, so they are stamped with
the session user at write time, with no picker (CA, 2026-10-08).

**Picking this up:** with roadmap §9 Ops Application.

### B-58 · No launch edits internal Questions

**Observed:** 2026-12-08 · low

The Question Manager takes `questions='internal'` (Workflow Template Builder brief, amendment
"Choose and edit split"), but nothing launches it: internal Questions are genesis seed records that
log entries reference by id, and an edit made in the app drifts from genesis until the next reset
undoes it.

**Picking this up:** when internal Questions need editing live; one item under Administration in
`dashboard-admin.json`, launching the Question Manager with `questions='internal'`.

### B-60 · A Workflow cannot start from an existing one

**Observed:** 2026-12-08 · low

An author who wants a new template like an existing one builds it in the Workflow Template Builder,
checking its Tasks in the library picker and saving them in one step; that is quick enough that
copying is a convenience, not a need. Starting a new Workflow from an existing one is a feature to
layer in when authors need it (`effort/completed/2026-11/2026-11-15-workflow-builder-brief.md`,
amendment "Clone belongs to jobs", item 7). It is not a clone: a clone is a job's specialization of
its basis (M-8). How deep the copy goes, whether the new Workflow shares the existing Tasks and
Questions or copies them, is its own decision.

**Picking this up:** when authors ask for it; the Workflow Manager and the Builder's API in
`front/app-admin/jobs/workflows/`.

### B-65 · Marking a plan ready changes only the job's status

**Observed:** 2026-12-13 · normal

Marking the plan ready moves the job to `preparing` and does nothing else
([Job Planning — Brief](../active/2026-12-10-job-planning-brief.md)). Candidates for what it
triggers: the plan becomes read-only; crew devices can take the job; the crew is told; the
customer is told; assets are held; materials are held.

**Picking this up:** with roadmap M-9 Ops Application, where crew devices first take a job.

## UX

### B-31 · `app-style-guide` belongs in `ux/`, not `front/`

**Observed:** 2026-09-24 · low

`source/front/app-style-guide/` is the design-system demonstration harness, and every import it
makes resolves to `@ux/`, `@core/`, Solid, or Kobalte — nothing from `@front/`. It showcases the
UX toolkit and belongs with it, at `source/ux/style-guide/`, where the rule that `ux/` cannot
import `front/` starts enforcing what it already honors.

One content change rides with the move: its own copy of `swarmag-logo-wordmark.png` goes, since
nothing in `ux/` may carry swarmAg branding. The proposed replacement is the Seasons Computing
mark (`seasonscomputing-logo.png`, repository root); confirm at pickup.

References to update: `deno.jsonc` tasks, `source/devops/scripts/app-style-guide-local.sh`,
`guard-bare-html.ts`, `guard-css.ts`, `architecture-front.md`, `architecture-core.md`,
`architecture-devops.md`, and `README.md`.

**Picking this up:** unblocked. The Customer Manager production, which also touched
`architecture-front.md`'s directory tree, landed 2026-09-30.

### B-47 · The shell bars ignore the device's unsafe areas

**Observed:** 2026-11-13 · normal

No app's viewport meta asks for `viewport-fit=cover`, so `env(safe-area-inset-*)` is always 0
and the dashboard header and the footer (`[data-ui='footer']`) never pad for a notch or the home
indicator. An installed Ops app on a phone draws edge to edge without the browser's toolbar, and
the home indicator then overlaps the footer. This is separate from the browser toolbar, which the
dashboard's `100dvh` already follows.

The fix belongs in `ux/`: a pair of tokens in `tokens.css`, where literals are allowed (for
example `--sa-safe-top` and `--sa-safe-bottom`, each `env(safe-area-inset-…, 0px)`), which the
header adds above its row and the footer below `--sa-size-bar`. Spacing literals elsewhere fail
guard-css rule B7. Then each app that installs adds `viewport-fit=cover` to its viewport meta.

**Picking this up:** when Ops becomes installable.

### B-54 · Wizard steps don't say what comes next

**Observed:** 2026-11-20 · low

A Wizard's main header reserves its context line on every step so the title holds still, but only
the first step shows context there. From step 2 on, the reserved line could carry the next step,
for example _"NEXT: JOB SITES"_, which orients the user most when the steps tree is absent below
the collapse threshold. The context line is `PanelHeader`'s `contextTitle`; the Wizard passes it
from `wizard.tsx`.

**Picking this up:** with the next Wizard change.

### B-55 · Ops has no theme of its own

**Observed:** 2026-12-04 · normal

Ops assigns the shared `light` theme (`app-ops/index.html`, `data-theme='light'`). It gets its own
theme, "Slate": a third `[data-theme='slate']` block in `themes.css` beside `dark` and `light`,
which Ops assigns in its `index.html`. Creation is delegated to a subagent working from the two
existing theme blocks; the CA reviews the result on screen.

**Picking this up:** with the Ops app work.

### B-64 · The Facets Editor cannot find a facet by name

**Observed:** 2026-12-09 · normal

The `FacetsEditor` picker drills Namespace, Bucket, then Facet in a secondary window. A person
who knows a facet's name but not its bucket drills in, scans, and drills out, up to seven clicks.
The Facets Editor searches where the eye already is: a field beside its badges matches facet names
across the catalog, each match shows its lineage (`Material / Kind / Herbicide`), so a name in
more than one bucket stays distinct, and choosing one adds its badge. The drill picker stays for
browsing.

**Picking this up:** `front/app/shell/retrieval/facets-editor.tsx`, with the Facets Editor's
consumers: the Service, Workflow, Task, Asset Type, and Material Managers.

## Document Storage

### B-42 · Unreferenced documents are never swept

**Observed:** 2026-11-09 · normal

Nothing a record references is ever deleted (architecture-core §10.3), so a document no record
refers to stays until a sweep clears it: a file staged and then cancelled, an editor closed
mid-edit, a removed attachment, and the staged copy left behind once a document is placed. The
sweep clears them in the inbox and on the server. Until it exists, an unreferenced document costs
only its bytes. Deferred from `effort/completed/2026-11/2026-11-09-attachments-brief.md`.

**Picking this up:** after the Supabase provider, since the server side sweeps `DocumentServer`.
Its scheduled job and edge entry point are the Supabase provider brief's DevOps items 4–6
(`effort/completed/2026-10/2026-10-30-document-store-supabase-brief.md`).

### B-44 · The document store has no CLI

**Observed:** 2026-11-10 · low

`document-store {noun} {verb}`, one to one with the store contract, was designed with the document
storage brief (`effort/completed/2026-10/2026-10-23-document-storage-brief.md`) for the back profile, which
runs in Deno and has no IndexedDB. Nothing in M-6 uses it, so the Supabase provider brief
(`effort/completed/2026-10/2026-10-30-document-store-supabase-brief.md`) left it out.

**Picking this up:** when a back-profile consumer needs it, the sweep (B-42) among them.

### B-66 · UiInput renders email and number inputs as text

**Observed:** 2026-12-14 · normal

Kobalte 2.1's `TextField` restores the caret after every value it sets
(`@kobalte/core/dist/text-field-root`, `input.setSelectionRange?.(…)`). Email and number inputs
refuse a selection range, so setting their value throws: opening a User in the User Manager failed
on its email field. `UiInput` renders those types as text with `inputMode` and `autocomplete`, so
phones keep the email or numeric keyboard and autofill still works; the browser's own email and
number checks are lost, and the domain validators check at the boundary.

**Picking this up:** when Kobalte restores the caret only for a focused input of a type that
supports selection. Report it upstream with that fix; once a release carries it, delete
`selectionLess` in `ui-input.tsx` and its PURPOSE note.

### B-67 · Kobalte's Select, Tabs and TimeField report Solid diagnostics

**Observed:** 2026-12-15 · low

Kobalte 2.1 reports Solid 2 dev diagnostics from its own code, whatever its caller passes.
`SelectBase`, `Select.Trigger`, `Select.Value` and `Select.Listbox` read merged props once in their
component bodies (`STRICT_READ_UNTRACKED`); `TabsList` copies the selected tab's element into its
state through an effect (`EFFECT_RELAY_TEAR`); `TimeField.Input`, inside `UiTime`, does the same
when a time is set (`EFFECT_RELAY_TEAR`). Development builds only; the controls behave correctly.
The style-guide browser scenario (`source/tests/cases/style-guide-ui-test.ts`) accepts the Select
and Tabs five as `KnownDiagnostics` and fails on any other; it does not yet reach the TimeField's.

**Picking this up:** with each Kobalte upgrade, alongside B-66: run the style-guide scenario and
take off `KnownDiagnostics` each entry the release no longer reports.

### B-68 · UiSingleSelect reports the value it already holds

**Observed:** 2026-12-15 · low

`UiSingleSelect` builds its option objects anew on every read, and Kobalte's Select re-reports its
selection through `onChange` as its options settle, so a consumer whose `onChange` writes a new
object on every call re-renders the options and loops. The Visit step's assessor picker
(`assessment-step-visit.tsx`) ignores a repeat of the value it holds. A fix in `ux/ui` keeps the
options stable or reports only a changed value, and is a `ux/ui` change under strict scrutiny.

**Picking this up:** when a second consumer meets it, or with the next `ux/ui` select work.

### B-69 · The stage test harness needs hand-supplied secrets

**Observed:** 2026-12-15 · low

Stage tests (`RUN_STAGE_TESTS=1`, architecture-devops §12.4) read their configuration from the shell.
The stage env files hold `__SECRET__` placeholders that packaging fills from `secrets.jsonc`, so a
stage run needs the URL, the public key, and the service role key exported by hand, and has not run in
practice. The Read Model brief's `job-hubs-api-test.ts` is one such test.

**Picking this up:** when a stage suite is next needed for acceptance.

### B-70 · Fit-to-width text has no `ux/ui` control

**Observed:** 2026-12-16 · low

The Job card's title scales its font down to its width before its work segment truncates, as an
Apple label does. `JobTitle` (`jobs/builder/job-title.tsx`, its `fit` prop) owns the measuring: a
hidden full-size copy of its parts, a `ResizeObserver`, and a clamp between a floor and the full size.
The measuring is general; the parts and which one truncates are the job's. Promoted, it is
`UiFitText`: content as a render function, which it draws twice, and a named floor (`'base'`,
`'sm'`); truncation stays with the content. A new `ux/ui` control is a Foundation decision.

**Picking this up:** when a second surface needs it; the Workflow Builder's root card is the likely
one.

### B-71 · The `api` namespace is crowded

**Observed:** 2026-12-15 · low

`front/api/api.ts` composes one flat list of singletons, the CRUD, junction, and read-model clients
beside the document stores, and it now also holds operations such as `api.createJobTitle`
(architecture-front §7.2). The CA finds it crowded; how the namespace is organized is a design
discussion not yet held.

**Picking this up:** a CA and AI Architect design session on the namespace's shape, before it grows
again.

_End of Backlog Document_
