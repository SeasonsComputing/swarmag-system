/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui layout control                                                            ║
║ Unified API surface for block and inline layout primitives.                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Single layout primitive covering block and inline arrangements.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiLayoutVariant    Layout variant. Omit for a full-width vertical stack.
UiLayoutGap        Layout gap density. Omit for standard spacing.
UiLayoutWrap       Inline-wrap column floor. Omit for the standard wrap point.
UiLayout           Layout container with declared variant and gap density.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiLayoutProps      Layout control props; extends UiComponentProps and filtered div attributes.
├ gap              Layout spacing density.
├ variant          Declared visual variant.
└ wrap             Inline-wrap column floor.
*/

import { omit } from '@solid-js'
import type { JSX } from '@solidjs/web'
import type { UiComponent, UiComponentProps } from './ui-helpers.ts'

/** Layout variant. Omit for a full-width vertical stack. */
export type UiLayoutVariant =
  | 'block-fill'
  | 'block-fit'
  | 'cluster-wrap'
  | 'inline-fit'
  | 'inline-fill'
  | 'inline-wrap'

/** Layout gap density. Omit for standard spacing. */
export type UiLayoutGap = 'loose' | 'tight' | 'none'

/** Inline-wrap column floor. Omit for the standard wrap point. */
export type UiLayoutWrap = 'compact'

/** Layout control props. */
export type UiLayoutProps =
  & UiComponentProps
  & Omit<
    JSX.HTMLAttributes<HTMLDivElement>,
    | 'children'
    | 'class'
    | 'classList'
    | 'style'
    | 'data-ui'
    | 'data-ui-variant'
    | 'data-ui-gap'
    | 'data-ui-wrap'
  >
  & {
    gap?: UiLayoutGap
    variant?: UiLayoutVariant
    wrap?: UiLayoutWrap
    class?: never
    classList?: never
    style?: never
    'data-ui'?: never
    'data-ui-variant'?: never
    'data-ui-gap'?: never
    'data-ui-wrap'?: never
  }

/** Layout container with declared variant and gap density. */
export const UiLayout = (props: UiLayoutProps): UiComponent => {
  const others = omit(
    props,
    'gap',
    'variant',
    'wrap',
    'class',
    'classList',
    'style',
    'data-ui',
    'data-ui-variant',
    'data-ui-gap',
    'data-ui-wrap'
  )
  return (
    <div
      {...others}
      data-ui='layout'
      data-ui-gap={props.gap}
      data-ui-variant={props.variant}
      data-ui-wrap={props.wrap}
    />
  )
}
