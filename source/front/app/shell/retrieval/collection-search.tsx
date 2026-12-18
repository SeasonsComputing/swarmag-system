/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Collection search                                                            ║
║ A Collection's search criteria, its narrowed read, and its one field.        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Narrowing a Collection is query input: the term and the chosen facets build the
provider's declared query, read under the Manager's key. A closed enum on the
records is a facet in search, as the user meets it. The field shows the chosen
facets as removable tokens, then the term, then Facets, which opens a sheet of
the enum groups and the catalog namespaces whose checks apply at once.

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
import type { CollectionSearchContract } from '@ux/shell/workbench/collection-contract.ts'
import { UiActionButton, UiBadge, UiDialog, UiInput, UiLayout, UiText } from '@ux/ui'
import type { UiBadgeColor, UiComponent } from '@ux/ui'
import { DrillNavigator } from './drill-navigator.tsx'
import type { DrillLevel, DrillRow } from './drill-navigator.tsx'
import { FacetNavigatorLevels } from './facet-navigator-levels.ts'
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

/** Add a value to a set, or remove it when present. */
const toggle = (values: readonly string[], value: string): readonly string[] =>
  values.includes(value) ? values.filter(item => item !== value) : [...values, value]

/** Hold a Collection's criteria and read the list its declared query narrows. */
export const createCollectionSearch = <R extends Instance, T extends Instance = R>(
  options: CollectionSearchOptions<R, T>
): CollectionSearch<T> => {
  const [text, setText] = createSignal('')
  const [term, setTerm] = createSignal('')
  const [chosen, setChosen] = createSignal<readonly string[]>(options.initialFacets ?? [])
  const [enums, setEnums] = createSignal<Readonly<Record<string, readonly string[]>>>({})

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
  // The search is read once, where the key is built; the fetch uses the values its key names.
  const query = useQuery(() => {
    const search = { term: term(), chosen: chosen(), enums: enums() }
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
      placeholderData: (previous: T[] | undefined) => previous
    }
  })
  const clear = (): void => {
    clearTimeout(pause)
    setText('')
    setTerm('')
    setChosen([])
    setEnums({})
  }

  return {
    list: () => query.isSuccess || query.isRefetchError ? query.data : [],
    isLoading: () => query.isPending,
    error: () => query.error,
    refresh: async () => {
      await query.refetch()
    },
    contract: {
      narrowed: () =>
        term() !== '' || chosen().length > 0 || Object.values(enums()).some(values => values.length > 0),
      clear,
      field: () => (
        <SearchField
          placeholder={options.placeholder}
          catalog={options.facets?.catalog ?? false}
          groups={options.facets?.enums ?? []}
          text={text}
          type={type}
          chosen={chosen}
          setChosen={setChosen}
          enums={enums}
          setEnums={setEnums}
        />
      )
    }
  }
}

/** One enum token: the group's field and one of its values. */
type EnumToken = { group: EnumFacet; value: string }

