/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui avatar control                                                            ║
║ Semantic avatar primitive.                                                   ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits avatar control semantics without styling concerns.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiAvatar         Avatar control with declared states.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiAvatarProps    Avatar control props; extends UiComponentProps and filtered span attributes.
├ error          Marks the error state.
├ loading        Marks the loading state.
└ disabled       Disables interaction.
*/

import { omit } from '@solid-js'
import type { JSX } from '@solidjs/web'
import { controlState } from './ui-helpers.ts'
import type { UiComponent, UiComponentProps } from './ui-helpers.ts'

/** Avatar control props. */
export type UiAvatarProps =
  & UiComponentProps
  & Omit<
    JSX.HTMLAttributes<HTMLSpanElement>,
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

/** Avatar control with declared states. */
export const UiAvatar = (props: UiAvatarProps): UiComponent => {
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
  return <span {...others} data-ui='avatar' data-ui-state={controlState(props)} />
}
