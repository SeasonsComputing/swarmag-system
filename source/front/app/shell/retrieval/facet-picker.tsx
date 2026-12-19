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

import { Registry } from '@core/std'
import { FacetsState } from '@front/app/stores/facets-state.ts'
import { createSignal, Show } from '@solid-js'
import type { DrillHeaderOverride } from '@ux/shell/panel/drill-contract.ts'
import { copyDraft } from '@ux/shell/workbench/workbench-draft.ts'
import { UiText } from '@ux/ui'
import type { UiActionButtonProps, UiComponent } from '@ux/ui'
import { DrillLevelTable } from './drill-level-table.tsx'
import { revealLevels } from './drill-navigator.tsx'
import type { DrillBranch, DrillLevel, DrillRow, DrillTarget } from './drill-navigator.tsx'
import { FacetNavigatorLevels } from './facet-navigator-levels.ts'
import { SelectionStepper, stepPosition } from './selection-stepper.tsx'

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
  /** Previous and Next checked, with their position; renders nothing when nothing is checked. */
  stepper: () => UiComponent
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
        key: value,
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
    ...groups().map(group => ({ key: group.field, label: group.label, open: () => groupLevel(group) })),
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
  const [reveal, setReveal] = createSignal<{ key: string }>()
  const [position, setPosition] = createSignal(0)
  const current = () => levels()[levels().length - 1]
  const descend = (row: DrillBranch): void => {
    setDirection('descend')
    setReveal(undefined)
    setLevels(previous => [...previous, { ...row.open(), column: row.label }])
  }
  const back = (): void => {
    setDirection('ascend')
    setReveal(undefined)
    setLevels(previous => previous.slice(0, -1))
  }
  // Checked catalog paths in catalog order, then checked enum values in group order.
  const targets = (): readonly DrillTarget[] => [
    ...(props.catalog ? FacetsState.order(draft().chosen).map(catalogTarget) : []),
    ...groups().flatMap(group =>
      (draft().enums[group.field] ?? []).map(value => ({ branches: [group.field], row: value }))
    )
  ]
  /** Reveal the target at an index (0-based) and make its position the stepper's count. */
  const revealTarget = async (index: number): Promise<void> => {
    const target = targets()[index]
    setLevels(await revealLevels(root, target))
    setReveal({ key: target.row })
    setPosition(index + 1)
  }
  /** Step to the next or previous checked target, wrapping, and reveal it. */
  const step = (direction: -1 | 1): void => {
    const next = stepPosition(position(), targets().length, direction)
    if (next > 0) void revealTarget(next - 1)
  }
  const stepper = (): UiComponent => (
    <SelectionStepper
      count={() => targets().length}
      position={position}
      onPrevious={() => step(-1)}
      onNext={() => step(1)}
    />
  )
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
  const save = (): UiActionButtonProps => ({
    density: 'dense',
    icon: 'check',
    label: 'Done',
    labelMode: 'visible',
    disabled: !dirty(),
    onClick: () => props.onSave(copyDraft(draft()))
  })
  return props.children({
    dirty,
    header,
    save,
    stepper,
    body: (
      <div data-app='facet-picker' data-app-direction={direction()}>
        <Show when={current()} keyed>
          {level => (
            <DrillLevelTable
              level={level}
              active={() => props.active?.() ?? true}
              onOpen={descend}
              reveal={reveal}
            />
          )}
        </Show>
      </div>
    )
  })
}

/** A catalog path as a drill target: its namespace and bucket keys, then its facet key. */
const catalogTarget = (path: string): DrillTarget => {
  const keys = Registry.parse(path).map(segment => {
    if (typeof segment === 'string') throw new Error(`Catalog path requires id segments: ${path}`)
    return segment.id
  })
  return { branches: keys.slice(0, -1), row: keys[keys.length - 1] }
}

/** Compare facet checks as sets, regardless of click order. */
const sameChecks = (left: readonly string[], right: readonly string[]): boolean =>
  left.length === right.length && left.every(value => right.includes(value))
