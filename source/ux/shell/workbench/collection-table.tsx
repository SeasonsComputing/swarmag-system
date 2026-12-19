/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Collection table                                                             ║
║ Shared Collection presentation for Manager and Lister.                       ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Renders the Collection heading, columns, rows, and loading, error, and empty
states. Hosts supply activation and optional heading and Item actions.
Imports the shared list styles so either workbench can load independently.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
CollectionTableProps  Props for the shared Collection presentation.
├ provider            Collection projection and loading provider.
├ activate            Handles row activation.
├ contextTitle        Optional context above the collection title.
├ title               Optional heading that describes the collection action.
├ headingActions      Optional controls beside the heading.
├ renderActions       Optional Actions column content for each Item.
├ error               Optional host action failure copy.
├ reveal              Optional token naming the row to scroll into view and select; a new token re-reveals the same row.
└ variant             Optional light or dark tonal surface; defaults to a raised card.
CollectionTable       Collection heading, feedback, and table.
*/

import type { Id, Instance } from '@core/std'
import { createEffect, createSignal, For, Show, untrack } from '@solid-js'
import { PanelHeaderTitle } from '@ux/shell/panel/panel-header-title.tsx'
import { PanelList } from '@ux/shell/panel/panel-list.tsx'
import {
  UiActionButton,
  UiAlert,
  UiLayout,
  UiSpinner,
  UiTable,
  UiTableBody,
  UiTableCell,
  UiTableHeader,
  UiTableRow
} from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import type { UiCardProps } from '@ux/ui/components/ui-card.tsx'
import type { CollectionContract } from './collection-contract.ts'

import './collection-table.css'

/** Props for the shared Collection presentation. */
export type CollectionTableProps<T extends Instance> =
  & {
    provider: CollectionContract<T>
    activate: (item: T) => void
    contextTitle?: string
    title?: string
    headingActions?: UiComponent
    renderActions?: (item: T) => UiComponent
    error?: string | null
    reveal?: () => { id: Id } | undefined
  }
  & Pick<UiCardProps, 'variant'>

/** Renders a Collection with host-owned activation and optional actions. */
export const CollectionTable = <T extends Instance>(props: CollectionTableProps<T>): UiComponent => {
  const listErrorMessage = (): string | null => {
    const error = props.provider.listError()
    if (error == null) return null
    return error instanceof Error ? error.message : `${props.provider.entityLabel}s failed to load.`
  }

  const [searching, setSearching] = createSignal(
    untrack(() => props.provider.search?.narrowed() ?? false)
  )
  const toggleSearch = (): void => {
    setSearching(!searching())
  }
  const title = (): string => props.title ?? `${props.provider.entityLabel}s`
  const entities = (): string => `${props.provider.entityLabel.toLowerCase()}s`

  // Rows register by id so a reveal can find them; a row that mounts later reveals itself.
  // The reveal is a token, so a fresh token re-reveals a row that is already the revealed one.
  const rowElements = new Map<Id, HTMLTableRowElement>()
  const isRevealed = (id: Id): boolean => props.reveal?.()?.id === id
  const revealRow = (element: HTMLTableRowElement): void => {
    element.scrollIntoView({ block: 'nearest' })
    element.focus()
  }
  createEffect(() => props.reveal?.(), reveal => {
    const element = reveal === undefined ? undefined : rowElements.get(reveal.id)
    if (element) revealRow(element)
  })

  return (
    <PanelList
      variant={props.variant}
      header={{
        contextTitle: props.contextTitle,
        leading: (
          <Show when={props.contextTitle} fallback={<h2>{title()}</h2>}>
            <PanelHeaderTitle title={title()} />
          </Show>
        ),
        trailing: (
          <UiLayout variant='inline-fit'>
            <Show when={props.provider.search}>
              <UiActionButton
                data-shell='collection-search-toggle'
                aria-pressed={searching()}
                density='dense'
                icon='magnifying-glass'
                label='Search'
                labelMode='visible'
                onClick={toggleSearch}
              />
            </Show>
            {props.headingActions}
          </UiLayout>
        )
      }}
    >
      <Show when={searching() && props.provider.search}>
        {search => <div data-shell='collection-search'>{search().field()}</div>}
      </Show>
      <Show when={props.error}>
        {message => <UiAlert variant='danger'>{message()}</UiAlert>}
      </Show>
      <Show when={listErrorMessage()}>
        {message => <UiAlert variant='danger'>{message()}</UiAlert>}
      </Show>
      <Show
        when={!props.provider.isListLoading()}
        fallback={<UiSpinner aria-label={`Loading ${entities()}`} />}
      >
        <div data-shell='collection-table'>
          <UiTable>
            <UiTableHeader>
              <For each={props.provider.listColumns}>
                {column => <UiTableCell align={column.align}>{column.label}</UiTableCell>}
              </For>
              <Show when={props.renderActions}>
                <UiTableCell align='end'>Actions</UiTableCell>
              </Show>
            </UiTableHeader>
            <UiTableBody>
              <Show
                when={props.provider.list().length > 0}
                fallback={
                  <UiTableRow variant='section'>
                    <UiTableCell>
                      {props.provider.search?.narrowed()
                        ? `No ${entities()} match this search.`
                        : `No ${entities()}.`}
                    </UiTableCell>
                  </UiTableRow>
                }
              >
                <For each={props.provider.list()}>
                  {item => (
                    <UiTableRow
                      ref={element => {
                        rowElements.set(item.id, element)
                        if (isRevealed(item.id)) queueMicrotask(() => revealRow(element))
                      }}
                      aria-selected={isRevealed(item.id)}
                      data-shell-selected={isRevealed(item.id) ? 'true' : undefined}
                      onActivate={() => props.activate(item)}
                    >
                      <For each={props.provider.listColumns}>
                        {column => <UiTableCell align={column.align}>{column.render(item)}</UiTableCell>}
                      </For>
                      <Show when={props.renderActions}>
                        {render => <UiTableCell align='end'>{render()(item)}</UiTableCell>}
                      </Show>
                    </UiTableRow>
                  )}
                </For>
              </Show>
            </UiTableBody>
          </UiTable>
        </div>
      </Show>
    </PanelList>
  )
}
