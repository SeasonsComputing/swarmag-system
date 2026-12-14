/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui skeleton control                                                          ║
║ Semantic skeleton primitive.                                                 ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits skeleton control semantics without styling concerns.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiSkeleton       Skeleton control with declared states.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiSkeletonProps  Skeleton control props; extends UiComponentProps and filtered div attributes.
├ error          Marks the error state.
├ loading        Marks the loading state.
└ disabled       Disables interaction.
*/

import { omit } from '@solid-js'
import type { JSX } from '@solidjs/web'
import { controlState } from './ui-helpers.ts'
import type { UiComponent, UiComponentProps } from './ui-helpers.ts'

/** Skeleton control props. */
export type UiSkeletonProps =
  & UiComponentProps
  & Omit<
    JSX.HTMLAttributes<HTMLDivElement>,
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

/** Skeleton control with declared states. */
export const UiSkeleton = (props: UiSkeletonProps): UiComponent => {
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
  return <div {...others} data-ui='skeleton' data-ui-state={controlState(props)} />
}
