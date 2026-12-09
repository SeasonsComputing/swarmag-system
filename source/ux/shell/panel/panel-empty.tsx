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
PanelEmptyAction An empty list's action and its purpose.
PanelEmpty       Render a text or component message in the shared empty cue.
├ children       Empty-state message.
└ action         Optional action offered in the message, where the eye already is: Press, the
                 button, then its purpose (`to create the first note.`).
*/

import { Show } from '@solid-js'
import { UiActionButton, UiLayout } from '@ux/ui'
import type { UiActionButtonProps, UiComponent, UiLayoutProps } from '@ux/ui'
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

/** An empty list's action and what pressing it does. */
export type PanelEmptyAction =
  & Pick<UiActionButtonProps, 'icon' | 'label' | 'onClick' | 'disabled'>
  & { purpose: string }

/** Shared empty cue: centred placeholder text, offering the list's action in it when given. */
export const PanelEmpty = (props: {
  children: UiComponent
  action?: PanelEmptyAction
}): UiComponent => (
  <p data-shell='panel-empty'>
    <span>
      {props.children}
      <Show when={props.action}>&#32;Press</Show>
    </span>
    <Show when={props.action}>
      {action => (
        <>
          <UiActionButton
            align='start'
            density='dense'
            icon={action().icon}
            label={action().label}
            labelMode='visible'
            disabled={action().disabled}
            onClick={action().onClick}
          />
          <span>{action().purpose}</span>
        </>
      )}
    </Show>
  </p>
)
