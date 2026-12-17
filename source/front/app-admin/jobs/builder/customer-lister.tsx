/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Customer Lister                                                              ║
║ Chooses an existing Customer for a Job.                                      ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Searches existing customers by name and hands the selected record to the
Job Builder.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
CustomerListerProps  Selection and Close actions.
├ onSelect           Choose a Customer for the draft.
└ onCancel           Close the Lister.
CustomerLister       Customer selection panel.
*/

import type { Customer } from '@domain/abstractions/customer.ts'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
import { createCollectionSearch } from '@front/app/shell/retrieval/collection-search.tsx'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import type { CollectionContract } from '@ux/shell/workbench/collection-contract.ts'
import { Lister } from '@ux/shell/workbench/lister.tsx'
import type { UiComponent } from '@ux/ui'

/** Selection and Close actions. */
export type CustomerListerProps = {
  onSelect: (customer: Customer) => void
  onCancel: () => void
}

/** Select an existing Customer for the Job. */
export const CustomerLister = (props: CustomerListerProps): UiComponent => {
  const search = createCollectionSearch({
    key: ['jobs', 'customer-lister'],
    client: api.Customers,
    build: ({ term }) => queries.Customers.search.build({ search: term }),
    placeholder: 'Search by name'
  })
  const provider: CollectionContract<Customer> = {
    formTitle: 'Customers',
    entityLabel: 'Customer',
    listColumns: [{
      label: 'Customer',
      render: customer => <PanelRowIdentity title={customer.name} />
    }],
    list: search.list,
    isListLoading: search.isLoading,
    listError: search.error,
    refresh: search.refresh,
    search: search.contract
  }
  return (
    <Lister
      title='Choose a customer'
      provider={provider}
      activate={props.onSelect}
      onCancel={props.onCancel}
    />
  )
}
