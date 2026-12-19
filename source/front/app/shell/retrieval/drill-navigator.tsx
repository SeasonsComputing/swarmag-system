/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Drill navigator                                                              ║
║ Declared nested levels and leaf activation within a panel.                   ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Presents declared levels, retaining the path and Up control at every depth.
Leaf activation runs onChoose before the leaf's action.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
DrillLevel           One level's columns, rows, and empty text.
├ column             Main column heading.
├ detail             Optional detail heading.
├ empty              Empty-level message.
├ load               Read the rows.
├ rows               Optional live rows instead of asynchronous loading.
├ enter              Notify the consumer when this level becomes active.
└ path               Optional reactive breadcrumb labels.
DrillRow             Branch or leaf.
DrillRowAction       Independent row action callback.
DrillRowBase         Shared row presentation.
├ key                Optional stable key naming the row in a DrillTarget.
├ label              Row text.
├ pill               Optional badge left of the label.
├ subtitle           Optional second line under the label.
├ detail             Optional detail text.
├ checked            Optional reactive checked state.
├ selected           Optional reactive selected state.
└ action             Optional independent row action.
DrillBranch          Opens a level; extends DrillRowBase.
└ open               Produce the child level.
DrillLeaf            Activates an item; extends DrillRowBase.
└ choose             Run the consumer's action.
DrillTarget          Where to go: branch keys from the root, then the row.
├ branches           Branch keys to open, in order from the root.
└ row                Key of the row to select.
revealLevels         Open each branch by key; returns the level stack.
DrillNavigatorProps  Navigation inputs.
├ title              Root heading and path title.
├ contextTitle       Optional workbench context above the title.
├ hostActions        Host-owned actions beside navigation.
├ returnAction       Optional presentation for the return action.
├ toolbar            Optional panel-local controls above the document body.
├ feedback           Host operation feedback.
├ root               First level.
├ onChoose           Run before a leaf's action.
├ navigate           Optional host guard for selection and navigation.
└ variant            Panel surface treatment.
DrillNavigator       Navigate levels within the host's surface.
*/

import { createSignal, Show } from '@solid-js'
import type { DrillHostContext, DrillReturnControl } from '@ux/shell/panel/drill-contract.ts'
import { DrillDown } from '@ux/shell/panel/drill-down.tsx'
import type { PanelFeedback } from '@ux/shell/panel/panel-contract.ts'
import { PanelHeaderTitle } from '@ux/shell/panel/panel-header-title.tsx'
import { PanelList } from '@ux/shell/panel/panel-list.tsx'
import { PanelUp } from '@ux/shell/panel/panel-up.tsx'
import { UiActionButton, UiAlert, UiLayout } from '@ux/ui'
import type { UiActionButtonProps, UiBadgeColor, UiComponent } from '@ux/ui'
import type { UiCardProps } from '@ux/ui/components/ui-card.tsx'
import { DrillLevelTable } from './drill-level-table.tsx'

import './drill-navigator.css'

/** One level of a picker: its column headings, its rows, and what an empty level says. */
export type DrillLevel = {
  column: string
  detail?: string
  empty: string
  load: () => Promise<readonly DrillRow[]>
  rows?: () => readonly DrillRow[]
  enter?: () => void
  path?: () => readonly string[]
}

/** One row: a row that opens drills deeper and shows the arrow; a row that chooses ends it. */
export type DrillRow = DrillBranch | DrillLeaf

/** What every row shows. */
export type DrillRowBase = {
  key?: string
  label: string
  pill?: { label: string; color: UiBadgeColor }
  subtitle?: string
  detail?: string
  checked?: () => boolean
  selected?: () => boolean
  action?: DrillRowAction
}

/** Independent row action with a consumer callback; the table owns event propagation. */
export type DrillRowAction = Omit<UiActionButtonProps, 'onClick'> & { onClick: () => void }

/** A row that drills into another level; it shows the arrow. */
export type DrillBranch = DrillRowBase & { open: () => DrillLevel }

/** A row that chooses; choosing runs the consumer action. */
export type DrillLeaf = DrillRowBase & { choose: () => void }

/** Where to go: the branch keys to open from the root, then the row to select. */
export type DrillTarget = { branches: readonly string[]; row: string }

/**
 * Opens each branch by key from the root, awaiting each level's load; returns the level stack.
 * Each opened level takes its branch label as its column, as a picker's drill does.
 * @throws when a branch key names no branch in its level.
 */
export const revealLevels = async (
  root: DrillLevel,
  target: DrillTarget
): Promise<readonly DrillLevel[]> => {
  const opened: DrillLevel[] = []
  let level = root
  for (const key of target.branches) {
    const rows = level.rows ? level.rows() : await level.load()
    const branch = rows.find((row): row is DrillBranch => 'open' in row && row.key === key)
    if (!branch) throw new Error(`Drill branch "${key}" was not found.`)
    level = { ...branch.open(), column: branch.label }
    opened.push(level)
  }
  return [root, ...opened]
}

/** Navigation inputs and the optional action before a leaf chooses. */
export type DrillNavigatorProps = {
  title: string
  contextTitle?: string
  hostActions?: UiComponent
  returnAction?: DrillReturnControl['returnAction']
  toolbar?: UiComponent
  feedback?: PanelFeedback | null
  root: DrillLevel
  onChoose?: () => void
  navigate?: (action: () => void) => void
  variant?: UiCardProps['variant']
}

/** Walk declared levels without owning a dialog. */
export const DrillNavigator = (props: DrillNavigatorProps): UiComponent => {
  const [drillReturn, setDrillReturn] = createSignal<DrillReturnControl | null>(null, {
    ownedWrite: true
  })
  // The card's header owns the drill return in its trailing slot.
  const context: DrillHostContext = {
    registerDrillReturn: control => setDrillReturn(() => control)
  }
  const [activeLevel, setActiveLevel] = createSignal(props.root)
  const navigate = (action: () => void): void => props.navigate ? props.navigate(action) : action()
  const path = (): readonly string[] | undefined => {
    const control = drillReturn()
    return control ? (activeLevel().path?.() ?? control.path()) : undefined
  }
  return (
    <PanelList
      variant={props.variant}
      toolbar={props.toolbar}
      header={{
        contextTitle: props.contextTitle,
        leading: <PanelHeaderTitle title={props.title} path={path()} />,
        trailing: (
          <UiLayout variant='inline-fit'>
            <Show when={drillReturn()}>
              {control => {
                const goBack = () => navigate(control().returnToIndex)
                return (
                  <Show when={props.returnAction} fallback={<PanelUp onClick={goBack} />}>
                    {action => <UiActionButton {...action()} onClick={goBack} />}
                  </Show>
                )
              }}
            </Show>
            {props.hostActions}
          </UiLayout>
        )
      }}
    >
      <Show when={props.feedback}>
        {feedback => <UiAlert variant={feedback().variant}>{feedback().message}</UiAlert>}
      </Show>
      <DrillDown
        axis='inline'
        rootTitle={props.title}
        context={context}
        root={drill => (
          <DrillLevelTable
            level={props.root}
            drill={drill}
            onChoose={props.onChoose}
            navigate={navigate}
            active={() => drillReturn() === null}
            onActive={level => setActiveLevel(level)}
          />
        )}
      />
    </PanelList>
  )
}
