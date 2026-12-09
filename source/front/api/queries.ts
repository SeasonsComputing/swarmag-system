/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Declared queries                                                             ║
║ List queries shared by application consumers.                                ║
╚══════════════════════════════════════════════════════════════════════════════╝

PUBLIC
───────────────────────────────────────────────────────────────────────────────
queries             Typed list query declarations.
├ Chemicals.search  Chemicals by name, facets, signal word, and usage.
├ Customers.search  Customers by name and status.
└ Users.byRole      Users by role and status; searchable by name, email, phone.
*/

import { makeQuery } from '@core/stdx'
import { ChemicalAdapter } from '@domain/adapters/chemical-adapter.ts'
import { CustomerAdapter } from '@domain/adapters/customer-adapter.ts'
import { UserAdapter } from '@domain/adapters/user-adapter.ts'

/** Typed list declarations; application code never needs adapter metadata. */
export const queries = {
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
  Users: {
    byRole: makeQuery({
      filter: [UserAdapter.roles, UserAdapter.status],
      search: [UserAdapter.displayName, UserAdapter.primaryEmail, UserAdapter.phoneNumber],
      order: [UserAdapter.displayName]
    })
  }
}
