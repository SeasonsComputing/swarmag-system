/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui toggle control                                                            ║
║ Semantic wrapper for the Kobalte ToggleButton primitive.                     ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits toggle control semantics without styling concerns.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiToggle          Toggle control with declared states.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiToggleProps     Toggle control props; extends UiComponentProps and filtered button attributes.
├ error           Marks the error state.
├ loading         Marks the loading state.
├ pressed         Controlled pressed state.
├ defaultPressed  Initial uncontrolled pressed state.
└ onChange        Receives pressed-state changes.
*/

import { ToggleButton } from '@kobalte/core/toggle-button'
import { omit } from '@solid-js'
import type { JSX } from '@solidjs/web'
import { controlState } from './ui-helpers.ts'
import type { UiComponent, UiComponentProps } from './ui-helpers.ts'

/** Toggle control props. */
export type UiToggleProps =
  & UiComponentProps
  & Omit<
    JSX.ButtonHTMLAttributes<HTMLButtonElement>,
    | 'disabled'
    | 'children'
    | 'class'
    | 'classList'
    | 'style'
    | 'data-ui'
    | 'data-ui-state'
  >
  & {
    disabled?: boolean
    error?: boolean
    loading?: boolean
    pressed?: boolean
    defaultPressed?: boolean
    onChange?: (pressed: boolean) => void
    class?: never
    classList?: never
    style?: never
    'data-ui'?: never
    'data-ui-state'?: never
  }

/** Toggle control with declared states. */
export const UiToggle = (props: UiToggleProps): UiComponent => {
  let toggleElement!: HTMLButtonElement
  const others = omit(
    props,
    'error',
    'loading',
    'disabled',
    'pressed',
    'defaultPressed',
    'onChange',
    'onClick'
  )
  return (
    <ToggleButton
      {...others}
      ref={toggleElement}
      data-ui='toggle'
      data-ui-state={controlState(props)}
      disabled={props.disabled || props.loading}
      pressed={props.pressed}
      defaultPressed={props.defaultPressed}
      onChange={props.onChange}
      onClick={event => {
        toggleElement.focus()
        if (typeof props.onClick === 'function') props.onClick(event)
      }}
    />
  )
}
