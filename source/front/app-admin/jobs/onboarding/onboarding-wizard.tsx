/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Customer onboarding wizard                                                   ║
║ Onboarding of a customer and initial job assessment.                         ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Composes the Customer and initial assessment steps. Save stores the Customer
with its attachments, then creates the Job, links its Services, and books the
visit. The Customer save completes the aggregate; the wizard retains the
acknowledged Customer and Job, so a retry never creates a second of either.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
OnboardingWizardProps  Props for the intake workflow.
└ onCancel             Closes the intake workflow.
OnboardingWizard       Customer intake composition root.
*/

import type { Job } from '@domain/abstractions/job.ts'
import { api } from '@front/api/api.ts'
import { scopes } from '@front/api/scopes.ts'
import {
  createCustomerState,
  customerDraft
} from '@front/app-admin/catalogs/customers/customer-state.ts'
import type { CustomerDraft } from '@front/app-admin/catalogs/customers/customer-state.ts'
import { customerSteps } from '@front/app-admin/catalogs/customers/customer-steps.tsx'
import { makeInitialAssessmentSave } from '@front/app-admin/jobs/assessment/assessment-save.ts'
import { createInitialAssessmentState } from '@front/app-admin/jobs/assessment/assessment-state.ts'
import type { InitialAssessmentDraft } from '@front/app-admin/jobs/assessment/assessment-state.ts'
import { initialAssessmentSteps } from '@front/app-admin/jobs/assessment/assessment-steps.tsx'
import { makeAttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import { onCleanup, untrack } from '@solid-js'
import { useQueryClient } from '@tanstack/solid-query'
import type { WizardContract } from '@ux/shell/workbench/wizard-contract.ts'
import { Wizard } from '@ux/shell/workbench/wizard.tsx'
import type { UiComponent } from '@ux/ui'

import './onboarding-wizard.css'

/** Props for the onboarding wizard. */
export type OnboardingWizardProps = {
  onCancel: () => void
}

/** Wizard draft: the customer intake and the initial assessment booked with it. */
type OnboardingDraft = {
  customer: CustomerDraft
  assessment: InitialAssessmentDraft
}

/** Customer intake and visit booking persist at Save. */
export const OnboardingWizard = (props: OnboardingWizardProps): UiComponent => {
  const state = createCustomerState()
  const client = createInitialAssessmentState(
    undefined,
    untrack(() => api.SessionState.store.userId) ?? undefined
  )
  const queryClient = useQueryClient()
  const customerScope = scopes.Customers.detail
  const jobScope = scopes.Jobs.customer
  const saveAssessment = makeInitialAssessmentSave()
  let job: Job | undefined
  const customerSave = makeAttachmentSave({
    create: (draft: CustomerDraft) => api.Customers.create(customerScope.toCreate(draft)),
    update: (record, draft) =>
      api.Customers.update(customerScope.adapter, customerScope.toUpdate(record.id, draft)),
    address: (owner, draft) => ({
      ...draft,
      notes: api.Attachments.Customers.address(owner, draft.notes)
    }),
    reconcile: draft => state.setNotes(draft.notes),
    complete: async customer => {
      job ??= await api.Jobs.create(jobScope.toCreate({ customerId: customer.id }))
      await saveAssessment(job, client.draft())
      if (job.status === 'open') {
        job = await api.Jobs.update(scopes.Jobs.status, { id: job.id, status: 'assessing' })
      }
    }
  })
  onCleanup(() => {
    void customerSave.discard()
  })
  const draft = (): OnboardingDraft => ({
    customer: customerDraft(state),
    assessment: client.draft()
  })
  const contract: WizardContract<OnboardingDraft> = {
    formTitle: 'Customer Onboarding',
    stepsTitle: 'Onboarding steps',
    steps: [...customerSteps(state, customerSave.stage), ...initialAssessmentSteps(client)],
    draft,
    commit: async () => {
      await customerSave.create(customerDraft(state))
      void queryClient.invalidateQueries({ queryKey: ['jobs', 'lister'] })
    }
  }
  return (
    <div data-app='onboarding-page'>
      <Wizard
        contract={contract}
        commitLabel='save'
        onFinish={props.onCancel}
        onCancel={props.onCancel}
      />
    </div>
  )
}
