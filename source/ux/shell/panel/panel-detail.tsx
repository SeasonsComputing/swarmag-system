/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Panel detail                                                                 ║
║ Label and value display for read-only record details.                        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Shows a value with its form label, using None for absent short values; absent
long text renders nothing, label included.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
PanelDetailProps  Labelled read-only value; extends UiComponentProps.
├ label           Field label.
└ longText        Long text; when absent, the detail is omitted.
PanelDetail       Display one labelled value.
*/

import { Show } from '@solid-js'
import { UiField } from '@ux/ui'
import type { UiComponent, UiComponentProps } from '@ux/ui'

import './panel-detail.css'

/** Label and display mode for one read-only value. */
export type PanelDetailProps = UiComponentProps & {
  label: string
  longText?: boolean
}

/** Render a label above caller-supplied content; absent long text renders nothing at all. */
export const PanelDetail = (props: PanelDetailProps): UiComponent => {
  const present = (): boolean =>
    props.children !== undefined && props.children !== null && props.children !== ''
  return (
    <Show when={present() || !props.longText}>
      <UiField variant='caption' label={props.label}>
        <div data-shell-panel='detail-value'>
          <Show when={present()} fallback='None'>
            {props.children}
          </Show>
        </div>
      </UiField>
    </Show>
  )
}
