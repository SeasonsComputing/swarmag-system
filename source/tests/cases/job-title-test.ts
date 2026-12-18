/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job title tests                                                              ║
║ Covers the work phrase and the date selected by job status.                  ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { id, toWhen } from '@core/std'
import type { JobHub } from '@domain/abstractions/job.ts'
import type { Service } from '@domain/abstractions/service.ts'
import { JobTitles } from '@front/api/job-title.ts'
import { assertEquals } from '@std/assert'
import { CustomerSamples } from '@tests/fixtures/customer-samples.ts'
import { JobSamples } from '@tests/fixtures/job-samples.ts'

const assessment = JobSamples.ranchMappingAssessment
const { createdAt, updatedAt } = assessment
const customer = CustomerSamples.blueMesaRanch
const hub: JobHub = {
  id: assessment.jobId,
  job: {
    id: assessment.jobId,
    customerId: customer.id,
    status: 'open',
    createdAt,
    updatedAt
  },
  customer,
  services: [],
  customerName: customer.name,
  status: 'open'
}
const service: Service = {
  id: id(),
  sku: 'A-1',
  name: 'Aerial fertilizer',
  category: 'aerial-drone-services',
  notes: [],
  facets: [],
  createdAt,
  updatedAt
}

Deno.test('Job title omits absent parts and describes the services without shortening names', () => {
  assertEquals(JobTitles.text(hub), customer.name)
  const withService = { ...hub, services: [service] }
  assertEquals(JobTitles.parts(withService), {
    who: customer.name,
    work: service.name,
    when: undefined
  })
  assertEquals(JobTitles.text(withService), `${customer.name} · Aerial fertilizer`)
  const survey = { ...service, id: id(), name: 'Aerial survey' }
  assertEquals(
    JobTitles.text({ ...hub, services: [service, survey] }),
    `${customer.name} · Aerial Drone Services`
  )
  const ground: Service = { ...service, id: id(), category: 'ground-machinery-services' }
  assertEquals(
    JobTitles.text({ ...hub, services: [ground, service, survey] }),
    `${customer.name} · 3 services`
  )
})

Deno.test('Job title moves from the visit date to the run date as its status changes', () => {
  const year = new Date().getFullYear()
  const formatter = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
  const visitDate = new Date(year, 11, 17, 12)
  const runDate = new Date(year + 1, 0, 5, 12)
  const visit = { ...assessment, scheduledAt: toWhen(visitDate) }
  assertEquals(
    JobTitles.text({ ...hub, assessment: visit }),
    `${customer.name} · ${formatter.format(visitDate)}`
  )
  const planning: JobHub = {
    ...hub,
    assessment: visit,
    job: { ...hub.job, status: 'planning' },
    status: 'planning'
  }
  assertEquals(JobTitles.text(planning), customer.name)
  assertEquals(
    JobTitles.text({
      ...planning,
      plan: {
        id: id(),
        plannerId: id(),
        jobId: hub.id,
        notes: [],
        pinnedNotes: [],
        scheduledStart: toWhen(runDate),
        durationEstimate: 4,
        createdAt,
        updatedAt
      }
    }),
    `${customer.name} · ${formatter.format(runDate)} ${year + 1}`
  )
})
