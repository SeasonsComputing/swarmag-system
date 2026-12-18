/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Browser test backend                                                         ║
║ Serves isolated Supabase responses for Admin browser scenarios.              ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Provides the authenticated administrator and a fresh set of tables per test.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
TEST_BACKEND     Origin intercepted by the browser.
TEST_CODE        Code accepted by test authentication.
makeMemoryBackend      Build an isolated browser request handler.
makeMemoryRestBackend  Serve isolated REST tables to SDK client tests.
*/

import type { Dictionary } from '@core/std'
import { AssetAdapter } from '@domain/adapters/asset-adapter.ts'
import { CustomerAdapter } from '@domain/adapters/customer-adapter.ts'
import { JobAdapter, JobAssessmentAdapter } from '@domain/adapters/job-adapter.ts'
import { UserAdapter } from '@domain/adapters/user-adapter.ts'
import { AssetSamples } from './asset-samples.ts'
import { CustomerSamples } from './customer-samples.ts'
import { JobSamples } from './job-samples.ts'
import { UserSamples } from './user-samples.ts'

/** Origin intercepted by the browser. */
export const TEST_BACKEND = 'https://swarmag-ui.invalid'
/** Code accepted by test authentication. */
export const TEST_CODE = '123456'

/** Build an isolated Supabase request handler. */
export const makeMemoryBackend = (
  beforeRead?: (table: string) => Promise<void>
): (request: Request) => Promise<Response> => {
  const administrator = UserSamples.administrator
  const user = {
    id: administrator.id,
    role: 'authenticated',
    aud: 'authenticated',
    email: administrator.primaryEmail,
    app_metadata: {},
    user_metadata: {},
    created_at: administrator.createdAt
  }
  const first = {
    id: '018cc251-f400-7000-8000-000000000001',
    label: 'Inspect the equipment',
    facets: [],
    notes: [],
    created_at: administrator.createdAt,
    updated_at: administrator.updatedAt
  }
  const customer = CustomerAdapter.fromDomain(CustomerSamples.blueMesaRanch)
  const assessment = JobSamples.ranchMappingAssessment
  const cancelledJob = JobAdapter.fromDomain({
    id: assessment.jobId,
    customerId: CustomerSamples.blueMesaRanch.id,
    status: 'cancelled',
    createdAt: assessment.createdAt,
    updatedAt: assessment.updatedAt
  })
  const cancelledAssessment = JobAssessmentAdapter.fromDomain({
    ...assessment,
    assessorId: administrator.id,
    pinnedNotes: [{ createdAt: assessment.createdAt, attachments: [], content: 'Use the north gate' }]
  })
  const jobs = [cancelledJob]
  const tables = new Map<string, Dictionary[]>([
    ['customers', [customer]],
    ['jobs', jobs],
    ['job_workflows', []],
    ['users', [UserAdapter.fromDomain(administrator)]],
    ['facet_catalogs', [{
      id: '01a23e4e-c4d7-7673-aeff-9a2371d84579',
      facets: [],
      created_at: administrator.createdAt,
      updated_at: administrator.updatedAt
    }]],
    ['asset_types', []],
    ['assets', [AssetAdapter.fromDomain(AssetSamples.drone)]],
    ['tasks', [first]],
    ['task_questions', []],
    ['services', []]
  ])
  return async request => {
    const url = new URL(request.url)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204 })
    if (url.pathname === '/rest/v1/rpc/user_has_access') {
      const input = await request.json()
      return Response.json(input.p_email === user.email)
    }
    if (url.pathname === '/auth/v1/otp') return Response.json({})
    if (url.pathname === '/auth/v1/verify') {
      const input = await request.json()
      if (input.token !== TEST_CODE || input.email !== user.email) {
        return Response.json({ message: 'Invalid test credentials' }, { status: 400 })
      }
      const issued = Math.floor(Date.now() / 1000)
      const token = [
        btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' })),
        btoa(JSON.stringify({ sub: user.id, iat: issued, exp: issued + 3600 })),
        'test'
      ].join('.')
      return Response.json({
        access_token: token,
        refresh_token: 'test',
        token_type: 'bearer',
        expires_in: 3600,
        user
      })
    }
    if (url.pathname === '/auth/v1/user') return Response.json(user)
    if (url.pathname.startsWith('/storage/v1/')) {
      return Response.json({ statusCode: '404', message: 'Object not found' }, { status: 404 })
    }
    const table = url.pathname.split('/').at(-1) ?? ''
    const rows = table === 'job_hubs'
      ? jobs.map<Dictionary>(job => ({
        id: job.id,
        job,
        customer,
        services: [],
        assessment: job.id === cancelledJob.id ? cancelledAssessment : null,
        plan: null,
        customer_name: customer.name,
        status: job.status
      }))
      : url.pathname.startsWith('/rest/v1/') && tables.get(table)
    if (!rows) {
      return Response.json({ message: `Unexpected test request: ${request.method} ${url.pathname}` }, {
        status: 501
      })
    }
    if (request.method === 'POST') {
      const row = await request.json() as Dictionary
      if (table === 'jobs') row.status ??= 'open'
      rows.push(row)
      return Response.json(row)
    }
    const filter = url.searchParams.get('id')?.slice(3)
    if (request.method === 'PATCH') {
      const row = rows.find(row => row.id === filter)
      if (!row) return Response.json({ code: 'PGRST116', message: 'No record' }, { status: 406 })
      Object.assign(row, await request.json())
      return Response.json(row)
    }
    await beforeRead?.(table)
    const active = url.searchParams.get('deleted_at') === 'is.null'
    const match = rows.filter(row =>
      (!filter || row.id === filter)
      && (!active || !row.deleted_at)
    )
    const single = request.headers.get('accept')?.includes('vnd.pgrst.object')
    if (single && match.length !== 1) {
      return Response.json({ code: 'PGRST116', message: 'Expected one record' }, { status: 406 })
    }
    return Response.json(single ? match[0] : match)
  }
}

