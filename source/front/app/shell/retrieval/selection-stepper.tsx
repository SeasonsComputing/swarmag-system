/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Selection stepper                                                            ║
║ Previous and next checked selection, with its position as k/n.               ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Steps through the checked items of a long list, one at a time, and shows which
one is current. Renders nothing when nothing is checked. The host owns the
count, the position, and what a step reveals; the stepper owns the wrap rule
and the presentation.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
SelectionStepper       Previous and Next checked controls with the k/n count.
SelectionStepperProps  Props for the stepper.
├ count                Number of checked items; the stepper hides at zero.
├ position             Current 1-based position; 0 before the first step.
├ onPrevious           Step to the previous checked item.
└ onNext               Step to the next checked item.
stepPosition           Next 1-based position, wrapping at both ends.
*/

import { Show } from '@solid-js'
import { UiActionButton, UiLayout } from '@ux/ui'
import type { UiComponent } from '@ux/ui'

import './selection-stepper.css'

/** The stepper's count, position, and the two step callbacks. */
export type SelectionStepperProps = {
  count: () => number
  position: () => number
  onPrevious: () => void
  onNext: () => void
}

/** Previous and Next checked, with k/n; renders nothing when nothing is checked. */
export const SelectionStepper = (props: SelectionStepperProps): UiComponent => (
  <Show when={props.count() > 0}>
    <UiLayout variant='inline-fit' gap='none' data-app='selection-stepper'>
      <UiActionButton
        density='dense'
        icon='chevron-left'
        label='Previous checked'
        labelMode='hidden'
        onClick={props.onPrevious}
      />
      <span data-app='selection-stepper-count' aria-live='polite'>
        {`${Math.min(props.position(), props.count())}/${props.count()}`}
      </span>
      <UiActionButton
        density='dense'
        icon='chevron-right'
        label='Next checked'
        labelMode='hidden'
        onClick={props.onNext}
      />
    </UiLayout>
  </Show>
)

/** The next 1-based position stepping from a position, wrapping at both ends; 0 when count is 0. */
export const stepPosition = (position: number, count: number, direction: -1 | 1): number => {
  if (count === 0) return 0
  const at = Math.min(position, count)
  if (direction === 1) return at >= count ? 1 : at + 1
  return at <= 1 ? count : at - 1
}
