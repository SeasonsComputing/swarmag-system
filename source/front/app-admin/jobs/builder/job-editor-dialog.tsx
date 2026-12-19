/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job editor dialog                                                            ║
║ Opens a card editor over the Job Builder.                                    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Composes the customer picker, assessment and Services drafts, and template library.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
AssessmentSheet  Edit the assessment draft.
CustomerSheet    Choose a customer.
ServicesSheet    Edit the selected Services.
WorkflowSheet    Choose Workflow templates.
*/

import type { Id } from '@core/std'
import type { Workflow } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
import {
  createInitialAssessmentState,
  visitSchedule
} from '@front/app-admin/jobs/assessment/assessment-state.ts'
import { InitialAssessmentStepServices } from '@front/app-admin/jobs/assessment/assessment-step-services.tsx'
import { initialAssessmentSteps } from '@front/app-admin/jobs/assessment/assessment-steps.tsx'
import { createCollectionSearch } from '@front/app/shell/retrieval/collection-search.tsx'
import { SelectionStepper, stepPosition } from '@front/app/shell/retrieval/selection-stepper.tsx'
import { createSignal, Show, untrack } from '@solid-js'
import { PanelClose } from '@ux/shell/panel/panel-close.tsx'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import type { CollectionContract } from '@ux/shell/workbench/collection-contract.ts'
import { CollectionTable } from '@ux/shell/workbench/collection-table.tsx'
import { Wizard } from '@ux/shell/workbench/wizard.tsx'
import { UiActionButton, UiDialog, UiIcon } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { CustomerLister } from './customer-lister.tsx'
import type { JobDefinition } from './job-api.ts'

type EditorProps = { definition: JobDefinition; close: () => void }

/** Choose the Job's customer. */
export const CustomerSheet = (props: EditorProps): UiComponent => (
  <UiDialog open size='sheet' surface='frameless' dismissible={false} label='Customers'>
    <CustomerLister
      onCancel={props.close}
      onSelect={customer => {
        props.definition.setCustomer(customer)
        props.close()
      }}
    />
  </UiDialog>
)

/** Dialog sheet that edits the Job initial assessment as a Wizard and commits to the Job client. */
export const AssessmentSheet = (props: EditorProps): UiComponent => {
  const client = untrack(() => props.definition).client
  const current = untrack(client.draft)
  // A job with no assessor yet offers the current user as the picker's default.
  const assessorId = current.visit.assessorId ?? untrack(() => api.SessionState.store.userId)
    ?? undefined
  const draft = createInitialAssessmentState({ ...current, visit: { ...current.visit, assessorId } })
  return (
    <UiDialog open size='sheet' surface='frameless' label='Assessment' dismissible={false}>
      <Wizard
        contract={{
          formTitle: 'Assessment',
          steps: initialAssessmentSteps(draft, false),
          draft: draft.draft,
          commit: () => {
            const { services, visit, work } = draft.draft()
            client.setServices(services)
            if (visitSchedule(visit)) client.setVisit(visit)
            client.setWork(work)
          }
        }}
        commitLabel='done'
        onCancel={props.close}
        onFinish={props.close}
      />
    </UiDialog>
  )
}

/** Edit Services in a cancelable draft over the Job page. */
export const ServicesSheet = (props: EditorProps): UiComponent => {
  const client = props.definition.client
  const draft = createInitialAssessmentState(untrack(client.draft))
  return (
    <UiDialog open size='sheet' surface='frameless' label='Services' dismissible={false}>
      <Wizard
        contract={{
          formTitle: 'Services',
          steps: [{
            name: 'services',
            title: 'Choose Services',
            fill: true,
            render: context => (
              <InitialAssessmentStepServices client={draft} context={context} required={false} />
            )
          }],
          draft: draft.draft,
          commit: () => client.setServices(draft.draft().services)
        }}
        commitLabel='done'
        onCancel={props.close}
        onFinish={props.close}
      />
    </UiDialog>
  )
}

