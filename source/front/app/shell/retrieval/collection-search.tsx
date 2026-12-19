/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Collection search                                                            ║
║ A Collection's search criteria, its narrowed read, and its one field.        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Narrowing a Collection is query input: the term and the chosen facets build the
provider's declared query, read under the Manager's key. A closed enum on the
records is a facet in search, as the user meets it. The field's first line holds the
term, then Choose facets, which opens a sheet of the enum groups and the catalog
namespaces, then Clear search. The chosen facets follow as removable tokens below.
Done applies the sheet's checks, and a field at one row opens to two when tokens result.
Clicking the term's line steps the field's visible rows through one, two, and five.
Tapping outside the field collapses it to one row; the tokens stay, scrolled out of view.
Clear search empties the term and the facets.
Hiding the search does not change the term or the facets; showing it again shows them.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
FacetCriterion            The chosen catalog facets as one set criterion.
EnumFacet                 A closed enum field offered as a facet group.
├ field                   The record field and criteria key.
├ label                   The group's title in the sheet.
├ values                  The enum's values.
└ color                   Optional token colour for a value.
CollectionSearchCriteria  What the provider's query is built from.
CollectionSearchOptions   The read, the query, and the field's options.
├ key                     The Manager's query key; the read is keyed under it.
├ client                  The list client read through the query.
├ resolve                 Optional completion of the listed records.
├ build                   Build the declared query from the criteria.
├ placeholder             What the search matches.
├ facets                  Catalog facets and enum groups the search offers.
├ match                   Whether every chosen catalog facet or any must match.
└ initialFacets           Catalog facets selected when the search opens.
CollectionSearch          The narrowed read and the contract for the host.
createCollectionSearch    Hold the criteria and read the narrowed list.
enumIn                    One enum group's chosen values as an in criterion.
SEARCH_PAUSE_MS           How long a search waits after typing stops.
*/

import type { Instance } from '@core/std'
import { listAll } from '@core/stdx'
import type { CrudListContract, Query, QuerySet } from '@core/stdx'
import { FacetsState } from '@front/app/stores/facets-state.ts'
import { createSignal, For, onCleanup, onSettled, Show } from '@solid-js'
import { useQuery } from '@tanstack/solid-query'
import { PanelClose } from '@ux/shell/panel/panel-close.tsx'
import { PanelHeaderTitle } from '@ux/shell/panel/panel-header-title.tsx'
import { PanelList } from '@ux/shell/panel/panel-list.tsx'
import type { CollectionSearchContract } from '@ux/shell/workbench/collection-contract.ts'
import { UiActionButton, UiBadge, UiDialog, UiLayout, UiText, UiTextArea } from '@ux/ui'
import type { UiBadgeColor, UiComponent } from '@ux/ui'
import { FacetPicker, toggleFacetEnum } from './facet-picker.tsx'
import type { FacetSelection } from './facet-picker.tsx'
import { NAMESPACE_COLOR } from './facets-editor.tsx'

import './collection-search.css'

/** The chosen catalog facets as one set criterion. */
export type FacetCriterion = { hasAll?: QuerySet<string>; hasAny?: QuerySet<string> }

/** A closed enum field offered as a facet group; values within it match any. */
export type EnumFacet<V extends string = string> = {
  field: string
  label: string
  values: readonly V[]
  // Method syntax keeps narrow enum groups assignable.
  color?(value: V): UiBadgeColor
}

/** What the provider's query is built from. */
export type CollectionSearchCriteria = {
  term: string
  catalog: { facets?: FacetCriterion }
  enums: Readonly<Record<string, readonly string[]>>
}

/** The read, the declared query, and the field's options. */
export type CollectionSearchOptions<R extends Instance, T extends Instance = R> = {
  key: readonly unknown[]
  client: CrudListContract<R>
  build: (criteria: CollectionSearchCriteria) => Query<R>
  resolve?: (records: R[]) => Promise<T[]>
  placeholder: string
  facets?: { catalog?: boolean; enums?: readonly EnumFacet[] }
  match?: 'all' | 'any'
  initialFacets?: readonly string[]
}

