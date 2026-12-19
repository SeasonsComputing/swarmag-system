/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Drill level table                                                            ║
║ Shared level rows for navigator and host-owned picker panels.                ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Renders level rows inside the caller's drill host without adding chrome.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
DrillLevelTable  Render rows and open child levels through the supplied host.
├ level          Visible level declaration.
├ drill          Caller-owned drill host.
├ onChoose       Optional action before a leaf chooses.
├ preloaded      Rows loaded before the entry transition.
├ navigate       Optional host navigation guard.
├ active         Whether this retained panel is on screen.
├ onActive       Receive the active level.
├ reveal         Optional token naming the row key to scroll into view and select; a new token re-reveals the same row.
└ onOpen         Optional in-panel branch navigation instead of a new panel.
*/

import { createEffect, createMemo, For, Loading, Show } from '@solid-js'
import type { DrillContract } from '@ux/shell/panel/drill-contract.ts'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import {
  UiActionButton,
  UiBadge,
  UiIcon,
  UiSpinner,
  UiTable,
  UiTableBody,
  UiTableCell,
  UiTableHeader,
  UiTableRow
} from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import type { DrillBranch, DrillLevel, DrillRow } from './drill-navigator.tsx'

import './drill-navigator.css'

// ────────────────────────────────────────────────────────────────────────────
// LEVELS
// ────────────────────────────────────────────────────────────────────────────

/** One level's table: loading, then its rows or its empty text. */
export const DrillLevelTable = (
  props:
    & {
      level: DrillLevel
      onChoose?: () => void
      preloaded?: readonly DrillRow[]
      navigate?: (action: () => void) => void
      active: () => boolean
      onActive?: (level: DrillLevel) => void
      reveal?: () => { key: string } | undefined
    }
    & (
      | { drill: DrillContract; onOpen?: never }
      | { drill?: never; onOpen: (row: DrillBranch) => void }
    )
): UiComponent => {
  // A level opened from a row arrives loaded, so the drill's entry motion plays on its rows,
  // not on a spinner. The root, or a level whose load failed, loads here.
  createEffect(props.active, active => {
    if (active) {
      props.onActive?.(props.level)
      props.level.enter?.()
    }
  })
  const rows = createMemo(() => props.level.rows?.() ?? props.preloaded ?? props.level.load())
  // Rows register by key so a reveal can find them; a row that mounts later reveals itself.
  // The reveal is a token, so a fresh token re-reveals a row that is already the revealed one.
  const rowElements = new Map<string, HTMLTableRowElement>()
  const isRevealed = (row: DrillRow): boolean =>
    row.key !== undefined && props.reveal?.()?.key === row.key
  const revealRow = (element: HTMLTableRowElement): void => {
    element.scrollIntoView({ block: 'nearest' })
    element.focus()
  }
  createEffect(() => props.reveal?.(), reveal => {
    const element = reveal === undefined ? undefined : rowElements.get(reveal.key)
    if (element) revealRow(element)
  })
  const descend = async (row: DrillBranch): Promise<void> => {
    if (props.onOpen) {
      props.onOpen(row)
      return
    }
    const drill = props.drill
    const level = row.open()
    const preloaded = level.rows ? undefined : await level.load().catch(() => undefined)
    drill.open(
      context => {
        return (
          <DrillLevelTable
            level={level}
            drill={drill}
            onChoose={props.onChoose}
            preloaded={preloaded}
            active={context.isActive}
            onActive={props.onActive}
            navigate={props.navigate}
          />
        )
      },
      row.label
    )
  }
  const navigate = (action: () => void): void => props.navigate ? props.navigate(action) : action()
  const activate = (row: DrillRow): void => {
    if ('open' in row) {
      navigate(() => void descend(row))
      return
    }
    navigate(() => {
      props.onChoose?.()
      row.choose()
    })
  }
  return (
    <Loading fallback={<UiSpinner aria-label={`Loading ${props.level.column}`} />}>
      <UiTable>
        <UiTableHeader>
          <UiTableCell>{props.level.column}</UiTableCell>
          <UiTableCell align='end'>{props.level.detail}</UiTableCell>
        </UiTableHeader>
        <UiTableBody>
          <For each={rows()} fallback={<EmptyRow message={props.level.empty} />}>
            {row => (
              <UiTableRow
                ref={element => {
                  if (row.key === undefined) return
                  rowElements.set(row.key, element)
                  if (isRevealed(row)) queueMicrotask(() => revealRow(element))
                }}
                data-app='drill-row'
                data-app-key={row.key}
                aria-selected={row.checked?.() ?? (isRevealed(row) || row.selected?.())}
                data-app-selected={isRevealed(row) || row.selected?.() ? 'true' : undefined}
                onActivate={() => activate(row)}
              >
                <UiTableCell>
                  <Show when={row.pill || row.subtitle} fallback={row.label}>
                    <PanelRowIdentity
                      pill={row.pill && (
                        <UiBadge variant='color' color={row.pill.color}>{row.pill.label}</UiBadge>
                      )}
                      title={row.label}
                      subtitle={row.subtitle}
                    />
                  </Show>
                </UiTableCell>
                <UiTableCell align='end'>
                  <Show when={row.checked?.()}>
                    <UiIcon name='check' data-app='drill-mark' />
                  </Show>
                  <Show when={row.action}>
                    {action => (
                      <UiActionButton
                        {...action()}
                        density='dense'
                        onClick={event => {
                          event.stopPropagation()
                          action().onClick()
                        }}
                      />
                    )}
                  </Show>
                  <Show when={'open' in row} fallback={row.detail}>
                    <UiIcon name='chevron-right' data-app='drill-mark' />
                  </Show>
                </UiTableCell>
              </UiTableRow>
            )}
          </For>
        </UiTableBody>
      </UiTable>
    </Loading>
  )
}

/** A read-only row that says a level is empty. */
const EmptyRow = (props: { message: string }): UiComponent => (
  <UiTableRow variant='section'>
    <UiTableCell>{props.message}</UiTableCell>
  </UiTableRow>
)
