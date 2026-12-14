/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui input control                                                             ║
║ Semantic wrapper for the Kobalte TextField primitive.                        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits input control semantics without styling concerns.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiInput          Text input control with declared states.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiInputProps     Input control props; extends filtered input attributes.
├ error          Marks the error state.
└ loading        Marks the loading state.
*/

import { TextField, type TextFieldInputProps } from '@kobalte/core/text-field'
import { omit } from '@solid-js'
import type { JSX } from '@solidjs/web'
import { controlState, type UiComponent } from './ui-helpers.ts'

/** Input control props. */
export type UiInputProps =
  & Omit<
    JSX.InputHTMLAttributes<HTMLInputElement>,
    | 'id'
    | 'name'
    | 'disabled'
    | 'required'
    | 'readonly'
    | 'inputmode'
    | 'class'
    | 'classList'
    | 'style'
    | 'data-ui'
    | 'data-ui-state'
  >
  & {
    inputMode?: JSX.InputHTMLAttributes<HTMLInputElement>['inputmode']
    id?: string
    name?: string
    disabled?: boolean
    required?: boolean
    readOnly?: boolean
    error?: boolean
    loading?: boolean
    class?: never
    classList?: never
    style?: never
    'data-ui'?: never
    'data-ui-state'?: never
  }

/** Text input control with declared states. */
export const UiInput = (props: UiInputProps): UiComponent => {
  const others = omit(
    props,
    'error',
    'loading',
    'disabled',
    'id',
    'name',
    'required',
    'readOnly',
    'inputMode'
  )
  return (
    <TextField
      name={props.name}
      required={props.required}
      disabled={props.disabled || props.loading}
      readOnly={props.readOnly}
      validationState={props.error ? 'invalid' : undefined}
    >
      <TextField.Input
        id={props.id ?? props.name}
        {...others as TextFieldInputProps}
        inputmode={props.inputMode}
        data-ui='input'
        data-ui-state={controlState(props) as string | undefined}
      />
    </TextField>
  )
}
