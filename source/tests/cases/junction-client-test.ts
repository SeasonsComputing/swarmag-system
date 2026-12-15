/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Junction client tests                                                        ║
║ Verify junction membership and ordering through the Supabase SDK.            ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { makeJunctionSupabaseClient } from '@core/cli/make-supabase-client.ts'
import type { JunctionSupabaseSpecification } from '@core/cli/make-supabase-client.ts'
import { Supabase } from '@core/db/supabase.ts'
import { id } from '@core/std'
import type { Dictionary, Id } from '@core/std'
import { ApiError } from '@core/stdx'
import type { ApiJunctionContract, JunctionListContract } from '@core/stdx'
import type { ServiceRequiredAssetType } from '@domain/abstractions/service.ts'
import type { TaskQuestion } from '@domain/abstractions/workflow.ts'
import { ServiceRequiredAssetTypeAdapter } from '@domain/adapters/service-adapter.ts'
import { TaskQuestionAdapter, WorkflowTaskAdapter } from '@domain/adapters/workflow-adapter.ts'
import { validateServiceRequiredAssetTypeCreate } from '@domain/validators/service-validator.ts'
import {
  validateTaskQuestionCreate,
  validateTaskQuestionUpdate,
  validateWorkflowTaskCreate,
  validateWorkflowTaskUpdate
} from '@domain/validators/workflow-validator.ts'
import { assert, assertEquals, assertRejects, assertThrows } from '@std/assert'
import { createClient } from '@supabase/client'
import { makeMemoryRestBackend } from '@tests/fixtures/memory-backend.ts'

/** Specification using the real service junction adapter and validator. */
const Spec: JunctionSupabaseSpecification<
  ServiceRequiredAssetType,
  readonly ['serviceId', 'assetTypeId']
> = {
  table: 'service_required_asset_types',
  adapter: ServiceRequiredAssetTypeAdapter,
  validator: { validateCreate: validateServiceRequiredAssetTypeCreate },
  ends: ['serviceId', 'assetTypeId']
}

/** Mutable test store and observed SDK requests. */
type Harness = {
  client: ApiJunctionContract<ServiceRequiredAssetType, 'serviceId' | 'assetTypeId'>
  rows: Dictionary[]
  requests: Request[]
  fail: string | undefined
  failAt?: number
  failAfterWrite?: boolean
  noEffect?: boolean
  returnLimit?: number
  wrongWriteResult?: 'owner' | 'partner' | 'sequence' | 'role'
  blockedPartner?: Id
}

Deno.test('junction counts read either end without rows for unordered and ordered clients', async () => {
  for (const kind of ['service', 'task', 'workflow'] as const) {
    const ordered = kind !== 'service'
    const workflow = kind === 'workflow'
    await withJunction(
      async test => {
        const workflowClient = workflow
          ? makeJunctionSupabaseClient(WorkflowSpec)
          : undefined
        const taskClient = ordered && !workflow ? makeJunctionSupabaseClient(OrderedSpec) : undefined
        const ownerColumn = workflow ? 'workflow_id' : ordered ? 'task_id' : 'service_id'
        const partnerColumn = workflow ? 'task_id' : ordered ? 'question_id' : 'asset_type_id'
        const [owner, otherOwner, partner, otherPartner] = [id(), id(), id(), id()]
        test.rows.push(
          { [ownerColumn]: owner, [partnerColumn]: partner },
          { [ownerColumn]: owner, [partnerColumn]: otherPartner },
          { [ownerColumn]: otherOwner, [partnerColumn]: partner }
        )
        const countDirect = (target: Id) =>
          workflowClient
            ? workflowClient.count({ workflowId: target })
            : taskClient
            ? taskClient.count({ taskId: target })
            : test.client.count({ serviceId: target })
        const countReverse = (target: Id) =>
          workflowClient
            ? workflowClient.count({ taskId: target })
            : taskClient
            ? taskClient.count({ questionId: target })
            : test.client.count({ assetTypeId: target })
        assertEquals(await countDirect(owner), 2)
        assertEquals(await countReverse(partner), 2)
        assertEquals(await countDirect(id()), 0)
        assertEquals(await countReverse(id()), 0)
        assertEquals(test.requests.length, 4)
        assert(test.requests.every(request => request.method === 'HEAD'))
        assertEquals(new URL(test.requests[0].url).searchParams.get(ownerColumn), `eq.${owner}`)
        assertEquals(new URL(test.requests[1].url).searchParams.get(partnerColumn), `eq.${partner}`)
        for (const count of [() => countDirect(owner), () => countReverse(partner)]) {
          test.fail = 'HEAD'
          await assertRejects(count, ApiError, 'Injected failure')
        }
      },
      ordered,
      workflow
    )
  }
})

