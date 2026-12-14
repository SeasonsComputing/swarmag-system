# Solid 2 — Brief

**Closed 2026-12-14: shipped in `f42ac30`, both stages, checks green, walked through on stage by
the CA.** Nothing deferred. The CONVENTIONS §3.3 example that imports `splitProps` is the CA's to
amend.

Drafted 2026-12-13 from a CA + AI Architect session. Foundation: an architectural move of the platform every application runs on, onto the
current generation of the libraries it is built on. It adds no feature; it enables new ones, such
as Kobalte 2's date and time controls, which the Job Assessment brief
(`2026-12-10-job-assessment-brief.md`) needs. An M-8 enabler, ahead of that brief. Two stages, each
ending at CA review.

## Why now

1. **The platform is a generation behind its libraries.** Solid 2.0 shipped 2026-11-17 and Kobalte
   2.0 on 11-28; the Solid 1 and Kobalte 0.13 lines receive fixes only, and new capability ships
   on 2.
2. **The Job page is next.** Built on Solid 1, it would be migrated again; built on Solid 2, it is
   built once.
3. **Release candidates are acceptable** (CA, 2026-12-13): the system runs on stage only, a month
   from release. TanStack Router and Query are at release candidates for Solid 2; everything else is
   final.
4. **The architecture contains it.** Kobalte is private to `ux/ui` and the router to
   `ux/shell/runtime` (architecture-front §4); applications meet them only through `Ui{Control}` and
   the shell's route grammar.

## The stack

| Package                  | From     | To          | Note                                          |
| ------------------------ | -------- | ----------- | --------------------------------------------- |
| `solid-js`               | 1.9.12   | 2.0.5       | stores move into `solid-js`                   |
| `@solidjs/web`           | —        | 2.0.5       | the DOM renderer and JSX runtime, split out   |
| `@kobalte/core`          | 0.13.11  | 2.1.0       | per-component entry points remain (`./*`)     |
| `@tanstack/solid-router` | 1.168.6  | 2.0.0-rc.12 | requires `solid-js` and `@solidjs/web` 2.0.1+ |
| `@tanstack/solid-query`  | 5.100.14 | 6.0.0-rc.6  | requires Solid 2                              |
| `@solidjs/vite-plugin`   | —        | 3.0.1       | replaces `vite-plugin-solid`; Vite 8          |

`vite-plugin-solid` 3.0.0-next is a shim over `@solidjs/vite-plugin`; import the plugin directly.

**The authority is the installed packages.** Where a release note and a package's type
definitions disagree, the type definitions win.

## Stage 1 — the platform

- **The import map** (`deno.jsonc`, the edge import maps through `edge-sync`): the packages above.
  `@solid-js` stays the alias for `solid-js`; `@solidjs/web` is the renderer's, and
  `jsxImportSource` names it. `@solid-js/store`, `@solid-js/web`, and `@solid-js/jsx-runtime` go:
  stores import from `@solid-js`, the renderer from `@solidjs/web`.
- **The four Vite configurations** use `@solidjs/vite-plugin`.
- **`ux/ui` on Kobalte 2 and Solid 2:** every `Ui{Control}` keeps its public API, so no consumer
  changes for this. Kobalte's changes are small for the 15 components `ux/ui` wraps; Solid's are
  not (effects, context, refs, render-prop attribute names).
- **`ux/shell` on Router 2 and Solid 2:** the route grammar (CONVENTIONS §16.2) is unchanged; only
  `ux/shell/runtime` meets the router.
- **Guards** that name vendor modules or aliases follow the import map.
- **Documentation:** architecture-core §3.2.4 (the import map) and architecture-front §4 (the stack)
  name the new packages. CONVENTIONS examples that use a removed API (§3.3 imports `splitProps`)
  are reported to the CA, who amends CONVENTIONS.

## Stage 2 — the applications

- **Solid 2's reactivity across `ux/`, `front/`, and `tests/`.** Renames are mechanical; effects,
  stores, list rendering, and async reads are judgment at each site.
- **TanStack Query 6:** a read of pending data suspends, so each pending branch becomes a `Loading`
  boundary or stays a guard, deliberately.
- **Behavior is unchanged.** No surface looks or acts differently; the browser scenarios
  (CONVENTIONS §18) are the proof.

## Verification

Each stage: `deno task check`, `deno task test` with its browser scenarios, and a build of each
application. Stage 2 adds a CA pass on stage through each Admin surface. A stage closes at CA
review.

## Risks

- **Release candidates** may change before final; the pins are exact, and moving to the finals is
  a pin change with its own check.
- **Deno and `@solidjs/vite-plugin`:** the plugin declares Node 22.12+; Deno's Node compatibility
  is checked in Stage 1 before anything else changes.
- **`@tanstack/solid-query` 6.0.0-rc.6 depends on `@tanstack/query-core` 5.107.1,** not a 6.x core;
  read as the release's intent, to be confirmed.

## Design history

- **The Solid 1 patch releases** (`solid-js` 1.9.21, Kobalte 0.13.15) were weighed as a refresh;
  they are discarded by this move.
- **Waiting for TanStack's finals.** Their Solid 2 releases are candidates; on stage, a month from
  release, waiting costs more than the candidates' risk.

_End of Brief_
