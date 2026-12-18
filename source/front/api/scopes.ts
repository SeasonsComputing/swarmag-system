/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Declared form write scopes                                                   ║
║ Per-domain write-authority declarations for UX forms.                        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Companion seam to api.ts: declared form fields and create defaults.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
scopes                  Declared form write scopes keyed by API topic.
├ AssetTypes.detail     Label and catalog availability.
├ Assets.detail         Identity, type, status, and notes.
├ Materials.detail      Identity, form, registration, external SDS reference, labels, and notes.
├ Customers.detail      Contact, identity, account manager, address, and notes.
├ Jobs.customer         Customer assignment.
├ Jobs.status           Booking status update.
├ JobAssessments.booking New visit and its job.
├ JobAssessments.visit  Assessor and scheduled time update.
├ JobPlans.planning     New plan with its planner and schedule.
├ JobPlans.schedule     Work schedule and duration update.
├ Workflows.detail      Template metadata, facets, and notes.
├ Workflows.version     The Builder-owned version label.
├ Tasks.detail          Task content, facets, and notes.
├ Questions.detail      Shared Question fields.
├ Questions.select      Select Question fields and options.
├ Services.detail       Identity, category, description, and notes.
└ Users.detail          Identity, contact preferences, notes, roles, and status.
*/

import type { Adapter } from '@core/stdx'
import { makeAdaptedScope, makeScope, makeScopedUpdate } from '@core/stdx'
import type { Question, SelectQuestion } from '@domain/abstractions/workflow.ts'
import { AssetAdapter, AssetTypeAdapter } from '@domain/adapters/asset-adapter.ts'
import { CustomerAdapter } from '@domain/adapters/customer-adapter.ts'
import { JobAdapter, JobAssessmentAdapter, JobPlanAdapter } from '@domain/adapters/job-adapter.ts'
import { MaterialAdapter } from '@domain/adapters/material-adapter.ts'
import { ServiceAdapter } from '@domain/adapters/service-adapter.ts'
import { UserAdapter } from '@domain/adapters/user-adapter.ts'
import { QuestionAdapter, TaskAdapter, WorkflowAdapter } from '@domain/adapters/workflow-adapter.ts'

// The canonical union adapter carries every variant's metadata; this view selects only its
// SelectQuestion fields for a select-form write scope, without creating another adapter.
const SelectAdapter = QuestionAdapter as Adapter<SelectQuestion>

/** Declared form write scopes keyed by API topic. */
export const scopes = {
  Workflows: {
    detail: makeAdaptedScope({
      fields: [
        WorkflowAdapter.name,
        WorkflowAdapter.description,
        WorkflowAdapter.facets,
        WorkflowAdapter.notes
      ],
      defaults: { basisId: undefined, version: '1.0' }
    }),
    version: makeAdaptedScope({
      fields: [WorkflowAdapter.version],
      defaults: { basisId: undefined, name: '', notes: [], facets: [] }
    })
  },
  Tasks: {
    detail: makeAdaptedScope({
      fields: [
        TaskAdapter.label,
        TaskAdapter.description,
        TaskAdapter.facets,
        TaskAdapter.notes
      ],
      defaults: { basisId: undefined }
    })
  },
  Questions: {
    detail: makeAdaptedScope<
      Question,
      'type' | 'prompt' | 'helpText' | 'required' | 'notes',
      { basisId: undefined }
    >({
      fields: [
        QuestionAdapter.type,
        QuestionAdapter.prompt,
        QuestionAdapter.helpText,
        QuestionAdapter.required,
        QuestionAdapter.notes
      ],
      defaults: { basisId: undefined }
    }),
    select: makeAdaptedScope({
      fields: [
        SelectAdapter.type,
        SelectAdapter.prompt,
        SelectAdapter.helpText,
        SelectAdapter.required,
        SelectAdapter.notes,
        SelectAdapter.options
      ],
      defaults: { basisId: undefined }
    })
  },
  AssetTypes: {
    detail: makeAdaptedScope({
      fields: [
        AssetTypeAdapter.label,
        AssetTypeAdapter.active,
        AssetTypeAdapter.facets
      ],
      defaults: {}
    })
  },
  Assets: {
    detail: makeAdaptedScope({
      fields: [
        AssetAdapter.type,
        AssetAdapter.label,
        AssetAdapter.description,
        AssetAdapter.serialNumber,
        AssetAdapter.status,
        AssetAdapter.notes
      ],
      defaults: {}
    })
  },
  Materials: {
    detail: makeAdaptedScope({
      fields: [
        MaterialAdapter.name,
        MaterialAdapter.form,
        MaterialAdapter.registration,
        MaterialAdapter.storageLocation,
        MaterialAdapter.sdsUrl,
        MaterialAdapter.labels,
        MaterialAdapter.notes,
        MaterialAdapter.facets
      ],
      defaults: {}
    })
  },
  Customers: {
    detail: makeAdaptedScope({
      fields: [
        CustomerAdapter.primaryContact,
        CustomerAdapter.name,
        CustomerAdapter.status,
        CustomerAdapter.accountManagerId,
        CustomerAdapter.location,
        CustomerAdapter.notes
      ],
      defaults: {}
    })
  },
  Jobs: {
    customer: makeAdaptedScope({
      fields: [JobAdapter.customerId],
      defaults: { status: 'open' }
    }),
    status: makeScopedUpdate([JobAdapter.status])
  },
  JobAssessments: {
    booking: makeScope({
      fields: [
        JobAssessmentAdapter.jobId,
        JobAssessmentAdapter.assessorId,
        JobAssessmentAdapter.scheduledAt
      ],
      defaults: { sites: [], risks: [], notes: [], pinnedNotes: [] }
    }),
    visit: makeScopedUpdate([
      JobAssessmentAdapter.assessorId,
      JobAssessmentAdapter.scheduledAt
    ])
  },
  JobPlans: {
    planning: makeScope({
      fields: [
        JobPlanAdapter.jobId,
        JobPlanAdapter.plannerId,
        JobPlanAdapter.scheduledStart,
        JobPlanAdapter.durationEstimate
      ],
      defaults: { notes: [], pinnedNotes: [] }
    }),
    schedule: makeScopedUpdate([
      JobPlanAdapter.scheduledStart,
      JobPlanAdapter.durationEstimate
    ])
  },
  Services: {
    detail: makeAdaptedScope({
      fields: [
        ServiceAdapter.name,
        ServiceAdapter.sku,
        ServiceAdapter.description,
        ServiceAdapter.category,
        ServiceAdapter.notes,
        ServiceAdapter.facets
      ],
      defaults: {}
    })
  },
  Users: {
    detail: makeScope({
      fields: [
        UserAdapter.displayName,
        UserAdapter.primaryEmail,
        UserAdapter.phoneNumber,
        UserAdapter.preferredChannel,
        UserAdapter.notes,
        UserAdapter.roles,
        UserAdapter.status
      ],
      defaults: {}
    })
  }
}
