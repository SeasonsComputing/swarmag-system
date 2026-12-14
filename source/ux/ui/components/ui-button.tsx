/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui button control                                                            ║
║ Semantic wrapper for the Kobalte Button primitive.                           ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits button control semantics without styling concerns.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiButtonVariant    Button variants declared by the design language.
UiButton           Button control with declared variants and states.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiButtonProps      Button control props; extends UiComponentProps and filtered button attributes.
├ variant          Declared visual variant.
├ error            Marks the error state.
└ loading          Marks the loading state.
*/

import { Button } from '@kobalte/core/button'
import { omit } from '@solid-js'
import type { JSX } from '@solidjs/web'
import { controlState } from './ui-helpers.ts'
import type { UiComponent, UiComponentProps } from './ui-helpers.ts'

/** Button variants declared by the design language. */
export type UiButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

/** Button control props. */
export type UiButtonProps =
  & UiComponentProps
  & Omit<
    JSX.ButtonHTMLAttributes<HTMLButtonElement>,
    | 'disabled'
    | 'tabindex'
    | 'type'
    | 'children'
    | 'class'
    | 'classList'
    | 'style'
    | 'data-ui'
    | 'data-ui-variant'
    | 'data-ui-state'
  >
  & {
    variant?: UiButtonVariant
    disabled?: boolean
    tabIndex?: number | string
    type?: 'button' | 'reset' | 'menu' | 'submit'
    error?: boolean
    loading?: boolean
    class?: never
    classList?: never
    style?: never
    'data-ui'?: never
    'data-ui-variant'?: never
    'data-ui-state'?: never
  }

/** Button control with declared variants and states. */
export const UiButton = (props: UiButtonProps): UiComponent => {
  const others = omit(
    props,
    'variant',
    'error',
    'loading',
    'disabled',
    'tabIndex',
    'class',
    'classList',
    'style',
    'data-ui',
    'data-ui-variant',
    'data-ui-state'
  )
  const isDisabled = () => props.disabled || props.loading
  return (
    <Button
      {...others}
      data-ui='button'
      data-ui-variant={props.variant}
      data-ui-state={controlState(props)}
      disabled={isDisabled()}
      tabindex={isDisabled() ? -1 : props.tabIndex}
    />
  )
}
