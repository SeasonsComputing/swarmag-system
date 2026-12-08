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
scopes              Declared form write scopes keyed by API topic.
├ AssetTypes.detail Label and catalog availability.
├ Assets.detail     Identity, type, status, and notes.
├ Chemicals.detail  Identity, usage, handling, external SDS reference, labels, and notes.
├ Customers.detail  Contact, identity, account manager, address, sites, and notes.
├ Workflows.detail Template metadata, facets, and notes.
├ Workflows.version The Builder-owned version label.
├ Tasks.detail      Task content, facets, and notes.
├ Questions.detail  Shared Question fields.
├ Questions.select  Select Question fields and options.
├ Services.detail   Identity, category, description, and notes.
└ Users.detail      Identity, contact preferences, notes, roles, and status.
*/

import type { Dictionary } from '@core/std'
import type { Adapter } from '@core/stdx'
import { makeAdaptedScope, makeScope } from '@core/stdx'
import type { Question, SelectQuestion } from '@domain/abstractions/workflow.ts'
import { AssetAdapter, AssetTypeAdapter } from '@domain/adapters/asset-adapter.ts'
import { ChemicalAdapter } from '@domain/adapters/chemical-adapter.ts'
import { CustomerAdapter } from '@domain/adapters/customer-adapter.ts'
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
      defaults: { version: '1.0' }
    }),
    version: makeAdaptedScope({
      fields: [WorkflowAdapter.version],
      defaults: { name: '', notes: [], facets: [] }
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
      defaults: {}
    })
  },
  Questions: {
    detail: makeAdaptedScope<
      Question,
      'type' | 'prompt' | 'helpText' | 'required' | 'notes',
      Dictionary<never>
    >({
      fields: [
        QuestionAdapter.type,
        QuestionAdapter.prompt,
        QuestionAdapter.helpText,
        QuestionAdapter.required,
        QuestionAdapter.notes
      ],
      defaults: {}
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
      defaults: {}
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
  Chemicals: {
    detail: makeAdaptedScope({
      fields: [
        ChemicalAdapter.name,
        ChemicalAdapter.epaNumber,
        ChemicalAdapter.usage,
        ChemicalAdapter.signalWord,
        ChemicalAdapter.restrictedUse,
        ChemicalAdapter.reEntryIntervalHours,
        ChemicalAdapter.storageLocation,
        ChemicalAdapter.sdsUrl,
        ChemicalAdapter.labels,
        ChemicalAdapter.notes,
        ChemicalAdapter.facets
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
        CustomerAdapter.line1,
        CustomerAdapter.line2,
        CustomerAdapter.city,
        CustomerAdapter.state,
        CustomerAdapter.postalCode,
        CustomerAdapter.country,
        CustomerAdapter.sites,
        CustomerAdapter.notes
      ],
      defaults: {}
    })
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
