/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui checkbox control                                                          ║
║ Semantic wrapper for the Kobalte Checkbox primitive.                         ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits checkbox control semantics without styling concerns.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiCheckbox        Checkbox control with declared states.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiCheckboxProps   Checkbox control props; extends UiComponentProps.
├ checked         Controlled checked state.
├ defaultChecked  Initial uncontrolled checked state.
├ disabled        Disables interaction.
├ error           Marks the error state.
├ loading         Marks the loading state.
├ name            Form control name.
├ required        Marks the control as required.
├ value           Submitted form value.
└ onChange        Receives checked-state changes.
*/

import { Checkbox } from '@kobalte/core/checkbox'
import { controlState } from './ui-helpers.ts'
import type { UiComponent, UiComponentProps } from './ui-helpers.ts'

/** Checkbox control props. */
export type UiCheckboxProps = UiComponentProps & {
  checked?: boolean
  defaultChecked?: boolean
  disabled?: boolean
  error?: boolean
  loading?: boolean
  name?: string
  required?: boolean
  value?: string
  onChange?: (checked: boolean) => void
  class?: never
  classList?: never
  style?: never
  'data-ui'?: never
  'data-ui-state'?: never
}

/** Checkbox control with declared states. */
export const UiCheckbox = (props: UiCheckboxProps): UiComponent => {
  let checkboxInputElement!: HTMLInputElement
  return (
    <Checkbox
      data-ui='checkbox'
      data-ui-state={controlState(props)}
      checked={props.checked}
      defaultChecked={props.defaultChecked}
      disabled={props.disabled || props.loading}
      name={props.name}
      required={props.required}
      value={props.value}
      onChange={props.onChange}
      onClick={() => checkboxInputElement.focus()}
      validationState={props.error ? 'invalid' : undefined}
    >
      <Checkbox.Input ref={checkboxInputElement} />
      <Checkbox.Control>
        <Checkbox.Indicator />
      </Checkbox.Control>
      <Checkbox.Label>{props.children}</Checkbox.Label>
    </Checkbox>
  )
}
