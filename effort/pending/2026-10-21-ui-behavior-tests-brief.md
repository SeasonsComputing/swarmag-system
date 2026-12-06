# UI Behavior Tests — Brief

**Pending, not dispatched.** Recorded 2026-10-21 from a CA + AI Architect session, while closing
M-5's enablers: every walkthrough case that day was UI behavior, and the CA ran each one by hand.
Automating UI behavior is settled, the wisdom of smart teams. The how was settled 2026-12-05 in a
CA + AI Architect session (Decisions). It is chosen from the roadmap; backlog B-21 links here.

## What triggered it

The CA is on the critical path for testing. The workbench draft services and fresh editor
feedback briefs ended in walkthroughs of discard prompts, success banners, and field focus across
User Manager, Customer Manager, Onboarding, the Sites step, and the notes editor. M-5 copies those
managers, so each copy repeats the same flows and the same hand checks.

Stage test authorization (`effort/completed/2026-10/2026-10-13-stage-test-authorization-brief.md`) takes the
API path off the CA: once tests hold a session, a copied manager's create, read, update, and soft
delete run under `deno task test`. It does not reach UI behavior.

Backlog B-21 records two earlier cases. On 2026-09-07 Group D's live onboarding pass on stage was
typed by hand, field by field, and lost a site when Finish fired before the second site was added;
a fixture and a driver would have made it repeatable. On 2026-09-24 `PanelSequence`, a UX-layer
controller with real gating logic, shipped with its tests scoped out, because a UX test has no
home in CONVENTIONS §18.

On 2026-12-05 the Facets Editor & Facet Manager repairs again ended in hand checks: a collapsed
Facet Manager's drill and edit, the Library's Assets menu over its dialog, a disabled multi-select,
and the Helm's menus.

## What the repository holds

- **Tests are Deno tests,** in `source/tests/cases/`, run by `deno task test` over
  `source/tests/**/*-test.ts` (CONVENTIONS §18). They exercise contracts, state modules, and stage
  APIs.
- **State-level checks already cover part of the behavior,** in the JSX-free modules a test can
  import: `workbench-draft-test.ts`, `user-state-test.ts`, `customer-state-test.ts`.
- **An in-memory backend already exists, five times.** `asset-api-test.ts`, `chemical-api-test.ts`,
  `customer-api-test.ts`, `service-api-test.ts`, and `junction-client-test.ts` each replace
  `Supabase.client` with a client whose `fetch` serves in-memory tables. Each builds its own.
- **Two browser drivers exist, and they diverged.**
  - `source/devops/scripts/smoke-ux.ts` drives Chrome over the DevTools protocol against the
    deployed apps, as a boot check after deploy (architecture-devops §8.4). It runs and passes.
  - `source/tests/cases/bootstrap-lifecycle-test.ts` drives Chromium with Playwright against a
    local Vite server, mounting the Helm and the bootstrap root. It runs only with `--browser`, so
    `deno task test` skips it; it has never passed. Unrun, it drifted through three Helm changes,
    and much of what it asserts is paint: border widths, `box-shadow`, opacity.
- **The tooling is installed:** Playwright 1.61, the system Chrome, and Vite's programmatic server.
- **What stays manual** is behavior only a rendered page shows: whether a prompt opens, what a
  banner says, where focus lands, whether a field is drawn as an error, what is on top.

## Decisions (CA, 2026-12-05)

1. **Browser tests run locally, against a fake backend.** Each scenario serves the application's
   source through Vite to Chromium through Playwright, with a test environment: a fake Supabase URL
   and key, no package, no secrets. `--host preview` (architecture-devops §9) is the CA's check of a
   packaged build by hand, not the tests'. The application's calls to Supabase, its REST tables
   and its auth, are routed to an in-memory backend seeded from `source/tests/fixtures/`. A test
   signs in through that fake auth; it shares nothing with stage. Stage keeps `smoke-ux.ts`, after
   deploy.
2. **They always run, under `deno task test`.** No opt-in flag: a test that does not run rots
   unseen, as `bootstrap-lifecycle-test.ts` did.
3. **They assert behavior, never paint.** A scenario asserts what a user perceives and does, through
   roles and accessible names: what is shown, enabled or disabled, open or closed, selected, which
   element is on top (`elementFromPoint`). It never reads a computed color, border, shadow, or
   opacity. Paint is the CA's check, on screen and on both displays.
4. **One harness, one fake backend.** The in-memory backend is lifted into `source/tests/fixtures/`
   and the five API tests use it. One harness starts the server and the browser, installs the
   backend, and signs in; scenario files use it.
5. **No component-test layer for now.** The pyramid's middle layer, rendering one control over a DOM
   shim, is not built: a local browser over the fake backend is fast enough to cover prompts,
   banners, and field errors in the real page.
6. **Scenarios live with the other tests.** A scenario file is `source/tests/cases/{surface}-ui-test.ts`:
   its subject is the surface it drives, and `-ui-test` marks it a browser scenario. The fake
   backend (`memory-backend.ts`) and the harness (`ui-harness.ts`) live in `source/tests/fixtures/`,
   the shared test support the API tests already import from. No new folder; `deno task test`'s
   glob already finds the scenarios. _[AI Architect, delegated by the CA.]_
7. **CONVENTIONS §18 is amended** (governance: the CA's authorization, a separate commit): Decision
   6's layout, the harness and fake backend, always run, behavior only.

## Production scope

Operating mode: **Foundation**: test tooling, DevOps structure, and CONVENTIONS §18. In order:

1. **CONVENTIONS §18,** per Decision 7. The AI Architect drafts it; the CA reads and authorizes.
2. **The fake backend** in `source/tests/fixtures/`, and the five API tests moved onto it.
3. **The harness,** and `bootstrap-lifecycle-test.ts` rebased onto it as the first scenario,
   renamed to the `-ui-test` form, its paint assertions dropped.
4. **First scenarios:**
   - the discard prompt, the feedback banner, and New, Save, and Delete in `Manager`, which every
     copied manager inherits
   - the collapsed Facet Manager: drilling into a bucket walks, the pencil edits it
   - the Library's Assets menu opens above the Library
   - a disabled `UiMultiSelect` ignores clicks

## Open

1. **The time a run adds** is measured on the first scenarios; if `deno task test` grows slow, the
   browser scenarios share one server and one browser per run.

## Design history

- **Stage, then local.** The 2026-10-21 draft had browser tests drive the real app on stage, signing
  in with the stage test session. Stage needs network, secrets (B-34's five variables), and leaves
  data behind; a local fake backend is deterministic and offline, and the API tests had already
  proven the seam.
- **Opt-in, then always.** `bootstrap-lifecycle-test.ts` was opt-in and never passed. The Look and
  Feel pass recorded it unrun (`effort/completed/2026-11/2026-11-15-look-and-feel-pass-brief.md`);
  on 2026-12-05 three repairs in a row each uncovered the next stale assertion.
- **A `tests/ux/` folder, then `cases/`.** A folder of its own for scenarios and their harness was
  weighed; §18 would have had to describe it as a third kind of thing beside cases and fixtures.
- **Component tests, then none.** The draft's pyramid had a component layer over a DOM shim. A local
  browser makes it unnecessary for now.

_End of Brief_
