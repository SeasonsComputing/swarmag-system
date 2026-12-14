/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui alert control                                                             ║
║ Semantic alert primitive.                                                    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits alert control semantics without styling concerns.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiAlertVariant     Alert variants declared by the design language.
UiAlert            Alert control with declared states.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiAlertProps       Alert control props; extends UiComponentProps and filtered div attributes.
├ variant          Declared visual variant.
├ icon             Leading icon; the message then aligns to the start.
├ error            Marks the error state.
├ loading          Marks the loading state.
└ disabled         Disables interaction.
*/

import { omit, Show } from '@solid-js'
import type { JSX } from '@solidjs/web'
import { controlState } from './ui-helpers.ts'
import type { UiComponent, UiComponentProps } from './ui-helpers.ts'
import { UiIcon } from './ui-icon.tsx'

/** Alert variants declared by the design language. */
export type UiAlertVariant = 'success' | 'warning' | 'danger' | 'info'

/** Alert control props. */
export type UiAlertProps =
  & UiComponentProps
  & Omit<
    JSX.HTMLAttributes<HTMLDivElement>,
    | 'children'
    | 'class'
    | 'classList'
    | 'style'
    | 'role'
    | 'data-ui'
    | 'data-ui-variant'
    | 'data-ui-state'
    | 'data-ui-icon'
  >
  & {
    variant?: UiAlertVariant
    /** Leading icon name; the message then aligns to the start. */
    icon?: string
    error?: boolean
    loading?: boolean
    disabled?: boolean
    class?: never
    classList?: never
    style?: never
    role?: never
    'data-ui'?: never
    'data-ui-variant'?: never
    'data-ui-state'?: never
    'data-ui-icon'?: never
  }

/** Alert control with declared states. */
export const UiAlert = (props: UiAlertProps): UiComponent => {
  const others = omit(
    props,
    'variant',
    'icon',
    'children',
    'error',
    'loading',
    'disabled',
    'class',
    'classList',
    'style',
    'role',
    'data-ui',
    'data-ui-variant',
    'data-ui-state',
    'data-ui-icon'
  )
  return (
    <div
      {...others}
      role='alert'
      data-ui='alert'
      data-ui-variant={props.variant}
      data-ui-state={controlState(props)}
      data-ui-icon={props.icon ? '' : undefined}
    >
      <Show when={props.icon} fallback={props.children}>
        {icon => (
          <>
            <UiIcon name={icon()} />
            <span>{props.children}</span>
          </>
        )}
      </Show>
    </div>
  )
}
