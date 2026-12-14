/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui toggle group control                                                      ║
║ Semantic wrapper for the Kobalte ToggleGroup primitive.                      ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits toggle-group control semantics without styling concerns.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiToggleGroup       Toggle-group control with declared states.
UiToggleItem        Toggle item control for UiToggleGroup.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiToggleGroupProps  Toggle-group control props; extends UiComponentProps.
├ disabled          Disables interaction.
├ error             Marks the error state.
├ loading           Marks the loading state.
├ value             Controlled value.
├ defaultValue      Initial uncontrolled value.
└ onChange          Receives value changes.
UiToggleItemProps   Toggle item control props; extends UiComponentProps.
├ value             Unique toggle item value.
└ disabled          Disables interaction.
*/

import { ToggleGroup } from '@kobalte/core/toggle-group'
import type { ToggleGroupItemProps, ToggleGroupRootProps } from '@kobalte/core/toggle-group'
import { type Component, createEffect, createSignal } from '@solid-js'
import { controlState } from './ui-helpers.ts'
import type { UiComponent, UiComponentProps, WithDataUi } from './ui-helpers.ts'

/** Toggle-group control props. */
export type UiToggleGroupProps<Value extends string = string> = UiComponentProps & {
  disabled?: boolean
  error?: boolean
  loading?: boolean
  value?: Value
  defaultValue?: Value
  onChange?: (value: Value) => void
  class?: never
  classList?: never
  style?: never
  'data-ui'?: never
  'data-ui-state'?: never
}

/** Toggle item control props. */
export type UiToggleItemProps<Value extends string = string> = UiComponentProps & {
  value: Value
  disabled?: boolean
  class?: never
  classList?: never
  style?: never
  'data-ui'?: never
}

const ToggleGroupRoot = ToggleGroup as Component<WithDataUi<ToggleGroupRootProps>>
const ToggleGroupItem = ToggleGroup.Item as Component<WithDataUi<ToggleGroupItemProps>>

/** Toggle-group control with declared states. */
export const UiToggleGroup = <Value extends string = string>(
  props: UiToggleGroupProps<Value>
): UiComponent => {
  const [selectedValue, setSelectedValue] = createSignal<Value | undefined>(
    () => props.value ?? props.defaultValue
  )

  createEffect(() => props.value, value => {
    if (value !== undefined) setSelectedValue(() => value)
  })

  const handleChange = (value: string | null): void => {
    if (value === null) return
    const nextValue = value as Value
    if (props.value === undefined) setSelectedValue(() => nextValue)
    props.onChange?.(nextValue)
  }

  return (
    <ToggleGroupRoot
      data-ui='toggle-group'
      data-ui-state={controlState(props)}
      disabled={props.disabled || props.loading}
      value={selectedValue()}
      onChange={handleChange}
    >
      {props.children}
    </ToggleGroupRoot>
  )
}

/** Toggle item control for UiToggleGroup. */
export const UiToggleItem = <Value extends string = string>(
  props: UiToggleItemProps<Value>
): UiComponent => {
  return (
    <ToggleGroupItem
      data-ui='toggle-item'
      value={props.value}
      disabled={props.disabled}
      onClick={e => e.currentTarget.focus()}
    >
      {props.children}
    </ToggleGroupItem>
  )
}
