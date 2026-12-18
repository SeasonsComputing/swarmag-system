/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Builder aside                                                                ║
║ Expands a wrapped Builder's aside over the shell.                            ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Coordinates the Helm action with the breakpoint where the Builder columns wrap.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
createBuilderAside  Tracks the wrap point and the expanded aside.
BuilderAsideDialog  Displays the aside over the shell.
*/

import { createSignal, onCleanup, onSettled } from '@solid-js'
import { PanelClose } from '@ux/shell/panel/panel-close.tsx'
import { UiDialog, UiLayout } from '@ux/ui'
import type { UiComponent } from '@ux/ui'

import './builder-aside.css'

/** Tracks whether the aside is inline or available through the Helm. */
export const createBuilderAside = () => {
  // Keep this breakpoint aligned with the Builder columns' wrap rules.
  const query = globalThis.matchMedia('(max-width: 62rem)')
  const [wrapped, setWrapped] = createSignal(query.matches)
  const [open, setOpen] = createSignal(false)
  const sync = (): void => {
    setWrapped(query.matches)
    if (!query.matches) setOpen(false)
  }
  onSettled(() => query.addEventListener('change', sync))
  onCleanup(() => query.removeEventListener('change', sync))
  return {
    wrapped,
    open,
    expand: (): void => {
      setOpen(true)
    },
    close: (): void => {
      setOpen(false)
    }
  }
}

/** Present one Builder aside in a full-shell dialog. */
export const BuilderAsideDialog = (
  props: { label: string; close: () => void; children: UiComponent }
): UiComponent => (
  <UiDialog
    open
    label={props.label}
    size='sheet'
    surface='frameless'
    onOpenChange={open => {
      if (!open) props.close()
    }}
  >
    <UiLayout variant='block-fill' data-app='builder-aside-dialog'>
      <UiLayout variant='inline-fit' data-app='builder-aside-close'>
        <PanelClose onClick={props.close} />
      </UiLayout>
      <div data-app='builder-aside-body'>{props.children}</div>
    </UiLayout>
  </UiDialog>
)