Deno.test('junction membership round-trips, replaces as a set, and isolates owners', async () => {
  await withJunction(async test => {
    const owner = id()
    const other = id()
    const first = id()
    const second = id()
    const third = id()
    assertEquals(await servicePartners(test.client, owner), [])
    await test.client.replace({ serviceId: owner }, [first, second, first])
    await test.client.replace({ serviceId: other }, [first])
    assertEquals((await servicePartners(test.client, owner)).length, 2)
    const writes = () => test.requests.filter(request => request.method !== 'GET').length
    const before = writes()
    await test.client.replace({ serviceId: owner }, [second, first, second])
    assertEquals(writes(), before)
    await test.client.replace({ serviceId: owner }, [second, third])
    assertEquals([...(await servicePartners(test.client, owner))].sort(), [second, third].sort())
    assertEquals(await servicePartners(test.client, other), [first])
    await test.client.replace({ serviceId: owner }, [])
    assertEquals(await servicePartners(test.client, owner), [])
    assertEquals(await servicePartners(test.client, other), [first])
    assert(test.requests.every(request => !new URL(request.url).searchParams.has('deleted_at')))
    assert(test.requests.every(request => request.method !== 'PATCH'))
  })
})

Deno.test('junction reads and replaces complete membership despite a smaller provider cap', async () => {
  await withJunction(async test => {
    const owner = id()
    const members = Array.from({ length: 7 }, () => id()).sort()
    test.rows.push(...members.map(partner => ({ service_id: owner, asset_type_id: partner })))
    assertEquals(await servicePartners(test.client, owner), members)
    await test.client.replace({ serviceId: owner }, [members[6]])
    assertEquals(await servicePartners(test.client, owner), [members[6]])
    const reads = test.requests.filter(request => request.method === 'GET')
    assert(reads.some(request => new URL(request.url).searchParams.has('or')))
  })
})

Deno.test('junction owner-set reads group complete pages and include empty owners', async () => {
  await withJunction(async test => {
    const owners = [id(), id(), id()].sort()
    const shared = id()
    const others = [id(), id(), id()].sort()
    test.rows.push(
      { service_id: owners[0], asset_type_id: shared },
      ...others.map(partner => ({ service_id: owners[0], asset_type_id: partner })),
      { service_id: owners[1], asset_type_id: shared },
      { service_id: id(), asset_type_id: shared }
    )
    const grouped = await serviceGroups(test.client, [...owners].reverse().concat(owners[0]))
    assertEquals(grouped.size, 3)
    assertEquals(grouped.get(owners[0]), [shared, ...others].sort())
    assertEquals(grouped.get(owners[1]), [shared])
    assertEquals(grouped.get(owners[2]), [])
    assertEquals(test.requests.length, 3)
    assert(test.requests.slice(1).every(request => new URL(request.url).searchParams.has('or')))
    assert(test.requests.every(request => request.method === 'GET'))
  })
})

Deno.test('junction owner-set reads split long lists without losing owners', async () => {
  await withJunction(async test => {
    const owners = Array.from({ length: 111 }, () => id())
    const shared = id()
    test.rows.push(
      ...owners.filter((_, index) => index % 3 === 0)
        .map(owner => ({ service_id: owner, asset_type_id: shared }))
    )
    const grouped = await serviceGroups(test.client, owners)
    assertEquals(grouped.size, owners.length)
    for (const [index, owner] of owners.entries()) {
      assertEquals(grouped.get(owner), index % 3 === 0 ? [shared] : [])
    }
    const filters = new Set(
      test.requests.map(request => new URL(request.url).searchParams.get('service_id'))
    )
    assertEquals(filters.size, 3)
    for (const request of test.requests) {
      const url = new URL(request.url)
      assert(url.searchParams.get('service_id')!.slice(4, -1).split(',').length <= 50)
      assert(request.url.length < 2500)
    }
  })
})

Deno.test('junction empty sets skip reads and page failures reject the whole read', async () => {
  await withJunction(async test => {
    assertEquals(await serviceGroups(test.client, []), new Map())
    assertEquals(test.requests, [])
    const owner = id()
    test.rows.push(...Array.from({ length: 3 }, () => ({ service_id: owner, asset_type_id: id() })))
    test.failAt = 2
    const error = await assertRejects(
      () => serviceGroups(test.client, [owner]),
      ApiError,
      'Injected failure'
    )
    assertEquals(error.status, 409)
    assertEquals(test.requests.length, 2)
    test.failAt = undefined
    assertEquals((await serviceGroups(test.client, [owner])).get(owner)?.length, 3)
  })
})

