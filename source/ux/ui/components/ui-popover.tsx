/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui popover control                                                           ║
║ Semantic wrapper for the Kobalte Popover primitive.                          ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits popover control semantics without styling concerns.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiPopoverTrigger  The action button that opens the popover.
UiPopover         Popover control with declared states.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiPopoverProps    Popover control props; extends UiComponentProps.
├ trigger         The action button that opens it.
├ surface         Optional liquid surface treatment.
├ open            Controlled open state.
├ defaultOpen     Initial uncontrolled open state.
├ error           Marks the error state.
├ loading         Marks the loading state.
├ disabled        Disables interaction.
└ onOpenChange    Receives open-state changes.
*/

import { Popover } from '@kobalte/core/popover'
import { UiActionButton } from './ui-action-button.tsx'
import type { UiActionButtonProps } from './ui-action-button.tsx'
import { controlState } from './ui-helpers.ts'
import type { UiComponent, UiComponentProps } from './ui-helpers.ts'

/** The action button that opens the popover; the popover owns its disabled state. */
export type UiPopoverTrigger = Pick<
  UiActionButtonProps,
  'align' | 'density' | 'icon' | 'label' | 'labelMode' | 'title'
>

/** Popover control props. */
export type UiPopoverProps = UiComponentProps & {
  trigger: UiPopoverTrigger
  surface?: 'liquid'
  open?: boolean
  defaultOpen?: boolean
  error?: boolean
  loading?: boolean
  disabled?: boolean
  onOpenChange?: (open: boolean) => void
  class?: never
  classList?: never
  style?: never
  'data-ui'?: never
  'data-ui-state'?: never
  'data-ui-variant'?: never
}

/** Popover control with declared states. */
export const UiPopover = (props: UiPopoverProps): UiComponent => {
  return (
    <Popover open={props.open} defaultOpen={props.defaultOpen} onOpenChange={props.onOpenChange}>
      <Popover.Trigger
        as={UiActionButton}
        {...props.trigger}
        disabled={props.disabled}
        loading={props.loading}
      />
      <Popover.Portal>
        <Popover.Content
          data-ui='popover'
          data-ui-variant={props.surface}
          data-ui-state={controlState(props)}
        >
          {props.children}
        </Popover.Content>
      </Popover.Portal>
    </Popover>
  )
}
