/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Declared queries                                                             ║
║ List queries shared by application consumers.                                ║
╚══════════════════════════════════════════════════════════════════════════════╝

PUBLIC
───────────────────────────────────────────────────────────────────────────────
queries              Typed list query declarations.
├ AssetTypes.search  Asset Types by label and facets.
├ Assets.search      Assets by label and status.
├ Chemicals.search   Chemicals by name, facets, signal word, and usage.
├ Customers.search   Customers by name and status.
├ Questions.search   Questions by prompt and type.
├ Services.search    Services by name, SKU, facets, and category.
├ Tasks.search       Tasks by label, description, and facets.
├ Users.byRole       Users by role and status; searchable by name, email, phone.
├ Users.search       Users by name, email, phone, and status.
└ Workflows.search   Workflows by name, description, and facets.
*/

import { makeQuery } from '@core/stdx'
import type { FieldAdapter } from '@core/stdx'
import type { Question } from '@domain/abstractions/workflow.ts'
import { AssetAdapter, AssetTypeAdapter } from '@domain/adapters/asset-adapter.ts'
import { ChemicalAdapter } from '@domain/adapters/chemical-adapter.ts'
import { CustomerAdapter } from '@domain/adapters/customer-adapter.ts'
import { ServiceAdapter } from '@domain/adapters/service-adapter.ts'
import { UserAdapter } from '@domain/adapters/user-adapter.ts'
import { QuestionAdapter, TaskAdapter, WorkflowAdapter } from '@domain/adapters/workflow-adapter.ts'

// QuestionAdapter spreads over Question's union; its type column is one column of every member.
const QuestionTypeField = QuestionAdapter.type as unknown as FieldAdapter<Question, 'type'>

/** Typed list declarations; application code never needs adapter metadata. */
export const queries = {
  AssetTypes: {
    search: makeQuery({
      filter: [AssetTypeAdapter.facets],
      search: [AssetTypeAdapter.label],
      order: [AssetTypeAdapter.label]
    })
  },
  Assets: {
    search: makeQuery({
      filter: [AssetAdapter.status],
      search: [AssetAdapter.label],
      order: [AssetAdapter.label]
    })
  },
  Chemicals: {
    search: makeQuery({
      filter: [ChemicalAdapter.facets, ChemicalAdapter.signalWord, ChemicalAdapter.usage],
      search: [ChemicalAdapter.name],
      order: [ChemicalAdapter.name]
    })
  },
  Customers: {
    search: makeQuery({
      filter: [CustomerAdapter.status],
      search: [CustomerAdapter.name],
      order: [CustomerAdapter.name]
    })
  },
  Questions: {
    search: makeQuery({
      filter: [QuestionTypeField],
      search: [QuestionAdapter.prompt],
      order: [QuestionAdapter.prompt]
    })
  },
  Services: {
    search: makeQuery({
      filter: [ServiceAdapter.facets, ServiceAdapter.category],
      search: [ServiceAdapter.name, ServiceAdapter.sku],
      order: [ServiceAdapter.name]
    })
  },
  Tasks: {
    search: makeQuery({
      filter: [TaskAdapter.facets],
      search: [TaskAdapter.label, TaskAdapter.description],
      order: [TaskAdapter.label]
    })
  },
  Users: {
    byRole: makeQuery({
      filter: [UserAdapter.roles, UserAdapter.status],
      search: [UserAdapter.displayName, UserAdapter.primaryEmail, UserAdapter.phoneNumber],
      order: [UserAdapter.displayName]
    }),
    search: makeQuery({
      filter: [UserAdapter.status],
      search: [UserAdapter.displayName, UserAdapter.primaryEmail, UserAdapter.phoneNumber],
      order: [UserAdapter.displayName]
    })
  },
  Workflows: {
    search: makeQuery({
      filter: [WorkflowAdapter.facets],
      search: [WorkflowAdapter.name, WorkflowAdapter.description],
      order: [WorkflowAdapter.name]
    })
  }
}