Deno.test('junction validates all additions before deleting or inserting', async () => {
  await withJunction(async test => {
    const owner = id()
    const existing = id()
    await test.client.replace({ serviceId: owner }, [existing])
    const before = test.requests.length
    const error = await assertRejects(
      () => test.client.replace({ serviceId: owner }, [id(), 'invalid']),
      ApiError
    )
    assertEquals(error.status, 422)
    assert(test.requests.slice(before).every(request => request.method === 'GET'))
    assertEquals(await servicePartners(test.client, owner), [existing])
  })
})

Deno.test('junction maps provider failures and stops after a failed read or delete', async () => {
  for (const method of ['GET', 'DELETE']) {
    await withJunction(async test => {
      const owner = id()
      const existing = id()
      await test.client.replace({ serviceId: owner }, [existing])
      test.fail = method
      const before = test.requests.length
      const error = await assertRejects(
        () => test.client.replace({ serviceId: owner }, [id()]),
        ApiError
      )
      assertEquals(error.status, 409)
      assertEquals(error.message, 'Injected failure')
      assertEquals(error.details, 'test detail')
      assertEquals(test.requests.at(-1)?.method, method)
      assert(!test.requests.slice(before).some(request => request.method === 'POST'))
      assertEquals(await servicePartners(test.client, owner), [existing])
    })
  }
})

Deno.test('junction replay converges after deletion succeeds and insertion fails', async () => {
  await withJunction(async test => {
    const owner = id()
    const retained = id()
    const added = id()
    await test.client.replace({ serviceId: owner }, [id(), retained])
    test.fail = 'POST'
    const error = await assertRejects(
      () => test.client.replace({ serviceId: owner }, [retained, added]),
      ApiError
    )
    assertEquals(error.status, 409)
    assertEquals(await servicePartners(test.client, owner), [retained])
    await test.client.replace({ serviceId: owner }, [retained, added])
    assertEquals([...(await servicePartners(test.client, owner))].sort(), [retained, added].sort())
    const before = test.requests.filter(request => request.method === 'POST').length
    await test.client.replace({ serviceId: owner }, [retained, added])
    assertEquals(test.requests.filter(request => request.method === 'POST').length, before)
  })
})

Deno.test('junction ends and write fields are checked by the contract', () => {
  const service = makeJunctionSupabaseClient(Spec)
  const task = makeJunctionSupabaseClient(OrderedSpec)
  const check = () => {
    // @ts-expect-error Mixed ends cannot name one membership.
    void service.links({ serviceId: id(), assetTypeId: id() })
    // @ts-expect-error Grouped reads also require exactly one end.
    void service.linksOf({ serviceId: [id()], assetTypeId: [id()] })
    // @ts-expect-error An undeclared key cannot name an end.
    void service.count({ missing: id() })
    // @ts-expect-error The sequence field is not an identifier.
    makeJunctionSupabaseClient({ ...OrderedSpec, ends: ['taskId', 'sequence'] })
    // @ts-expect-error The reverse end cannot write order.
    void task.replace({ questionId: id() }, [])
    // @ts-expect-error The reverse end cannot open a mutator.
    void task.list({ questionId: id() })
    // @ts-expect-error The client assigns sequence.
    void task.replaceLinks([{ taskId: id(), questionId: id(), sequence: 1 }])
  }
  assertEquals(typeof check, 'function')
})

/** Ordered task junction using the domain adapter and validators. */
const OrderedSpec = {
  table: 'task_questions',
  adapter: TaskQuestionAdapter,
  validator: {
    validateCreate: validateTaskQuestionCreate,
    validateUpdate: validateTaskQuestionUpdate
  },
  ends: ['taskId', 'questionId'],
  ordered: 'taskId',
  sequence: 'sequence'
} as const

/** Ordered Workflow junction with an optional crew role. */
const WorkflowSpec = {
  table: 'workflow_tasks',
  adapter: WorkflowTaskAdapter,
  validator: {
    validateCreate: validateWorkflowTaskCreate,
    validateUpdate: validateWorkflowTaskUpdate
  },
  ends: ['workflowId', 'taskId'],
  ordered: 'workflowId',
  sequence: 'sequence'
} as const

const servicePartners = async (client: Harness['client'], serviceId: Id) =>
  (await client.links({ serviceId })).map(link => link.assetTypeId)

const serviceGroups = async (client: Harness['client'], serviceId: readonly Id[]) =>
  new Map(
    [...await client.linksOf({ serviceId })].map(([id, rows]) => [id, rows.map(row => row.assetTypeId)])
  )

