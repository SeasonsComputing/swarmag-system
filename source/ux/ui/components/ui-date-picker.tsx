/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui date picker                                                               ║
║ Single-date selection with a calendar popover.                               ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Composes Kobalte's date picker and calendar for a single calendar date.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiDatePicker  Single-date picker with declared states.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiDatePickerProps  Kobalte single-selection options with UI control states.
├ placeholder         Text shown when no date is selected.
├ previousMonthLabel  Accessible label for the previous month action.
├ nextMonthLabel      Accessible label for the next month action.
├ error               Marks the error state.
└ loading             Marks the loading state and disables interaction.
*/

import { DatePicker } from '@kobalte/core/date-picker'
import type { DatePickerRootOptions, DatePickerTriggerProps } from '@kobalte/core/date-picker'
import { For, omit, Show } from '@solid-js'
import { UiActionButton } from './ui-action-button.tsx'
import { controlState } from './ui-helpers.ts'
import type { UiComponent } from './ui-helpers.ts'
import { UiIcon } from './ui-icon.tsx'

/** Date picker options preserve Kobalte's single-date value and change handler. */
export type UiDatePickerProps =
  & Omit<
    Extract<DatePickerRootOptions, { selectionMode: 'single' }>,
    'selectionMode' | 'children' | 'validationState'
  >
  & Pick<DatePickerTriggerProps, 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
  & {
    placeholder?: string
    previousMonthLabel?: string
    nextMonthLabel?: string
    error?: boolean
    loading?: boolean
  }

/** Single-date picker with a labelable trigger and keyboard-operable calendar. */
export const UiDatePicker = (props: UiDatePickerProps): UiComponent => {
  const options = omit(
    props,
    'id',
    'placeholder',
    'previousMonthLabel',
    'nextMonthLabel',
    'error',
    'loading',
    'aria-label',
    'aria-labelledby',
    'aria-describedby'
  )
  return (
    <DatePicker
      {...options}
      selectionMode='single'
      open={props.readOnly ? false : props.open}
      defaultOpen={props.readOnly ? false : props.defaultOpen}
      disabled={props.disabled || props.loading}
      validationState={props.error ? 'invalid' : undefined}
    >
      <Show
        when={props.readOnly}
        fallback={
          <DatePicker.Trigger
            id={props.id ?? props.name}
            aria-label={props['aria-label']}
            aria-labelledby={props['aria-labelledby']}
            aria-describedby={props['aria-describedby']}
            aria-invalid={props.error ? 'true' : undefined}
            data-ui='date-picker'
            data-ui-state={controlState(props)}
          >
            <DatePicker.Value>{props.placeholder ?? 'Select date'}</DatePicker.Value>
            <UiIcon name='calendar' />
          </DatePicker.Trigger>
        }
      >
        <output
          id={props.id ?? props.name}
          aria-label={props['aria-label']}
          aria-labelledby={props['aria-labelledby']}
          aria-describedby={props['aria-describedby']}
          data-ui='date-picker'
          data-ui-variant='read-only'
        >
          <DatePicker.Value>{props.placeholder ?? 'No date selected'}</DatePicker.Value>
        </output>
      </Show>
      <DatePickerCalendar
        previousMonthLabel={props.previousMonthLabel}
        nextMonthLabel={props.nextMonthLabel}
      />
    </DatePicker>
  )
}

// Six rows keep the popover height stable as the visible month changes.
const WEEK_INDEXES = [0, 1, 2, 3, 4, 5] as const

const DatePickerCalendar = (
  props: Pick<UiDatePickerProps, 'previousMonthLabel' | 'nextMonthLabel'>
): UiComponent => (
  <DatePicker.Portal>
    <DatePicker.Content data-ui='popover' data-ui-variant='date-picker'>
      <DatePicker.Calendar>
        <DatePicker.CalendarHeader data-ui='date-picker-header'>
          <DatePicker.CalendarPrevTrigger
            as={UiActionButton}
            icon='arrow-left'
            label={props.previousMonthLabel ?? 'Previous month'}
            labelMode='hidden'
            decoration='ring'
            density='dense'
          />
          <DatePicker.CalendarHeading data-ui='date-picker-heading' />
          <DatePicker.CalendarNextTrigger
            as={UiActionButton}
            icon='arrow-right'
            label={props.nextMonthLabel ?? 'Next month'}
            labelMode='hidden'
            decoration='ring'
            density='dense'
          />
        </DatePicker.CalendarHeader>
        <DatePicker.CalendarGrid data-ui='date-picker-grid' weekDayFormat='short'>
          <DatePicker.CalendarGridHeader>
            <DatePicker.CalendarGridHeaderRow>
              {day => <DatePicker.CalendarGridHeaderCell>{day()}</DatePicker.CalendarGridHeaderCell>}
            </DatePicker.CalendarGridHeaderRow>
          </DatePicker.CalendarGridHeader>
          <tbody>
            <For each={WEEK_INDEXES}>
              {week => (
                <DatePicker.CalendarGridBodyRow weekIndex={week}>
                  {date => (
                    <Show when={date()} fallback={<td />}>
                      {day => (
                        <DatePicker.CalendarGridBodyCell date={day()}>
                          <DatePicker.CalendarGridBodyCellTrigger data-ui='date-picker-day' />
                        </DatePicker.CalendarGridBodyCell>
                      )}
                    </Show>
                  )}
                </DatePicker.CalendarGridBodyRow>
              )}
            </For>
          </tbody>
        </DatePicker.CalendarGrid>
      </DatePicker.Calendar>
    </DatePicker.Content>
  </DatePicker.Portal>
)
