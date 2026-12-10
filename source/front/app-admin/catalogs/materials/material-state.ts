/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Material draft state                                                         ║
║ Holds transient form fields and projects the owned draft.                    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Holds transient form fields and projects the owned draft.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
MaterialDraft  Fields owned by the Material form.
materialDraft  Project normalized form state.
MaterialState  Reactive draft fields and setters.
├ facets, setFacets  Read and edit copied facet paths.
├ name, setName  Read and edit name.
├ epaNumber, setEpaNumber  Read and edit epaNumber.
├ registered, setRegistered  Include or clear registration.
├ form, setForm  Read and edit form.
├ signalWord, setSignalWord  Read and edit signalWord.
├ restrictedUse, setRestrictedUse  Read and edit restrictedUse.
├ reEntryIntervalHours, setReEntryIntervalHours  Read and edit reEntryIntervalHours.
├ storageLocation, setStorageLocation  Read and edit storageLocation.
├ sdsUrl, setSdsUrl  Read and edit sdsUrl.
├ labels, setLabels  Read and edit label references.
└ notes, setNotes  Read and edit notes.
createMaterialState  Open an isolated draft.
reEntryIntervalError  Check optional positive whole hours.
*/

import { expectPositiveNumber, toTrimmed } from '@core/std'
import type { ExpectResult } from '@core/std'
import type { DraftOf } from '@core/stdx'
import type { Note } from '@domain/abstractions/common.ts'
import type {
  Material,
  MaterialForm,
  MaterialLabel,
  MaterialSignalWord
} from '@domain/abstractions/material.ts'
import type { scopes } from '@front/api/scopes.ts'
import { createSignal } from '@solid-js'
import type { Accessor, Setter } from '@solid-js'
import { copyDraft } from '@ux/shell/workbench/workbench-draft.ts'
import { UiText } from '@ux/ui/components/ui-helpers.ts'

/** Fields owned by the Material form. */
export type MaterialDraft = DraftOf<typeof scopes.Materials.detail>

/** Reactive state for one Material draft. */
export type MaterialState = {
  facets: Accessor<readonly string[]>
  setFacets: (value: readonly string[]) => void
  name: Accessor<string>
  setName: Setter<string>
  epaNumber: Accessor<string>
  setEpaNumber: Setter<string>
  registered: Accessor<boolean>
  setRegistered: Setter<boolean>
  form: Accessor<MaterialForm>
  setForm: Setter<MaterialForm>
  signalWord: Accessor<MaterialSignalWord>
  setSignalWord: Setter<MaterialSignalWord>
  restrictedUse: Accessor<boolean>
  setRestrictedUse: Setter<boolean>
  reEntryIntervalHours: Accessor<number | undefined>
  setReEntryIntervalHours: Setter<number | undefined>
  storageLocation: Accessor<string>
  setStorageLocation: Setter<string>
  sdsUrl: Accessor<string>
  setSdsUrl: Setter<string>
  labels: Accessor<readonly MaterialLabel[]>
  setLabels: (value: readonly MaterialLabel[]) => void
  notes: Accessor<readonly Note[]>
  setNotes: (value: readonly Note[]) => void
}

/** Project trimmed fields and isolated notes. */
export const materialDraft = (state: MaterialState): MaterialDraft => {
  return copyDraft({
    facets: [...state.facets()],
    name: toTrimmed(state.name()),
    form: state.form(),
    registration: state.registered()
      ? [{
        epaNumber: toTrimmed(state.epaNumber()),
        signalWord: state.signalWord(),
        restrictedUse: state.restrictedUse(),
        reEntryIntervalHours: state.reEntryIntervalHours()
      }]
      : [],
    storageLocation: UiText.optional(toTrimmed(state.storageLocation())),
    sdsUrl: UiText.optional(toTrimmed(state.sdsUrl())),
    labels: state.labels(),
    notes: state.notes()
  })
}

/** Open a draft without sharing structured values with its source. */
export const createMaterialState = (record: Material | null = null): MaterialState => {
  const [facets, setFacets] = createSignal<readonly string[]>([...(record?.facets ?? [])])
  const [name, setName] = createSignal<string>(record?.name ?? '')
  const registration = record?.registration[0]
  const [registered, setRegistered] = createSignal(registration !== undefined)
  const [epaNumber, setEpaNumber] = createSignal<string>(registration?.epaNumber ?? '')
  const [form, setForm] = createSignal<MaterialForm>(record?.form ?? 'liquid')
  const [signalWord, setSignalWord] = createSignal<MaterialSignalWord>(
    registration?.signalWord ?? 'none'
  )
  const [restrictedUse, setRestrictedUse] = createSignal<boolean>(registration?.restrictedUse ?? false)
  const [reEntryIntervalHours, setReEntryIntervalHours] = createSignal<number | undefined>(
    registration?.reEntryIntervalHours
  )
  const [storageLocation, setStorageLocation] = createSignal<string>(record?.storageLocation ?? '')
  const [sdsUrl, setSdsUrl] = createSignal<string>(record?.sdsUrl ?? '')
  const [labels, setLabels] = createSignal<readonly MaterialLabel[]>(copyDraft(record?.labels ?? []))
  const [notes, setNotes] = createSignal<readonly Note[]>(copyDraft(record?.notes ?? []))
  return {
    facets,
    setFacets: value => setFacets([...value]),
    name,
    setName,
    registered,
    setRegistered,
    epaNumber,
    setEpaNumber,
    form,
    setForm,
    signalWord,
    setSignalWord,
    restrictedUse,
    setRestrictedUse,
    reEntryIntervalHours,
    setReEntryIntervalHours,
    storageLocation,
    setStorageLocation,
    sdsUrl,
    setSdsUrl,
    labels,
    setLabels: value => setLabels(copyDraft(value)),
    notes,
    setNotes: value => setNotes(copyDraft(value))
  }
}

/** Blank or positive whole hours, as entered in the Manager. */
export const reEntryIntervalError = (value: number | undefined): ExpectResult => {
  const error = expectPositiveNumber(value, 'Re-entry interval', true)
  if (error) return error
  return value === undefined || Number.isInteger(value) ? null : 'Enter whole hours.'
}
