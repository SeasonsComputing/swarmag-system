/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Facet catalog tests                                                          ║
║ Verify Registry operations over a versioned catalog record.                  ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { id, Registry, toWhen } from '@core/std'
import { ApiError } from '@core/stdx'
import { FacetCatalogAdapter } from '@domain/adapters/common-adapter.ts'
import { Facets } from '@front/api/facets.ts'
import { assertEquals, assertRejects } from '@std/assert'
import { FacetSamples } from '@tests/fixtures/facet-samples.ts'

Deno.test('Facet catalog preserves an empty bucket and its identity', async () => {
  const catalog = makeCatalog()
  const work = await catalog.levels(await catalog.read()).namespace.resolve('Work')
  const bucketId = id()
  const bucket = await catalog.levels(await catalog.read()).bucket.create(
    work.id,
    'New-Bucket',
    bucketId
  )
  assertEquals((await catalog.read()).facets.includes(bucket.path), true)

  let levels = catalog.levels(await catalog.read())
  assertEquals(await levels.bucket.create(work.id, 'Other-Name', bucketId), bucket)
  assertEquals(await levels.bucket.list(work.id).then(nodes => nodes.map(node => node.name)), [
    'Method',
    'New-Bucket'
  ])
  const facet = await levels.facet.create(bucketId, 'Right-of-Way')
  assertEquals((await catalog.read()).facets.includes(bucket.path), false)

  levels = catalog.levels(await catalog.read())
  assertEquals((await levels.facet.resolve('Work/New-Bucket/Right-of-Way')).id, facet.id)
  await levels.facet.delete(facet.id)
  assertEquals((await catalog.read()).facets.includes(bucket.path), true)
})

Deno.test('Facet catalog keeps identity, rejects sibling collisions, and accepts the last save', async () => {
  const catalog = makeCatalog()
  const baseline = await catalog.read()
  const levels = catalog.levels(baseline)
  const work = await levels.namespace.resolve('Work')
  const stale = catalog.levels(baseline)
  const old = await levels.facet.resolve(baseline.facets[0])
  const bucket = await levels.bucket.resolve('Work/Method')
  await assertRejects(() => levels.bucket.create(work.id, bucket.name), ApiError, 'sibling')
  await assertRejects(() => levels.facet.create(bucket.id, 'wrong case'), Error, 'Title-Case')
  await levels.bucket.update(bucket.id, 'Application-Method')
  const after = catalog.levels(await catalog.read())
  const current = await after.facet.resolve(old.path)
  assertEquals(
    Registry.canonical(Registry.parse(old.path)),
    Registry.canonical(Registry.parse(current.path))
  )
  assertEquals((await after.bucket.get(bucket.id)).name, 'Application-Method')
  await stale.facet.update(old.id, 'Ground')
  const latest = catalog.levels(await catalog.read())
  assertEquals((await latest.facet.get(old.id)).name, 'Ground')
  assertEquals((await latest.bucket.get(bucket.id)).name, 'Method')
  assertEquals(latest.label(old.path), 'Ground')
  await latest.facet.delete(old.id)
  assertEquals(catalog.levels(await catalog.read()).label(old.path), old.name)
})

Deno.test('Facet ids cannot be reused at another depth or under another parent', async () => {
  const catalog = makeCatalog()
  const first = catalog.levels(await catalog.read())
  const work = await first.namespace.resolve('Work')
  const target = await first.namespace.resolve('Target')
  const bucket = await first.bucket.create(target.id, 'Target-Bucket')
  const levels = catalog.levels(await catalog.read())
  const method = await levels.bucket.resolve('Work/Method')
  const aerial = await levels.facet.resolve('Work/Method/Aerial')

  assertEquals(await levels.facet.create(method.id, 'Other-Name', aerial.id), aerial)
  for (
    const attempt of [
      () => levels.bucket.create(work.id, 'Reused-Bucket', bucket.id),
      () => levels.bucket.create(work.id, 'Reused-Namespace', target.id),
      () => levels.bucket.create(work.id, 'Reused-Facet', aerial.id),
      () => levels.facet.create(bucket.id, 'Reused-Facet', aerial.id)
    ]
  ) {
    const error = await assertRejects(attempt, ApiError, 'already belongs')
    assertEquals(error.status, 409)
  }
})

const makeCatalog = (): Facets => {
  let catalog = FacetSamples.aerialSpray
  let writes = 0
  return new Facets({
    get: () => Promise.resolve(catalog),
    update: (scope, update) => {
      writes++
      catalog = FacetCatalogAdapter.toDomain({
        ...FacetCatalogAdapter.fromDomain(catalog),
        ...scope.fromDomain(update),
        updated_at: toWhen(`2026-12-04T00:00:0${writes}Z`)
      })
      return Promise.resolve(catalog)
    }
  })
}