const taskPartners = async (client: ReturnType<typeof makeTaskClient>, taskId: Id) =>
  (await client.links({ taskId })).map(link => link.questionId)

const taskGroups = async (client: ReturnType<typeof makeTaskClient>, taskId: readonly Id[]) =>
  new Map(
    [...await client.linksOf({ taskId })].map(([id, rows]) => [id, rows.map(row => row.questionId)])
  )

const taskItems = (list: JunctionListContract<TaskQuestion, 'sequence'>) =>
  list.links().map(link => link.questionId)

const makeTaskClient = () => makeJunctionSupabaseClient(OrderedSpec)

// Run the real SDK against a capped, in-memory PostgREST test endpoint.
const withJunction = async (
  run: (test: Harness) => Promise<void>,
  ordered = false,
  workflow = false
): Promise<void> => {
  const ownerColumn = workflow ? 'workflow_id' : ordered ? 'task_id' : 'service_id'
  const partnerColumn = workflow ? 'task_id' : ordered ? 'question_id' : 'asset_type_id'
  const pairColumns = `${ownerColumn},${partnerColumn}`
  const original = Supabase.client
  const test: Harness = {
    client: makeJunctionSupabaseClient(Spec),
    rows: [],
    requests: [],
    fail: undefined
  }
  const table = workflow ? 'workflow_tasks' : ordered ? 'task_questions' : 'service_required_asset_types'
  const handler = makeMemoryRestBackend({ [table]: test.rows }, {
    readLimit: 2,
    async before(request) {
      test.requests.push(request.clone())
      if (test.fail === request.method || test.failAt === test.requests.length) {
        test.fail = undefined
        return Response.json({
          code: '23505',
          message: 'Injected failure',
          details: 'test detail'
        }, { status: 409 })
      }
      const url = new URL(request.url)
      assertEquals(url.pathname, `/rest/v1/${table}`)
      const prefer = request.headers.get('prefer')
      if (request.method === 'HEAD') assertEquals(prefer, 'count=exact')
      if (request.method === 'GET') {
        assertEquals(url.searchParams.get('select'), '*')
        const [group, other] = url.searchParams.has(ownerColumn)
          ? [ownerColumn, partnerColumn]
          : [partnerColumn, ownerColumn]
        assertEquals(url.searchParams.get('order'), `${group}.asc,${other}.asc`)
        assertEquals(prefer, 'count=exact')
      }
      if (request.method === 'POST') {
        const rows = await request.clone().json() as Dictionary[]
        for (const row of rows) {
          const columns = [ownerColumn, partnerColumn]
          if (ordered) columns.push('sequence')
          if (workflow && Object.hasOwn(row, 'role')) columns.push('role')
          assertEquals(Object.keys(row).sort(), columns.sort())
        }
        if (url.searchParams.has('on_conflict')) {
          assertEquals(url.searchParams.get('on_conflict'), pairColumns)
          assert(prefer?.includes('resolution=merge-duplicates'))
        }
        if (ordered) {
          assert([`${pairColumns},sequence`, '*'].includes(url.searchParams.get('select')!))
          assert(prefer?.includes('return=representation'))
        }
      }
      if (ordered && request.method === 'DELETE') {
        assertEquals(url.searchParams.get('select'), pairColumns)
        assert(prefer?.includes('return=representation'))
      }
    },
    canWrite: (request, row) =>
      !test.noEffect && (request.method !== 'DELETE' || row[partnerColumn] !== test.blockedPartner),
    afterWrite(request, rows, status) {
      if (request.method === 'POST' && test.failAfterWrite) {
        test.failAfterWrite = false
        return Response.json({ message: 'Injected ambiguous failure', code: '23505' }, { status: 409 })
      }
      if (!ordered) return new Response(null, { status: request.method === 'DELETE' ? 204 : status })
      const selection = new URL(request.url).searchParams.get('select')
      const returned = rows.slice(0, test.returnLimit ?? rows.length).map(row =>
        selection === '*'
          ? { ...row }
          : Object.fromEntries(selection!.split(',').map(key => [key, row[key]]))
      )
      if (returned.length && test.wrongWriteResult) {
        const column = test.wrongWriteResult === 'owner'
          ? ownerColumn
          : test.wrongWriteResult === 'partner'
          ? partnerColumn
          : test.wrongWriteResult
        returned[0][column] = column === 'sequence' ? -1 : column === 'role' ? null : id()
      }
      return Response.json(returned, { status })
    }
  })
  const sdk = createClient('http://junction.test', 'public-key', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => handler(new Request(input, init)) }
  })
  Supabase.client = () => sdk
  try {
    await run(test)
  } finally {
    Supabase.client = original
  }
}

