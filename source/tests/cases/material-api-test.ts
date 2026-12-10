/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Material API integration tests                                               ║
║ Exercise composed clients and owned scopes through an in-memory transport.   ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { Config } from '@core/cfg/config.ts'
import { Supabase } from '@core/db/supabase.ts'
import { id, isId, Registry } from '@core/std'
import type { Dictionary } from '@core/std'
import { JobAssessmentMaterialAdapter } from '@domain/adapters/job-adapter.ts'
import { scopes } from '@front/api/scopes.ts'
import {
  createMaterialState,
  materialDraft
} from '@front/app-admin/catalogs/materials/material-state.ts'
import { assert, assertEquals, assertRejects } from '@std/assert'
import { createClient } from '@supabase/client'

Config.init({
  get: key => key === 'LOCAL_DB_NAME' ? 'material-api-test' : `${key}-material-api-test`,
  fail: message => {
    throw new Error(message)
  }
}, [
  'LOCAL_DB_NAME',
  'DOCUMENT_INBOX_DB_NAME',
  'ATTACHMENTS_SERVER_ROOT',
  'FIELD_BINDER_INBOX_DB_NAME',
  'FIELD_BINDER_DB_NAME',
  'FIELD_BINDER_SERVER_ROOT'
])
const { api } = await import('@front/api/api.ts')

Deno.test('Material client exercises CRUD and soft deletion', async () => {
  await withTransport(async () => {
    const materialState = createMaterialState()
    materialState.setName('  Reference material  ')
    materialState.setRegistered(true)
    materialState.setEpaNumber('ABC')
    materialState.setReEntryIntervalHours(24)
    const material = await api.Materials.create(
      scopes.Materials.detail.toCreate(materialDraft(materialState))
    )
    assertEquals(material.name, 'Reference material')
    assertEquals(material.labels, [])
    assertEquals((await api.Materials.get(material.id)).registration[0]?.reEntryIntervalHours, 24)
    materialState.setRegistered(false)
    const changed = await api.Materials.update(
      scopes.Materials.detail.adapter,
      scopes.Materials.detail.toUpdate(material.id, materialDraft(materialState))
    )
    assertEquals(changed.registration, [])
    assertEquals((await api.Materials.list()).data.length, 1)

    const removed = await api.Materials.delete(material.id)
    assertEquals(removed.id, material.id)
    assert(removed.deletedAt)
    assertEquals((await api.Materials.get(material.id)).deletedAt, removed.deletedAt)
    assertEquals((await api.Materials.list()).data, [])
    await assertRejects(() => api.Materials.delete(material.id))
  })
})

Deno.test('Material updates preserve labels and clear owned optionals', async () => {
  await withTransport(async tables => {
    const state = createMaterialState()
    state.setName('Material with documents')
    state.setSdsUrl('https://example.com/sds.pdf')
    const created = await api.Materials.create(scopes.Materials.detail.toCreate(materialDraft(state)))
    const labels = [{ url: 'https://example.com/label.pdf', description: 'Keep label' }]
    tables.materials[0].labels = labels
    state.setLabels(labels)
    state.setSdsUrl(' ')
    const updated = await api.Materials.update(
      scopes.Materials.detail.adapter,
      scopes.Materials.detail.toUpdate(created.id, materialDraft(state))
    )
    assertEquals(updated.labels, labels)
    assertEquals(updated.sdsUrl, undefined)
    assertEquals(updated.registration, [])
    assertEquals(tables.materials[0].labels, labels)
  })
})

Deno.test('Material client enforces validators before dispatch', async () => {
  await withTransport(async tables => {
    await assertRejects(() =>
      api.Materials.create({
        name: '',
        form: 'liquid',
        facets: [],
        registration: [],
        labels: [],
        notes: []
      })
    )
    assertEquals(tables.materials, [])
  })
})

Deno.test('Job material clients round-trip assessment kinds and plan quantities', async () => {
  await withTransport(async () => {
    const kind = Registry.verbose(Registry.build(
      { id: id(), name: 'Material' },
      { id: id(), name: 'Kind' },
      { id: id(), name: 'Seed' }
    ))
    const assessmentId = id()
    const materialId = id()
    await assertRejects(() =>
      api.JobAssessmentMaterials.create({ assessmentId, materialId: undefined, kind: ' ' })
    )
    const selected = await api.JobAssessmentMaterials.create({
      assessmentId,
      materialId: undefined,
      kind
    })
    assertEquals(selected.materialId, undefined)
    const assigned = await api.JobAssessmentMaterials.update(JobAssessmentMaterialAdapter, {
      id: selected.id,
      assessmentId,
      kind,
      materialId
    })
    assertEquals(assigned.materialId, materialId)
    assertEquals(assigned.kind, kind)
    const cleared = await api.JobAssessmentMaterials.update(JobAssessmentMaterialAdapter, {
      id: selected.id,
      assessmentId,
      kind,
      materialId: null
    })
    assertEquals(cleared.materialId, undefined)

    const plan = await api.JobPlanMaterials.create({
      planId: id(),
      materialId,
      amount: 15,
      unit: 'pound',
      targetArea: 3,
      targetAreaUnit: 'acre'
    })
    assertEquals(await api.JobPlanMaterials.get(plan.id), plan)
    assertEquals(plan.amount, 15)
    assertEquals(plan.unit, 'pound')
    assertEquals(plan.targetArea, 3)
    assertEquals(plan.targetAreaUnit, 'acre')
  })
})

// Isolate only transport; exercise the production SDK, adapters, scopes, and validators.
const withTransport = async (
  run: (tables: Dictionary<Dictionary[]>) => Promise<void>
): Promise<void> => {
  const tables: Dictionary<Dictionary[]> = {
    materials: [],
    job_assessment_materials: [],
    job_plan_materials: []
  }
  const original = Supabase.client
  const client = createClient('http://material-api.invalid', 'test-key', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: async (input, init) => {
        const request = new Request(input, init)
        const url = new URL(request.url)
        const table = url.pathname.slice('/rest/v1/'.length)
        assert(table in tables)
        const rows = tables[table]
        const target = url.searchParams.get('id')?.slice('eq.'.length)
        if (request.method === 'POST') {
          const row = await request.json() as Dictionary
          assert(isId(row.id))
          rows.push(row)
          return Response.json(row)
        }
        let visible = rows.filter(row => target === undefined || row.id === target)
        if (url.searchParams.get('deleted_at') === 'is.null') {
          visible = visible.filter(row => !row.deleted_at)
        }
        if (request.method === 'PATCH') {
          assertEquals(url.searchParams.get('deleted_at'), 'is.null')
          if (visible.length === 0) {
            return Response.json({ code: 'PGRST116', message: 'No live record' }, { status: 406 })
          }
          const patch = await request.json() as Dictionary
          Object.assign(visible[0], patch)
          return Response.json(visible[0])
        }
        assertEquals(request.method, 'GET')
        if (target !== undefined) {
          assertEquals(url.searchParams.get('deleted_at'), null)
          return Response.json(visible[0])
        }
        assertEquals(url.searchParams.get('deleted_at'), 'is.null')
        return Response.json(visible)
      }
    }
  })
  Supabase.client = () => client
  try {
    await run(tables)
  } finally {
    Supabase.client = original
  }
}
