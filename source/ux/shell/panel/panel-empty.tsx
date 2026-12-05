/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Panel empty cue                                                              ║
║ Shared empty collection message and compact frame treatment.                 ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Shared empty collection message and compact frame treatment.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
PanelEmptyFrame  Frame list content or show its supplied empty cue.
├ when           The list has content.
├ children       List content.
├ empty          Empty-state cue.
├ variant        Optional list layout.
└ data-app       Consumer-owned styling hook.
PanelEmpty       Render a text or component message in the shared empty cue.
└ children       Empty-state message.
*/

import { Show } from '@solid-js'
import { UiLayout } from '@ux/ui'
import type { UiComponent, UiLayoutProps } from '@ux/ui'
import './panel-empty.css'

/** List frame showing its content when the caller says there is some, else the empty cue. */
export const PanelEmptyFrame = (props: {
  when: boolean
  children?: UiComponent
  empty: UiComponent
  variant?: UiLayoutProps['variant']
  'data-app'?: string
}): UiComponent => (
  <UiLayout variant={props.variant} data-app={props['data-app']} data-shell='collection-frame'>
    <Show when={props.when} fallback={props.empty}>{props.children}</Show>
  </UiLayout>
)

/** Shared empty cue: centred placeholder text. */
export const PanelEmpty = (props: { children: UiComponent }): UiComponent => (
  <p data-shell='panel-empty'>
    <span>{props.children}</span>
  </p>
)
