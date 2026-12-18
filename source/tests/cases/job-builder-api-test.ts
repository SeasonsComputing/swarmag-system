/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job Builder API test                                                         ║
║ Verifies independently saved edits, retry, and visit booking.                ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { Config } from '@core/cfg/config.ts'
import { instantiable, toWhen } from '@core/std'
import type { Job, JobAssessment, JobPlan } from '@domain/abstractions/job.ts'
import type { Service } from '@domain/abstractions/service.ts'
import { assert, assertEquals, assertRejects } from '@std/assert'
import { CustomerSamples } from '@tests/fixtures/customer-samples.ts'
import { UserSamples } from '@tests/fixtures/user-samples.ts'

Config.init({
  get: key => `job-test-${key}`,
  fail: message => {
    throw new Error(message)
  }
}, [
  'LOCAL_DB_NAME',
  'DOCUMENT_INBOX_DB_NAME',
  'ATTACHMENTS_SERVER_ROOT',
  'FIELD_BINDER_SERVER_ROOT',
  'FIELD_BINDER_INBOX_DB_NAME',
  'FIELD_BINDER_DB_NAME'
])
const { api } = await import('@front/api/api.ts')
const { Jobs } = await import('@front/app-admin/jobs/builder/job-api.ts')
const { visitFromSchedule, workFromSchedule } = await import(
  '@front/app-admin/jobs/assessment/assessment-state.ts'
)

Deno.test('Save retries plan writes and Book visit moves the job to assessing', async () => {
  const customer = CustomerSamples.blueMesaRanch
  const assessor = UserSamples.administrator
  const service = instantiable<Service>({
    name: 'Ranch mapping',
    sku: 'MAP',
    category: 'aerial-drone-services',
    notes: [],
    facets: []
  })
  const writes: string[] = []
  const clients = [api.Jobs, api.JobServices, api.JobAssessments, api.JobPlans].map(client => ({
    client,
    original: { ...client }
  }))
  api.SessionState.setAuth(assessor.id)
  let rejectPlan = true
  api.Jobs.create = input => {
    writes.push('job')
    return Promise.resolve(instantiable<Job>(input))
  }
  api.JobServices.replace = (_owner, services) => {
    writes.push(services.length ? 'services' : 'clear services')
    return Promise.resolve()
  }
  api.JobAssessments.create = input => {
    writes.push('visit')
    return Promise.resolve(instantiable<JobAssessment>(input))
  }
  api.JobPlans.create = input => {
    assertEquals(input.plannerId, assessor.id)
    assertEquals(input.durationEstimate, 2)
    if (rejectPlan) {
      rejectPlan = false
      return Promise.reject(new Error('Plan write failed'))
    }
    writes.push('plan')
    return Promise.resolve(instantiable<JobPlan>(input))
  }
  const definition = Jobs.create()
  api.Jobs.update = (_scope, patch) => {
    writes.push('status')
    assertEquals(patch.id, definition.job().id)
    assertEquals('status' in patch && patch.status, 'assessing')
    return Promise.resolve({
      ...instantiable<Job>({ customerId: customer.id, status: 'assessing' }),
      id: patch.id
    })
  }
  try {
    definition.setCustomer(customer)
    definition.client.setServices([service])
    await definition.save()
    assertEquals(writes, ['job', 'services'])
    assertEquals(definition.job().status, 'open')
    await assertRejects(() => definition.bookVisit(), Error, 'visit date')
    definition.client.setWork({
      ...workFromSchedule(toWhen('2027-01-11T12:00:00Z'), 2),
      stored: false
    })

    await assertRejects(() => definition.save(), Error, 'Plan write failed')
    assert(definition.dirty())
    assertEquals(writes, ['job', 'services'])
    await definition.save()
    assertEquals(writes, ['job', 'services', 'plan'])
    assertEquals(definition.job().status, 'open')

    definition.client.setVisit(visitFromSchedule(assessor.id, toWhen('2027-01-10T12:00:00Z')))
    await definition.bookVisit()
    assertEquals(definition.job().status, 'assessing')
    definition.client.setServices([])
    await definition.save()
    assertEquals(writes, ['job', 'services', 'plan', 'visit', 'status', 'clear services'])
  } finally {
    api.SessionState.clear()
    for (const { client, original } of clients) Object.assign(client, original)
  }
})