/** The narrowed read and the host's search contract. */
export type CollectionSearch<T extends Instance> = {
  list: () => T[]
  isLoading: () => boolean
  error: () => unknown
  refresh: () => Promise<void>
  contract: CollectionSearchContract
}

/** How long a search waits after typing stops. */
export const SEARCH_PAUSE_MS = 250

/** A token names its bucket and facet; its colour names its namespace. */
const tokenLabel = (path: string): string => FacetsState.lineage(path).slice(1).join(' / ')

/** One enum group's chosen values as an in criterion keyed by its field. */
export const enumIn = <K extends string, V extends string>(
  field: K,
  values: readonly V[],
  enums: Readonly<Record<string, readonly string[]>>
): { [P in K]?: { in: QuerySet<V> } } => {
  const [first, ...rest] = values.filter(value => enums[field]?.includes(value))
  if (first === undefined) return {}
  const set: QuerySet<V> = [first, ...rest]
  // A computed key widens to string; the key is the field given.
  return { [field]: { in: set } } as { [P in K]?: { in: QuerySet<V> } }
}

/** Hold a Collection's criteria and read the list its declared query narrows. */
export const createCollectionSearch = <R extends Instance, T extends Instance = R>(
  options: CollectionSearchOptions<R, T>
): CollectionSearch<T> => {
  const [text, setText] = createSignal('')
  const [term, setTerm] = createSignal('')
  const initialFacets = options.initialFacets ?? []
  const [facets, setFacets] = createSignal<FacetSelection>({ chosen: initialFacets, enums: {} })

  let pause: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => clearTimeout(pause))

  const type = (value: string): void => {
    setText(value)
    clearTimeout(pause)
    pause = setTimeout(() => setTerm(value.trim()), SEARCH_PAUSE_MS)
  }
  const criterion = (facets: readonly string[]): FacetCriterion | undefined => {
    const [first, ...rest] = facets
    if (first === undefined) return undefined
    const set: QuerySet<string> = [first, ...rest]
    return options.match === 'any' ? { hasAny: set } : { hasAll: set }
  }
  const catalog = (facets: readonly string[]): { facets?: FacetCriterion } => {
    const set = criterion(facets)
    return set ? { facets: set } : {}
  }
  const narrowed = () =>
    term() !== '' || facets().chosen.length > 0 || Object.keys(facets().enums).length > 0
  // The search is read once, where the key is built; the fetch uses the values its key names.
  const query = useQuery(() => {
    const search = { term: term(), ...facets() }
    const keepPrevious = narrowed()
    return {
      queryKey: [
        ...options.key,
        'search',
        search.term,
        search.chosen,
        search.enums,
        options.match ?? 'all'
      ],
      queryFn: async () => {
        const built = options.build({
          term: search.term,
          catalog: catalog(search.chosen),
          enums: search.enums
        })
        const records = await Array.fromAsync(listAll(options.client, built))
        // Without resolve, T is its default, R.
        return options.resolve ? options.resolve(records) : records as unknown as T[]
      },
      placeholderData: (previous: T[] | undefined) => keepPrevious ? previous : undefined
    }
  })
  const clear = (): void => {
    clearTimeout(pause)
    setText('')
    setTerm('')
    setFacets({ chosen: [], enums: {} })
  }

  return {
    list: () => query.isSuccess || query.isRefetchError ? query.data : [],
    isLoading: () => query.isPending,
    error: () => query.error,
    refresh: async () => {
      await query.refetch()
    },
    contract: {
      narrowed,
      clear,
      field: () => (
        <SearchField
          placeholder={options.placeholder}
          catalog={options.facets?.catalog ?? false}
          groups={options.facets?.enums ?? []}
          text={text}
          type={type}
          facets={facets}
          setFacets={setFacets}
          clear={clear}
        />
      )
    }
  }
}

/** One enum token: the group's field and one of its values. */
type EnumToken = { group: EnumFacet; value: string }

const SEARCH_ROW_COUNTS = [1, 2, 5] as const

