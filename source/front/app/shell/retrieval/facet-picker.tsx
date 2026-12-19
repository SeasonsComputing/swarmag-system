/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Facet picker                                                                 ║
║ Hosts share one facet draft, level stack, and header actions.                ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Render the catalog and any enum groups as one draft. The host places the
header and body and decides where a successful Done applies the selection.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
FacetSelection   Checked catalog paths and enum values.
toggleFacetEnum  Toggle an enum value and omit empty groups.
FacetPicker      Supply one facet draft and its presentation to either host.
*/

import { FacetsState } from '@front/app/stores/facets-state.ts'
import { createSignal, Show } from '@solid-js'
import type { DrillHeaderOverride } from '@ux/shell/panel/drill-contract.ts'
import { copyDraft } from '@ux/shell/workbench/workbench-draft.ts'
import { UiText } from '@ux/ui'
import type { UiActionButtonProps, UiComponent } from '@ux/ui'
import { DrillLevelTable } from './drill-level-table.tsx'
import type { DrillBranch, DrillLevel, DrillRow } from './drill-navigator.tsx'
import { FacetNavigatorLevels } from './facet-navigator-levels.ts'

import './facet-picker.css'

/** Checked catalog paths and enum values. */
export type FacetSelection = {
  chosen: readonly string[]
  enums: Readonly<Record<string, readonly string[]>>
}

/** Toggle an enum value and omit groups with no checks. */
export const toggleFacetEnum = (
  selection: FacetSelection,
  field: string,
  value: string
): FacetSelection => {
  const { [field]: values = [], ...remaining } = selection.enums
  const next = values.includes(value) ? values.filter(item => item !== value) : [...values, value]
  return { ...selection, enums: next.length ? { ...remaining, [field]: next } : remaining }
}

/** The enum group heading and the checks that can appear under it. */
type FacetGroup = { field: string; label: string; values: readonly string[] }

/** The picker body and the controls its host places above it. */
type FacetPickerView = {
  body: UiComponent
  dirty: () => boolean
  header: () => DrillHeaderOverride & {
    contextTitle: string
    headerPath: () => readonly string[]
    returnAction: NonNullable<DrillHeaderOverride['returnAction']>
  }
  save: () => UiActionButtonProps
}

const BACK_ACTION: NonNullable<DrillHeaderOverride['returnAction']> = {
  align: 'start',
  density: 'dense',
  icon: 'arrow-left',
  label: 'Back',
  labelMode: 'visible'
}

/** A facet draft and its level navigation, shared by the sheet and record editor. */
export const FacetPicker = (props: {
  initial: FacetSelection
  catalog: boolean
  groups?: readonly FacetGroup[]
  active?: () => boolean
  onSave: (value: FacetSelection) => void
  children: (picker: FacetPickerView) => UiComponent
}): UiComponent => {
  const initial = copyDraft(props.initial)
  const [draft, setDraft] = createSignal(initial)
  const groups = () => props.groups ?? []
  const dirty = () =>
    !sameChecks(draft().chosen, initial.chosen)
    || groups().some(({ field }) => !sameChecks(draft().enums[field] ?? [], initial.enums[field] ?? []))
  const catalog = props.catalog
    ? FacetNavigatorLevels.root({
      checked: entry => FacetsState.includes(draft().chosen, entry.path),
      choose: entry =>
        setDraft(current => ({
          ...current,
          chosen: FacetsState.includes(current.chosen, entry.path)
            ? current.chosen.filter(path => !FacetsState.includes([path], entry.path))
            : [...current.chosen, entry.path]
        }))
    })
    : undefined
  const groupLevel = (group: FacetGroup): DrillLevel => {
    const rows = (): readonly DrillRow[] =>
      group.values.map(value => ({
        label: UiText.label(value),
        checked: () => draft().enums[group.field]?.includes(value) ?? false,
        choose: () => setDraft(current => toggleFacetEnum(current, group.field, value))
      }))
    return {
      column: group.label,
      empty: `No ${group.label.toLowerCase()} values.`,
      rows,
      load: () => Promise.resolve(rows())
    }
  }
  const rows = (): readonly DrillRow[] => [
    ...groups().map(group => ({ label: group.label, open: () => groupLevel(group) })),
    ...(catalog?.rows?.() ?? [])
  ]
  const root: DrillLevel = {
    column: 'Namespaces',
    empty: 'No facets.',
    rows,
    load: () => Promise.resolve(rows())
  }
  const [levels, setLevels] = createSignal<readonly DrillLevel[]>([root])
  const [direction, setDirection] = createSignal<'descend' | 'ascend'>()
  const current = () => levels()[levels().length - 1]
  const descend = (row: DrillBranch): void => {
    setDirection('descend')
    setLevels(previous => [...previous, { ...row.open(), column: row.label }])
  }
  const back = (): void => {
    setDirection('ascend')
    setLevels(previous => previous.slice(0, -1))
  }
  const headerPath = () =>
    levels().length > 1 ? levels().slice(1).map(level => level.column) : ['Choose facets']
  const header: FacetPickerView['header'] = () => ({
    contextTitle: 'Facets',
    headerPath,
    returnAction: BACK_ACTION,
    ...(levels().length > 1
      ? {
        returnTitle: () => headerPath().at(-2) ?? 'Choose facets',
        returnToIndex: back
      }
      : {})
  })
  const save = (): UiActionButtonProps => {
    const { chosen, enums } = draft()
    const count = Object.values(enums).reduce((total, values) => total + values.length, chosen.length)
    return {
      density: 'dense',
      icon: 'check',
      label: count ? `Done (${count})` : 'Done',
      labelMode: 'visible',
      disabled: !dirty(),
      onClick: () => props.onSave(copyDraft(draft()))
    }
  }
  return props.children({
    dirty,
    header,
    save,
    body: (
      <div data-app='facet-picker' data-app-direction={direction()}>
        <Show when={current()} keyed>
          {level => (
            <DrillLevelTable
              level={level}
              active={() => props.active?.() ?? true}
              onOpen={descend}
            />
          )}
        </Show>
      </div>
    )
  })
}

/** Compare facet checks as sets, regardless of click order. */
const sameChecks = (left: readonly string[], right: readonly string[]): boolean =>
  left.length === right.length && left.every(value => right.includes(value))
