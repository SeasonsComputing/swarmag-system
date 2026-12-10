/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Material protocol validators                                                 ║
║ Boundary validation for material protocol payloads.                          ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Validates create and update protocol payloads for material abstractions.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
validateMaterialCreate(input)  Validate MaterialCreate payloads.
validateMaterialUpdate(input)  Validate MaterialUpdate payloads.
isMaterialRegistration(value)  Guard for MaterialRegistration object values.
isMaterialLabel(v)             Guard for MaterialLabel object values.
*/

import {
  expectBoolean,
  expectCompositionMany,
  expectCompositionOptional,
  expectConstEnum,
  expectId,
  expectNonEmptyString,
  expectPositiveNumber,
  expectValid,
  isDictionary,
  isNonEmptyString
} from '@core/std'
import type { ExpectResult } from '@core/std'
import { MATERIAL_FORMS, MATERIAL_SIGNAL_WORDS } from '@domain/abstractions/material.ts'
import type { MaterialLabel, MaterialRegistration } from '@domain/abstractions/material.ts'
import type { MaterialCreate, MaterialUpdate } from '@domain/protocols/material-protocol.ts'
import { isNote } from '@domain/validators/common-validator.ts'

/** Validate MaterialCreate payloads. */
export const validateMaterialCreate = (input: MaterialCreate): ExpectResult =>
  expectValid(
    expectCompositionOptional(input.registration, 'registration', isMaterialRegistration),
    expectCompositionMany(input.labels, 'labels', isMaterialLabel),
    expectCompositionMany(input.notes, 'notes', isNote),
    expectNonEmptyString(input.name, 'name'),
    expectConstEnum(input.form, 'form', MATERIAL_FORMS),
    expectNonEmptyString(input.storageLocation, 'storageLocation', true),
    expectNonEmptyString(input.sdsUrl, 'sdsUrl', true),
    expectCompositionMany(input.facets, 'facets', isNonEmptyString)
  )

/** Validate MaterialUpdate payloads. */
export const validateMaterialUpdate = (input: MaterialUpdate): ExpectResult =>
  expectValid(
    expectId(input.id, 'id'),
    expectCompositionOptional(input.registration, 'registration', isMaterialRegistration, true),
    expectCompositionMany(input.labels, 'labels', isMaterialLabel, true),
    expectCompositionMany(input.notes, 'notes', isNote, true),
    expectNonEmptyString(input.name, 'name', true),
    expectConstEnum(input.form, 'form', MATERIAL_FORMS, true),
    expectNonEmptyString(input.storageLocation, 'storageLocation', true),
    expectNonEmptyString(input.sdsUrl, 'sdsUrl', true),
    expectCompositionMany(input.facets, 'facets', isNonEmptyString, true)
  )

/** Guard for MaterialLabel values. */
export const isMaterialLabel = (v: unknown): v is MaterialLabel => {
  if (!isDictionary(v)) return false
  const label = v
  return expectValid(
    expectNonEmptyString(label.url, 'url'),
    expectNonEmptyString(label.description, 'description', true)
  ) === null
}

/** Guard for product registration values. */
export const isMaterialRegistration = (value: unknown): value is MaterialRegistration => {
  if (!isDictionary(value)) return false
  return expectValid(
    expectNonEmptyString(value.epaNumber, 'epaNumber'),
    expectConstEnum(value.signalWord, 'signalWord', MATERIAL_SIGNAL_WORDS),
    expectBoolean(value.restrictedUse, 'restrictedUse'),
    expectPositiveNumber(value.reEntryIntervalHours, 'reEntryIntervalHours', true)
  ) === null
}
