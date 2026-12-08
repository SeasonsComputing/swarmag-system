/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Panel detail                                                                 ║
║ Label and value display for read-only record details.                        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Shows a value with its form label; an absent value renders nothing.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
PanelDetailProps  Labelled read-only value; extends UiComponentProps.
└ label           Field label.
PanelDetail       Display one labelled value.
*/

import { Show } from '@solid-js'
import { UiField } from '@ux/ui'
import type { UiComponent, UiComponentProps } from '@ux/ui'

import './panel-detail.css'

/** Label for one read-only value. */
export type PanelDetailProps = UiComponentProps & {
  label: string
}

/** Render a label above caller-supplied content; an absent value renders nothing at all. */
export const PanelDetail = (props: PanelDetailProps): UiComponent => {
  const present = (): boolean =>
    props.children !== undefined && props.children !== null && props.children !== ''
  return (
    <Show when={present()}>
      <UiField variant='caption' label={props.label}>
        <div data-shell-panel='detail-value'>{props.children}</div>
      </UiField>
    </Show>
  )
}