/** Facet tokens, the term, and Facets in one field. */
const SearchField = (props: {
  placeholder: string
  catalog: boolean
  groups: readonly EnumFacet[]
  text: () => string
  type: (value: string) => void
  facets: () => FacetSelection
  setFacets: (facets: FacetSelection) => void
  clear: () => void
}): UiComponent => {
  const [picking, setPicking] = createSignal(false)
  const [heightStep, setHeightStep] = createSignal(0)
  let slot!: HTMLDivElement
  let field!: HTMLDivElement
  onSettled(() => {
    field.querySelector('textarea')?.focus()
  })
  // Returning from the sheet puts the caret back in the search, once the sheet has unmounted.
  const endPicking = (): void => {
    setPicking(false)
    requestAnimationFrame(() => field.querySelector('textarea')?.focus())
  }
  const saveFacets = (value: FacetSelection): void => {
    props.setFacets(value)
    // Applied tokens open a field still at one row to two; a field already open keeps its height.
    const enumed = props.groups.some(group => (value.enums[group.field]?.length ?? 0) > 0)
    if ((value.chosen.length > 0 || enumed) && heightStep() === 0) setHeightStep(1)
    endPicking()
  }
  // A tap outside the field collapses it to one row. The Facets sheet is an overlay, so taps
  // inside it do not count while it is open.
  const collapseOutside = (event: PointerEvent): void => {
    if (picking() || slot.contains(event.target as Node)) return
    setHeightStep(0)
  }
  onSettled(() => document.addEventListener('pointerdown', collapseOutside, true))
  onCleanup(() => document.removeEventListener('pointerdown', collapseOutside, true))
  const chosen = () => props.facets().chosen
  const remove = (path: string): void =>
    props.setFacets({ ...props.facets(), chosen: chosen().filter(item => item !== path) })
  const removeEnum = (group: EnumFacet, value: string): void =>
    props.setFacets(toggleFacetEnum(props.facets(), group.field, value))
  const enumTokens = (): EnumToken[] =>
    props.groups.flatMap(group =>
      group.values.filter(value => props.facets().enums[group.field]?.includes(value)).map(value => ({
        group,
        value
      }))
    )
  const rows = () => SEARCH_ROW_COUNTS[heightStep()]
  // Each click advances one count and wraps: one, two, five, one.
  const cycleRows = (): void => {
    setHeightStep((heightStep() + 1) % SEARCH_ROW_COUNTS.length)
  }
  const keyDown = (event: KeyboardEvent): void => {
    if (event.isComposing) return
    if (event.key === 'Enter') event.preventDefault()
    if (event.key !== 'Backspace' || props.text() !== '') return
    const path = FacetsState.order(chosen()).at(-1)
    const token = enumTokens().at(-1)
    if (path) remove(path)
    else if (token) removeEnum(token.group, token.value)
  }

  return (
    <div data-app='collection-search-slot' ref={slot}>
      <div
        data-app='collection-search-field'
        data-app-rows={rows()}
        data-app-expanded={rows() > 1 ? '' : undefined}
        ref={field}
      >
        <UiLayout
          gap='none'
          data-app='collection-search-content'
          role='group'
          aria-label='Search text and facets'
          tabindex={0}
        >
          <UiLayout
            variant='inline-fill'
            gap='none'
            data-app='collection-search-input-row'
            onClick={cycleRows}
          >
            <UiTextArea
              name='collection-search'
              aria-label={props.placeholder}
              placeholder={props.placeholder}
              rows={1}
              value={props.text()}
              onInput={event => {
                const input = event.currentTarget
                const text = input.value.replace(/[\r\n]+/g, ' ')
                if (text !== input.value) input.value = text
                props.type(text)
              }}
              onKeyDown={keyDown}
            />
            <Show when={props.catalog || props.groups.length > 0}>
              <UiActionButton
                density='dense'
                icon='card-stack-plus'
                label='Choose facets'
                labelMode='hidden'
                data-app='collection-search-facets'
                onClick={event => {
                  // The row's click cycles the height; the facets control must not.
                  event.stopPropagation()
                  setPicking(true)
                }}
              />
            </Show>
            <Show when={props.text().length > 0 || chosen().length > 0 || enumTokens().length > 0}>
              <UiActionButton
                density='dense'
                icon='eraser'
                label='Clear search'
                labelMode='hidden'
                data-app='collection-search-clear'
                // Pressing the control must not move focus off the search text.
                onPointerDown={event => event.preventDefault()}
                onMouseDown={event => event.preventDefault()}
                onClick={event => {
                  // The row's click cycles the height; the clear control must not.
                  event.stopPropagation()
                  props.clear()
                  // Clear empties the term and the tokens; the field returns to one row.
                  setHeightStep(0)
                  // Focus after Solid has re-rendered the field, as endPicking does.
                  requestAnimationFrame(() => field.querySelector('textarea')?.focus())
                }}
              />
            </Show>
          </UiLayout>
          <Show when={chosen().length > 0 || enumTokens().length > 0}>
            <UiLayout variant='cluster-wrap' gap='tight' data-app='collection-search-tokens'>
              <For each={enumTokens()}>
                {token => (
                  <span data-app='collection-search-token'>
                    <UiBadge variant='color' color={token.group.color?.(token.value) ?? 'gray'}>
                      {UiText.label(token.value)}
                    </UiBadge>
                    <UiActionButton
                      density='dense'
                      icon='cross-2'
                      label={`Remove ${token.group.label} ${UiText.label(token.value)}`}
                      labelMode='hidden'
                      // Pressing the control must not move focus off the search text.
                      onPointerDown={event => event.preventDefault()}
                      onMouseDown={event => event.preventDefault()}
                      onClick={() => {
                        removeEnum(token.group, token.value)
                        // Focus after Solid has re-rendered the field, as endPicking does.
                        requestAnimationFrame(() => field.querySelector('textarea')?.focus())
                      }}
                    />
                  </span>
                )}
              </For>
              <For each={FacetsState.order(chosen())}>
                {path => (
                  <span data-app='collection-search-token'>
                    <UiBadge
                      variant='color'
                      color={NAMESPACE_COLOR[FacetsState.lineage(path)[0] ?? ''] ?? 'gray'}
                    >
                      {tokenLabel(path)}
                    </UiBadge>
                    <UiActionButton
                      density='dense'
                      icon='cross-2'
                      label={`Remove ${tokenLabel(path)}`}
                      labelMode='hidden'
                      // Pressing the control must not move focus off the search text.
                      onPointerDown={event => event.preventDefault()}
                      onMouseDown={event => event.preventDefault()}
                      onClick={() => {
                        remove(path)
                        // Focus after Solid has re-rendered the field, as endPicking does.
                        requestAnimationFrame(() => field.querySelector('textarea')?.focus())
                      }}
                    />
                  </span>
                )}
              </For>
            </UiLayout>
          </Show>
        </UiLayout>
      </div>
      <Show when={picking()}>
        <SearchFacetPicker
          initial={props.facets()}
          catalog={props.catalog}
          groups={props.groups}
          save={saveFacets}
          close={endPicking}
        />
      </Show>
    </div>
  )
}

