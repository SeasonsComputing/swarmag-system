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
isPosition(v)                      Guard for Position object values.
isPolygon(v)                       Guard for Polygon object values.
isZone(v)                          Guard for Zone object values.
isSite(v)                          Guard for Site object values.
isAttachment(v)                    Guard for Attachment object values.
isNote(v)                          Guard for Note object values.
validateFacetCatalogCreate(input)  Validate FacetCatalogCreate payloads.
validateFacetCatalogUpdate(input)  Validate FacetCatalogUpdate payloads.
*/

import {
  expectCompositionMany,
  expectCompositionOne,
  expectCompositionOptional,
  expectCompositionPositive,
  expectConstEnum,
  expectId,
  expectNonEmptyString,
  expectPositiveNumber,
  expectValid,
  expectWhen,
  isDictionary,
  isNonEmptyString,
  isNullish
} from '@core/std'
import type { ExpectResult } from '@core/std'
import type {
  Attachment,
  Location,
  Note,
  Polygon,
  Position,
  Site,
  Zone
} from '@domain/abstractions/common.ts'
import { ATTACHMENT_KINDS } from '@domain/abstractions/common.ts'
import type { FacetCatalogCreate, FacetCatalogUpdate } from '@domain/protocols/common-protocol.ts'

/** Guard for Location values. */
export const isLocation = (v: unknown): v is Location => {
  if (!isDictionary(v)) return false
  return expectValid(
    expectNonEmptyString(v.line1, 'line1'),
    expectNonEmptyString(v.line2, 'line2', true),
    expectNonEmptyString(v.city, 'city'),
    expectNonEmptyString(v.state, 'state'),
    expectNonEmptyString(v.postalCode, 'postalCode'),
    expectNonEmptyString(v.country, 'country'),
    expectNonEmptyString(v.description, 'description', true)
  ) === null
}

/** Guard for Position values. */
export const isPosition = (v: unknown): v is Position => {
  if (!isDictionary(v)) return false
  return typeof v.longitude === 'number' && v.longitude >= -180 && v.longitude <= 180
    && typeof v.latitude === 'number' && v.latitude >= -90 && v.latitude <= 90
}

/** Guard for Polygon values. */
export const isPolygon = (v: unknown): v is Polygon => {
  if (!isDictionary(v)) return false
  return Array.isArray(v.positions) && v.positions.length >= 3
    && expectCompositionPositive(v.positions, 'positions', isPosition) === null
}

/** Guard for Zone values. */
export const isZone = (v: unknown): v is Zone => {
  if (!isDictionary(v)) return false
  return expectValid(
    expectNonEmptyString(v.label, 'label'),
    expectCompositionOptional(v.boundary, 'boundary', isPolygon),
    expectPositiveNumber(v.acreage, 'acreage', true),
    expectCompositionMany(v.notes, 'notes', isNote)
  ) === null
}

/** Guard for Site values. */
export const isSite = (v: unknown): v is Site => {
  if (!isDictionary(v)) return false
  return expectValid(
    expectCompositionOne(v.location, 'location', isLocation),
    expectCompositionMany(v.workZones, 'workZones', isZone),
    expectCompositionMany(v.avoidZones, 'avoidZones', isZone)
  ) === null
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
