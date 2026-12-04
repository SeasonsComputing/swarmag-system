/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Asset domain abstractions                                                    ║
║ Canonical types for assets and asset classification.                         ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Defines asset reference and operational asset abstractions.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
AssetType       Reference type for categorizing assets.
ASSET_STATUSES  Allowed asset status values.
AssetStatus     Asset status derived from ASSET_STATUSES.
Asset           Operational equipment or resource.
*/

import type { AssociationOne, CompositionMany, Instantiable } from '@core/std'
import type { Note } from '@domain/abstractions/common.ts'

/** Reference type for categorizing assets. */
export type AssetType = Instantiable & {
  label: string
  active: boolean
  facets: CompositionMany<string>
}

/** Allowed asset status values. */
export const ASSET_STATUSES = ['active', 'maintenance', 'retired', 'reserved'] as const
export type AssetStatus = (typeof ASSET_STATUSES)[number]

/** Operational equipment or resource. */
export type Asset = Instantiable & {
  type: AssociationOne<AssetType>
  notes: CompositionMany<Note>
  label: string
  description?: string
  serialNumber?: string
  status: AssetStatus
}