/** Host the shared facet picker over the Collection and apply its Done to search. */
const SearchFacetPicker = (props: {
  initial: FacetSelection
  catalog: boolean
  groups: readonly EnumFacet[]
  save: (facets: FacetSelection) => void
  close: () => void
}): UiComponent => (
  <UiDialog open size='sheet' surface='frameless' dismissible={false} label='Facets'>
    <FacetPicker
      initial={props.initial}
      catalog={props.catalog}
      groups={props.groups}
      onSave={props.save}
    >
      {picker => (
        <PanelList
          variant='tonal-dark'
          header={{
            contextTitle: picker.header().contextTitle,
            leading: (
              <PanelHeaderTitle
                title={picker.header().headerPath()[0]}
                path={picker.header().headerPath()}
              />
            ),
            trailing: (
              <UiLayout variant='inline-fit'>
                {picker.stepper()}
                <Show when={picker.header().returnToIndex}>
                  {back => (
                    <UiActionButton
                      {...picker.header().returnAction}
                      onClick={() => back()()}
                    />
                  )}
                </Show>
                <UiActionButton {...picker.save()} />
                <PanelClose onClick={props.close} />
              </UiLayout>
            )
          }}
        >
          {picker.body}
        </PanelList>
      )}
    </FacetPicker>
  </UiDialog>
)
