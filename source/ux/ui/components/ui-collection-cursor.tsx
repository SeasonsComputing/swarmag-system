/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui collection cursor                                                         ║
║ Cursor, position readout, and lifecycle controls for bounded collections.    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Provides collection position and lifecycle controls while the host owns the
collection and the item form.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiCollectionCursor       Cursor control for generic value-in/value-out collections.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiCollectionCursorProps  Cursor surface over a bounded collection: position and lifecycle.
├ readOnly               Navigation-only display without lifecycle callbacks.
├ items                  Host-owned collection; never mutated in place.
├ onItemsChange          Receives the collection after New or Delete.
├ newItem                Creates a blank item for New.
├ renderItem             Renders the item at the cursor.
├ empty                  Empty-collection icon and message.
├ confirmDelete          Supplies delete confirmation copy.
├ renderNav              Optionally wraps the navigation element.
├ previousLabel          Previous action copy; defaults to English.
├ nextLabel              Next action copy; defaults to English.
├ position               Readout text and accessible name for a 1-based position.
├ newLabel               New action copy; defaults to English.
└ deleteLabel            Delete action and confirmation copy; defaults to English.
*/

import { createEffect, createMemo, createSignal, For, Show, untrack } from '@solid-js'
import { UiActionButton } from './ui-action-button.tsx'
import { UiConfirmDialog } from './ui-confirm-dialog.tsx'
import { UiFormActions } from './ui-form-actions.tsx'
import type { UiComponent } from './ui-helpers.ts'
import { UiIcon } from './ui-icon.tsx'
import { UiLayout } from './ui-layout.tsx'

/** Cursor surface over a bounded collection: position and lifecycle. */
export type UiCollectionCursorProps<T> =
  & {
    items: readonly T[]
    renderItem: (item: T, index: number) => UiComponent
    empty: { icon: string; message: string }
    renderNav?: (nav: UiComponent) => UiComponent
    previousLabel?: string
    nextLabel?: string
    position?: (at: number, count: number) => { text: string; label: string }
  }
  & ({
    readOnly: true
    onItemsChange?: never
    newItem?: never
    confirmDelete?: never
    newLabel?: never
    deleteLabel?: never
  } | {
    readOnly?: false
    onItemsChange: (items: T[]) => void
    newItem: () => T
    confirmDelete: (item: T) => { title: string; message: string }
    newLabel?: string
    deleteLabel?: string
  })

/** Pip slots rendered by the position readout before it falls back to `N of M`. */
const PIP_SLOTS = 6

