/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Material domain adapters                                                     ║
║ Dictionary serialization for material topic abstractions.                    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Maps storage dictionaries to material abstractions and back.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
MaterialLabelAdapter         Deserialize/Serialize MaterialLabel.
MaterialRegistrationAdapter  Deserialize/Serialize MaterialRegistration.
MaterialAdapter              Deserialize/Serialize Material.
*/

import { InstantiableAdapt, makeAdapter } from '@core/stdx'
import type { Material, MaterialLabel, MaterialRegistration } from '@domain/abstractions/material.ts'
import { NoteAdapter } from '@domain/adapters/common-adapter.ts'

/** Deserialize/Serialize MaterialLabel. */
export const MaterialLabelAdapter = makeAdapter<MaterialLabel>({
  url: ['url'],
  description: ['description']
})

/** Deserialize/Serialize MaterialRegistration. */
export const MaterialRegistrationAdapter = makeAdapter<MaterialRegistration>({
  epaNumber: ['epa_number'],
  signalWord: ['signal_word'],
  restrictedUse: ['restricted_use'],
  reEntryIntervalHours: ['re_entry_interval_hours']
})

/** Deserialize/Serialize Material. */
export const MaterialAdapter = makeAdapter<Material>({
  ...InstantiableAdapt,
  registration: ['registration', MaterialRegistrationAdapter],
  labels: ['labels', MaterialLabelAdapter],
  notes: ['notes', NoteAdapter],
  name: ['name'],
  form: ['form'],
  storageLocation: ['storage_location'],
  sdsUrl: ['sds_url'],
  facets: ['facets']
})
