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
import { createSignal, Show, untrack } from '@solid-js'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import type { CollectionContract } from '@ux/shell/workbench/collection-contract.ts'
import { Lister } from '@ux/shell/workbench/lister.tsx'
import { Wizard } from '@ux/shell/workbench/wizard.tsx'
import { UiActionButton, UiAlert, UiDialog } from '@ux/ui'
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
        onCancel={props.close}
        onFinish={props.close}
      />
    </UiDialog>
  )
}

/** Choose multiple templates into the draft before closing the library. */
export const WorkflowSheet = (props: EditorProps): UiComponent => {
  const [failure, setFailure] = createSignal<string>()
  const facets = [
    ...new Set(props.definition.client.draft().services.flatMap(service => service.facets))
  ]
  const search = createCollectionSearch({
    key: ['jobs', 'workflow-templates'],
    client: api.Workflows,
    build: ({ term, catalog }) => queries.Workflows.search.build({ search: term, where: catalog }),
    resolve: records => Promise.resolve(records.filter(record => !record.basisId)),
    initialFacets: facets,
    facets: { catalog: true },
    match: 'any',
    placeholder: 'Search by name or description'
  })
  const provider: CollectionContract<Workflow> = {
    formTitle: 'Workflows',
    entityLabel: 'Workflow',
    listColumns: [{ label: 'Workflow', render: item => <PanelRowIdentity title={item.name} /> }],
    list: search.list,
    isListLoading: search.isLoading,
    listError: search.error,
    refresh: search.refresh,
    search: search.contract
  }
  const add = async (template: Workflow): Promise<void> => {
    setFailure(undefined)
    try {
      await props.definition.addWorkflow(template)
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'Unable to add the Workflow.')
    }
  }
  return (
    <UiDialog open size='sheet' surface='frameless' label='Workflow templates' dismissible={false}>
      <Show when={failure()}>
        {message => <UiAlert variant='danger'>{message()}</UiAlert>}
      </Show>
      <Lister
        title='Choose Workflows'
        provider={provider}
        onCancel={props.close}
        activate={add}
        rowActions={template => (
          <UiActionButton
            density='dense'
            icon='plus'
            label={`Add ${template.name}`}
            disabled={props.definition.busy()}
            onClick={event => {
              event.stopPropagation()
              void add(template)
            }}
          />
        )}
      />
    </UiDialog>
  )
}
