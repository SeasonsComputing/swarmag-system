/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Lister                                                                       ║
║ Standalone Collection sheet with consumer-owned activation.                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Presents a Collection alone with panel-owned context and Close. Activations run one at a time,
with failures reported in the Collection, and Close waits for the one in
flight. Hosts route their Lister through Routes.sheet and decide what
activating an Item does.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
ListerProps    Props for a standalone Collection sheet.
├ onCancel     Closes the sheet.
├ provider     Collection projection and loading provider.
├ activate     Performs the consumer's Item activation.
├ actions      Optional heading actions before Close.
├ rowActions   Optional actions for each Item.
└ emptyAction  Optional action an empty Collection offers in its message.
Lister         Standalone Collection sheet.
*/

import type { Instance } from '@core/std'
import { createSignal } from '@solid-js'
import { PanelClose } from '@ux/shell/panel/panel-close.tsx'
import type { PanelEmptyAction } from '@ux/shell/panel/panel-empty.tsx'
import type { UiComponent } from '@ux/ui'
import type { CollectionContract } from './collection-contract.ts'
import { CollectionTable } from './collection-table.tsx'

/** Props for a workbench that presents a standalone list. */
export type ListerProps<T extends Instance> = {
  onCancel: () => void
  provider: CollectionContract<T>
  activate: (item: T) => void | Promise<void>
  actions?: UiComponent
  rowActions?: (item: T) => UiComponent
  emptyAction?: PanelEmptyAction
}

/** Presents a standalone Collection with consumer-owned Item activation. */
export const Lister = <T extends Instance>(props: ListerProps<T>): UiComponent => {
  const [pending, setPending] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)

  const activate = async (item: T): Promise<void> => {
    if (pending()) return
    setPending(true)
    setError(null)
    try {
      await props.activate(item)
    } catch (error) {
      setError(
        error instanceof Error ? error.message : `${props.provider.entityLabel} activation failed.`
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <CollectionTable
      variant='tonal-dark'
      contextTitle={props.provider.formTitle}
      provider={props.provider}
      activate={item => void activate(item)}
      error={error()}
      renderActions={props.rowActions}
      emptyAction={props.emptyAction}
      headingActions={
        <>
          {props.actions}
          <PanelClose
            disabled={pending()}
            onClick={() => {
              if (!pending()) props.onCancel()
            }}
          />
        </>
      }
    />
  )
}
