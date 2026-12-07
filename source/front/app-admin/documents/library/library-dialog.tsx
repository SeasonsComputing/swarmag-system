/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Library dialog                                                               ║
║ Document browsing within one tonal panel.                                    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Browses Library documents. Document activation
opens a secondary window and keeps the sheet open, reporting failures locally.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
LibraryDialogProps  Sheet wiring.
└ onCancel          Close the sheet.
LibraryDialog       Document navigation.
*/

import type { Attachment } from '@domain/abstractions/common.ts'
import { api } from '@front/api/api.ts'
import { DrillNavigator } from '@front/app/shell/retrieval/drill-navigator.tsx'
import { LibraryLevels } from '@front/app/shell/retrieval/library-levels.ts'
import { createSignal } from '@solid-js'
import { PanelClose } from '@ux/shell/panel/panel-close.tsx'
import { UiLayout, UiWindow } from '@ux/ui'
import type { UiComponent } from '@ux/ui'

import './library-dialog.css'

/** Sheet close action supplied by its route. */
export type LibraryDialogProps = { onCancel: () => void }

/** Browse and activate Library documents without closing the sheet. */
export const LibraryDialog = (props: LibraryDialogProps): UiComponent => {
  const [error, setError] = createSignal('')
  const open = async (attachment: Attachment): Promise<void> => {
    setError('')
    try {
      await UiWindow.openResolved(
        async () => (await api.Attachments.link(attachment)).url,
        'Allow a secondary window to open this document.'
      )
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to open document.')
    }
  }
  const root = LibraryLevels.root(attachment => void open(attachment))
  return (
    <UiLayout variant='block-fill' data-app='library'>
      <DrillNavigator
        variant='tonal-dark'
        contextTitle='Library'
        title='Documents'
        root={root}
        feedback={error() ? { message: error(), variant: 'danger' } : null}
        hostActions={<PanelClose onClick={props.onCancel} />}
      />
    </UiLayout>
  )
}
