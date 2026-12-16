/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Collection panel                                                             ║
║ Shared bounded collection list panel for drill-down surfaces.                ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Renders a bounded collection frame with a table of activatable rows, a fixed
New action, an empty state, and mandatory confirmation for row removal. New
opens the item its creator returns, at the end of the collection; the panel
never reads the collection back to find what was just created.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
CollectionPanelProps  Props for CollectionPanel.
CollectionPanel       Render a bounded collection list panel.
*/

import { createSignal, For, Show } from '@solid-js'
import type { UiComponent } from '@ux/ui'
import {
  UiActionButton,
  UiConfirmDialog,
  UiFieldset,
  UiTable,
  UiTableBody,
  UiTableCell,
  UiTableHeader,
  UiTableRow
} from '@ux/ui'
import type { DrillContract, DrillPanelContext } from './drill-contract.ts'
import { PanelEmpty } from './panel-empty.tsx'

import './collection-panel.css'

/** Props for the shared bounded collection list panel. */
export type CollectionPanelProps<T> = {
  legend: string
  itemColumn: string
  items: () => readonly T[]
  label: (item: T, index: number) => string
  renderLabel?: (item: T, index: number) => UiComponent
  empty: { message: string; purpose: string }
  /** Creates the pending item and returns it; New opens what it returns. */
  onNew: () => T
  onRemove: (index: number) => void
  confirmRemove: (item: T, index: number) => { title: string; message: string }
  renderItem: (item: T, index: number, context: DrillPanelContext) => UiComponent
  drill: DrillContract
}

/** Pending destructive row action copy captured when removal is requested. */
type PendingRemove<T> = {
  index: number
  title: string
  message: string
}

/** Renders a collection list panel whose rows open item panels through a drill host. */
export const CollectionPanel = <T extends unknown>(props: CollectionPanelProps<T>): UiComponent => {
  const [pendingRemove, setPendingRemove] = createSignal<PendingRemove<T> | null>(null)
  const openItem = (item: T, index: number): void => {
    props.drill.open(
      context => props.renderItem(item, index, context),
      props.label(item, index),
      props.itemColumn
    )
  }
  const addItem = (): void => {
    const index = props.items().length
    openItem(props.onNew(), index)
  }
  const requestRemove = (item: T, index: number): void => {
    setPendingRemove({ index, ...props.confirmRemove(item, index) })
  }
  const confirmRemove = (): void => {
    const target = pendingRemove()
    if (!target) return
    props.onRemove(target.index)
    setPendingRemove(null)
  }

  return (
    <div data-shell='collection-panel'>
      <UiFieldset legend={props.legend}>
        <div data-shell='collection-panel-action'>
          <UiActionButton
            align='start'
            density='dense'
            icon='plus'
            label='New'
            labelMode='visible'
            onClick={addItem}
          />
        </div>
        <div data-shell='collection-frame' data-shell-collection-body>
          <Show
            when={props.items().length > 0}
            fallback={
              <PanelEmpty
                action={{ icon: 'plus', label: 'New', onClick: addItem, purpose: props.empty.purpose }}
              >
                {props.empty.message}
              </PanelEmpty>
            }
          >
            <UiTable>
              <UiTableHeader>
                <UiTableCell>{props.itemColumn}</UiTableCell>
                <UiTableCell align='end'>Actions</UiTableCell>
              </UiTableHeader>
              <UiTableBody>
                <For each={props.items()}>
                  {(item, index) => (
                    <UiTableRow onActivate={() => openItem(item, index())}>
                      <UiTableCell data-shell='collection-item' title={props.label(item, index())}>
                        {props.renderLabel
                          ? props.renderLabel(item, index())
                          : props.label(item, index())}
                      </UiTableCell>
                      <UiTableCell align='end'>
                        <UiActionButton
                          density='dense'
                          icon='trash'
                          label={`Delete ${props.label(item, index())}`}
                          onClick={event => {
                            event.stopPropagation()
                            requestRemove(item, index())
                          }}
                        />
                      </UiTableCell>
                    </UiTableRow>
                  )}
                </For>
              </UiTableBody>
            </UiTable>
          </Show>
        </div>
      </UiFieldset>
      <Show when={pendingRemove()}>
        {target => (
          <UiConfirmDialog
            title={target().title}
            message={target().message}
            action={{ label: 'Delete' }}
            onConfirm={confirmRemove}
            onCancel={() => setPendingRemove(null)}
          />
        )}
      </Show>
    </div>
  )
}
