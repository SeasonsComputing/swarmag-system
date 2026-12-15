# Manager Selection — Repair Brief

**Closed 2026-12-15: shipped in `dfa2cf1` with Amendment 1; the fix is `UiInput`'s alone, and the
Manager is unchanged.** `deno task test` green, the new User Manager scenario among them; `deno task
check` fails only on the four CSS guard violations already on the M-8 agenda. No deferred items.

Drafted 2026-12-14 from a CA + AI Architect session. Repair: a Solid 2 regression in
`ux/shell/workbench/manager.tsx`, under strict scrutiny. It breaks every Admin Manager.

## The failure

Selecting a row in a Manager's Collection shows that record for a moment, then the Detail switches
to New. It happens in every Manager, Asset Types included. When focus is already inside the form
(a click on the form's background first), the selection holds.

The CA verified it predates this session's commits: it is Solid 2's (`f42ac30`).

## The evidence

From the console, one row click:

- `<Detail>`, rendered by `<Show when={editorEpoch()} keyed>{_epoch => <Detail />}</Show>`
  (`manager.tsx`, the `main` slot), is created several times in a row. Each pass reports
  `STRICT_READ_UNTRACKED` for the reads in its body (`displayName`, `primaryEmail`, `roles`,
  `status`, `notes`, …) at `manager.tsx:514`, and `PanelSequenceStep` at `manager.tsx:450`.
- Each pass rewrites the form: `UNCOMMITTED_INPUT_OVERWRITTEN` on `displayName`, `phoneNumber`,
  `primaryEmail`.
- No error is thrown. The last pass renders New.
- The editor's focus handling (`focusFirstField` in `use-form-keyboard.ts`: two animation frames,
  then a timer that re-asserts focus) is where focus enters the form, which is why prior focus
  changes the outcome.

## The repair

1. **A browser scenario that fails first** (CONVENTIONS §18). In a Manager of the harness's Admin,
   with focus outside the form, activate a row of the Collection; the Detail shows that record (its
   values in its fields) and stays on it, and it does not become New. The existing Task Manager
   scenario (`source/tests/cases/task-manager-ui-test.ts`) never opens an existing row; the new
   scenario sits beside it.
2. **The fix, in the Manager's Detail lifecycle.** The Detail is created once per editor epoch,
   as it was under Solid 1: opening a record, New, Copy, and a save each advance the epoch, and
   nothing else re-creates the Detail. Reads inside the Detail neither re-create it nor reset the
   selection. The scenario turns green, and the existing scenarios stay green.
3. **Behavior unchanged otherwise:** discard protection, focus on open, save feedback, Copy, and
   the picker and edit modes behave as before.

## Not in this brief

- Kobalte's `STRICT_READ_UNTRACKED` diagnostics inside `Select`, which are vendor code.
- `EFFECT_RELAY_TEAR` at `ui-time.tsx:54` and `ui-tabs.tsx:197`: their own item on the M-8 agenda.
- Any change outside `ux/shell/workbench/` and `source/tests/` (Amendment 1 adds `ui-input.tsx`). Escalate if the fix needs another.
- `source/front/app-style-guide/style-guide.tsx`, which holds uncommitted work of the CA's.

## Checks

`deno task check` and `deno task test` green, the new scenario among them, on `main`.

## Amendment 1 — the cause is in `UiInput` (2026-12-14)

ACE's scenario reproduced the failure and traced it: the Manager loads the right draft, and the
Detail is created once per epoch. The fields go blank because Kobalte 2.1's `TextField` root owns
the displayed value and writes it over the input whenever its effect runs, while `UiInput` hands the
consumer's `value` to the nested `TextField.Input`. The root holds no value, so it writes `''`. It
is the same root effect as backlog B-66.

1. **`source/ux/ui/components/ui-input.tsx` joins the scope** (strict scrutiny, the CA's decision).
   `UiInput` gives the root its `value`, and `defaultValue` when uncontrolled, as the Kobalte
   convention mirrors Kobalte's API; consumers do not change.
2. **The Manager changes only if the scenario still fails** once `UiInput` is fixed. The reverted
   Detail change stays reverted, and no debug output remains.
3. The scenario names the Manager's behavior, so it stays; the fix is the input's.
