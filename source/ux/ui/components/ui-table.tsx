/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui table control                                                             ║
║ Semantic wrappers for HTML table primitives.                                 ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Emits table semantics without styling concerns.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiTableAlign           Shared header and body cell alignment.
UiTableOverflow        Table overflow behavior: hidden or scroll.
UiTable                Table root — optionally wraps <table> in an overflow container.
UiTableHeader          Header row — renders <thead><tr>; children become <th>.
UiTableBody            Body section — renders <tbody>.
UiTableRow             Body row — renders <tr>. variant='section'; onActivate makes it interactive.
UiTableCell            Cell — renders <th> inside UiTableHeader, <td> elsewhere. Accepts align prop.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiTableProps           UiTable props; extends UiComponentProps and filtered table attributes.
├ name                 Accessible table name.
└ overflow             Hidden or scrollable overflow.
UiTableHeaderProps     Header row props; aliases UiContainerProps.
UiTableBodyProps       UiTableBody props; extends UiComponentProps and filtered table section attributes.
UiTableRowProps        UiTableRow props; extends UiComponentProps and filtered table row attributes.
├ variant              Section row treatment.
└ onActivate           Activates an interactive row.
UiTableCellProps       UiTableCell props; extends UiComponentProps and filtered table cell attributes.
└ align                Cell content alignment.
*/

import { createContext, omit, useContext } from '@solid-js'
import type { JSX } from '@solidjs/web'
import type { UiComponent, UiComponentProps, UiContainerProps } from './ui-helpers.ts'

const TableHeaderCtx = createContext(false)
const TableSectionCtx = createContext(false)

/** Shared alignment for table header and body cells. */
export type UiTableAlign = 'start' | 'center' | 'end'

/**
 * UiTable overflow behavior. `scroll` makes the table container a scroll container on both
 * axes, so the sticky header sticks only if that container also has a bounded height.
 */
export type UiTableOverflow = 'hidden' | 'scroll'

/** UiTable props. */
export type UiTableProps =
  & UiComponentProps
  & Omit<
    JSX.HTMLAttributes<HTMLTableElement>,
    | 'children'
    | 'class'
    | 'classList'
    | 'style'
    | 'data-ui'
    | 'data-ui-variant'
    | 'data-ui-overflow'
    | 'overflow'
  >
  & {
    name?: string
    overflow?: UiTableOverflow
    class?: never
    classList?: never
    style?: never
    'data-ui'?: never
    'data-ui-variant'?: never
    'data-ui-overflow'?: never
  }

/** UiTableHeader props. */
export type UiTableHeaderProps = UiContainerProps

/** UiTableBody props. */
export type UiTableBodyProps =
  & UiComponentProps
  & Omit<
    JSX.HTMLAttributes<HTMLTableSectionElement>,
    | 'children'
    | 'class'
    | 'classList'
    | 'style'
    | 'data-ui'
    | 'data-ui-variant'
  >
  & {
    class?: never
    classList?: never
    style?: never
    'data-ui'?: never
    'data-ui-variant'?: never
  }

/** UiTableRow props. */
export type UiTableRowProps =
  & UiComponentProps
  & Omit<
    JSX.HTMLAttributes<HTMLTableRowElement>,
    | 'children'
    | 'class'
    | 'classList'
    | 'style'
    | 'aria-selected'
    | 'role'
    | 'data-ui'
    | 'data-ui-variant'
    | 'data-ui-interactive'
  >
  & {
    variant?: 'section'
    'aria-selected'?: boolean | 'true' | 'false'
    onActivate?: () => void
    class?: never
    classList?: never
    style?: never
    'data-ui'?: never
    'data-ui-variant'?: never
    'data-ui-interactive'?: never
  }

