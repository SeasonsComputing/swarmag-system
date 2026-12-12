/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Validator tests                                                              ║
║ Verify optional and required values, normalization, and substance.           ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Unit tests for validator guard null/undefined semantics: optional fields
admit undefined (absent) and null (clear marker); required fields reject
both. Also covers domain guards with substance rules (isLocation).
*/

import {
  expectBoolean,
  expectEmail,
  expectNonEmptyString,
  expectPositiveNumber,
  isEmail,
  toEmail,
  toTrimmed
} from '@core/std'
import { isLocation, isSite } from '@domain/validators/common-validator.ts'
import { isContact } from '@domain/validators/customer-validator.ts'
import { assertEquals, assertNotEquals } from '@std/assert'

Deno.test('optional fields admit undefined and null', () => {
  assertEquals(expectNonEmptyString(undefined, 'epaNumber', true), null)
  assertEquals(expectNonEmptyString(null, 'epaNumber', true), null)
  assertEquals(expectPositiveNumber(null, 'acreage', true), null)
  assertEquals(expectBoolean(null, 'required', true), null)
})

Deno.test('required fields reject undefined and null', () => {
  assertNotEquals(expectNonEmptyString(undefined, 'displayName'), null)
  assertNotEquals(expectNonEmptyString(null, 'displayName'), null)
  assertNotEquals(expectBoolean(null, 'active'), null)
})

Deno.test('falsy legal values still validate on their own merits', () => {
  assertEquals(expectBoolean(false, 'active'), null)
  assertNotEquals(expectPositiveNumber(0, 'amount'), null)
  assertNotEquals(expectNonEmptyString('', 'label'), null)
})

Deno.test('isEmail accepts valid email addresses', () => {
  assertEquals(isEmail('ted@example.com'), true)
  assertEquals(isEmail('a.b+c@sub.example.co'), true)
})

Deno.test('isEmail rejects invalid email addresses', () => {
  assertEquals(isEmail(''), false)
  assertEquals(isEmail('plainaddress'), false)
  assertEquals(isEmail('a@'), false)
  assertEquals(isEmail('@b.com'), false)
  assertEquals(isEmail('a b@c.com'), false)
  assertEquals(isEmail('a@-bad.com'), false)
})

Deno.test('isEmail rejects non-strings', () => {
  assertEquals(isEmail(42), false)
  assertEquals(isEmail(null), false)
  assertEquals(isEmail(undefined), false)
})

Deno.test('expectEmail returns null for valid email', () => {
  assertEquals(expectEmail('ted@example.com', 'email'), null)
})

Deno.test('expectEmail returns error for invalid email', () => {
  assertNotEquals(expectEmail('plainaddress', 'email'), null)
})

Deno.test('expectEmail with optional=true admits undefined and null', () => {
  assertEquals(expectEmail(undefined, 'email', true), null)
  assertEquals(expectEmail(null, 'email', true), null)
})

Deno.test('expectEmail with optional=false rejects undefined and null', () => {
  assertNotEquals(expectEmail(undefined, 'email'), null)
  assertNotEquals(expectEmail(null, 'email'), null)
})

Deno.test('toTrimmed trims whitespace and preserves interior', () => {
  assertEquals(toTrimmed('  a b  '), 'a b')
})

Deno.test('toEmail trims and lowercases', () => {
  assertEquals(toEmail('  Ted@Example.COM '), 'ted@example.com')
})

Deno.test('toEmail preserves plus-addressing', () => {
  assertEquals(toEmail('A+Tag@X.com'), 'a+tag@x.com')
})

const Address = {
  line1: '1200 AgriTech Way',
  city: 'Lubbock',
  state: 'TX',
  postalCode: '79401',
  country: 'US'
}

Deno.test('isLocation requires a complete address', () => {
  assertEquals(isLocation(Address), true)
  assertEquals(isLocation({ ...Address, line2: 'Unit 4', description: 'Main gate' }), true)
  assertEquals(isLocation(Object.assign([], Address)), false)
  assertEquals(isLocation({ latitude: 31.9686, longitude: -99.9018 }), false)
  assertEquals(isLocation({ ...Address, postalCode: undefined }), false)
  assertEquals(isLocation({ ...Address, line1: '' }), false)
})

Deno.test('isSite accepts manual acreage and requires at least three boundary positions', () => {
  const zone = { label: 'Pasture', acreage: 5, boundary: [], notes: [] }
  const site = { location: [Address], workZones: [zone], avoidZones: [] }
  assertEquals(isSite(site), true)
  const positions = [
    { longitude: -98.9, latitude: 30.2 },
    { longitude: -98.8, latitude: 30.2 },
    { longitude: -98.9, latitude: 30.3 }
  ]
  assertEquals(
    isSite({
      ...site,
      workZones: [{ ...zone, boundary: [{ positions }] }]
    }),
    true
  )
  assertEquals(
    isSite({
      ...site,
      workZones: [{ ...zone, boundary: [{ positions: positions.slice(0, 2) }] }]
    }),
    false
  )
})

Deno.test('isLocation rejects non-objects', () => {
  assertEquals(isLocation(null), false)
  assertEquals(isLocation(undefined), false)
  assertEquals(isLocation(42), false)
  assertEquals(isLocation('Lubbock'), false)
})

Deno.test('isContact accepts a full contact', () => {
  assertEquals(
    isContact({
      displayName: 'Marta Reyes',
      phoneNumber: '806-555-0142',
      preferredChannel: 'phone',
      email: 'marta@bluemesaranch.com'
    }),
    true
  )
})

Deno.test('isContact accepts an email-less contact', () => {
  assertEquals(
    isContact({ displayName: 'Dale Whitfield', phoneNumber: '325-555-0187', preferredChannel: 'text' }),
    true
  )
})

Deno.test('isContact rejects missing required fields', () => {
  assertEquals(isContact({ phoneNumber: '806-555-0142', preferredChannel: 'phone' }), false)
  assertEquals(isContact({ displayName: 'Marta Reyes', preferredChannel: 'phone' }), false)
  assertEquals(isContact({ displayName: 'Marta Reyes', phoneNumber: '806-555-0142' }), false)
})

Deno.test('isContact rejects an unknown preferred channel', () => {
  assertEquals(
    isContact({ displayName: 'Marta Reyes', phoneNumber: '806-555-0142', preferredChannel: 'fax' }),
    false
  )
})

Deno.test('isContact rejects non-objects', () => {
  assertEquals(isContact(null), false)
  assertEquals(isContact(undefined), false)
  assertEquals(isContact('Marta Reyes'), false)
})