/** Edit the Job's template selection in a cancelable draft. */
export const WorkflowSheet = (props: EditorProps): UiComponent => {
  const definition = props.definition
  const initial = new Set(
    untrack(() => definition.job().workflows)
      .map(workflow => workflow.basisId)
      .filter(basis => basis !== undefined)
  )
  const [checked, setChecked] = createSignal(
    new Map<Id, Workflow | undefined>(
      Array.from(initial, basis => [basis, undefined])
    )
  )
  const [failure, setFailure] = createSignal<string | null>(null)
  const added = () =>
    [...checked().values()].filter(template => template !== undefined)
      .filter(template => !initial.has(template.id))
  const removed = () => [...initial].filter(basis => !checked().has(basis))
  const dirty = () => added().length > 0 || removed().length > 0
  const toggle = (template: Workflow): void => {
    if (definition.busy()) return
    setFailure(null)
    const next = new Map(checked())
    if (next.has(template.id)) next.delete(template.id)
    else next.set(template.id, template)
    setChecked(next)
  }
  const search = createCollectionSearch({
    key: ['jobs', 'workflow-templates'],
    client: api.Workflows,
    build: ({ term, catalog }) => queries.Workflows.search.build({ search: term, where: catalog }),
    resolve: records => Promise.resolve(records.filter(record => !record.basisId && !record.deletedAt)),
    facets: { catalog: true },
    match: 'any',
    placeholder: 'Search by name or description'
  })
  const provider: CollectionContract<Workflow> = {
    formTitle: 'Workflows',
    entityLabel: 'Workflow',
    listColumns: [
      { label: 'Workflow', render: item => <PanelRowIdentity title={item.name} /> },
      {
        label: '',
        align: 'end',
        render: item => (
          <Show when={checked().has(item.id)}>
            <UiIcon name='check' label='Selected' />
          </Show>
        )
      }
    ],
    list: search.list,
    isListLoading: search.isLoading,
    listError: search.error,
    refresh: search.refresh,
    search: search.contract
  }
  // Steps through the checked rows in the order the table displays them, which is provider order.
  const [position, setPosition] = createSignal(0)
  // A fresh token per step, so stepping to the same row again still reveals it.
  const [reveal, setReveal] = createSignal<{ id: Id }>()
  const targets = (): readonly Workflow[] => provider.list().filter(item => checked().has(item.id))
  // Clamped against the checked set, so a removed check pulls the position back in range.
  const current = (): number => Math.min(position(), targets().length)
  const step = (direction: -1 | 1): void => {
    const next = stepPosition(current(), targets().length, direction)
    if (next === 0) return
    setPosition(next)
    const target = targets()[next - 1]
    setReveal(target ? { id: target.id } : undefined)
  }
  const save = async (): Promise<void> => {
    if (definition.busy() || !dirty()) return
    setFailure(null)
    try {
      await definition.changeWorkflows(added(), removed())
      props.close()
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'Unable to apply the Workflow selection.')
    }
  }
  return (
    <UiDialog open size='sheet' surface='frameless' label='Workflow templates' dismissible={false}>
      <CollectionTable
        variant='tonal-dark'
        contextTitle={provider.formTitle}
        title='Choose Workflows'
        provider={provider}
        activate={toggle}
        error={failure()}
        reveal={reveal}
        headingActions={
          <>
            <SelectionStepper
              count={() => targets().length}
              position={current}
              onPrevious={() => step(-1)}
              onNext={() => step(1)}
            />
            <UiActionButton
              density='dense'
              icon='check'
              label='Done'
              labelMode='visible'
              disabled={definition.busy() || !dirty()}
              onClick={() => void save()}
            />
            <PanelClose disabled={definition.busy()} onClick={props.close} />
          </>
        }
      />
    </UiDialog>
  )
}
