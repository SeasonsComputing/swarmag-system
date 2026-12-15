/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow Builder API tests                                                   ║
║ Verify held structure, save writes, tree reads, and version failures.        ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { Config } from '@core/cfg/config.ts'
import { id, instantiable } from '@core/std'
import type { Id } from '@core/std'
import { ApiError } from '@core/stdx'
import type {
  ApiOrderedJunctionContract,
  JunctionEnd,
  JunctionListContract,
  OrderedJunctionWrite
} from '@core/stdx'
import type { Task, TaskQuestion, Workflow, WorkflowTask } from '@domain/abstractions/workflow.ts'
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
const { Workflows } = await import('@front/app-admin/jobs/workflows/workflow-api.ts')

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
  const workflow = instantiable<Workflow>({
    basisId: undefined,
    name: 'Inspection',
    version: '1.0',
    notes: [],
    facets: []
  })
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
  const bind = <J extends TaskQuestion | WorkflowTask, E extends keyof J, O extends E>(
    client: ApiOrderedJunctionContract<J, E, O, 'sequence'>,
    ownerId: (end: JunctionEnd<E>) => Id,
    ownerIds: (end: Parameters<typeof client.linksOf>[0]) => readonly Id[],
    row: (owner: Id, target: Id, sequence: number) => J,
    target: (link: OrderedJunctionWrite<J, 'sequence'>) => Id
  ): void => {
    const read = (owner: Id) => (links.get(owner) ?? []).map((id, at) => row(owner, id, at + 1))
    client.links = end => Promise.resolve(read(ownerId(end)))
    client.linksOf = ends => {
      batches++
      return Promise.resolve(new Map(ownerIds(ends).map(owner => [owner, read(owner)])))
    }
    client.list = end => {
      const owner = ownerId(end as JunctionEnd<E>)
      const items = (): Id[] => links.get(owner) ?? []
      const move = (partner: Id, step: number): Promise<void> => {
        const next = [...items()]
        const at = next.indexOf(partner)
        const adjacent = at + step
        const displaced = next[adjacent]
        next[adjacent] = partner
        next[at] = displaced
        links.set(owner, next)
        return Promise.resolve()
      }
      const list: JunctionListContract<J, 'sequence'> = {
        links: () => read(owner),
        add: link => {
          links.set(owner, [...items(), target(link)])
          return Promise.resolve()
        },
        update: () => Promise.resolve(),
        remove: partner => {
          links.set(owner, items().filter(item => item !== partner))
          return Promise.resolve()
        },
        moveBack: partner => move(partner, -1),
        moveForward: partner => move(partner, 1)
      }
      return Promise.resolve(list)
    }
  }
  bind<WorkflowTask, 'workflowId' | 'taskId', 'workflowId'>(
    api.WorkflowTasks,
    end => end.workflowId!,
    ends => ends.workflowId!,
    (workflowId, taskId, sequence) => ({
      workflowId,
      taskId,
      sequence,
      role: taskId === first.id ? 'pilot' : undefined
    }),
    link => link.taskId
  )
  bind<TaskQuestion, 'taskId' | 'questionId', 'taskId'>(
    api.TaskQuestions,
    end => end.taskId!,
    ends => ends.taskId!,
    (taskId, questionId, sequence) => ({ taskId, questionId, sequence }),
    link => link.questionId
  )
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

Deno.test('structure is held in memory until save, which writes it with one minor', async () => {
  await withTree(async test => {
    const workflow = await Workflows.open(test.workflow.id)
    await workflow.tasks.add(test.second, 0)
    assertEquals(workflow.tasks.items().map(item => item.id), [test.second.id, test.first.id])
    assertEquals(test.links.get(test.workflow.id), [test.first.id])
    assert(workflow.dirty())
    await assertRejects(() => workflow.tasks.add(test.second), Error, 'already')
    workflow.tasks.move(test.first.id, 0)
    workflow.questions(test.first.id).remove(WorkflowSamples.photoInspection.id)
    assertEquals(test.workflow.version, '1.0')
    await workflow.save()
    assertEquals(test.links.get(test.workflow.id), [test.first.id, test.second.id])
    assertEquals(test.links.get(test.first.id), [])
    assertEquals(test.workflow.version, '1.1')
    assertEquals(workflow.tree().workflow.version, '1.1')
    assertEquals(workflow.tree().tasks.map(entry => entry.link?.role), ['pilot', undefined])
    assert(!workflow.dirty())
    await workflow.save()
    assertEquals(test.workflow.version, '1.1')
    workflow.tasks.remove(test.second.id)
    assertEquals(test.second.deletedAt, undefined)
    await workflow.save()
    assertEquals(test.links.get(test.workflow.id), [test.first.id])
    assertEquals(test.workflow.version, '1.2')
    test.second.deletedAt = test.second.updatedAt
    await assertRejects(() => workflow.tasks.add(test.second), Error, 'deleted')
  })
})

Deno.test('a failed version write preserves structure and allows a later version raise', async () => {
  await withTree(async test => {
    const workflow = await Workflows.open(test.workflow.id)
    await workflow.tasks.add(test.second)
    test.failVersion()
    await assertRejects(() => workflow.save(), ApiError, 'Version write failed')
    assertEquals(test.links.get(test.workflow.id), [test.first.id, test.second.id])
    assertEquals(test.workflow.version, '1.0')
    assert(!workflow.dirty())
    workflow.questions(test.first.id).remove(WorkflowSamples.photoInspection.id)
    await workflow.save()
    assertEquals(test.workflow.version, '1.1')
  })
})

Deno.test('complete tree reads batch Task junctions and retain deleted reference labels', async () => {
  await withTree(async test => {
    test.links.set(test.workflow.id, [test.first.id, test.second.id])
    test.first.deletedAt = test.first.updatedAt
    const tree = await Workflows.tree(test.workflow.id)
    assertEquals(test.batches(), 1)
    assertEquals(tree.tasks[0].link?.role, 'pilot')
    assertEquals(tree.tasks.map(entry => entry.task.id), [test.first.id, test.second.id])
    assert(tree.tasks[0].task.deletedAt)
    assertEquals(tree.tasks[0].questions[0].id, WorkflowSamples.photoInspection.id)
    assertEquals(tree.tasks[1].questions, [])
  })
})