Deno.test('ordered reads page by pair keys and sort each ordered end by sequence', async () => {
  await withJunction(async test => {
    const client = makeJunctionSupabaseClient(OrderedSpec)
    const owner = id()
    const other = id()
    const empty = id()
    const partners = Array.from({ length: 7 }, () => id())
    const ordered = [...partners].reverse()
    test.rows.push(
      ...ordered.map((partner, index) => ({
        task_id: owner,
        question_id: partner,
        sequence: index + 1
      })),
      { task_id: other, question_id: partners[0], sequence: 10 }
    )
    assertEquals(await taskPartners(client, owner), ordered)
    const grouped = await taskGroups(client, [owner, other, empty, owner])
    assertEquals(grouped.size, 3)
    assertEquals(grouped.get(owner), ordered)
    assertEquals(grouped.get(other), [partners[0]])
    assertEquals(grouped.get(empty), [])
    const before = test.requests.length
    assertEquals(await taskGroups(client, []), new Map())
    assertEquals(test.requests.length, before)
    assert(test.requests.some(request => new URL(request.url).searchParams.has('or')))
  }, true)
})

Deno.test('ordered replacement preserves order, skips unchanged rows, and replays', async () => {
  await withJunction(async test => {
    const client = makeJunctionSupabaseClient(OrderedSpec)
    const owner = id()
    const other = id()
    const [first, second, third] = [id(), id(), id()]
    await client.replace({ taskId: owner }, [first, second])
    await client.replace({ taskId: other }, [first])
    await client.replace({ taskId: owner }, [second, first])
    assertEquals(await taskPartners(client, owner), [second, first])
    const before = test.requests.filter(request => request.method !== 'GET').length
    await client.replace({ taskId: owner }, [second, first])
    assertEquals(test.requests.filter(request => request.method !== 'GET').length, before)
    test.fail = 'POST'
    await assertRejects(
      () => client.replace({ taskId: owner }, [first, third]),
      ApiError,
      'Injected failure'
    )
    assertEquals(await taskPartners(client, owner), [first])
    await client.replace({ taskId: owner }, [first, third])
    assertEquals(await taskPartners(client, owner), [first, third])
    assertEquals(await taskPartners(client, other), [first])
    await client.replace({ taskId: owner }, [])
    assertEquals(await taskPartners(client, owner), [])
  }, true)
})

Deno.test('ordered replacement validates duplicates and all changed rows before writing', async () => {
  await withJunction(async test => {
    const owner = id()
    const [first, second, third] = [id(), id(), id()]
    const client = makeJunctionSupabaseClient(OrderedSpec)
    await client.replace({ taskId: owner }, [first, second])
    const before = test.requests.length
    await assertRejects(() => client.replace({ taskId: owner }, [first, first]), ApiError, 'Duplicate')
    await assertRejects(() => client.replace({ taskId: owner }, [third, 'invalid']), ApiError)
    const rejecting = makeJunctionSupabaseClient({
      ...OrderedSpec,
      validator: {
        ...OrderedSpec.validator,
        validateUpdate: (_input: TaskQuestion) => 'Update refused'
      }
    })
    await assertRejects(
      () => rejecting.replace({ taskId: owner }, [second, third]),
      ApiError,
      'Update refused'
    )
    assert(test.requests.slice(before).every(request => request.method === 'GET'))
    assertEquals(await taskPartners(client, owner), [first, second])
  }, true)
})

Deno.test('bound list swaps adjacent links in one write and removal preserves gaps', async () => {
  await withJunction(async test => {
    const client = makeJunctionSupabaseClient(OrderedSpec)
    const owner = id()
    const [first, second, third, fourth] = [id(), id(), id(), id()]
    test.rows.push(
      { task_id: owner, question_id: first, sequence: 10 },
      { task_id: owner, question_id: second, sequence: 20 },
      { task_id: owner, question_id: third, sequence: 30 }
    )
    const list = await client.list({ taskId: owner })
    const snapshot = list.links() as TaskQuestion[]
    snapshot.reverse()
    assertEquals(taskItems(list), [first, second, third])
    const before = test.requests.length
    await list.moveBack(first)
    await list.moveForward(third)
    assertEquals(test.requests.length, before)
    await list.moveForward(first)
    assertEquals(test.requests.length, before + 1)
    assertEquals(test.requests.at(-1)?.method, 'POST')
    const swapped = await test.requests.at(-1)!.clone().json()
    assertEquals(swapped.length, 2)
    assertEquals(taskItems(list), [second, first, third])
    await list.moveBack(third)
    assertEquals(taskItems(list), [second, third, first])
    const beforeDelete = test.requests.length
    await list.remove(third)
    assertEquals(test.requests.length, beforeDelete + 1)
    assertEquals(test.requests.at(-1)?.method, 'DELETE')
    assertEquals(test.rows.map(row => row.sequence).sort(), [10, 30])
    await list.add({ taskId: owner, questionId: fourth })
    assertEquals(test.rows.find(row => row.question_id === fourth)?.sequence, 31)
    assertEquals(taskItems(list), [second, first, fourth])
    assertEquals(await taskPartners(client, owner), taskItems(list))
  }, true)
})