/** Cursor control for generic value-in/value-out collections. */
export function UiCollectionCursor<T>(props: UiCollectionCursorProps<T>): UiComponent {
  const [cursor, setCursor] = createSignal(0)
  const [bodyRender, setBodyRender] = createSignal(0)
  const [deleteOpen, setDeleteOpen] = createSignal(false)
  let bodyElement: HTMLDivElement | undefined

  /** Cursor item count and presence. */
  const count = () => props.items.length
  const hasItems = () => count() > 0

  /** Position copy for the readout, the host's or English. */
  const positionCopy = () => (props.position ?? englishPosition)(cursor() + 1, count())
  const deleteLabel = () => props.deleteLabel ?? 'Delete'

  /** Cursor item. */
  const currentItem = (): T | undefined => props.items[cursor()]

  createEffect(
    () => props.readOnly ? Math.max(0, count() - 1) : undefined,
    last => {
      if (last !== undefined) setCursor(index => Math.min(index, last))
    }
  )

  /** Delete confirmation copy for the current item, when one is selected. */
  const currentDeleteCopy = () => {
    const item = currentItem()
    return props.readOnly || item === undefined ? undefined : props.confirmDelete(item)
  }

  /** Visual state for a fixed pip slot in the bounded position readout. */
  const pipState = (index: number): string => {
    if (hasItems() && index === cursor()) return 'selected'
    return index < count() ? 'present' : 'absent'
  }

  /** Moves the cursor and forces the host-rendered item body to refresh. */
  const moveCursor = (nextCursor: number): void => {
    setCursor(nextCursor)
    setBodyRender(value => value + 1)
  }

  /** Focuses the first text field in the item body after an item is added. */
  const focusBodyFirstField = (): void => {
    queueMicrotask(() => {
      const field = bodyElement?.querySelector('input, textarea')
      if (field instanceof HTMLElement) field.focus()
    })
  }

  /** Appends a new host-created item and moves the cursor to it. */
  const addItem = (): void => {
    if (props.readOnly) return
    const nextItems = [...props.items, props.newItem()]
    props.onItemsChange(nextItems)
    moveCursor(nextItems.length - 1)
    focusBodyFirstField()
  }

  /** Removes the current item and keeps the cursor inside the next collection. */
  const deleteItem = (): void => {
    if (props.readOnly) return
    const index = cursor()
    const nextItems = props.items.filter((_, itemIndex) => itemIndex !== index)
    props.onItemsChange(nextItems)
    setDeleteOpen(false)
    setCursor(Math.min(index, nextItems.length - 1))
    setBodyRender(value => value + 1)
  }

  /** Read-only bodies follow incoming data; editable bodies refresh on cursor lifecycle changes. */
  const body = createMemo(() => {
    if (props.readOnly) {
      const item = props.items[cursor()]
      return item === undefined ? undefined : props.renderItem(item, cursor())
    }
    bodyRender()
    const index = untrack(cursor)
    const item = untrack(() => props.items[index])
    return item === undefined ? undefined : props.renderItem(item, index)
  })

  /** Navbar element: cursor movement on one end, item lifecycle on the other. */
  const nav = (): UiComponent => (
    <div data-ui='collection-cursor-nav'>
      <UiFormActions>
        <UiLayout variant='inline-fit' gap='tight'>
          <UiActionButton
            density='dense'
            disabled={count() < 2 || cursor() <= 0}
            icon='chevron-left'
            label={props.previousLabel ?? 'Previous'}
            onClick={() => moveCursor(Math.max(0, cursor() - 1))}
          />
          <div
            aria-label={hasItems() ? positionCopy().label : undefined}
            data-ui='collection-cursor-readout'
          >
            <Show
              when={count() > PIP_SLOTS}
              fallback={
                <For each={Array.from({ length: PIP_SLOTS })}>
                  {(_, index) => (
                    <span
                      aria-hidden='true'
                      data-ui='collection-cursor-pip'
                      data-ui-pip={pipState(index())}
                    />
                  )}
                </For>
              }
            >
              <span data-ui='collection-cursor-count'>{positionCopy().text}</span>
            </Show>
          </div>
          <UiActionButton
            density='dense'
            disabled={count() < 2 || cursor() >= count() - 1}
            icon='chevron-right'
            label={props.nextLabel ?? 'Next'}
            onClick={() => moveCursor(Math.min(count() - 1, cursor() + 1))}
          />
        </UiLayout>
        <Show when={!props.readOnly}>
          <UiLayout variant='inline-fit'>
            <UiActionButton
              density='dense'
              disabled={!hasItems()}
              icon='trash'
              label={deleteLabel()}
              labelMode='visible'
              onClick={() => setDeleteOpen(true)}
            />
            <UiActionButton
              density='dense'
              icon='plus'
              label={props.newLabel ?? 'New'}
              labelMode='visible'
              onClick={addItem}
            />
          </UiLayout>
        </Show>
      </UiFormActions>
    </div>
  )

  return (
    <section data-ui='collection-cursor' data-ui-read-only={props.readOnly ? '' : undefined}>
      {props.renderNav === undefined ? nav() : props.renderNav(nav())}
      <div ref={bodyElement} data-ui='collection-cursor-body'>
        <Show
          when={hasItems()}
          fallback={
            <div data-ui='collection-cursor-empty'>
              <UiIcon name={props.empty.icon} size='xl' />
              <p data-ui='collection-cursor-empty-message'>{props.empty.message}</p>
            </div>
          }
        >
          {body()}
        </Show>
      </div>
      <Show when={deleteOpen() ? currentDeleteCopy() : undefined}>
        {copy => (
          <UiConfirmDialog
            title={copy().title}
            message={copy().message}
            action={{ label: deleteLabel() }}
            onConfirm={deleteItem}
            onCancel={() => setDeleteOpen(false)}
          />
        )}
      </Show>
    </section>
  )
}

/** English position copy: '3 of 7', named 'Item 3 of 7'. */
const englishPosition = (at: number, count: number) => ({
  text: `${at} of ${count}`,
  label: `Item ${at} of ${count}`
})
