/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Customer state tests                                                         ║
║ Verify draft isolation and prepared User creation defaults.                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Customer drafts isolate source, accepted collections, and projected results.
*/

import { toWhen } from '@core/std'
import {
  createCustomerState,
  customerDraft
} from '@front/app-admin/catalogs/customers/customer-state.ts'
import { UserProvider } from '@front/app/shell/startup/user-provider.ts'
import { assertEquals, assertNotStrictEquals } from '@std/assert'
import { CustomerSamples } from '@tests/fixtures/customer-samples.ts'
import { UserSamples } from '@tests/fixtures/user-samples.ts'

Deno.test('Customer draft isolates the source and projected address', () => {
  const customer = structuredClone(CustomerSamples.blueMesaRanch)
  const state = createCustomerState(customer)
  const originalCity = customer.location[0].city
  customer.location[0].city = 'Source edit'
  assertEquals(state.city(), originalCity)
  const projected = customerDraft(state)
  projected.location[0].city = 'Projection edit'
  projected.primaryContact[0].displayName = 'Projection contact'
  assertNotStrictEquals(projected.location, customer.location)
  assertEquals(state.city(), originalCity)
  assertEquals(state.displayName(), customer.primaryContact[0].displayName)
  state.setCity('Draft edit')
  assertEquals(customer.location[0].city, 'Source edit')
  assertEquals(projected.location[0].city, 'Projection edit')
  assertEquals(customerDraft(state).location[0].city, 'Draft edit')
})

Deno.test('Customer draft copies accepted notes and projected notes', () => {
  const state = createCustomerState()
  const notes = [{
    content: 'Accepted note',
    attachments: [],
    createdAt: toWhen('2026-10-08T12:00:00Z')
  }]
  state.setNotes(notes)
  notes[0].content = 'Source edit'
  assertEquals(state.notes()[0].content, 'Accepted note')
  const projected = customerDraft(state)
  projected.notes[0].content = 'Projection edit'
  assertEquals(state.notes()[0].content, 'Accepted note')
})

Deno.test('Customer creation defaults once from an eligible prepared User before the baseline', () => {
  try {
    UserProvider.set(UserSamples.sales)
    const state = createCustomerState()
    const baseline = JSON.stringify(customerDraft(state))
    assertEquals(state.accountManagerId(), UserSamples.sales.id)
    assertEquals(state.storedAccountManagerId, undefined)
    assertEquals(JSON.stringify(customerDraft(state)), baseline)
    state.setAccountManagerId(undefined)
    assertEquals(customerDraft(state).accountManagerId, undefined)
    assertEquals(state.accountManagerId(), undefined)
    assertEquals(JSON.stringify(customerDraft(state)) === baseline, false)
    UserProvider.set(UserSamples.operations)
    assertEquals(createCustomerState().accountManagerId(), undefined)
  } finally {
    UserProvider.clear()
  }
})

Deno.test('Existing Customer retains stored assignment independently of the editable draft', () => {
  try {
    UserProvider.set(UserSamples.sales)
    const customer = { ...CustomerSamples.blueMesaRanch, accountManagerId: UserSamples.operations.id }
    const state = createCustomerState(customer)
    assertEquals(state.accountManagerId(), UserSamples.operations.id)
    state.setAccountManagerId(UserSamples.sales.id)
    assertEquals(customerDraft(state).accountManagerId, UserSamples.sales.id)
    state.setAccountManagerId(undefined)
    assertEquals(customerDraft(state).accountManagerId, undefined)
    assertEquals(state.storedAccountManagerId, UserSamples.operations.id)
    assertEquals(customer.accountManagerId, UserSamples.operations.id)
    assertEquals(
      createCustomerState({ ...customer, accountManagerId: undefined }).accountManagerId(),
      undefined
    )
  } finally {
    UserProvider.clear()
  }
})
