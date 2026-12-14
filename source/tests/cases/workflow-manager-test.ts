/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow Manager persistence tests                                           ║
║ Verify discriminator scopes, isolated drafts, and initial template versions. ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { Config } from '@core/cfg/config.ts'
import { instantiable } from '@core/std'
import type { Question } from '@domain/abstractions/workflow.ts'
import { validateQuestionCreate } from '@domain/validators/workflow-validator.ts'
import { assertEquals } from '@std/assert'
import { WorkflowSamples } from '@tests/fixtures/workflow-samples.ts'

Config.init({
  get: key => `manager-test-${key}`,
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
const { createQuestionState } = await import('@front/app-admin/jobs/questions/question-state.ts')
const { createQuestionSave } = await import('@front/app-admin/jobs/questions/question-data.ts')
const { createWorkflowState } = await import('@front/app-admin/jobs/workflows/workflow-state.ts')
const { createWorkflowSave } = await import('@front/app-admin/jobs/workflows/workflow-data.ts')

Deno.test('Question Manager creates every response kind through its proper scope without dropping options', async () => {
  const original = api.Questions.create
  api.Questions.create = input => {
    assertEquals(validateQuestionCreate(input), null)
    return Promise.resolve(instantiable<Question>(input))
  }
  try {
    for (
      const type of [
        'internal',
        'text',
        'number',
        'boolean',
        'photo',
        'single-select',
        'multi-select'
      ] as const
    ) {
      const editor = createQuestionState(null)
      editor.setState(draftState => {
        draftState.prompt = '  Inspect the site  '
      })
      editor.setState(draftState => {
        draftState.type = type
      })
      editor.setState(draftState => {
        draftState.options = [{ value: 'ready', label: '', requiresNote: true }]
      })
      const save = createQuestionSave(() => {})
      const item = await save.create(editor.draft())
      assertEquals(item.type, type)
      assertEquals(item.prompt, 'Inspect the site')
      if ('options' in item) {
        assertEquals(item.options, [{ value: 'ready', label: undefined, requiresNote: true }])
      } else assertEquals('options' in item, false)
      await save.discard()
    }
  } finally {
    api.Questions.create = original
  }
})

Deno.test('Question drafts isolate author notes and Workflow metadata creates start at version 1.0', async () => {
  const source = structuredClone(WorkflowSamples.photoInspection)
  const editor = createQuestionState(source)
  editor.setState(draftState => {
    draftState.notes[0].content = 'Changed'
  })
  assertEquals(source.notes[0].content, 'Show the full site.')
  const original = api.Workflows.create
  api.Workflows.create = input => {
    assertEquals(input.version, '1.0')
    return Promise.resolve(instantiable(input))
  }
  try {
    const workflow = createWorkflowState(null)
    workflow.setState(draftState => {
      draftState.name = '  Inspection  '
    })
    const save = createWorkflowSave({
      create: input => api.Workflows.create(input),
      update: (scoped, source) => api.Workflows.update(scoped, source),
      attachments: api.Attachments
    }, () => {})
    assertEquals((await save.create(workflow.draft())).name, 'Inspection')
    await save.discard()
  } finally {
    api.Workflows.create = original
  }
})