Deno.test('bound lists serialize commands and keep valid snapshots after input errors', async () => {
  await withJunction(async test => {
    const client = makeJunctionSupabaseClient(OrderedSpec)
    const owner = id()
    const list = await client.list({ taskId: owner })
    const [first, second] = [id(), id()]
    await Promise.all([
      list.add({ taskId: owner, questionId: first }),
      list.add({ taskId: owner, questionId: second }),
      list.moveBack(second)
    ])
    assertEquals(taskItems(list), [second, first])
    const before = test.requests.length
    await assertRejects(() => list.add({ taskId: owner, questionId: first }), ApiError, 'already linked')
    await assertRejects(() => list.remove(id()), ApiError, 'not linked')
    await assertRejects(() => list.moveBack(id()), ApiError, 'not linked')
    await assertRejects(() => list.add({ taskId: owner, questionId: 'invalid' }), ApiError)
    assertEquals(test.requests.length, before)
    assertEquals(taskItems(list), [second, first])
    await list.remove(second)
    await list.remove(first)
    await list.add({ taskId: owner, questionId: first })
    assertEquals(test.rows[0].sequence, 1)
  }, true)
})

Deno.test('failed writes invalidate snapshots and queued commands until reopening', async () => {
  for (const operation of ['add', 'remove', 'moveForward'] as const) {
    await withJunction(async test => {
      const client = makeJunctionSupabaseClient(OrderedSpec)
      const owner = id()
      const [first, second] = [id(), id()]
      await client.replace({ taskId: owner }, [first, second])
      const list = await client.list({ taskId: owner })
      test.fail = operation === 'remove' ? 'DELETE' : 'POST'
      const target = operation === 'add' ? id() : first
      const before = test.requests.length
      const failed = operation === 'add'
        ? list.add({ taskId: owner, questionId: target })
        : list[operation](target)
      const queued = list.add({ taskId: owner, questionId: id() })
      await assertRejects(() => failed, ApiError, 'Injected failure')
      await assertRejects(() => queued, ApiError, 'Reopen')
      assertEquals(test.requests.length, before + 1)
      assertThrows(() => taskItems(list), ApiError, 'Reopen')
      const reopened = await client.list({ taskId: owner })
      assertEquals(taskItems(reopened), [first, second])
      await reopened.moveForward(first)
      assertEquals(taskItems(reopened), [second, first])
    }, true)
  }
})

Deno.test('page failures reject reads and tied positions prevent list opening', async () => {
  await withJunction(async test => {
    const client = makeJunctionSupabaseClient(OrderedSpec)
    const owner = id()
    const partners = [id(), id(), id()]
    test.rows.push(...partners.map(partner => ({ task_id: owner, question_id: partner, sequence: 1 })))
    test.failAt = 2
    await assertRejects(() => taskPartners(client, owner), ApiError, 'Injected failure')
    test.failAt = undefined
    assertEquals(await taskPartners(client, owner), partners.sort())
    const beforeList = test.requests.length
    await assertRejects(() => client.list({ taskId: owner }), ApiError, 'distinct sequence')
    assert(test.requests.slice(beforeList).every(request => request.method === 'GET'))
    await client.replace({ taskId: owner }, partners)
    assertEquals(taskItems(await client.list({ taskId: owner })), partners)
  }, true)
})

Deno.test('ordered specifications require numeric sequence fields and an update validator', () => {
  // @ts-expect-error Ordered junctions require both create and update validators.
  const missingUpdate = makeJunctionSupabaseClient({
    ...OrderedSpec,
    validator: { validateCreate: validateTaskQuestionCreate }
  })
  const check = () => {
    // @ts-expect-error An identifier field cannot be the sequence field.
    makeJunctionSupabaseClient({ ...OrderedSpec, sequence: 'taskId' })
  }
  assertEquals(typeof missingUpdate.links, 'function')
  assertEquals(typeof check, 'function')
})

