/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Common protocol validators                                                   ║
║ Boundary validation for shared abstraction payload shapes.                   ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Validates shared value objects and FacetCatalog protocol payloads.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
isLocation(v)                      Guard for Location object values.
isAttachment(v)                    Guard for Attachment object values.
isNote(v)                          Guard for Note object values.
validateFacetCatalogCreate(input)  Validate FacetCatalogCreate payloads.
validateFacetCatalogUpdate(input)  Validate FacetCatalogUpdate payloads.
*/

import {
  expectCompositionMany,
  expectConstEnum,
  expectId,
  expectNonEmptyString,
  expectValid,
  expectWhen,
  isDictionary,
  isNonEmptyString,
  isNullish
} from '@core/std'
import type { ExpectResult } from '@core/std'
import type { Attachment, Location, Note } from '@domain/abstractions/common.ts'
import { ATTACHMENT_KINDS } from '@domain/abstractions/common.ts'
import type { FacetCatalogCreate, FacetCatalogUpdate } from '@domain/protocols/common-protocol.ts'

/** Guard for Location with paired coordinates or address substance (line1+city). */
export const isLocation = (v: unknown): v is Location => {
  if (!isDictionary(v)) return false
  const location = v
  if (
    expectValid(
      expectNonEmptyString(location.line1, 'line1', true),
      expectNonEmptyString(location.line2, 'line2', true),
      expectNonEmptyString(location.city, 'city', true),
      expectNonEmptyString(location.state, 'state', true),
      expectNonEmptyString(location.postalCode, 'postalCode', true),
      expectNonEmptyString(location.country, 'country', true),
      expectWhen(location.recordedAt, 'recordedAt', true)
    ) !== null
  ) return false
  const hasCoordinates = typeof location.latitude === 'number' && typeof location.longitude === 'number'
  const coordinatesAbsent = location.latitude == null && location.longitude == null
  const hasAddress = isNonEmptyString(location.line1) && isNonEmptyString(location.city)
  return hasCoordinates || (coordinatesAbsent && hasAddress)
}

/** Guard for Attachment values. */
export const isAttachment = (v: unknown): v is Attachment => {
  if (!isDictionary(v)) return false
  const attachment = v
  return expectValid(
    expectNonEmptyString(attachment.filename, 'filename'),
    expectNonEmptyString(attachment.documentAddress, 'documentAddress'),
    expectNonEmptyString(attachment.contentType, 'contentType'),
    expectConstEnum(attachment.kind, 'kind', ATTACHMENT_KINDS),
    expectWhen(attachment.uploadedAt, 'uploadedAt')
  ) === null
}

/** Guard for Note values. */
export const isNote = (v: unknown): v is Note => {
  if (!isDictionary(v)) return false
  const note = v
  return expectValid(
        expectCompositionMany(note.attachments, 'attachments', isAttachment),
        expectWhen(note.createdAt, 'createdAt')
      ) === null && (isNullish(note.content) || typeof note.content === 'string')
}

/** Validate FacetCatalogCreate payloads. */
export const validateFacetCatalogCreate = (input: FacetCatalogCreate): ExpectResult =>
  expectValid(expectCompositionMany(input.facets, 'facets', isNonEmptyString))

/** Validate FacetCatalogUpdate payloads. */
export const validateFacetCatalogUpdate = (input: FacetCatalogUpdate): ExpectResult =>
  expectValid(
    expectId(input.id, 'id'),
    expectCompositionMany(input.facets, 'facets', isNonEmptyString, true)
  )
