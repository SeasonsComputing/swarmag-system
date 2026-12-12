/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Customer domain adapters                                                     ║
║ Dictionary serialization for customer topic abstractions.                    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Maps storage dictionaries to customer abstractions and back.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
ContactAdapter       Deserialize/Serialize Contact.
CustomerUserAdapter  Deserialize/Serialize CustomerUser.
CustomerAdapter      Deserialize/Serialize Customer.
*/

import { InstantiableAdapt, makeAdapter } from '@core/stdx'
import type { Contact, Customer, CustomerUser } from '@domain/abstractions/customer.ts'
import { LocationAdapter, NoteAdapter } from '@domain/adapters/common-adapter.ts'

/** Deserialize/Serialize Contact. */
export const ContactAdapter = makeAdapter<Contact>({
  displayName: ['display_name'],
  phoneNumber: ['phone_number'],
  preferredChannel: ['preferred_channel'],
  email: ['email']
})

/** Deserialize/Serialize CustomerUser. */
export const CustomerUserAdapter = makeAdapter<CustomerUser>({
  customerId: ['customer_id'],
  userId: ['user_id']
})

/** Deserialize/Serialize Customer. */
export const CustomerAdapter = makeAdapter<Customer>({
  ...InstantiableAdapt,
  accountManagerId: ['account_manager_id'],
  primaryContact: ['primary_contact', ContactAdapter],
  location: ['location', LocationAdapter],
  notes: ['notes', NoteAdapter],
  name: ['name'],
  status: ['status']
})
