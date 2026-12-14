/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui separator control                                                         ║
║ Semantic wrapper for the Kobalte Separator primitive.                        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits separator control semantics without styling concerns.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiSeparator       Separator control with declared states.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiSeparatorProps  Separator control props; extends UiComponentProps and filtered HTML attributes.
├ error           Marks the error state.
├ loading         Marks the loading state.
└ disabled        Disables interaction.
*/

import { Separator } from '@kobalte/core/separator'
import { omit } from '@solid-js'
import type { JSX } from '@solidjs/web'
import { controlState } from './ui-helpers.ts'
import type { UiComponent, UiComponentProps } from './ui-helpers.ts'

/** Separator control props. */
export type UiSeparatorProps =
  & UiComponentProps
  & Omit<
    JSX.HTMLAttributes<HTMLElement>,
    | 'children'
    | 'class'
    | 'classList'
    | 'style'
    | 'data-ui'
    | 'data-ui-state'
  >
  & {
    error?: boolean
    loading?: boolean
    disabled?: boolean
    class?: never
    classList?: never
    style?: never
    'data-ui'?: never
    'data-ui-state'?: never
  }

/** Separator control with declared states. */
export const UiSeparator = (props: UiSeparatorProps): UiComponent => {
  const others = omit(
    props,
    'error',
    'loading',
    'disabled',
    'class',
    'classList',
    'style',
    'data-ui',
    'data-ui-state'
  )
  return <Separator {...others} data-ui='separator' data-ui-state={controlState(props)} />
}
