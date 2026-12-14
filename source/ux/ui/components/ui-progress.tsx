/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui progress control                                                          ║
║ Semantic wrapper for the Kobalte Progress primitive.                         ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits progress control semantics without styling concerns.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiProgress       Progress control with declared states.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiProgressProps  Progress control props; extends UiComponentProps.
├ label          Accessible progress label.
├ value          Current progress value.
├ minValue       Lower progress bound.
├ maxValue       Upper progress bound.
├ error          Marks the error state.
├ loading        Marks the loading state.
└ disabled       Disables interaction.
*/

import { Progress } from '@kobalte/core/progress'
import { controlState } from './ui-helpers.ts'
import type { UiComponent, UiComponentProps } from './ui-helpers.ts'

/** Progress control props. */
export type UiProgressProps = UiComponentProps & {
  label?: string
  value?: number
  minValue?: number
  maxValue?: number
  error?: boolean
  loading?: boolean
  disabled?: boolean
  class?: never
  classList?: never
  style?: never
  'data-ui'?: never
  'data-ui-state'?: never
}

/** Progress control with declared states. */
export const UiProgress = (props: UiProgressProps): UiComponent => {
  return (
    <Progress
      data-ui='progress'
      data-ui-state={controlState(props)}
      aria-label={props.label}
      value={props.value ?? 0}
      minValue={props.minValue ?? 0}
      maxValue={props.maxValue ?? 100}
    >
      <Progress.Track data-ui='progress-track'>
        <Progress.Fill data-ui='progress-fill' />
      </Progress.Track>
      {props.children}
    </Progress>
  )
}
