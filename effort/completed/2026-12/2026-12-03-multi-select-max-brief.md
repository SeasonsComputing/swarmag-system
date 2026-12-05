# UiMultiSelect max — Brief

**Closed 2026-12-04, shipped in `ddbb761`.** It replaced the UiListBox brief, which extracted a new
control; `max` on `UiMultiSelect` does the same job additively. Drafted 2026-12-03 and settled
2026-12-04 in CA + AI Architect sessions. An M-7 enabler, built first: the Facets Editor & Facet Manager brief
(`2026-12-03-facets-editor-manager-brief.md`) chooses one namespace and one bucket from inline
lists. Foundation mode: it extends a `ux/ui` control, under strict scrutiny.

## The model

**`UiMultiSelect` selects up to `max` values.** It is the Kobalte `Listbox`; `max` bounds how many
of its options may be chosen at once.

1. **Additive.** `max` defaults to the number of options, so every existing consumer, User roles
   and service asset types, behaves and looks as it does today.
2. **`max={1}` is Kobalte's single selection:** `selectionMode='single'`, so the list is not
   multi-selectable and choosing another option replaces the chosen one.
3. **A larger `max` disables the unchosen options** once that many are chosen; unchoosing one
   enables them again. The disabled options show the existing `[data-disabled]` item style.
4. **The value is an array at every `max`;** at `max={1}` it holds zero or one.

## Target design

`ui-multi-select.tsx` gains one prop and keeps everything else: its header blocks, its locked
props, `splitProps`, `controlState`, and its `Listbox` wiring.

```ts
export type UiMultiSelectProps = {
  max?: number // default: options.length
  // …the existing props, locks included
}

<Listbox
  selectionMode={max() === 1 ? 'single' : 'multiple'}
  // …the existing wiring; at a larger max, an unchosen option is disabled once max are chosen
/>
```

- **The styling does not change,** with one fix: the item under the keyboard shows the hover cue.
  `[data-highlighted]` joins the item's `:hover` selectors in `ui.css`, as `single-select-item` has
  it. No hook or token is added, renamed, or removed.
- The style guide shows `max={1}` and a "Choose 3" specimen beside the existing one.

## Governing documents

`ux-components-guide.md` §3.5 describes the result.

## Acceptance

- At `max={1}` one option is chosen at a time; at `max={3}` the unchosen options disable at three.
- Keyboard, at every `max`: Tab into the list, the arrow keys move, Enter toggles, as
  `UiMultiSelect` does in the style guide today.
- User roles and service asset types render and behave as before.
- The CA reviews the specimens in the style guide, in both themes.

_End of Brief_
