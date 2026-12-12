/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Customer protocol validators                                                 ║
║ Boundary validation for customer protocol payloads.                          ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Validates create and update protocol payloads for customer abstractions.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
validateCustomerCreate(input)      Validate CustomerCreate payloads.
validateCustomerUpdate(input)      Validate CustomerUpdate payloads.
validateCustomerUserCreate(input)  Validate CustomerUserCreate payloads.
isContact(v)                       Guard for Contact object values.
*/

import {
  expectCompositionMany,
  expectCompositionOne,
  expectConstEnum,
  expectId,
  expectNonEmptyString,
  expectValid,
  isDictionary
} from '@core/std'
import type { ExpectResult } from '@core/std'
import { CONTACT_PREFERRED_CHANNELS } from '@domain/abstractions/common.ts'
import type { Contact } from '@domain/abstractions/customer.ts'
import { CUSTOMER_STATUSES } from '@domain/abstractions/customer.ts'
import type {
  CustomerCreate,
  CustomerUpdate,
  CustomerUserCreate
} from '@domain/protocols/customer-protocol.ts'
import { isLocation, isNote } from '@domain/validators/common-validator.ts'

/** Validate CustomerCreate payloads. */
export const validateCustomerCreate = (input: CustomerCreate): ExpectResult =>
  expectValid(
    expectId(input.accountManagerId, 'accountManagerId', true),
    expectCompositionOne(input.primaryContact, 'primaryContact', isContact),
    expectCompositionOne(input.location, 'location', isLocation),
    expectCompositionMany(input.notes, 'notes', isNote),
    expectNonEmptyString(input.name, 'name'),
    expectConstEnum(input.status, 'status', CUSTOMER_STATUSES)
  )

/** Validate CustomerUpdate payloads. */
export const validateCustomerUpdate = (input: CustomerUpdate): ExpectResult =>
  expectValid(
    expectId(input.id, 'id'),
    expectId(input.accountManagerId, 'accountManagerId', true),
    expectCompositionOne(input.primaryContact, 'primaryContact', isContact, true),
    expectCompositionOne(input.location, 'location', isLocation, true),
    expectCompositionMany(input.notes, 'notes', isNote, true),
    expectNonEmptyString(input.name, 'name', true),
    expectConstEnum(input.status, 'status', CUSTOMER_STATUSES, true)
  )

/** Validate CustomerUserCreate payloads. */
export const validateCustomerUserCreate = (input: CustomerUserCreate): ExpectResult =>
  expectValid(
    expectId(input.customerId, 'customerId'),
    expectId(input.userId, 'userId')
  )

/** Guard for Contact values. */
export const isContact = (v: unknown): v is Contact => {
  if (!isDictionary(v)) return false
  const contact = v
  return expectValid(
    expectNonEmptyString(contact.displayName, 'displayName'),
    expectNonEmptyString(contact.phoneNumber, 'phoneNumber'),
    expectConstEnum(contact.preferredChannel, 'preferredChannel', CONTACT_PREFERRED_CHANNELS),
    expectNonEmptyString(contact.email, 'email', true)
  ) === null
}
