/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow API stage tests                                                     ║
║ Verify workflow CRUD and ordered junction persistence through real RLS.      ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { DenoProvider } from '@core/cfg/deno-provider.ts'
import type { Id, Instance } from '@core/std'
import { listAll, makeAdaptedScope } from '@core/stdx'
import type {
  ApiOrderedJunctionContract,
  CrudListContract,
  JunctionEnd,
  JunctionEnds,
  OrderedJunctionWrite
} from '@core/stdx'
import { QuestionAdapter, TaskAdapter, WorkflowAdapter } from '@domain/adapters/workflow-adapter.ts'
import { assert, assertEquals } from '@std/assert'
import { StageSession } from '@tests/fixtures/stage-session.ts'

// Stage access is opt-in: configuration loads, and the API imports, only when RUN_STAGE_TESTS=1.
const RUN_STAGE_TESTS = new DenoProvider().get('RUN_STAGE_TESTS') === '1'
if (RUN_STAGE_TESTS) await import('../config/stage-config.ts')

Deno.test({
  name: 'workflow clients persist CRUD and ordered membership on stage',
  ignore: !RUN_STAGE_TESTS,
  async fn() {
    const { api } = await import('@front/api/api.ts')
    await StageSession.run(async () => {
      const nonce = Date.now().toString()
      const workflows: Id[] = []
      const tasks: Id[] = []
      const questions: Id[] = []
      const failures: unknown[] = []
      try {
        const workflow = await api.Workflows.create({
          basisId: undefined,
          name: `Stage workflow ${nonce}`,
          version: '1.0',
          notes: [],
          facets: []
        })
        workflows.push(workflow.id)
        assertEquals((await api.Workflows.get(workflow.id)).version, '1.0')
        const version = makeAdaptedScope({
          fields: [WorkflowAdapter.version],
          defaults: {
            basisId: undefined,
            name: 'Unused create default',
            notes: [],
            facets: []
          }
        })
        await api.Workflows.update(version.adapter, version.toUpdate(workflow.id, { version: '1.1' }))
        assertEquals((await api.Workflows.get(workflow.id)).version, '1.1')
        assert(await containsRecord(api.Workflows, workflow.id))

        for (let index = 0; index < 3; index++) {
          const task = await api.Tasks.create({
            basisId: undefined,
            label: `Stage task ${nonce} ${index}`,
            notes: [],
            facets: []
          })
          tasks.push(task.id)
        }
        const label = makeAdaptedScope({
          fields: [TaskAdapter.label],
          defaults: { basisId: undefined, notes: [], facets: [] }
        })
        await api.Tasks.update(
          label.adapter,
          label.toUpdate(tasks[0], { label: `Updated task ${nonce}` })
        )
        assertEquals((await api.Tasks.get(tasks[0])).label, `Updated task ${nonce}`)
        assert(await containsRecord(api.Tasks, tasks[0]))

        const inputs = [
          { basisId: undefined, notes: [], type: 'text', prompt: `Text ${nonce}` },
          {
            basisId: undefined,
            notes: [],
            type: 'single-select',
            prompt: `Select ${nonce}`,
            options: [{ value: 'ready' }]
          },
          { basisId: undefined, notes: [], type: 'boolean', prompt: `Boolean ${nonce}` }
        ] as const
        for (const input of inputs) {
          const question = await api.Questions.create(input)
          questions.push(question.id)
          const fetched = await api.Questions.get(question.id)
          assertEquals(fetched.type, input.type)
          if (fetched.type === 'single-select') assertEquals(fetched.options, [{ value: 'ready' }])
        }
        const prompt = makeAdaptedScope({
          fields: [QuestionAdapter.prompt],
          defaults: { basisId: undefined, type: 'internal', notes: [] }
        })
        await api.Questions.update(
          prompt.adapter,
          prompt.toUpdate(questions[0], { prompt: `Updated question ${nonce}` })
        )
        assertEquals((await api.Questions.get(questions[0])).prompt, `Updated question ${nonce}`)
        assert(await containsRecord(api.Questions, questions[0]))

        await verifyOrder(
          api.WorkflowTasks,
          { workflowId: workflow.id },
          { workflowId: [workflow.id] },
          tasks,
          link => link.taskId,
          taskId => ({ workflowId: workflow.id, taskId })
        )
        await verifyOrder(
          api.TaskQuestions,
          { taskId: tasks[0] },
          { taskId: [tasks[0]] },
          questions,
          link => link.questionId,
          questionId => ({ taskId: tasks[0], questionId })
        )
      } catch (error) {
        failures.push(error)
      } finally {
        const attempt = async (action: () => Promise<void>): Promise<void> => {
          try {
            await action()
          } catch (error) {
            failures.push(error)
          }
        }
        // Attempt every cleanup operation and retain the original test failure.
        for (const owner of workflows) {
          await attempt(() => api.WorkflowTasks.replace({ workflowId: owner }, []))
        }
        for (const owner of tasks) await attempt(() => api.TaskQuestions.replace({ taskId: owner }, []))
        for (const record of workflows) {
          await attempt(async () => {
            await api.Workflows.delete(record)
            assert((await api.Workflows.get(record)).deletedAt)
            assert(!(await containsRecord(api.Workflows, record)))
          })
        }
        for (const record of tasks) {
          await attempt(async () => {
            await api.Tasks.delete(record)
            assert((await api.Tasks.get(record)).deletedAt)
            assert(!(await containsRecord(api.Tasks, record)))
          })
        }
        for (const record of questions) {
          await attempt(async () => {
            await api.Questions.delete(record)
            assert((await api.Questions.get(record)).deletedAt)
            assert(!(await containsRecord(api.Questions, record)))
          })
        }
      }
      if (failures.length) throw new AggregateError(failures, 'Workflow stage test or cleanup failed')
    })
  }
})

// Read through a fresh client list after every write to prove persisted order.
const verifyOrder = async <J, E extends keyof J, O extends E, S extends keyof J>(
  client: ApiOrderedJunctionContract<J, E, O, S>,
  end: JunctionEnd<O>,
  ends: JunctionEnds<E>,
  partners: readonly Id[],
  partner: (link: J) => Id,
  link: (partner: Id) => OrderedJunctionWrite<J, S>
): Promise<void> => {
  const [first, second, third] = partners
  const current = async () => (await client.list(end)).links().map(partner)
  const read = async () => (await client.links(end as JunctionEnd<E>)).map(partner)
  await client.replace(end, [first, second])
  assertEquals(await read(), [first, second])
  const list = await client.list(end)
  await list.add(link(third))
  assertEquals(await current(), [first, second, third])
  await list.moveBack(third)
  assertEquals(await current(), [first, third, second])
  await list.moveForward(first)
  assertEquals(await current(), [third, first, second])
  await list.remove(first)
  assertEquals(await current(), [third, second])
  const groups = await client.linksOf(ends)
  assertEquals([...groups.values()].map(rows => rows.map(partner)), [[third, second]])
  await client.replace(end, [second, third, first])
  assertEquals(await read(), [second, third, first])
  await client.replace(end, [])
  assertEquals(await read(), [])
}

// Exhaust every page before reporting absence; stop as soon as the record is found.
const containsRecord = async <T extends Instance>(
  client: CrudListContract<T>,
  id: Id
): Promise<boolean> => {
  for await (const record of listAll(client)) if (record.id === id) return true
  return false
}
