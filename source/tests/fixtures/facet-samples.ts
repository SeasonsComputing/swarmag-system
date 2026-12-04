/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Facet fixtures                                                               ║
║ Shared classification catalog for adapter and validation tests.              ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Facet catalog fixture for adapter and boundary validation tests.

Shared classification catalog for adapter and validation tests.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
FacetSamples  Shared fixture samples.
├ aerialSpray             Catalog containing a sample facet.
└ all                     All facet records.
*/

import { id, toWhen } from '@core/std'
import type { FacetCatalog } from '@domain/abstractions/common.ts'

/** Catalog containing a sample facet. */
const AerialSpray: FacetCatalog = {
  id: id(),
  facets: [
    'id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/'
    + 'id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/'
    + 'id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial'
  ],
  createdAt: toWhen('2026-10-06T00:00:00Z'),
  updatedAt: toWhen('2026-10-06T00:00:00Z')
}

/** Every facet fixture, for integrity checks. */
const ALL: readonly FacetCatalog[] = [AerialSpray]

/** Shared fixture samples. */
export const FacetSamples = {
  aerialSpray: AerialSpray,
  all: ALL
}
