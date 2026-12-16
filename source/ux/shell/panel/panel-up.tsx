/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Panel up                                                                     ║
║ The return to a Collection, placed among a panel header's trailing actions.  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Renders the one Up every panel header shows when it returns to a Collection: a
dense action with its label shown and its glyph trailing, as every trailing
control's is. The path in the title names where it goes. The host supplies what
Up does, including any check before discarding, and when it is disabled.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
PanelUpProps  Host-owned Up behavior.
├ onClick     Returns to the Collection, after any host checks.
└ disabled    Disables Up while work is in flight.
PanelUp       The panel header's return to a Collection.
*/

import { UiActionButton } from '@ux/ui'
import type { UiComponent } from '@ux/ui'

/** Host-owned Up behavior. */
export type PanelUpProps = {
  onClick: () => void
  disabled?: boolean
}

/** The panel header's return to a Collection: a dense, labelled action. */
export const PanelUp = (props: PanelUpProps): UiComponent => (
  <UiActionButton
    density='dense'
    disabled={props.disabled}
    icon='arrow-up'
    label='Up'
    labelMode='visible'
    onClick={() => props.onClick()}
  />
)
