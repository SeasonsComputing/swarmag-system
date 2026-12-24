/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Facet catalog state                                                          ║
║ Shared classification catalog for the prepared session.                      ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Holds the catalog snapshot used for display and as the baseline for edits.
In-flight reads and writes cannot restore data after the session clears.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
FacetsStore          Reactive catalog snapshot.
└ levels             Indexed levels for the current session.
FacetsStateContract  Extends SessionServiceContract.
├ store              Current snapshot.
├ buckets            List buckets in a namespace.
├ facets             List facets in a bucket.
├ label              Prefer the current label and retain retired labels.
├ lineage            Labels of a path's lineage, namespace to facet.
├ qualifiedLabel     A path's labels below its namespace: Bucket/Facet.
├ order              Sort paths in catalog order.
├ includes           Compare canonical facet identities.
├ createBucket       Create an empty bucket.
├ createFacet        Create a facet within a bucket.
├ rename             Rename a bucket or facet.
└ retire             Remove a facet from the catalog.
FacetsState          Shared facet catalog service.
*/

import type { Id } from '@core/std'
import type { FacetCatalog } from '@domain/abstractions/common.ts'
import { api } from '@front/api/api.ts'
import type { FacetEntry, FacetLevels } from '@front/api/facets.ts'
import { createStore } from '@solid-js'
import type { SessionServiceContract } from '@ux/shell/runtime/session-contracts.ts'

/** Indexed catalog levels held for the current session. */
export type FacetsStore = {
  readonly levels: FacetLevels | undefined
}

/** Session catalog operations and intent-based reads. */
export interface FacetsStateContract extends SessionServiceContract {
  store: FacetsStore
  buckets: (namespace: Id) => readonly FacetEntry[]
  facets: (bucket: Id) => readonly FacetEntry[]
  label: (path: string) => string
  lineage: (path: string) => readonly string[]
  qualifiedLabel: (path: string) => string
  order: (paths: readonly string[]) => string[]
  includes: (paths: readonly string[], path: string) => boolean
  createBucket: (namespace: Id, name: string, id?: Id) => Promise<void>
  createFacet: (bucket: Id, name: string, id?: Id) => Promise<void>
  rename: (id: Id, name: string) => Promise<void>
  retire: (facet: Id) => Promise<void>
}

/** Reactive storage */
const [facetsStore, setFacetsStore] = createStore<FacetsStore>({ levels: undefined })

/** Advances on clear; a load or save started earlier discards its result. */
let generation = 0

/** Load the catalog for this session. */
const initFacets = async (): Promise<void> => {
  const owner = generation
  const catalog = await api.Facets.read()
  if (owner === generation) setCatalog(catalog)
}

/** Clear the catalog and invalidate work from the previous session. */
const clearFacets = (): void => {
  generation++
  setCatalog()
}

/** List buckets in a namespace from the loaded catalog. */
const bucketsIn = (namespace: Id): readonly FacetEntry[] =>
  facetsStore.levels?.bucket.childrenOf(namespace) ?? []

/** List facets in a bucket from the loaded catalog. */
const facetsIn = (bucket: Id): readonly FacetEntry[] =>
  facetsStore.levels?.facet.childrenOf(bucket) ?? []

/** Prefer the current label and retain retired labels. */
const labelOf = (path: string): string => facetsStore.levels?.label(path) ?? path

/** Labels of a path's lineage, from its namespace to the path itself. */
const lineageOf = (path: string): readonly string[] => facetsStore.levels?.lineage(path) ?? [path]

/** A path's labels below its namespace: Bucket/Facet. */
const qualifiedLabelOf = (path: string): string => lineageOf(path).slice(1).join('/')

/** Sort paths in catalog order; one no longer in the catalog follows, as given. */
const orderOf = (paths: readonly string[]): string[] => facetsStore.levels?.order(paths) ?? [...paths]

/** Compare facet identities independently of their display names. */
const includesFacet = (paths: readonly string[], path: string): boolean =>
  facetsStore.levels?.includes(paths, path) ?? false

/** Create an empty bucket. */
const createBucket = async (namespace: Id, name: string, id?: Id): Promise<void> => {
  await editLevels().bucket.create(namespace, name, id)
}

/** Create a facet in its bucket. */
const createFacet = async (bucket: Id, name: string, id?: Id): Promise<void> => {
  await editLevels().facet.create(bucket, name, id)
}

/** Rename a bucket or facet while keeping its id. */
const renameNode = async (id: Id, name: string): Promise<void> => {
  const { bucket, facet } = editLevels()
  if (facet.has(id)) await facet.update(id, name)
  else await bucket.update(id, name)
}

/** Retire a facet from selection. */
const retireFacet = async (id: Id): Promise<void> => {
  await editLevels().facet.delete(id)
}

/** Shared catalog state for a prepared session. */
export const FacetsState: FacetsStateContract = {
  store: facetsStore,
  init: initFacets,
  clear: clearFacets,
  buckets: bucketsIn,
  facets: facetsIn,
  label: labelOf,
  lineage: lineageOf,
  qualifiedLabel: qualifiedLabelOf,
  order: orderOf,
  includes: includesFacet,
  createBucket,
  createFacet,
  rename: renameNode,
  retire: retireFacet
}

// ────────────────────────────────────────────────────────────────────────────
// SNAPSHOT ACCESS
// ────────────────────────────────────────────────────────────────────────────

/** Hold the levels built from a catalog; a save accepted after a clear is discarded. */
const setCatalog = (catalog?: FacetCatalog): void => {
  const owner = generation
  setFacetsStore(draft => {
    Object.assign(draft, {
      levels: catalog && api.Facets.levels(catalog, saved => {
        if (owner === generation) setCatalog(saved)
      })
    })
  })
}

const editLevels = (): FacetLevels => {
  const levels = facetsStore.levels
  if (!levels) throw new Error('The facet catalog is unavailable before session preparation.')
  return levels
}
