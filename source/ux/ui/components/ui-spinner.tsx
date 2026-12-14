/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui spinner control                                                           ║
║ Semantic spinner primitive.                                                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits spinner control semantics without styling concerns.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiSpinner        Spinner control with declared states.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiSpinnerProps   Spinner control props; extends UiComponentProps and filtered div attributes.
├ error          Marks the error state.
├ loading        Marks the loading state.
└ disabled       Disables interaction.
*/

import { omit } from '@solid-js'
import type { JSX } from '@solidjs/web'
import { controlState } from './ui-helpers.ts'
import type { UiComponent, UiComponentProps } from './ui-helpers.ts'

/** Spinner control props. */
export type UiSpinnerProps =
  & UiComponentProps
  & Omit<
    JSX.HTMLAttributes<HTMLDivElement>,
    | 'children'
    | 'class'
    | 'classList'
    | 'style'
    | 'role'
    | 'data-ui'
    | 'data-ui-state'
  >
  & {
    error?: boolean
    loading?: boolean
    disabled?: boolean
    class?: never
    classList?: never
    style?: never
    role?: never
    'data-ui'?: never
    'data-ui-state'?: never
  }

/** Spinner control with declared states. */
export const UiSpinner = (props: UiSpinnerProps): UiComponent => {
  const others = omit(
    props,
    'error',
    'loading',
    'disabled',
    'class',
    'classList',
    'style',
    'role',
    'data-ui',
    'data-ui-state'
  )
  return <div {...others} role='status' data-ui='spinner' data-ui-state={controlState(props)} />
}
