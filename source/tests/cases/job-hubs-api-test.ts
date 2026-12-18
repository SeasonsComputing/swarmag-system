/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job Hubs API stage tests                                                     ║
║ Verify the seeded jobs and their joined parts through the authenticated API. ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { DenoProvider } from '@core/cfg/deno-provider.ts'
import { assert, assertEquals } from '@std/assert'
import { StageSession } from '@tests/fixtures/stage-session.ts'

const RUN_STAGE_TESTS = new DenoProvider().get('RUN_STAGE_TESTS') === '1'
if (RUN_STAGE_TESTS) await import('../config/stage-config.ts')

const JOB_IDS = [
  '01a30008-0000-7000-8000-000000000001',
  '01a30008-0000-7000-8000-000000000002',
  '01a30008-0000-7000-8000-000000000003',
  '01a30008-0000-7000-8000-000000000004',
  '01a30008-0000-7000-8000-000000000005',
  '01a30008-0000-7000-8000-000000000006',
  '01a30008-0000-7000-8000-000000000007',
  '01a30008-0000-7000-8000-000000000008'
] as const

Deno.test({
  name: 'job hubs read the seeded jobs and their parts on stage',
  ignore: !RUN_STAGE_TESTS,
  async fn() {
    const { api } = await import('@front/api/api.ts')
    const { queries } = await import('@front/api/queries.ts')
    await StageSession.run(async () => {
      const query = queries.JobHubs.byId.build({ where: { id: { in: JOB_IDS } } })
      const first = await api.JobHubs.list({ query, limit: 4 })
      assert(first.hasMore)
      assert(first.cursor)
      const second = await api.JobHubs.list({ query, limit: 4, cursor: first.cursor })
      assertEquals(second.hasMore, false)
      assertEquals(second.cursor, null)

      const hubs = [...first.data, ...second.data]
      assertEquals(hubs.map(hub => hub.id), [...JOB_IDS])
      for (const hub of hubs) {
        assertEquals(hub.job.id, hub.id)
        assertEquals(hub.customer.id, hub.job.customerId)
        assertEquals(hub.services.length, 1)
        assertEquals(hub.customerName, hub.customer.name)
        assertEquals(hub.status, hub.job.status)
      }

      const [open, assessing, planning] = hubs
      assertEquals(open.job.status, 'open')
      assertEquals(open.customer.name, 'Jenkins Family')
      assertEquals(open.assessment, undefined)
      assertEquals(open.plan, undefined)
      assertEquals(assessing.assessment?.jobId, assessing.id)
      assertEquals(assessing.plan, undefined)

      assertEquals(await api.JobHubs.get(planning.id), planning)
      assertEquals(planning.job.status, 'planning')
      assertEquals(planning.customer.name, 'Pedernales Pecan Co.')
      assertEquals(planning.customer.primaryContact[0]?.displayName, 'Raul Ortega')
      assertEquals(planning.services[0]?.sku, 'A-CHEM-02')
      assertEquals(planning.assessment?.jobId, planning.id)
      assertEquals(planning.assessment?.sites[0]?.workZones[0]?.label, 'Orchard Block A')
      assertEquals(planning.plan?.jobId, planning.id)
      assertEquals(planning.plan?.durationEstimate, 6)

      const byCustomer = queries.JobHubs.search.build({ search: 'jenkins family' })
      const customerMatches = await api.JobHubs.list({ query: byCustomer })
      assert(customerMatches.data.some(hub => hub.id === open.id))
      assert(
        customerMatches.data.every(hub => hub.customerName.toLowerCase().includes('jenkins family'))
      )

      const where = { status: { in: ['assessing', 'planning'] } } as const
      const byStatus = queries.JobHubs.search.build({ where })
      const statusMatches = await api.JobHubs.list({ query: byStatus })
      assert(statusMatches.data.some(hub => hub.id === assessing.id))
      assert(statusMatches.data.some(hub => hub.id === planning.id))
      assert(statusMatches.data.every(hub => hub.status === 'assessing' || hub.status === 'planning'))

      const combined = queries.JobHubs.search.build({ search: 'hollis ranch', where })
      const combinedMatches = await api.JobHubs.list({ query: combined })
      assert(combinedMatches.data.some(hub => hub.id === assessing.id))
      assert(combinedMatches.data.every(hub =>
        hub.customerName.toLowerCase().includes('hollis ranch')
        && (hub.status === 'assessing' || hub.status === 'planning')
      ))
    })
  }
})
