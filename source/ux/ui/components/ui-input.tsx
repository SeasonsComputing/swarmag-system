/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui input control                                                             ║
║ Semantic wrapper for the Kobalte TextField primitive.                        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits input control semantics without styling concerns. An email or number input
renders as text with its keyboard mode: Kobalte 2.1 restores the caret on every
value it sets, and those types refuse a selection range (backlog B-66).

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
    'inputMode',
    'value',
    'defaultValue'
  )
  const stand = () => selectionLess(props.type)
  return (
    <TextField
      name={props.name}
      required={props.required}
      disabled={props.disabled || props.loading}
      readOnly={props.readOnly}
      value={props.value?.toString()}
      defaultValue={props.defaultValue?.toString()}
      validationState={props.error ? 'invalid' : undefined}
    >
      <TextField.Input
        id={props.id ?? props.name}
        {...others as TextFieldInputProps}
        type={stand() ? 'text' : props.type}
        inputmode={props.inputMode ?? stand()?.inputMode}
        autocomplete={props.autocomplete ?? stand()?.autocomplete}
        data-ui='input'
        data-ui-state={controlState(props) as string | undefined}
      />
    </TextField>
  )
}

// Email and number inputs render as text with their keyboard mode: Kobalte restores the caret
// on every value it sets, and those input types refuse a selection range.
const selectionLess = (type: UiInputProps['type']) => {
  if (type === 'email') return { inputMode: 'email' as const, autocomplete: 'email' as const }
  if (type === 'number') return { inputMode: 'decimal' as const, autocomplete: undefined }
  return undefined
}
