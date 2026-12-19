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
import type { Workflow } from '@domain/abstractions/workflow.ts'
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
const { Workflows } = await import('@front/app-admin/jobs/workflows/workflow-api.ts')
const { visitFromSchedule, workFromSchedule } = await import(
  '@front/app-admin/jobs/assessment/assessment-state.ts'
)

Deno.test('Workflow choices apply together in check order and persist only on Job Save', async () => {
  const template = (name: string) =>
    instantiable<Workflow>({ basisId: undefined, name, version: '1.0', facets: [], notes: [] })
  const retained = template('Retained')
  const removed = template('Removed')
  const first = template('First checked')
  const second = template('Second checked')
  const definition = Jobs.create()
  const readTree = Workflows.tree
  const createWorkflow = api.Workflows.create
  const replaceLinks = api.WorkflowTasks.replaceLinks
  const createJob = api.Jobs.create
  const replaceWorkflows = api.JobWorkflows.replace
  const written: Workflow[] = []
  let order: readonly string[] = []
  let fail = false
  Workflows.tree = owner => {
    const workflow = [retained, removed, first, second].find(item => item.id === owner)!
    if (fail && owner === second.id) return Promise.reject(new Error('Template read failed'))
    return Promise.resolve({ workflow, tasks: [] })
  }
  api.Workflows.create = input => {
    const workflow = instantiable<Workflow>(input)
    written.push(workflow)
    return Promise.resolve(workflow)
  }
  api.WorkflowTasks.replaceLinks = () => Promise.resolve()
  api.Jobs.create = input => Promise.resolve(instantiable<Job>(input))
  api.JobWorkflows.replace = (_owner, ids) => {
    order = ids
    return Promise.resolve()
  }
  try {
    definition.setCustomer(CustomerSamples.blueMesaRanch)
    await definition.changeWorkflows([retained, removed, removed], [])
    const before = definition.job().workflows
    fail = true
    await assertRejects(
      () => definition.changeWorkflows([first, second], [removed.id]),
      Error,
      'Template read failed'
    )
    assertEquals(definition.job().workflows, before)
    fail = false
    await definition.changeWorkflows([first, second], [removed.id])
    const chosen = definition.job().workflows
    assertEquals(chosen.map(workflow => workflow.basisId), [retained.id, first.id, second.id])
    assertEquals(chosen[0], before[0])
    assertEquals(written, [])
    assertEquals(order, [])

    await definition.save()
    assertEquals(written.map(workflow => workflow.basisId), [retained.id, first.id, second.id])
    assertEquals(order, written.map(workflow => workflow.id))
  } finally {
    Workflows.tree = readTree
    api.Workflows.create = createWorkflow
    api.WorkflowTasks.replaceLinks = replaceLinks
    api.Jobs.create = createJob
    api.JobWorkflows.replace = replaceWorkflows
  }
})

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
