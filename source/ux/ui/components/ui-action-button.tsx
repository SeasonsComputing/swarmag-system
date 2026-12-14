/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui action button control                                                     ║
║ Compact icon action button with an optional inline label.                    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits compact action semantics for dense surfaces such as tables and toolbars.

`label` is always the accessible name, whether or not it is drawn. `labelMode`
decides only whether it is also rendered inline, and defaults to `hidden` — the
dense case these surfaces are built for. Nothing reveals the label on hover: a
control-layer hover rule outranks a consumer hiding labels for space, so label
presence stays the consumer's decision at every viewport.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiActionButtonVariant    Action button variants.
UiActionButtonLabelMode  Action button label presentation. The label is always the accessible name.
UiActionButtonDensity    Action button visual density.
UiActionButtonDecoration Action button decoration.
UiActionButtonAlign      Action button icon alignment when the label is visible.
UiActionButton           Compact icon button with an optional inline label.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiActionButtonProps      Action button control props; extends filtered button attributes.
├ align                  Icon alignment beside the label.
├ decoration             A ring around the glyph, for a control beside an input.
├ disabled               Disables interaction.
├ density                Button density.
├ error                  Marks the error state.
├ icon                   Icon name.
├ label                  Accessible name and display label.
├ labelMode              Visible or hidden label presentation.
├ loading                Marks the loading state.
└ variant                Declared visual variant.
*/

import { Button } from '@kobalte/core/button'
import { omit } from '@solid-js'
import type { JSX } from '@solidjs/web'
import { controlState, type UiComponent } from './ui-helpers.ts'
import { UiIcon } from './ui-icon.tsx'

/** Action button variants. */
export type UiActionButtonVariant = 'default' | 'danger'

/** Action button label presentation. The label is always the accessible name. */
export type UiActionButtonLabelMode = 'visible' | 'hidden'

/** Action button visual density. */
export type UiActionButtonDensity = 'standard' | 'dense'

/** Action button decoration: a ring marks a control that sits beside an input. */
export type UiActionButtonDecoration = 'ring'

/** Action button icon alignment when the label is visible. */
export type UiActionButtonAlign = 'start' | 'end'

/** Action button control props. */
export type UiActionButtonProps =
  & Omit<
    JSX.ButtonHTMLAttributes<HTMLButtonElement>,
    | 'disabled'
    | 'tabindex'
    | 'type'
    | 'aria-pressed'
    | 'children'
    | 'class'
    | 'classList'
    | 'style'
    | 'aria-label'
    | 'data-ui'
    | 'data-ui-align'
    | 'data-ui-decoration'
    | 'data-ui-density'
    | 'data-ui-icon'
    | 'data-ui-label-mode'
    | 'data-ui-state'
    | 'data-ui-variant'
  >
  & {
    align?: UiActionButtonAlign
    'aria-pressed'?: boolean | 'true' | 'false' | 'mixed'
    disabled?: boolean
    decoration?: UiActionButtonDecoration
    density?: UiActionButtonDensity
    tabIndex?: number | string
    type?: 'button' | 'reset' | 'menu' | 'submit'
    error?: boolean
    icon: string
    label: string
    labelMode?: UiActionButtonLabelMode
    loading?: boolean
    variant?: UiActionButtonVariant
    class?: never
    classList?: never
    style?: never
    'data-ui'?: never
    'data-ui-align'?: never
    'data-ui-decoration'?: never
    'data-ui-density'?: never
    'data-ui-icon'?: never
    'data-ui-label-mode'?: never
    'data-ui-state'?: never
    'data-ui-variant'?: never
  }

/** Compact icon button with hover/focus label affordance. */
export const UiActionButton = (props: UiActionButtonProps): UiComponent => {
  const others = omit(
    props,
    'align',
    'disabled',
    'tabIndex',
    'aria-pressed',
    'decoration',
    'density',
    'error',
    'icon',
    'label',
    'labelMode',
    'loading',
    'variant',
    'class',
    'classList',
    'style',
    'data-ui',
    'data-ui-decoration',
    'data-ui-density',
    'data-ui-icon',
    'data-ui-label-mode',
    'data-ui-state',
    'data-ui-variant'
  )
  const isDisabled = () => props.disabled || props.loading
  return (
    <Button
      {...others}
      aria-label={props.label}
      data-ui='action-button'
      data-ui-align={props.align ?? 'end'}
      data-ui-decoration={props.decoration}
      data-ui-density={props.density ?? 'standard'}
      data-ui-label-mode={props.labelMode ?? 'hidden'}
      data-ui-state={controlState(props)}
      data-ui-variant={props.variant}
      disabled={isDisabled()}
      tabindex={isDisabled() ? -1 : props.tabIndex}
      type={others.type ?? 'button'}
      aria-pressed={typeof props['aria-pressed'] === 'boolean'
        ? props['aria-pressed'] ? 'true' : 'false'
        : props['aria-pressed']}
    >
      <span aria-hidden='true' data-ui='action-button-frame'>
        <UiIcon name={props.icon} />
      </span>
      <span aria-hidden='true' data-ui='action-button-label'>{props.label}</span>
    </Button>
  )
}
