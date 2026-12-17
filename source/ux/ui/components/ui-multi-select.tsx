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
UiMultiSelectOverflow  Multi-select overflow behavior: hidden, fixed scroll, or fill scroll.
UiMultiSelect          Inline multi-value select control with declared states.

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
├ overflow          Hidden, fixed-height scroll, or fill scroll; defaults to hidden.
├ value             Controlled value.
├ defaultValue      Initial uncontrolled value.
└ onChange          Receives user selection changes only.
*/

import type { StringSet } from '@core/std'
import { Listbox } from '@kobalte/core/listbox'
import { createSignal } from '@solid-js'
import { controlState, uiOptionLabel } from './ui-helpers.ts'
import type { UiComponent, UiOption } from './ui-helpers.ts'

/**
 * UiMultiSelect overflow behavior. `hidden` sizes the frame to its options; `scroll-fixed` sizes
 * it as the collection frame, whatever the option count, and scrolls; `scroll-fill` takes the
 * height its field passes down and scrolls. Every frame stretches to a taller layout cell.
 */
export type UiMultiSelectOverflow = 'hidden' | 'scroll-fixed' | 'scroll-fill'

/** Multi-select control props. */
export type UiMultiSelectProps = {
  disabled?: boolean
  error?: boolean
  id?: string
  loading?: boolean
  max?: number
  name?: string
  options: ReadonlyArray<UiOption>
  overflow?: UiMultiSelectOverflow
  value?: string[]
  defaultValue?: string[]
  onChange?: (value: string[]) => void
  class?: never
  classList?: never
  style?: never
  'data-ui'?: never
  'data-ui-state'?: never
  'data-ui-overflow'?: never
}

/** Inline multi-value select control with declared states. */
export const UiMultiSelect = (props: UiMultiSelectProps): UiComponent => {
  const max = (): number => props.max ?? props.options.length
  const [selectedValue, setSelectedValue] = createSignal(props.defaultValue ?? [])
  const value = (): string[] => props.value ?? selectedValue()
  // Kobalte's Listbox has no root disabled, so a disabled or loading control disables every option.
  const optionDisabled = (option: UiOption): boolean =>
    !!props.disabled || !!props.loading
    || (max() > 1 && value().length >= max() && !value().includes(option.value))
  const handleChange = (selected: StringSet): void => {
    const nextValue = [...selected]
    if (nextValue.length === value().length && nextValue.every(item => value().includes(item))) return
    if (props.value === undefined) setSelectedValue(nextValue)
    props.onChange?.(nextValue)
  }

  return (
    <Listbox
      id={props.id ?? props.name}
      data-ui='multi-select'
      data-ui-state={controlState(props)}
      data-ui-overflow={props.overflow}
      options={props.options as UiOption[]}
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
