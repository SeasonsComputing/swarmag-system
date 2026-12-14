/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui text area control                                                         ║
║ Semantic wrapper for the Kobalte TextField primitive.                        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits text area control semantics without styling concerns.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiTextArea       Multiline input control with declared states.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiTextAreaProps  Text area control props; extends filtered textarea attributes.
├ error          Marks the error state.
└ loading        Marks the loading state.
*/

import { TextField, type TextFieldTextAreaProps } from '@kobalte/core/text-field'
import { omit } from '@solid-js'
import type { JSX } from '@solidjs/web'
import { controlState, type UiComponent } from './ui-helpers.ts'

/** Text area control props. */
export type UiTextAreaProps =
  & Omit<
    JSX.TextareaHTMLAttributes<HTMLTextAreaElement>,
    | 'id'
    | 'name'
    | 'disabled'
    | 'required'
    | 'readonly'
    | 'class'
    | 'classList'
    | 'style'
    | 'data-ui'
    | 'data-ui-state'
  >
  & {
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

/** Multiline input control with declared states. */
export const UiTextArea = (props: UiTextAreaProps): UiComponent => {
  const others = omit(
    props,
    'error',
    'loading',
    'disabled',
    'id',
    'name',
    'rows',
    'required',
    'readOnly'
  )
  return (
    <TextField
      name={props.name}
      required={props.required}
      disabled={props.disabled || props.loading}
      readOnly={props.readOnly}
      validationState={props.error ? 'invalid' : undefined}
    >
      <TextField.TextArea
        id={props.id ?? props.name}
        rows={props.rows}
        {...others as TextFieldTextAreaProps}
        data-ui='textarea'
        data-ui-state={controlState(props) as string | undefined}
      />
    </TextField>
  )
}
