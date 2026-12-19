/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Facet navigator levels                                                       ║
║ Live namespace, bucket, and facet rows over the session catalog.             ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Live namespace, bucket, and facet rows over the session catalog.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
FacetNavigatorLevels  Builds consumer-owned catalog navigation.
└ root                Declare catalog levels and row behavior.
FacetNavigation       Consumer callbacks and row state.
├ choose              Activate a facet.
├ enter               Receive the current namespace and bucket.
├ checked             Read a facet's checked state.
├ selected            Read an entry's selection.
├ edit                Optional independent bucket action.
└ retire              Optional independent facet action.
*/

import type { RegistryDeclaration } from '@core/std'
import { Facets } from '@front/api/facets.ts'
import type { FacetEntry } from '@front/api/facets.ts'
import { FacetsState } from '@front/app/stores/facets-state.ts'
import type { DrillLevel, DrillRow } from './drill-navigator.tsx'

/** Consumer actions and the current level's catalog location. */
export type FacetNavigation = {
  choose: (entry: FacetEntry, namespace: RegistryDeclaration, bucket: FacetEntry) => void
  enter?: (namespace?: RegistryDeclaration, bucket?: FacetEntry) => void
  checked?: (entry: FacetEntry) => boolean
  selected?: (entry: FacetEntry) => boolean
  edit?: (entry: FacetEntry, namespace: RegistryDeclaration) => void
  retire?: (entry: FacetEntry) => void
}

/** Live catalog levels; snapshot replacement immediately updates the visible rows. */
export const FacetNavigatorLevels = {
  root: (consumer: FacetNavigation): DrillLevel => {
    const { checked, selected, edit, retire } = consumer
    const level = (
      column: string,
      rows: () => readonly DrillRow[],
      enter: () => void,
      path?: () => readonly string[]
    ): DrillLevel => ({
      column,
      empty: `No ${column.toLowerCase()}s.`,
      rows,
      enter,
      path,
      load: () => Promise.resolve(rows())
    })
    const facets = (namespace: RegistryDeclaration, bucket: FacetEntry): DrillLevel =>
      level(
        'Facet',
        () =>
          FacetsState.facets(bucket.id).map(entry => ({
            key: entry.id,
            label: FacetsState.label(entry.path),
            choose: () => consumer.choose(entry, namespace, bucket),
            checked: checked && (() => checked(entry)),
            selected: selected && (() => selected(entry)),
            action: retire
              ? {
                icon: 'trash',
                label: `Retire ${entry.name}`,
                onClick: () => retire(entry)
              }
              : undefined
          })),
        () => consumer.enter?.(namespace, bucket),
        () => [
          namespace.name,
          FacetsState.label(bucket.path)
        ]
      )
    const buckets = (namespace: RegistryDeclaration): DrillLevel =>
      level(
        'Bucket',
        () =>
          FacetsState.buckets(namespace.id).map(entry => ({
            key: entry.id,
            label: FacetsState.label(entry.path),
            selected: selected && (() => selected(entry)),
            action: edit
              ? {
                icon: 'pencil-1',
                label: `Edit ${entry.name}`,
                onClick: () => edit(entry, namespace)
              }
              : undefined,
            open: () => facets(namespace, entry)
          })),
        () => consumer.enter?.(namespace),
        () => [namespace.name]
      )
    return level('Namespace', () =>
      Facets.namespaces.map(entry => ({
        key: entry.id,
        label: entry.name,
        open: () => buckets(entry)
      })), () => consumer.enter?.())
  }
}
