# Acyclic Guard — Brief

Drafted 2026-12-15 from a CA + AI Architect session. Foundation: a new guard, the CA's guard
strategy. It enforces the acyclic rule CONVENTIONS 1.29 states in §3.3.

## The problem

Dependencies are acyclic, between modules and between namespaces (CONVENTIONS §3.3). Nothing
enforces it between modules: `guard-namespaces` blocks cycles between the front's namespaces only,
and TypeScript and Deno accept a module cycle without complaint. `core/std` has been kept acyclic
by hand, and cycles reached review: `make-adapter.ts` and `api-contracts.ts` (2026-10-12),
`validators.ts` and its producers (2026-10-28), the document store's contract and kernel
(2026-10-30).

## The guard

`guard-cycles.ts` in `devops/guards/`, run alone as `deno task guard:cycles` and with the others in
`check:guards` (CONVENTIONS §19.1).

1. **It reads the import graph of `source/`:** every static and type import, re-export, and literal
   dynamic import, with aliases resolved through `deno.jsonc` and relative paths against their
   file. Vendor and remote specifiers are not nodes.
2. **It fails on any cycle,** reporting each as its path, `a.ts → b.ts → a.ts`, once per cycle.
3. **It passes the tree as it stands,** or reports what it finds; a cycle in the tree today is the
   CA's to schedule, never an exemption written into the guard.

## Not in this brief

- `guard-namespaces`: it keeps its namespace rules; the overlap on front namespace cycles stays.
- Breaking any cycle the guard finds.

## Checks

`deno task check` green. The guard's own test builds a small graph with a two-module cycle, a
three-module cycle through a type import, and an acyclic graph, and asserts the reports.

_End of Brief_
