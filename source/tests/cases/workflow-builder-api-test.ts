/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow Builder API tests                                                   ║
║ Verify ordered editing, shared tree reads, and post-write version failures.  ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { Config } from '@core/cfg/config.ts'
import { id, instantiable } from '@core/std'
import type { Id } from '@core/std'
import { ApiError } from '@core/stdx'
import type { ApiOrderedJunctionContract, JunctionListContract } from '@core/stdx'
import type { Task, Workflow } from '@domain/abstractions/workflow.ts'
import { assert, assertEquals, assertRejects } from '@std/assert'
import { WorkflowSamples } from '@tests/fixtures/workflow-samples.ts'

Config.init({
  get: key => `builder-test-${key}`,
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
const { Tasks, Workflows } = await import('@front/app-admin/jobs/workflows/workflow-api.ts')

/** Public client dependencies replaced only for one test lifetime. */
const withTree = async (
  run: (test: {
    workflow: Workflow
    first: Task
    second: Task
    links: Map<Id, Id[]>
    failVersion: () => void
    batches: () => number
  }) => Promise<void>
): Promise<void> => {
  const workflow = instantiable<Workflow>({ name: 'Inspection', version: '1.0', notes: [], facets: [] })
  const first = { ...WorkflowSamples.inspectionTask, id: id() }
  const second = { ...WorkflowSamples.inspectionTask, id: id(), label: 'Second inspection' }
  const links = new Map<Id, Id[]>([[workflow.id, [first.id]], [first.id, [
    WorkflowSamples.photoInspection.id
  ]], [second.id, []]])
  const snapshots = [api.Workflows, api.Tasks, api.Questions, api.WorkflowTasks, api.TaskQuestions].map(
    client => ({ client, original: { ...client } })
  )
  let failVersion = false
  let batches = 0
  const bind = (client: ApiOrderedJunctionContract): void => {
    client.partners = owner => Promise.resolve([...(links.get(owner) ?? [])])
    client.partnersOf = owners => {
      batches++
      return Promise.resolve(new Map(owners.map(owner => [owner, [...(links.get(owner) ?? [])]])))
    }
    client.list = owner => {
      const items = (): Id[] => links.get(owner) ?? []
      const list: JunctionListContract = {
        items: () => [...items()],
        add: partner => {
          links.set(owner, [...items(), partner])
          return Promise.resolve()
        },
        remove: partner => {
          links.set(owner, items().filter(item => item !== partner))
          return Promise.resolve()
        },
        moveBack: partner => {
          const next = [...items()]
          const at = next.indexOf(partner)
          const previous = next[at - 1]
          next[at - 1] = partner
          next[at] = previous
          links.set(owner, next)
          return Promise.resolve()
        },
        moveForward: partner => {
          const next = [...items()]
          const at = next.indexOf(partner)
          const following = next[at + 1]
          next[at + 1] = partner
          next[at] = following
          links.set(owner, next)
          return Promise.resolve()
        }
      }
      return Promise.resolve(list)
    }
  }
  bind(api.WorkflowTasks)
  bind(api.TaskQuestions)
  api.Workflows.get = () => Promise.resolve({ ...workflow })
  api.Workflows.update = (_scope, patch) => {
    if (failVersion) {
      failVersion = false
      return Promise.reject(new ApiError('Version write failed', 503))
    }
    Object.assign(workflow, patch)
    return Promise.resolve({ ...workflow })
  }
  api.Tasks.get = target => Promise.resolve(target === first.id ? first : second)
  api.Questions.get = () => Promise.resolve(WorkflowSamples.photoInspection)
  try {
    await run({
      workflow,
      first,
      second,
      links,
      failVersion: () => {
        failVersion = true
      },
      batches: () => batches
    })
  } finally {
    for (const { client, original } of snapshots) Object.assign(client, original)
  }
}

Deno.test('Builder stacks insert, move, reject duplicates, and remove links with one minor per command', async () => {
  await withTree(async test => {
    const stack = await Workflows.stack(test.workflow.id)
    await stack.add(test.second.id, 0)
    assertEquals((await stack.items()).map(item => item.id), [test.second.id, test.first.id])
    assertEquals(test.workflow.version, '1.1')
    await assertRejects(() => stack.add(test.second.id), Error, 'already')
    await stack.move(test.first.id, 0)
    assertEquals(test.workflow.version, '1.2')
    await stack.move(test.first.id, 0)
    assertEquals(test.workflow.version, '1.2')
    await stack.remove(test.second.id)
    assertEquals(test.second.deletedAt, undefined)
    assertEquals(test.workflow.version, '1.3')
    test.second.deletedAt = test.second.updatedAt
    await assertRejects(() => stack.add(test.second.id), Error, 'deleted')
  })
})

Deno.test('a failed minor write leaves the structural change persisted and the next save can raise it', async () => {
  await withTree(async test => {
    const stack = await Workflows.stack(test.workflow.id)
    test.failVersion()
    await assertRejects(() => stack.add(test.second.id), ApiError, 'Version write failed')
    assertEquals(test.links.get(test.workflow.id), [test.first.id, test.second.id])
    assertEquals(test.workflow.version, '1.0')
    await stack.remove(test.second.id)
    assertEquals(test.workflow.version, '1.1')
    const questions = await Tasks.stack(test.first.id, test.workflow.id)
    await questions.remove(WorkflowSamples.photoInspection.id)
    assertEquals(test.workflow.version, '1.2')
  })
})

Deno.test('complete tree reads batch Task junctions and retain deleted reference labels', async () => {
  await withTree(async test => {
    test.links.set(test.workflow.id, [test.first.id, test.second.id])
    test.first.deletedAt = test.first.updatedAt
    const tree = await Workflows.tree(test.workflow.id)
    assertEquals(test.batches(), 1)
    assertEquals(tree.tasks.map(entry => entry.task.id), [test.first.id, test.second.id])
    assert(tree.tasks[0].task.deletedAt)
    assertEquals(tree.tasks[0].questions[0].id, WorkflowSamples.photoInspection.id)
    assertEquals(tree.tasks[1].questions, [])
  })
})