/** Request and response hooks for REST client tests that inject provider failures. */
type MemoryRestOptions = {
  before?: (request: Request) => Promise<Response | undefined> | Response | undefined
  canWrite?: (request: Request, row: Dictionary) => boolean
  afterWrite?: (request: Request, rows: Dictionary[], status: number) => Response | undefined
  readLimit?: number
}

/** Build a table-backed handler for SDK reads, counts and mutations used by API tests. */
export const makeMemoryRestBackend = (
  tables: Dictionary<Dictionary[]>,
  options: MemoryRestOptions = {}
): (request: Request) => Promise<Response> =>
async request => {
  const early = await options.before?.(request)
  if (early) return early
  const url = new URL(request.url)
  const table = url.pathname.slice('/rest/v1/'.length)
  const rows = tables[table]
  if (!rows) return Response.json({ message: `Unexpected test table: ${table}` }, { status: 501 })

  const cursor = url.searchParams.get('or')?.match(
    /^\(([^.]+)\.gt\.([^,]+),and\(\1\.eq\.\2,([^.]+)\.gt\.([^)]+)\)\)$/
  )
  const visible = rows.filter(row => {
    for (const [key, value] of url.searchParams) {
      if (value === 'is.null' && row[key] != null) return false
      if (value.startsWith('eq.') && row[key] !== value.slice(3)) return false
      if (value.startsWith('gt.') && String(row[key]) <= value.slice(3)) return false
      if (value.startsWith('in.') && !value.slice(4, -1).split(',').includes(String(row[key]))) {
        return false
      }
    }
    if (!cursor) return true
    const [, group, after, other, last] = cursor
    return String(row[group]) > after || (row[group] === after && String(row[other]) > last)
  })

  const headers = { 'Content-Range': `*/${visible.length}` }
  const single = request.headers.get('accept')?.includes('object')
  if (request.method === 'HEAD') return new Response(null, { headers })
  if (request.method === 'GET') {
    if (single && visible.length !== 1) {
      return Response.json({ code: 'PGRST116', message: 'No record' }, { status: 406 })
    }
    const order = url.searchParams.get('order')?.split(',') ?? []
    visible.sort((left, right) => {
      for (const term of order) {
        const [column, direction] = term.split('.')
        const compared = String(left[column]).localeCompare(String(right[column]))
        if (compared) return direction === 'desc' ? -compared : compared
      }
      return 0
    })
    const limit = Math.min(
      options.readLimit ?? Infinity,
      Number(url.searchParams.get('limit') ?? Infinity)
    )
    return Response.json(single ? visible[0] : visible.slice(0, limit), { headers })
  }

  const canWrite = (row: Dictionary): boolean => options.canWrite?.(request, row) ?? true
  const added: Dictionary[] = []
  if (request.method === 'POST') {
    const body = await request.json() as Dictionary | Dictionary[]
    const conflict = url.searchParams.get('on_conflict')?.split(',')
    for (const row of (Array.isArray(body) ? body : [body]).filter(canWrite)) {
      const existing = conflict
        && rows.find(record => conflict.every(column => row[column] === record[column]))
      if (existing) added.push(Object.assign(existing, row))
      else {
        rows.push(row)
        added.push(row)
      }
    }
    return options.afterWrite?.(request, added, 201)
      ?? Response.json(Array.isArray(body) ? added : added[0] ?? null, { status: 201 })
  }
  const affected = visible.filter(canWrite)
  if (request.method === 'PATCH') {
    if (single && !affected.length) {
      return Response.json({ code: 'PGRST116', message: 'No record' }, { status: 406 })
    }
    const patch = await request.json() as Dictionary
    for (const row of affected) Object.assign(row, patch)
    return options.afterWrite?.(request, affected, 200)
      ?? Response.json(single ? affected[0] : affected)
  }
  if (request.method === 'DELETE') {
    const removed = new Set(affected)
    const kept = rows.filter(row => !removed.has(row))
    rows.splice(0, rows.length, ...kept)
    return options.afterWrite?.(request, affected, 200) ?? new Response(null, { status: 204 })
  }
  return Response.json({ message: `Unexpected test request: ${request.method}` }, { status: 501 })
}
