/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Asset type catalog state                                                     ║
║ Shared asset types for the prepared session.                                 ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Loads undeleted types for lookup and assignment. A read started before clear
cannot repopulate the catalog for a later session.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
ASSET_TYPES_QUERY_KEY    Prefix for queries that resolve stored references.
AssetTypesStore          Reactive session snapshot and load status.
├ records                Loaded catalog where available.
└ error                  Latest load failure.
AssetTypesStateContract  Extends SessionServiceContract.
├ store                  Current session snapshot.
├ ready                  Whether the catalog loaded successfully.
├ failed                 Whether the catalog read failed.
├ error                  The catalog failure for the manager host.
├ records                All undeleted types, including inactive types.
├ active                 Types available for new assignments.
└ refresh                Reload the catalog after a mutation.
AssetTypesState          Shared asset type catalog service.
*/

import { listAll } from '@core/stdx'
import type { AssetType } from '@domain/abstractions/asset.ts'
import { api } from '@front/api/api.ts'
import { createStore } from '@solid-js'
import type { SessionServiceContract } from '@ux/shell/runtime/session-contracts.ts'

/** Prefix for queries that resolve stored references. */
export const ASSET_TYPES_QUERY_KEY = ['asset-types'] as const

/** Current catalog and the state of loads made for the session. */
export type AssetTypesStore = {
  readonly records: readonly AssetType[] | undefined
  readonly error: unknown
}

/** Session service for asset type catalog access. */
export interface AssetTypesStateContract extends SessionServiceContract {
  store: AssetTypesStore
  ready: () => boolean
  failed: () => boolean
  error: () => unknown
  records: () => readonly AssetType[]
  active: () => readonly AssetType[]
  refresh: () => Promise<void>
}

/** Reactive storage */
const [assetTypesStore, setAssetTypesStore] = createStore<AssetTypesStore>({
  records: undefined,
  error: undefined
})

/** Advances on clear; a load started earlier discards its result. */
let generation = 0

/** Load the current asset types for the session. */
const initAssetTypes = (): Promise<void> => loadAssetTypes()

/** Clear the session snapshot and invalidate any current load. */
const clearAssetTypes = (): void => {
  generation++
  setAssetTypesStore(draft => {
    Object.assign(draft, { records: undefined, error: undefined })
  })
}

/** Whether the catalog has loaded. */
const isReady = (): boolean => assetTypesStore.records !== undefined

/** Whether the most recent load failed. */
const hasFailed = (): boolean => assetTypesStore.error !== undefined

/** Report the most recent catalog load failure. */
const loadError = (): unknown => assetTypesStore.error

/** Read the full undeleted catalog. */
const allTypes = (): readonly AssetType[] => assetTypesStore.records ?? []

/** Read only types available for assignment. */
const activeTypes = (): readonly AssetType[] => allTypes().filter(type => type.active)

/** Refresh the catalog after a write while the session still owns it. */
const refreshAssetTypes = async (): Promise<void> => {
  if (assetTypesStore.records !== undefined) await loadAssetTypes()
}

/** Shared asset types for a prepared session. */
export const AssetTypesState: AssetTypesStateContract = {
  store: assetTypesStore,
  init: initAssetTypes,
  clear: clearAssetTypes,
  ready: isReady,
  failed: hasFailed,
  error: loadError,
  records: allTypes,
  active: activeTypes,
  refresh: refreshAssetTypes
}

// ────────────────────────────────────────────────────────────────────────────
// LOAD
// ────────────────────────────────────────────────────────────────────────────

const loadAssetTypes = async (): Promise<void> => {
  const owner = generation
  try {
    const records = await Array.fromAsync(listAll(api.AssetTypes))
    if (owner === generation) {
      setAssetTypesStore(draft => {
        Object.assign(draft, { records, error: undefined })
      })
    }
  } catch (error) {
    if (owner === generation) {
      setAssetTypesStore(draft => {
        Object.assign(draft, { error })
      })
    }
    throw error
  }
}
