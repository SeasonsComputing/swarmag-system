/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Customer API tests                                                           ║
║ Verify Customer writes through an in-memory HTTP transport.                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Customer API update and deletion tests using the composed client and an in-memory transport.
*/

import { Config } from '@core/cfg/config.ts'
import { Supabase } from '@core/db/supabase.ts'
import type { Dictionary } from '@core/std'
import { ApiError } from '@core/stdx'
import type { DraftOf } from '@core/stdx'
import type { Customer } from '@domain/abstractions/customer.ts'
import { CustomerAdapter } from '@domain/adapters/customer-adapter.ts'
import { scopes } from '@front/api/scopes.ts'
import { assertEquals, assertRejects } from '@std/assert'
import { createClient } from '@supabase/client'
import { CustomerSamples } from '@tests/fixtures/customer-samples.ts'
import { UserSamples } from '@tests/fixtures/user-samples.ts'

Config.init({
  get: key => key === 'LOCAL_DB_NAME' ? 'customer-api-test' : `${key}-customer-api-test`,
  fail: message => {
    throw new Error(message)
  }
}, [
  'LOCAL_DB_NAME',
  'DOCUMENT_INBOX_DB_NAME',
  'ATTACHMENTS_SERVER_ROOT',
  'FIELD_BINDER_INBOX_DB_NAME',
  'FIELD_BINDER_DB_NAME',
  'FIELD_BINDER_SERVER_ROOT'
])
const { api } = await import('@front/api/api.ts')

Deno.test('Customer API creates from detail fields and declared defaults', async () => {
  await withCustomer(async customer => {
    const { line2: _line2, ...location } = customer.location[0]
    const draft = { ...detailDraft(customer), location: [location] }
    const richerDraft = {
      ...draft,
      accountManagerId: customer.accountManagerId,
      notes: customer.notes,
      id: customer.id
    }
    const created = await api.Customers.create(Scope.toCreate(richerDraft))
    assertEquals(detailDraft(created), draft)
    assertEquals(created.accountManagerId, customer.accountManagerId)
    assertEquals(created.notes, draft.notes)
    assertEquals(created.id === customer.id, false)
  })
})

Deno.test('Customer API detail scope writes all declared fields in one update', async () => {
  await withCustomer(async customer => {
    const input = {
      ...detailDraft(customer),
      name: 'Updated ranch',
      status: 'inactive' as const,
      primaryContact: [{ ...customer.primaryContact[0], displayName: 'New contact' }],
      location: [{
        line1: '100 Main Street',
        line2: 'Unit 4',
        city: 'Austin',
        state: 'TX',
        postalCode: '78701',
        country: 'US'
      }]
    }
    const updated = await api.Customers.update(Scope.adapter, Scope.toUpdate(customer.id, input))
    assertEquals(detailDraft(updated), input)
    assertEquals(await api.Customers.get(customer.id), updated)
  })
})

Deno.test('Customer API detail scope assigns and explicitly clears the account manager', async () => {
  await withCustomer(async customer => {
    const assigned = await api.Customers.update(
      Scope.adapter,
      Scope.toUpdate(customer.id, { ...detailDraft(customer), accountManagerId: UserSamples.sales.id })
    )
    assertEquals((await api.Customers.get(customer.id)).accountManagerId, UserSamples.sales.id)
    const input = { ...detailDraft(assigned), accountManagerId: undefined }
    const projected = Scope.toUpdate(customer.id, input)
    assertEquals(projected.accountManagerId, null)
    const updated = await api.Customers.update(Scope.adapter, projected)
    assertEquals(updated.accountManagerId, undefined)
    assertEquals((await api.Customers.get(customer.id)).accountManagerId, undefined)
    assertEquals(updated.notes, customer.notes)
    assertEquals(updated.createdAt, customer.createdAt)
  })
})

Deno.test('Customer API detail scope replaces and clears account notes', async () => {
  await withCustomer(async customer => {
    const notes = [{
      ...customer.notes[0],
      content: 'Customer-facing account update.'
    }]
    const updated = await api.Customers.update(
      Scope.adapter,
      Scope.toUpdate(customer.id, { ...detailDraft(customer), notes })
    )
    assertEquals(updated.notes, notes)
    assertEquals(updated.accountManagerId, customer.accountManagerId)
    const cleared = await api.Customers.update(
      Scope.adapter,
      Scope.toUpdate(customer.id, { ...detailDraft(updated), notes: [] })
    )
    assertEquals(cleared.notes, [])
    assertEquals((await api.Customers.get(customer.id)).notes, [])
  })
})

