# UiListBox — Brief

**Active, not dispatched.** Drafted 2026-12-03 from a CA + AI Architect session. An M-7 enabler,
built first: the Facets Editor & Facet Manager brief (`2026-12-03-facets-editor-manager-brief.md`)
needs a single-selection inline list. Foundation mode: it adds a `ux/ui` control and moves an
existing control's styling, under strict scrutiny.

## The model

**An inline list whose selection is one or many.** `UiMultiSelect` is the Kobalte `Listbox` with its
selection fixed to many, so a visible list that selects one does not exist; `UiSingleSelect` is a
dropdown. Kobalte's `Listbox` already selects one or many.

1. **Additive.** Every existing control and consumer keeps its name, props, and behavior.
2. **`UiListBox` is extracted from `UiMultiSelect`** and exposes the Kobalte `selectionMode`.
3. **`UiMultiSelect` is implemented with `UiListBox`,** its selection mode fixed to `'multiple'`.
4. **The value is an array in both modes,** mirroring Kobalte; in single mode it holds zero or one.

## Target design

```ts
// ux/ui/components/ui-list-box.tsx
export type UiListBoxProps = {
  selectionMode: 'single' | 'multiple'
  options: ReadonlyArray<UiOption>
  value?: string[]
  defaultValue?: string[]
  onChange?: (value: string[]) => void
  disabled?: boolean
  error?: boolean
  loading?: boolean
  id?: string
  name?: string
}

export const UiListBox = (props: UiListBoxProps): UiComponent => …

// ux/ui/components/ui-multi-select.tsx
export const UiMultiSelect = (props: UiMultiSelectProps): UiComponent => (
  <UiListBox {...props} selectionMode='multiple' />
)
```

- **The look moves with the extraction.** `UiListBox` owns the styling: its hooks are `list-box`
  and `list-box-item`, and its tokens `--sa-list-box-*`, replacing `multi-select` and
  `--sa-multi-select-*`. User roles and service asset types look exactly as they do today.
- **Both modes look the same;** only the selection rule differs.
- `UiSingleSelect` does not change.
- The style guide shows `UiListBox` in both modes.

## Governing documents

`ux-components-guide.md` §3.5, `ux-components-internals.md` (hooks and token families), and
`ux-design-language.md` (token families) describe the result.

## Acceptance

- `UiListBox` selects one in single mode and many in multiple mode, keyboard included.
- Every `UiMultiSelect` consumer renders and behaves as before.
- No `multi-select` hook or `--sa-multi-select-*` token remains.

_End of Brief_
