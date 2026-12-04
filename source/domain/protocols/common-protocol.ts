/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Common protocol types                                                        ║
║ Boundary payload contracts for shared abstractions.                          ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Defines create and update protocol payload shapes for FacetCatalog.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
FacetCatalogCreate  Create payload for FacetCatalog.
FacetCatalogUpdate  Update payload for FacetCatalog.
*/

import type { CreateFromInstantiable, UpdateFromInstantiable } from '@core/std'
import type { FacetCatalog } from '@domain/abstractions/common.ts'

/** Create payload for FacetCatalog. */
export type FacetCatalogCreate = CreateFromInstantiable<FacetCatalog>

/** Update payload for FacetCatalog. */
export type FacetCatalogUpdate = UpdateFromInstantiable<FacetCatalog>