Deno.test('Customer API detail scope clears optional address and contact values', async () => {
  await withCustomer(async customer => {
    const { email: _email, ...contact } = customer.primaryContact[0]
    const updated = await api.Customers.update(
      Scope.adapter,
      Scope.toUpdate(customer.id, {
        ...detailDraft(customer),
        location: [{ ...customer.location[0], line2: undefined }],
        primaryContact: [contact]
      })
    )
    assertEquals(updated.location[0].line2, undefined)
    assertEquals(updated.primaryContact[0].email, undefined)
    assertEquals(updated.primaryContact[0].phoneNumber, customer.primaryContact[0].phoneNumber)
    const fetched = await api.Customers.get(customer.id)
    assertEquals(fetched.location[0].line2, undefined)
    assertEquals(fetched.primaryContact[0].email, undefined)
  })
})

Deno.test('Customer API refuses deletion when a soft-deleted Job still references the Customer', async () => {
  const customer = CustomerSamples.blueMesaRanch
  const job = { id: customer.id, customer_id: customer.id, deleted_at: customer.createdAt }
  await withCustomer(async customer => {
    const error = await assertRejects(
      () => api.Customers.delete(customer.id),
      ApiError,
      'A Customer with Jobs can only be inactivated.'
    )
    assertEquals(error.status, 409)
    assertEquals((await api.Customers.get(customer.id)).deletedAt, undefined)
  }, [job])
})

Deno.test('Customer API soft-deletes a Customer without a referencing Job', async () => {
  await withCustomer(async customer => {
    const result = await api.Customers.delete(customer.id)
    assertEquals(result.id, customer.id)
    const stored = await api.Customers.get(customer.id)
    assertEquals(stored.deletedAt, result.deletedAt)
    assertEquals(stored.status, customer.status)
  })
})

/** The Customer detail scope under test. */
const Scope = scopes.Customers.detail

// Project a Customer onto its detail-scope draft.
const detailDraft = (customer: Customer): DraftOf<typeof Scope> => ({
  primaryContact: customer.primaryContact,
  name: customer.name,
  status: customer.status,
  accountManagerId: customer.accountManagerId,
  location: customer.location,
  notes: customer.notes
})

// Run a test against a sample Customer through the composed API and a stubbed transport.
// Exercise the public composed API, validators, SDK, and adapters without a live database.
const withCustomer = async (
  run: (customer: Customer) => Promise<void>,
  jobs: Dictionary[] = []
): Promise<void> => {
  const customer: Customer = {
    ...structuredClone(CustomerSamples.blueMesaRanch),
    location: [{ ...CustomerSamples.blueMesaRanch.location[0], line2: 'Suite 2' }],
    notes: [{
      content: 'Account history must survive editing.',
      createdAt: CustomerSamples.blueMesaRanch.createdAt,
      attachments: []
    }]
  }
  let record = CustomerAdapter.fromDomain(customer)
  const original = Supabase.client
  const client = createClient('http://customer-api.invalid', 'test-key', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: async (input, init) => {
        const request = new Request(input, init)
        const url = new URL(request.url)
        if (url.pathname === '/rest/v1/jobs') {
          assertEquals(request.method, 'GET')
          assertEquals(url.searchParams.get('customer_id'), `eq.${customer.id}`)
          assertEquals(url.searchParams.get('deleted_at'), null)
          assertEquals(url.searchParams.get('limit'), '1')
          return Response.json(jobs.filter(job => job.customer_id === customer.id).slice(0, 1))
        }
        assertEquals(url.pathname, '/rest/v1/customers')
        if (request.method === 'POST') {
          record = await request.json() as Dictionary
          assertEquals(record.account_manager_id, customer.accountManagerId)
          assertEquals(record.location, [{
            line1: customer.location[0].line1,
            city: customer.location[0].city,
            state: customer.location[0].state,
            postal_code: customer.location[0].postalCode,
            country: customer.location[0].country
          }])
          assertEquals(record.notes, CustomerAdapter.fromDomain(customer).notes)
        } else {
          assertEquals(url.searchParams.get('id'), `eq.${customer.id}`)
          if (request.method === 'PATCH') {
            assertEquals(url.searchParams.get('deleted_at'), 'is.null')
            const patch = await request.json() as Dictionary
            if (!('deleted_at' in patch)) {
              assertEquals('account_manager_id' in patch, true)
              assertEquals('notes' in patch, true)
            }
            record = { ...record, ...patch }
          } else {
            assertEquals(request.method, 'GET')
            assertEquals(url.searchParams.get('deleted_at'), null)
          }
        }
        return Response.json(record)
      }
    }
  })
  Supabase.client = () => client
  try {
    await run(customer)
  } finally {
    Supabase.client = original
  }
}
