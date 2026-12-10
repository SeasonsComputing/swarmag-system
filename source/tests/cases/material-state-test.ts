/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Material draft tests                                                         ║
║ Verify draft ownership, normalization, and whole-hour form constraints.      ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { id, instantiable, toWhen } from '@core/std'
import type { Note } from '@domain/abstractions/common.ts'
import type { Material } from '@domain/abstractions/material.ts'
import { scopes } from '@front/api/scopes.ts'
import {
  createMaterialState,
  materialDraft,
  reEntryIntervalError
} from '@front/app-admin/catalogs/materials/material-state.ts'
import { assert, assertEquals } from '@std/assert'

Deno.test('Material scope owns labels and projects edits and clearing atomically', () => {
  const source = material()
  const state = createMaterialState(source)
  assertEquals(materialDraft(createMaterialState()).labels, [])
  assertEquals(materialDraft(state).labels, source.labels)
  const labels = [{ url: 'http://example.com/new-label.pdf', description: 'New label' }]
  state.setLabels(labels)
  labels[0].description = 'Changed caller'
  const draft = materialDraft(state)
  assertEquals(draft.labels[0].description, 'New label')
  const patch = scopes.Materials.detail.toUpdate(source.id, draft)
  assertEquals(patch.labels, draft.labels)
  assertEquals(scopes.Materials.detail.adapter.fromDomain(patch).labels, draft.labels)
  state.setLabels([])
  assertEquals(scopes.Materials.detail.toUpdate(source.id, materialDraft(state)).labels, [])
  assertEquals(source.labels[0].description, 'Original label')
})

Deno.test('Material state isolates source, accepted notes, and projections', () => {
  const source = material()
  const state = createMaterialState(source)
  source.notes[0].content = 'Changed source'
  assertEquals(state.notes()[0].content, 'Original note')
  const incoming = [note()]
  state.setNotes(incoming)
  incoming[0].content = 'Changed accepted input'
  const projected = materialDraft(state)
  projected.notes[0].content = 'Changed projection'
  assertEquals(state.notes()[0].content, 'Original note')
})

Deno.test('Material optional clearing preserves false and external reference text semantics', () => {
  const state = createMaterialState(material())
  state.setRestrictedUse(false)
  state.setStorageLocation(' ')
  state.setSdsUrl('  external reference  ')
  state.setReEntryIntervalHours(undefined)
  const patch = scopes.Materials.detail.toUpdate(id(), materialDraft(state))
  assertEquals(patch.storageLocation, null)
  assertEquals(patch.registration?.[0]?.reEntryIntervalHours, undefined)
  assertEquals(patch.registration?.[0]?.restrictedUse, false)
  state.setRegistered(false)
  assertEquals(scopes.Materials.detail.toUpdate(id(), materialDraft(state)).registration, [])
  assertEquals(patch.sdsUrl, 'external reference')
})

Deno.test('Re-entry form accepts blank or positive whole hours and rejects invalid numbers', () => {
  for (const value of [undefined, 1, 12, 48]) assertEquals(reEntryIntervalError(value), null)
  for (const value of [0, -1, 0.5, 12.5, NaN, Infinity, -Infinity]) {
    assert(reEntryIntervalError(value) !== null)
  }
})

const note = (): Note => ({
  createdAt: toWhen('2026-10-27T12:00:00Z'),
  content: 'Original note',
  attachments: []
})

const material = (): Material =>
  instantiable<Material>({
    name: 'Reference material',
    form: 'liquid',
    facets: [],
    registration: [{
      signalWord: 'caution',
      restrictedUse: true,
      reEntryIntervalHours: 24,
      epaNumber: 'ABC'
    }],
    storageLocation: 'Store',
    sdsUrl: 'https://example.com/sds.pdf',
    notes: [note()],
    labels: [{ url: 'https://example.com/label.pdf', description: 'Original label' }]
  })
