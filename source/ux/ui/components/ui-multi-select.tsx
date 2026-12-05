/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui multi-select control                                                      ║
║ Semantic wrapper for the Kobalte Listbox primitive.                          ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits multi-select control semantics without styling concerns.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiMultiSelect       Inline multi-value select control with declared states.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiMultiSelectProps  Multi-select control props.
├ disabled          Disables interaction.
├ error             Marks the error state.
├ id                Control element ID.
├ loading           Marks the loading state.
├ max               Most values selectable; defaults to the number of options.
├ name              Form control name.
├ options           Available options.
├ value             Controlled value.
├ defaultValue      Initial uncontrolled value.
└ onChange          Receives user selection changes only.
*/

import type { StringSet } from '@core/std'
import { Listbox } from '@kobalte/core/listbox'
import { createSignal, splitProps } from '@solid-js'
import { controlState, uiOptionLabel } from './ui-helpers.ts'
import type { UiComponent, UiOption } from './ui-helpers.ts'

/** Multi-select control props. */
export type UiMultiSelectProps = {
  disabled?: boolean
  error?: boolean
  id?: string
  loading?: boolean
  max?: number
  name?: string
  options: ReadonlyArray<UiOption>
  value?: string[]
  defaultValue?: string[]
  onChange?: (value: string[]) => void
  class?: never
  classList?: never
  style?: never
  'data-ui'?: never
  'data-ui-state'?: never
}

/** Inline multi-value select control with declared states. */
export const UiMultiSelect = (props: UiMultiSelectProps): UiComponent => {
  const [local] = splitProps(props, [
    'disabled',
    'error',
    'id',
    'loading',
    'max',
    'name',
    'options',
    'value',
    'defaultValue',
    'onChange'
  ])
  const max = (): number => local.max ?? local.options.length
  const [selectedValue, setSelectedValue] = createSignal(local.defaultValue ?? [])
  const value = (): string[] => local.value ?? selectedValue()
  // Kobalte's Listbox has no root disabled, so a disabled or loading control disables every option.
  const optionDisabled = (option: UiOption): boolean =>
    !!local.disabled || !!local.loading
    || (max() > 1 && value().length >= max() && !value().includes(option.value))
  const handleChange = (selected: StringSet): void => {
    const nextValue = [...selected]
    if (nextValue.length === value().length && nextValue.every(item => value().includes(item))) return
    if (local.value === undefined) setSelectedValue(nextValue)
    local.onChange?.(nextValue)
  }

  return (
    <Listbox
      id={local.id ?? local.name}
      data-ui='multi-select'
      data-ui-state={controlState(local)}
      options={local.options as UiOption[]}
      optionValue='value'
      optionTextValue={uiOptionLabel}
      optionDisabled={optionDisabled}
      selectionMode={max() === 1 ? 'single' : 'multiple'}
      value={value()}
      onChange={handleChange}
      renderItem={item => (
        <Listbox.Item data-ui='multi-select-item' item={item}>
          {uiOptionLabel(item.rawValue)}
        </Listbox.Item>
      )}
    />
  )
}
