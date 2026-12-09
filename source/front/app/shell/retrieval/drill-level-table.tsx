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
└ onOpen         Optional in-panel branch navigation instead of a new panel.
*/

import { createEffect, createResource, For, Show, untrack } from '@solid-js'
import type { DrillContract } from '@ux/shell/panel/drill-contract.ts'
import { PanelEmpty } from '@ux/shell/panel/panel-empty.tsx'
import type { PanelEmptyAction } from '@ux/shell/panel/panel-empty.tsx'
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
  props: {
    level: DrillLevel
    drill: DrillContract
    onChoose?: () => void
    preloaded?: readonly DrillRow[]
    navigate?: (action: () => void) => void
    active: () => boolean
    onActive?: (level: DrillLevel) => void
    onOpen?: (row: DrillBranch) => void
  }
): UiComponent => {
  // A level opened from a row arrives loaded, so the drill's entry motion plays on its rows,
  // not on a spinner. The root, or a level whose load failed, loads here.
  createEffect(() => {
    if (props.active()) {
      untrack(() => {
        props.onActive?.(props.level)
        props.level.enter?.()
      })
    }
  })
  const [loaded] = createResource(
    () => (props.preloaded === undefined && !props.level.rows ? props.level : false),
    level => level.load()
  )
  const rows = (): readonly DrillRow[] | undefined => props.level.rows?.() ?? props.preloaded ?? loaded()
  const loading = (): boolean => !props.level.rows && props.preloaded === undefined && loaded.loading
  const descend = async (row: DrillBranch): Promise<void> => {
    if (props.onOpen) {
      props.onOpen(row)
      return
    }
    const level = row.open()
    const preloaded = level.rows ? undefined : await level.load().catch(() => undefined)
    props.drill.open(
      context => {
        return (
          <DrillLevelTable
            level={level}
            drill={props.drill}
            onChoose={props.onChoose}
            preloaded={preloaded}
            active={context.isActive}
            onActive={props.onActive}
            navigate={props.navigate}
            onOpen={props.onOpen}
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
    <Show when={!loading()} fallback={<UiSpinner aria-label={`Loading ${props.level.column}`} />}>
      <UiTable>
        <UiTableHeader>
          <UiTableCell>{props.level.column}</UiTableCell>
          <UiTableCell align='end'>{props.level.detail}</UiTableCell>
        </UiTableHeader>
        <UiTableBody>
          <For
            each={rows()}
            fallback={<EmptyRow message={props.level.empty} action={props.level.emptyAction} />}
          >
            {row => (
              <UiTableRow
                data-app='drill-row'
                aria-selected={row.checked?.() ?? row.selected?.()}
                data-app-selected={row.selected?.() ? 'true' : undefined}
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
    </Show>
  )
}

/** A read-only row that says a level is empty, offering the level's action when it has one. */
const EmptyRow = (props: { message: string; action?: PanelEmptyAction }): UiComponent => (
  <UiTableRow>
    <UiTableCell>
      <Show when={props.action} fallback={props.message}>
        {action => <PanelEmpty action={action()}>{props.message}</PanelEmpty>}
      </Show>
    </UiTableCell>
    <UiTableCell />
  </UiTableRow>
)