/** UiTableCell props. */
export type UiTableCellProps =
  & UiComponentProps
  & Omit<
    JSX.HTMLAttributes<HTMLTableCellElement>,
    | 'children'
    | 'class'
    | 'classList'
    | 'style'
    | 'data-ui'
    | 'data-ui-variant'
    | 'data-ui-align'
    | 'align'
  >
  & {
    align?: UiTableAlign
    class?: never
    classList?: never
    style?: never
    'data-ui'?: never
    'data-ui-variant'?: never
    'data-ui-align'?: never
  }

/** Table root with optional horizontal overflow handling. */
export const UiTable = (props: UiTableProps): UiComponent => {
  const others = omit(
    props,
    'id',
    'name',
    'overflow',
    'class',
    'classList',
    'style',
    'data-ui',
    'data-ui-variant',
    'data-ui-overflow'
  )
  const table = <table {...others} id={props.id ?? props.name} data-ui='table' />
  return props.overflow
    ? (
      <div data-ui='table-container' data-ui-overflow={props.overflow}>
        {table}
      </div>
    )
    : table
}

/** Header row. Wraps children in <thead><tr>; cells render as <th>. */
export const UiTableHeader = (props: UiTableHeaderProps): UiComponent => (
  <TableHeaderCtx value>
    <thead data-ui='table-head'>
      <tr data-ui='table-row'>
        {props.children}
      </tr>
    </thead>
  </TableHeaderCtx>
)

/** Body section. */
export const UiTableBody = (props: UiTableBodyProps): UiComponent => {
  const others = omit(props, 'class', 'classList', 'style', 'data-ui', 'data-ui-variant')
  return <tbody {...others} data-ui='table-body' />
}

/**
 * Body row. Use variant='section' for a group-header row.
 *
 * An `onActivate` row is focusable and activates on click, Enter, and Space; it
 * emits `data-ui-interactive` for CSS. The element stays a plain `<tr>` with no
 * role change, so row and column context survives for assistive technology.
 */
export const UiTableRow = (props: UiTableRowProps): UiComponent => {
  const others = omit(
    props,
    'variant',
    'onActivate',
    'aria-selected',
    'class',
    'classList',
    'style',
    'data-ui',
    'data-ui-variant',
    'data-ui-interactive'
  )
  const interactive = (): boolean => props.onActivate !== undefined
  const activate = (): void => props.onActivate?.()
  // A row carries action buttons: a keydown from a descendant belongs to that
  // control, not to the row. Space scrolls the page unless its default is taken.
  const activateOnKey: JSX.EventHandler<HTMLTableRowElement, KeyboardEvent> = event => {
    if (event.target !== event.currentTarget) return
    if (event.key !== 'Enter' && event.key !== ' ') return
    if (event.key === ' ') event.preventDefault()
    activate()
  }
  return (
    <TableSectionCtx value={props.variant === 'section'}>
      <tr
        {...others}
        data-ui='table-row'
        data-ui-variant={props.variant}
        data-ui-interactive={interactive() ? '' : undefined}
        aria-selected={typeof props['aria-selected'] === 'boolean'
          ? props['aria-selected'] ? 'true' : 'false'
          : props['aria-selected']}
        tabindex={interactive() ? 0 : undefined}
        onClick={interactive() ? activate : undefined}
        onKeyDown={interactive() ? activateOnKey : undefined}
      />
    </TableSectionCtx>
  )
}

/** Cell — <th> inside UiTableHeader, <td> elsewhere. Spans all columns inside a section row. */
export const UiTableCell = (props: UiTableCellProps): UiComponent => {
  const isHeader = useContext(TableHeaderCtx)
  const isSection = useContext(TableSectionCtx)
  const others = omit(
    props,
    'align',
    'class',
    'classList',
    'style',
    'data-ui',
    'data-ui-variant',
    'data-ui-align'
  )
  return isHeader
    ? <th {...others} data-ui='table-cell' data-ui-align={props.align} />
    : (
      <td
        {...others}
        colspan={isSection ? 9999 : undefined}
        data-ui='table-cell'
        data-ui-align={props.align}
      />
    )
}