Deno.test('reopening reconciles a committed move after a failed response', async () => {
  await withJunction(async test => {
    const client = makeJunctionSupabaseClient(OrderedSpec)
    const owner = id()
    const [first, second, third] = [id(), id(), id()]
    await client.replace({ taskId: owner }, [first, second, third])
    const list = await client.list({ taskId: owner })
    test.failAfterWrite = true
    await assertRejects(() => list.moveForward(first), ApiError, 'ambiguous failure')
    assertThrows(() => taskItems(list), ApiError, 'Reopen')
    assertEquals(taskItems(await client.list({ taskId: owner })), [second, first, third])
  }, true)
})

Deno.test('ordered owner-set reads batch owners while preserving each sequence', async () => {
  await withJunction(async test => {
    const client = makeJunctionSupabaseClient(OrderedSpec)
    const owners = Array.from({ length: 55 }, () => id())
    const [first, second] = [id(), id()]
    test.rows.push(...owners.flatMap(owner => [
      { task_id: owner, question_id: first, sequence: 20 },
      { task_id: owner, question_id: second, sequence: 10 }
    ]))
    const grouped = await taskGroups(client, owners)
    assertEquals(grouped.size, owners.length)
    for (const owner of owners) assertEquals(grouped.get(owner), [second, first])
    const filters = new Set(
      test.requests.map(request => new URL(request.url).searchParams.get('task_id'))
    )
    assertEquals(filters.size, 2)
    assert(test.requests.every(request => request.method === 'GET'))
  }, true)
})

Deno.test('zero-effect writes reject and cannot publish a false bound-list snapshot', async () => {
  for (const operation of ['add', 'remove', 'moveForward'] as const) {
    await withJunction(async test => {
      const client = makeJunctionSupabaseClient(OrderedSpec)
      const owner = id()
      const [first, second] = [id(), id()]
      await client.replace({ taskId: owner }, [first, second])
      const list = await client.list({ taskId: owner })
      test.noEffect = true
      const target = operation === 'add' ? id() : first
      const error = await assertRejects(
        () =>
          operation === 'add'
            ? list.add({ taskId: owner, questionId: target })
            : list[operation](target),
        ApiError,
        'does not confirm'
      )
      assertEquals(error.status, 409)
      assertThrows(() => taskItems(list), ApiError, 'Reopen')
      test.noEffect = false
      assertEquals(taskItems(await client.list({ taskId: owner })), [first, second])
    }, true)
  }
})

Deno.test('partial delete confirmation prevents changes to retained positions', async () => {
  await withJunction(async test => {
    const client = makeJunctionSupabaseClient(OrderedSpec)
    const owner = id()
    const [first, second, third] = [id(), id(), id()]
    await client.replace({ taskId: owner }, [first, second, third])
    test.blockedPartner = second
    const before = test.requests.length
    await assertRejects(() => client.replace({ taskId: owner }, [third]), ApiError, 'does not confirm')
    assert(test.requests.slice(before).every(request => request.method !== 'POST'))
    assertEquals(await taskPartners(client, owner), [second, third])
    assertEquals(test.rows.find(row => row.question_id === third)?.sequence, 3)
    test.blockedPartner = undefined
    await client.replace({ taskId: owner }, [third])
    assertEquals(await taskPartners(client, owner), [third])
    assertEquals(test.rows[0].sequence, 1)
  }, true)
})

Deno.test('confirmation checks the returned pair and position before publishing', async () => {
  for (const field of ['owner', 'partner', 'sequence'] as const) {
    await withJunction(async test => {
      const client = makeJunctionSupabaseClient(OrderedSpec)
      const owner = id()
      const [first, second] = [id(), id()]
      await client.replace({ taskId: owner }, [first, second])
      const list = await client.list({ taskId: owner })
      test.wrongWriteResult = field
      await assertRejects(() => list.moveForward(first), ApiError, 'does not confirm')
      assertThrows(() => taskItems(list), ApiError, 'Reopen')
      // The write committed; its mismatched response must not cause an automatic second move.
      assertEquals(taskItems(await client.list({ taskId: owner })), [second, first])
    }, true)
  }
})

Deno.test('an incomplete move response invalidates the bound list', async () => {
  await withJunction(async test => {
    const client = makeJunctionSupabaseClient(OrderedSpec)
    const owner = id()
    const [first, second, third] = [id(), id(), id()]
    await client.replace({ taskId: owner }, [first, second, third])
    const list = await client.list({ taskId: owner })
    test.returnLimit = 1
    await assertRejects(() => list.moveForward(first), ApiError, 'does not confirm')
    assertThrows(() => taskItems(list), ApiError, 'Reopen')
    assertEquals(taskItems(await client.list({ taskId: owner })), [second, first, third])
  }, true)
})

