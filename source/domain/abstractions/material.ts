/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Material domain abstractions                                                 ║
║ Canonical types for material products.                                       ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Defines material classification, label metadata, and material records.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
MATERIAL_FORMS         Allowed physical forms.
MaterialForm           Physical form derived from MATERIAL_FORMS.
MATERIAL_SIGNAL_WORDS  Allowed material signal word values.
MaterialSignalWord     Signal word derived from MATERIAL_SIGNAL_WORDS.
MaterialLabel          Label or document pointer metadata.
MaterialRegistration   Product registration.
Material               Material product.
*/

import type { CompositionMany, CompositionOptional, Instantiable } from '@core/std'
import type { Note } from '@domain/abstractions/common.ts'

/** Allowed physical forms. */
export const MATERIAL_FORMS = ['liquid', 'granular'] as const
export type MaterialForm = (typeof MATERIAL_FORMS)[number]

/** Allowed material signal word values. */
export const MATERIAL_SIGNAL_WORDS = ['none', 'danger', 'warning', 'caution'] as const
export type MaterialSignalWord = (typeof MATERIAL_SIGNAL_WORDS)[number]

/** Label or document pointer metadata. */
export type MaterialLabel = {
  url: string
  description?: string
}

/** Registration of a pesticide product. */
export type MaterialRegistration = {
  epaNumber: string
  signalWord: MaterialSignalWord
  restrictedUse: boolean
  reEntryIntervalHours?: number
}

/** Product the company buys and dispenses. */
export type Material = Instantiable & {
  registration: CompositionOptional<MaterialRegistration>
  labels: CompositionMany<MaterialLabel>
  notes: CompositionMany<Note>
  name: string
  form: MaterialForm
  storageLocation?: string
  sdsUrl?: string
  facets: CompositionMany<string>
}
