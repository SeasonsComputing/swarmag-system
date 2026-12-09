/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Customer manager                                                             ║
║ Customer collection, draft persistence, and confirmed soft deletion.         ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Loads the Customer collection and composes its manager provider, write scope,
and confirmed soft-delete action.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
CUSTOMERS_QUERY_KEY   TanStack Query cache key for the Customer collection.
CustomerManagerProps  Props for the Customer Manager route workbench.
└ onCancel            Return to the dashboard.
CustomerManager       Customer collection and editor host.
*/

import { demandOne } from '@core/std'
import { CUSTOMER_STATUSES } from '@domain/abstractions/customer.ts'
import type { Customer, CustomerStatus } from '@domain/abstractions/customer.ts'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
import { scopes } from '@front/api/scopes.ts'
import { StatusBadge } from '@front/app/shell/display/status-badge.tsx'
import { makeAttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import type { AttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import { createCollectionSearch, enumIn } from '@front/app/shell/retrieval/collection-search.tsx'
import { onCleanup } from '@solid-js'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import type { AbstractionManagerContract } from '@ux/shell/workbench/abstraction-manager-contract.ts'
import { AbstractionManager } from '@ux/shell/workbench/abstraction-manager.tsx'
import { UiText } from '@ux/ui'
import type { UiBadgeColor, UiComponent } from '@ux/ui'
import { createCustomerState, customerDraft } from './customer-state.ts'
import type { CustomerDraft } from './customer-state.ts'
import { customerSteps } from './customer-steps.tsx'

import './customer-manager.css'

/** TanStack Query cache key for the Customer collection. */
export const CUSTOMERS_QUERY_KEY = ['customers'] as const

/** Props for the Customer Manager route workbench. */
export type CustomerManagerProps = {
  onCancel: () => void
}

/** Customer collection and editor host. */
export const CustomerManager = (props: CustomerManagerProps): UiComponent => {
  const scope = scopes.Customers.detail
  const search = createCollectionSearch({
    key: CUSTOMERS_QUERY_KEY,
    client: api.Customers,
    build: ({ term, enums }) =>
      queries.Customers.search.build({
        search: term,
        where: { status: enumIn(CUSTOMER_STATUSES, enums.status) }
      }),
    placeholder: 'Search by name',
    facets: {
      enums: [{
        field: 'status',
        label: 'Status',
        values: CUSTOMER_STATUSES,
        color: (value: CustomerStatus) => CustomerStatusColors[value]
      }]
    }
  })

  let save: AttachmentSave<Customer, CustomerDraft>
  const provider: AbstractionManagerContract<Customer, CustomerDraft> = {
    formTitle: 'Customer Manager',
    entityLabel: 'Customer',
    listColumns: [
      {
        label: 'Customer',
        render: customer => (
          <PanelRowIdentity
            pill={
              <StatusBadge
                color={CustomerStatusColors[customer.status]}
                label={UiText.label(customer.status)}
              />
            }
            title={customer.name}
            subtitle={demandOne(customer.primaryContact).displayName}
            annotation={customerAddress(customer)}
          />
        )
      }
    ],
    list: search.list,
    isListLoading: search.isLoading,
    listError: search.error,
    itemLabel: customer => customer.name,
    refresh: search.refresh,
    search: search.contract,
    create: draft => save.create(draft),
    update: (record, draft) => save.update(record, draft),
    actions: [{
      name: 'delete',
      label: 'Delete',
      icon: 'trash',
      confirmation: {
        title: 'Delete customer?',
        message: customer => `Delete ${customer.name}? This removes the customer from active records.`
      },
      handler: async customer => {
        await api.Customers.delete(customer.id)
      }
    }],
    detail: customer => {
      const state = createCustomerState(customer)
      save = makeAttachmentSave<Customer, CustomerDraft>({
        create: draft => api.Customers.create(scope.toCreate(draft)),
        update: (customer, draft) =>
          api.Customers.update(scope.adapter, scope.toUpdate(customer.id, draft)),
        address: (owner, draft) => ({
          ...draft,
          notes: api.Attachments.Customers.address(owner, draft.notes),
          sites: draft.sites.map(site => ({
            ...site,
            notes: api.Attachments.Customers.address(owner, site.notes)
          }))
        }),
        reconcile: draft => {
          state.setNotes(draft.notes)
          draft.sites.forEach((site, index) => state.setSite(index, site))
        }
      })
      const editorSave = save
      onCleanup(() => {
        void editorSave.discard()
      })
      return { steps: customerSteps(state, editorSave.stage), draft: () => customerDraft(state) }
    }
  }
  return (
    <div data-app='customers-page'>
      <AbstractionManager provider={provider} onCancel={props.onCancel} />
    </div>
  )
}

// Present the billing address on one line, omitting the optional unit when absent.
const customerAddress = (customer: Customer): string =>
  [
    customer.line1,
    customer.line2,
    customer.city,
    `${customer.state} ${customer.postalCode}`,
    customer.country
  ].filter(Boolean).join(', ')

/** Every Customer status has its pill color. */
const CustomerStatusColors: Record<CustomerStatus, UiBadgeColor> = {
  active: 'green',
  inactive: 'gray',
  prospect: 'yellow'
}
