/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Facet form tests                                                             ║
║ Verify naming, sibling identity, and isolated record facet drafts.           ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { id } from '@core/std'
import { Facets } from '@front/api/facets.ts'
import { scopes } from '@front/api/scopes.ts'
import {
  assetTypeDraft,
  createAssetTypeState
} from '@front/app-admin/catalogs/asset-types/asset-type-state.ts'
import { readFacetDraft } from '@front/app-admin/catalogs/facets/facet-draft.ts'
import type { FacetForm } from '@front/app-admin/catalogs/facets/facet-draft.ts'
import {
  createMaterialState,
  materialDraft
} from '@front/app-admin/catalogs/materials/material-state.ts'
import { createServiceState, serviceDraft } from '@front/app-admin/catalogs/services/service-state.ts'
import { assert, assertEquals, assertNotStrictEquals } from '@std/assert'
import { AssetSamples } from '@tests/fixtures/asset-samples.ts'
import { FacetSamples } from '@tests/fixtures/facet-samples.ts'
import { copyDraft, isDraftChanged } from '@ux/shell/workbench/workbench-draft.ts'

Deno.test('Facet form rejects invalid locations, names, and siblings while permitting its own name', () => {
  const namespace = Facets.namespaces[0].id
  const bucket = id()
  const sibling = { id: id(), name: 'Right-of-Way', path: '' }
  const draft: FacetForm = { kind: 'facet', namespace, bucket, name: sibling.name }
  assertEquals(readFacetDraft({ ...draft, namespace: undefined }, []), 'Choose a namespace.')
  assertEquals(readFacetDraft({ ...draft, bucket: undefined }, []), 'Choose a bucket.')
  assertEquals(readFacetDraft(draft, [sibling]), 'A sibling already has that name.')
  assert(typeof readFacetDraft({ ...draft, id: sibling.id }, [sibling]) !== 'string')
  for (const name of ['', 'lowercase', 'Two Words', 'Brush-and-Weeds', 'of-Brush', 'Brush-of']) {
    assert(typeof readFacetDraft({ ...draft, name }, []) === 'string')
  }
  for (const name of ['Right-of-Way', 'RTK-Base', 'P150', 'Brush']) {
    assert(typeof readFacetDraft({ ...draft, name }, []) !== 'string')
  }
  assert(typeof readFacetDraft({ kind: 'bucket', namespace, name: 'Brush' }, []) !== 'string')
})

Deno.test('AssetType facet edits isolate inputs and projections and participate in dirty checks', () => {
  const paths = FacetSamples.aerialSpray.facets
  const source = { ...AssetSamples.types[0], facets: [...paths] }
  const state = createAssetTypeState(source)
  const baseline = assetTypeDraft(state)
  source.facets.length = 0
  assertEquals(state.facets(), paths)
  const accepted = [...paths]
  state.setFacets(accepted)
  accepted.length = 0
  const projected = assetTypeDraft(state)
  assertNotStrictEquals(projected.facets, state.facets())
  assertEquals(state.facets(), paths)
  assertEquals(isDraftChanged(assetTypeDraft(state), baseline), false)
  state.setFacets([])
  assertEquals(isDraftChanged(assetTypeDraft(state), baseline), true)
  assertEquals(scopes.AssetTypes.detail.toUpdate(source.id, assetTypeDraft(state)).facets, [])
})

Deno.test('Service and Material scopes persist chosen facets and explicitly clear them', () => {
  const paths = FacetSamples.aerialSpray.facets
  const service = createServiceState()
  service.setCategory('ground-machinery-services')
  const baseline = copyDraft(serviceDraft(service))
  const incoming = [...paths]
  service.setFacets(incoming)
  incoming.length = 0
  assertEquals(service.facets(), paths)
  assertEquals(isDraftChanged(serviceDraft(service), baseline), true)
  const draft = { ...serviceDraft(service), category: 'ground-machinery-services' as const }
  assertEquals(scopes.Services.detail.toCreate(draft).facets, paths)
  assertEquals(scopes.Services.detail.toUpdate(id(), draft).facets, paths)
  const material = createMaterialState()
  material.setFacets([...paths])
  const projected = materialDraft(material)
  assertNotStrictEquals(projected.facets, material.facets())
  assertEquals(material.facets(), paths)
  assertEquals(scopes.Materials.detail.toCreate(materialDraft(material)).facets, paths)
  material.setFacets([])
  assertEquals(scopes.Materials.detail.toUpdate(id(), materialDraft(material)).facets, [])
})

Deno.test('Facet save projection proves the namespace and bucket and excludes form-only fields', () => {
  const namespace = Facets.namespaces[0].id
  const bucket = id()
  const facet = readFacetDraft({ kind: 'facet', namespace, bucket, name: 'Aerial' }, [])
  assert(typeof facet !== 'string')
  assert(facet.kind === 'facet')
  assertEquals(facet.bucket, bucket)
  assertEquals(facet.namespace, namespace)
  const group = readFacetDraft({ kind: 'bucket', namespace, bucket, name: 'Method' }, [])
  assert(typeof group !== 'string')
  assertEquals(group.kind, 'bucket')
  assertEquals(group.namespace, namespace)
  assertEquals('bucket' in group, false)
})
