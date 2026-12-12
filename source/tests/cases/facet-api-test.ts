/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Facet API tests                                                              ║
║ Verify facet adapters, references, and protocol validation.                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Facet adapter and protocol validation contract tests.
*/

import { FacetCatalogAdapter } from '@domain/adapters/common-adapter.ts'
import {
  isNote,
  validateFacetCatalogCreate,
  validateFacetCatalogUpdate
} from '@domain/validators/common-validator.ts'
import { validateServiceCreate, validateServiceUpdate } from '@domain/validators/service-validator.ts'
import { validateWorkflowCreate, validateWorkflowUpdate } from '@domain/validators/workflow-validator.ts'
import { assert, assertEquals } from '@std/assert'
import { FacetSamples } from '@tests/fixtures/facet-samples.ts'

Deno.test('Facet catalog adapter round-trips facet paths', () => {
  const catalog = FacetSamples.aerialSpray
  const record = FacetCatalogAdapter.fromDomain(catalog)
  assertEquals(record.facets, catalog.facets)
  assertEquals(FacetCatalogAdapter.toDomain(record), catalog)
})

Deno.test('Facet catalog validates the string collection without interpreting its entries', () => {
  const catalog = FacetSamples.aerialSpray
  assertEquals(validateFacetCatalogCreate(catalog), null)
  assertEquals(validateFacetCatalogCreate({ facets: [] }), null)
  assertEquals(validateFacetCatalogUpdate({ id: catalog.id, facets: ['opaque'] }), null)
  // @ts-expect-error Exercise the runtime boundary with a non-string entry.
  assert(validateFacetCatalogCreate({ facets: [1] }) !== null)
})

Deno.test('Note validation accepts notes without tags', () => {
  assert(isNote({
    attachments: [],
    createdAt: FacetSamples.aerialSpray.createdAt,
    content: 'Operational knowledge'
  }))
})

Deno.test('Service and Workflow create and update validate facet references', () => {
  const service = {
    name: 'Aerial spray',
    sku: 'A-CHEM-01',
    category: 'aerial-drone-services' as const,
    notes: [],
    facets: FacetSamples.aerialSpray.facets
  }
  const workflow = {
    basisId: undefined,
    name: 'Spray preparation',
    version: '1.0',
    notes: [],
    facets: service.facets
  }
  assertEquals(validateServiceCreate(service), null)
  assertEquals(validateWorkflowCreate(workflow), null)
  const patch = { id: FacetSamples.aerialSpray.id, facets: service.facets }
  assertEquals(validateServiceUpdate(patch), null)
  assertEquals(validateWorkflowUpdate(patch), null)
  for (const facets of [[], service.facets]) {
    assertEquals(validateServiceCreate({ ...service, facets }), null)
    assertEquals(validateWorkflowCreate({ ...workflow, facets }), null)
  }
  const opaque = { ...patch, facets: ['opaque'] }
  assertEquals(validateServiceUpdate(opaque), null)
  assertEquals(validateWorkflowUpdate(opaque), null)
})