/** Facet tokens, the term, and Facets in one field. */
const SearchField = (props: {
  placeholder: string
  catalog: boolean
  groups: readonly EnumFacet[]
  text: () => string
  type: (value: string) => void
  chosen: () => readonly string[]
  setChosen: (paths: readonly string[]) => void
  enums: () => Readonly<Record<string, readonly string[]>>
  setEnums: (enums: Readonly<Record<string, readonly string[]>>) => void
}): UiComponent => {
  const [picking, setPicking] = createSignal(false)
  let field!: HTMLDivElement
  let tokenWindow!: HTMLDivElement
  let tokens!: HTMLDivElement
  let resize: ResizeObserver | undefined
  let membership: MutationObserver | undefined
  const [expanded, setExpanded] = createSignal(false)
  const [overflowing, setOverflowing] = createSignal(false)

  const updateTokenFocus = (open: boolean): void => {
    const bottom = tokenWindow.getBoundingClientRect().bottom
    for (const token of tokens.querySelectorAll<HTMLElement>('[data-app="collection-search-token"]')) {
      token.inert = !open && token.getBoundingClientRect().bottom > bottom + 0.5
    }
  }
  const measureTokens = (): void => {
    const overflows = tokens.offsetHeight > tokenWindow.clientHeight
    const open = overflows && expanded()
    setOverflowing(overflows)
    if (!overflows) setExpanded(false)
    updateTokenFocus(open)
  }
  onSettled(() => {
    field.querySelector('input')?.focus()
    resize = new ResizeObserver(measureTokens)
    resize.observe(tokenWindow)
    resize.observe(tokens)
    membership = new MutationObserver(measureTokens)
    membership.observe(tokens, { childList: true })
  })
  onCleanup(() => {
    resize?.disconnect()
    membership?.disconnect()
  })
  const toggleTokens = (): void => {
    const open = !expanded()
    setExpanded(open)
    updateTokenFocus(open)
  }
  const remove = (path: string): void => props.setChosen(props.chosen().filter(item => item !== path))
  const toggleEnum = (group: EnumFacet, value: string): void =>
    props.setEnums({ ...props.enums(), [group.field]: toggle(props.enums()[group.field] ?? [], value) })
  const enumTokens = (): EnumToken[] =>
    props.groups.flatMap(group =>
      group.values.filter(value => props.enums()[group.field]?.includes(value)).map(value => ({
        group,
        value
      }))
    )
  const keyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Backspace' || props.text() !== '') return
    const path = FacetsState.order(props.chosen()).at(-1)
    const token = enumTokens().at(-1)
    if (path) remove(path)
    else if (token) toggleEnum(token.group, token.value)
  }
  const groupLevel = (group: EnumFacet): DrillLevel => {
    const rows = (): readonly DrillRow[] =>
      group.values.map(value => ({
        label: UiText.label(value),
        checked: () => props.enums()[group.field]?.includes(value) ?? false,
        choose: () => toggleEnum(group, value)
      }))
    return {
      column: group.label,
      empty: `No ${group.label.toLowerCase()} values.`,
      rows,
      load: () => Promise.resolve(rows()),
      path: () => [group.label]
    }
  }
  const groupRows = (): readonly DrillRow[] =>
    props.groups.map(group => ({ label: group.label, open: () => groupLevel(group) }))
  const catalog = props.catalog
    ? FacetNavigatorLevels.root({
      checked: entry => FacetsState.includes(props.chosen(), entry.path),
      choose: entry =>
        props.setChosen(
          FacetsState.includes(props.chosen(), entry.path)
            ? props.chosen().filter(path => !FacetsState.includes([path], entry.path))
            : [...props.chosen(), entry.path]
        )
    })
    : undefined
  const root: DrillLevel = {
    ...catalog,
    column: 'Facet',
    empty: 'No facets.',
    rows: () => [...groupRows(), ...(catalog?.rows?.() ?? [])],
    load: async () => [...groupRows(), ...(catalog ? await catalog.load() : [])]
  }

  return (
    <div
      data-app='collection-search-field'
      data-app-expanded={expanded() ? '' : undefined}
      ref={field}
    >
      <UiLayout variant='inline-fit' gap='tight' data-app='collection-search-controls'>
        <UiInput
          name='collection-search'
          aria-label={props.placeholder}
          placeholder={props.chosen().length || enumTokens().length ? undefined : props.placeholder}
          value={props.text()}
          onInput={event => props.type(event.currentTarget.value)}
          onKeyDown={keyDown}
        />
        <Show when={props.catalog || props.groups.length > 0}>
          <UiActionButton
            density='dense'
            icon='card-stack-plus'
            label='Facets'
            labelMode='visible'
            onClick={() => setPicking(true)}
          />
        </Show>
        <Show when={overflowing() || expanded()}>
          <UiActionButton
            density='dense'
            icon={expanded() ? 'chevron-up' : 'chevron-down'}
            label={expanded() ? 'Collapse facets' : 'Expand facets'}
            aria-expanded={expanded() ? 'true' : 'false'}
            onClick={toggleTokens}
          />
        </Show>
      </UiLayout>
      <div data-app='collection-search-token-window' ref={tokenWindow}>
        <UiLayout variant='cluster-wrap' gap='tight' data-app='collection-search-tokens' ref={tokens}>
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
                  onClick={() => toggleEnum(token.group, token.value)}
                />
              </span>
            )}
          </For>
          <For each={FacetsState.order(props.chosen())}>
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
                  onClick={() => remove(path)}
                />
              </span>
            )}
          </For>
        </UiLayout>
      </div>
      <Show when={picking()}>
        <UiDialog open size='sheet' surface='frameless' dismissible={false} label='Facets'>
          <DrillNavigator
            variant='tonal-dark'
            title='Facets'
            root={root}
            hostActions={<PanelClose onClick={() => setPicking(false)} />}
          />
        </UiDialog>
      </Show>
    </div>
  )
}