Deno.test('unordered membership can be read and replaced from either end', async () => {
  await withJunction(async ({ client }) => {
    const [first, second, assetTypeId, empty] = [id(), id(), id(), id()]
    await client.replace({ serviceId: first }, [assetTypeId])
    await client.replace({ assetTypeId }, [second])
    assertEquals(await client.links({ serviceId: first }), [])
    const link = { serviceId: second, assetTypeId }
    assertEquals(await client.links({ serviceId: second }), [link])
    assertEquals(
      await client.linksOf({ assetTypeId: [assetTypeId, empty] }),
      new Map([
        [assetTypeId, [link]],
        [empty, []]
      ])
    )
    await client.replace({ assetTypeId }, [])
    assertEquals(await client.count({ serviceId: second }), 0)
  })
})

Deno.test('whole ordered replacements keep role and order per named workflow', async () => {
  await withJunction(
    async test => {
      const client = makeJunctionSupabaseClient(WorkflowSpec)
      const [workflowId, other, untouched, first, second, removed, added] = Array.from(
        { length: 7 },
        () => id()
      )
      test.rows.push(
        { workflow_id: workflowId, task_id: removed, sequence: 1 },
        { workflow_id: untouched, task_id: first, sequence: 1, role: 'technician' }
      )
      const requested = [
        { workflowId, taskId: first, role: 'pilot' },
        { workflowId: other, taskId: first, role: 'crew-lead' },
        { workflowId, taskId: second }
      ] as const
      test.fail = 'POST'
      await assertRejects(() => client.replaceLinks(requested), ApiError, 'Injected failure')
      await client.replaceLinks(requested)
      assertEquals(await client.links({ workflowId }), [
        { ...requested[0], sequence: 1 },
        { ...requested[2], sequence: 2 }
      ])
      assertEquals(await client.links({ workflowId: other }), [{ ...requested[1], sequence: 1 }])
      assertEquals(await client.count({ taskId: first }), 3)
      assertEquals((await client.linksOf({ taskId: [first] })).get(first)?.length, 3)
      assertEquals((await client.links({ workflowId: untouched }))[0].role, 'technician')

      const before = test.requests.length
      await client.replaceLinks([])
      assertEquals(test.requests.length, before)
      await client.replace({ workflowId }, [second, first, added])
      assertEquals(await client.links({ workflowId }), [
        { workflowId, taskId: second, sequence: 1 },
        { workflowId, taskId: first, sequence: 2, role: 'pilot' },
        { workflowId, taskId: added, sequence: 3 }
      ])
      await client.replaceLinks([{ workflowId, taskId: first }])
      assertEquals(await client.links({ workflowId }), [{ workflowId, taskId: first, sequence: 1 }])
      assertEquals(test.rows.find(row => row.workflow_id === workflowId)?.role, null)
    },
    true,
    true
  )
})

Deno.test('bound updates clear omissions, preserve order and confirm attributes', async () => {
  await withJunction(
    async test => {
      const client = makeJunctionSupabaseClient(WorkflowSpec)
      const [workflowId, other, taskId, another] = Array.from({ length: 4 }, () => id())
      test.rows.push({ workflow_id: workflowId, task_id: taskId, sequence: 5, role: 'pilot' })
      const list = await client.list({ workflowId })
      const before = test.requests.length
      await assertRejects(
        () => list.update({ workflowId: other, taskId }),
        ApiError,
        'bound junction end'
      )
      await assertRejects(() => list.add({ workflowId: other, taskId }), ApiError, 'bound junction end')
      assertEquals(test.requests.length, before)
      await list.update({ workflowId, taskId })
      assertEquals(list.links(), [{ workflowId, taskId, sequence: 5 }])
      assertEquals(test.rows[0].role, null)
      await list.add({ workflowId, taskId: another, role: 'technician' })
      await list.moveBack(another)
      assertEquals(list.links()[0], { workflowId, taskId: another, sequence: 5, role: 'technician' })

      test.wrongWriteResult = 'role'
      await assertRejects(
        () => list.update({ workflowId, taskId, role: 'pilot' }),
        ApiError,
        'does not confirm'
      )
      assertThrows(() => list.links(), ApiError, 'Reopen')
      assertEquals((await client.list({ workflowId })).links()[1].role, 'pilot')
    },
    true,
    true
  )
})
