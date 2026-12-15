/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui time                                                                      ║
║ Segmented entry for a local clock time.                                      ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Composes Kobalte's time segments and forwards their accessible name. Unless the
consumer names an hour cycle, the clock follows Kobalte's locale.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiTime  Segmented clock time field with declared states.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiTimeProps  Kobalte time options with UI control states.
├ aria-label       Accessible name for the field and its segments.
├ aria-labelledby  IDs of elements naming the field and its segments.
├ aria-describedby IDs of elements describing the field.
├ error            Marks the error state.
└ loading          Marks the loading state and disables interaction.
*/

import { useLocale } from '@kobalte/core/i18n'
import { HiddenInput, TimeField } from '@kobalte/core/time-field'
import type { TimeFieldRootOptions, TimeFieldRootProps } from '@kobalte/core/time-field'
import { omit, Show } from '@solid-js'
import { controlState } from './ui-helpers.ts'
import type { UiComponent, UiComponentProps } from './ui-helpers.ts'

/** Time field options preserve Kobalte's clock value and change handler. */
export type UiTimeProps =
  & Omit<TimeFieldRootOptions, 'validationState'>
  & Pick<TimeFieldRootProps, 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
  & {
    error?: boolean
    loading?: boolean
  }

/** Segmented clock time field with declared states. */
export const UiTime = (props: UiTimeProps): UiComponent => {
  const options = omit(props, 'id', 'error', 'loading')
  const { locale } = useLocale()
  return (
    <TimeField
      {...options}
      hourCycle={props.hourCycle ?? localeHourCycle(locale())}
      id={props.id ?? props.name}
      disabled={props.disabled || props.loading}
      validationState={props.error ? 'invalid' : undefined}
    >
      <TimeField.Input
        aria-label={props['aria-label']}
        aria-labelledby={props['aria-labelledby']}
        aria-describedby={props['aria-describedby']}
        data-ui='time-field'
        data-ui-variant={props.readOnly ? 'read-only' : undefined}
        data-ui-state={controlState(props)}
      >
        {segment => (
          <Show when={props.readOnly} fallback={<TimeField.Segment segment={segment()} />}>
            <TimeField.Segment as={ReadOnlySegment} segment={segment()} />
          </Show>
        )}
      </TimeField.Input>
      {props.name && <HiddenInput />}
    </TimeField>
  )
}

type ReadOnlySegmentProps = UiComponentProps & {
  'data-type'?: string
  'data-placeholder'?: string
}

// Preserve Kobalte's display text without forwarding editable segment attributes or handlers.
const ReadOnlySegment = (props: ReadOnlySegmentProps): UiComponent => (
  <span data-type={props['data-type']} data-placeholder={props['data-placeholder']}>
    {props.children}
  </span>
)

// Kobalte's time field shows 24 hours unless told 12; the locale's own clock decides instead.
const localeHourCycle = (locale: string): 12 | 24 => {
  const cycle = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hourCycle
  return cycle === 'h11' || cycle === 'h12' ? 12 : 24
}
