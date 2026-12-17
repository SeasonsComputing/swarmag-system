/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui select control                                                            ║
║ Semantic wrapper for the Kobalte Select primitive.                           ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits select control semantics without styling concerns.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiSingleSelectOverflow  Single-select popup overflow behavior: hidden or fixed scroll.
UiSingleSelect          Single-value select control with declared states.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiSingleSelectProps  Select control props.
├ disabled           Disables interaction.
├ error              Marks the error state.
├ id                 Control element ID.
├ name               Form control name.
├ loading            Marks the loading state.
├ options            Available options.
├ overflow           Hidden or fixed-height popup scroll; defaults to hidden.
├ value              Controlled value.
├ defaultValue       Initial uncontrolled value.
├ onChange           Receives value changes.
└ placeholder        Text shown when no option is selected.
*/

import { Select, type SelectRootItemComponentProps } from '@kobalte/core/select'
import { controlState, uiOptionLabel } from './ui-helpers.ts'
import type { UiComponent, UiOption } from './ui-helpers.ts'

/**
 * UiSingleSelect popup overflow behavior. `hidden` keeps the popup at its natural height;
 * `scroll-fixed` bounds it at the collection frame's height and scrolls, while fewer options keep
 * it short.
 */
export type UiSingleSelectOverflow = 'hidden' | 'scroll-fixed'

/** Select control props. */
export type UiSingleSelectProps = {
  disabled?: boolean
  error?: boolean
  id?: string
  name?: string
  loading?: boolean
  options: ReadonlyArray<UiOption>
  overflow?: UiSingleSelectOverflow
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  placeholder?: string
  class?: never
  classList?: never
  style?: never
  'data-ui'?: never
  'data-ui-state'?: never
  'data-ui-overflow'?: never
}

/** Single-value select control with declared states. */
export const UiSingleSelect = (props: UiSingleSelectProps): UiComponent => {
  const handleChange = (option: UiOption | null): void => {
    if (option === null) return
    props.onChange?.(option.value)
  }

  return (
    <Select
      name={props.name}
      options={props.options as UiOption[]}
      optionValue='value'
      optionTextValue={uiOptionLabel}
      disabled={props.disabled || props.loading}
      validationState={props.error ? 'invalid' : undefined}
      placeholder={props.placeholder}
      disallowEmptySelection
      gutter={4}
      modal={false}
      {...(props.value === undefined
        ? {}
        : { value: props.options.find(o => o.value === props.value) ?? null })}
      defaultValue={props.options.find(o => o.value === props.defaultValue)}
      onChange={handleChange}
      itemComponent={(item: SelectRootItemComponentProps<UiOption>) => (
        <Select.Item data-ui='single-select-item' item={item.item}>
          {uiOptionLabel(item.item.rawValue)}
        </Select.Item>
      )}
    >
      <Select.Trigger
        id={props.id ?? props.name}
        type='button'
        data-ui='single-select'
        data-ui-state={controlState(props)}
      >
        <Select.Value<UiOption>>
          {state =>
            state.selectedOption() ? uiOptionLabel(state.selectedOption()!) : (props.placeholder ?? '')}
        </Select.Value>
        <Select.Icon data-ui='single-select-icon'>
          <span data-ui='single-select-icon-glyph' />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content data-ui='single-select-content' data-ui-overflow={props.overflow}>
          <Select.Listbox autofocus />
        </Select.Content>
      </Select.Portal>
    </Select>
  )
}
