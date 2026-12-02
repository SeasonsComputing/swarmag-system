/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Validation primitives                                                        ║
║ Reusable validators, validator helpers, and normalizers.                     ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Provides the standard validation vocabulary for boundary checks. Required
helpers reject absent values; optional helpers admit undefined and null.

PREDICATES
───────────────────────────────────────────────────────────────────────────────
isNullish(value)                Check whether value is undefined or null.
isNonEmptyString(value)         Check whether value is a non-empty string.
isPositiveNumber(value)         Check whether value is a positive number.
isBoolean(value)                Check whether value is a boolean.
isConstEnum(value, values)      Check whether value is in a const-enum tuple.
isEmail(value)                  Check whether value is an email string.
UrlScheme                       Supported URL schemes.
isUrl(value, schemes)           Check an absolute URL against allowed schemes.

EXPECTATIONS
───────────────────────────────────────────────────────────────────────────────
expectId(value, field, ...)     Validate a required or optional Id.
expectWhen(value, field, ...)   Validate a required or optional When.
expectNonEmptyString(...)       Validate a required or optional string.
expectPositiveNumber(...)       Validate a required or optional positive number.
expectBoolean(...)              Validate a required or optional boolean.
expectConstEnum(...)            Validate a required or optional const-enum value.
expectEmail(...)                Validate a required or optional email.
expectUrl(...)                  Validate a required or optional URL.
expectCompositionOne(...)       Validate a required or optional CompositionOne.
expectCompositionOptional(...)  Validate a required or optional CompositionOptional.
expectCompositionMany(...)      Validate a required or optional CompositionMany.
expectCompositionPositive(...)  Validate a required or optional CompositionPositive.

NORMALIZERS
───────────────────────────────────────────────────────────────────────────────
toId(value)                     Check a UUID v7 string and lowercase it.
toWhen(value)                   Serialize a valid Date or retain a checked string.
toTrimmed(value)                Trim leading and trailing whitespace.
toEmail(value)                  Trim and lowercase an email address.

RESULT
───────────────────────────────────────────────────────────────────────────────
ValidatorError                  Error thrown for failed validation.
ExpectResult                    Standard validator return value.
ExpectGuard<T>                  Type guard used by composition helpers.
Validator<T>                    Domain mutation boundary validation shape.
JunctionValidator<J>            Create-only junction boundary validation shape.
OrderedJunctionValidator<J>     Create and update validation for ordered junction rows.
├ JunctionValidator<J>          Extends create validation.
└ validateUpdate                Validate a row's sequence update.
notValid(message)               Throw ValidatorError with message.
expectValid(...results)         Return first validation error or null.
*/

import type { When } from './datetime.ts'
import { isWhen } from './datetime.ts'
import type { Id } from './identifier.ts'
import { isId } from './identifier.ts'
import type { Instantiable } from './instance.ts'
import type { CreateFromInstantiable, UpdateFromInstantiable } from './protocols.ts'
import {
  isCompositionMany,
  isCompositionOne,
  isCompositionOptional,
  isCompositionPositive
} from './relations.ts'

// WHATWG HTML standard email regex — the exact rule browsers apply to
// input[type=email]
const WHATWG_EMAIL =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/

// ────────────────────────────────────────────────────────────────────────────
// VALIDATOR CONSUMERS
// ────────────────────────────────────────────────────────────────────────────

/** Error thrown for failed validation. */
export class ValidatorError extends Error {
  constructor(message: string, public readonly details?: string) {
    super(message)
    this.name = 'ValidatorError'
  }
}

/** Throw ValidatorError with message. */
export const notValid = (message: string): never => {
  throw new ValidatorError(message)
}

// ────────────────────────────────────────────────────────────────────────────
// VALIDATOR OF TYPE (is*)
// ────────────────────────────────────────────────────────────────────────────

/** Check whether value is undefined or null. */
export const isNullish = (value: unknown): value is undefined | null =>
  value === undefined || value === null

/** Check whether value is a non-empty string. */
export const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0

/** Check whether value is a positive number. */
export const isPositiveNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0

/** Check whether value is a boolean. */
export const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean'

/** Check whether value is a member of a const-enum tuple. */
export const isConstEnum = <T extends readonly string[]>(
  value: unknown,
  values: T
): value is T[number] => typeof value === 'string' && values.includes(value as T[number])

/** Check whether value is an email per the WHATWG `input[type=email]` rule. */
export const isEmail = (value: unknown): value is string =>
  typeof value === 'string' && WHATWG_EMAIL.test(value)

/** Supported schemes for URL boundary validation. */
export type UrlScheme = 'http' | 'https' | 'mailto' | 'tel' | 'ftp' | 'data' | 'blob'

/** Check an absolute URL against explicitly allowed schemes. */
export const isUrl = (value: unknown, schemes: readonly UrlScheme[]): value is string => {
  if (typeof value !== 'string') return false
  try {
    const url = new URL(value)
    return schemes.some(scheme => url.protocol === `${scheme}:`)
  } catch {
    return false
  }
}

// ────────────────────────────────────────────────────────────────────────────
// VALIDATOR GUARDS (expect*)
// ────────────────────────────────────────────────────────────────────────────

/** Standard validator return value: error message or null. */
export type ExpectResult = string | null

/** Type guard used by expectComposition helpers. */
export type ExpectGuard<T> = (entry: unknown) => entry is T

/** Return the first non-null validation result, or null when all are valid. */
export const expectValid = (...results: ExpectResult[]): ExpectResult =>
  results.find(result => result !== null) ?? null

/** Validate a required or optional Id value. */
export const expectId = (
  value: unknown,
  field: string,
  optional = false
): ExpectResult => {
  if ((isNullish(value) && optional) || isId(value)) return null
  return `${field} must be a valid Id`
}

/** Validate a required or optional When value. */
export const expectWhen = (
  value: unknown,
  field: string,
  optional = false
): ExpectResult => {
  if ((isNullish(value) && optional) || isWhen(value)) return null
  return `${field} must be a valid When`
}

/** Validate a required or optional non-empty string value. */
export const expectNonEmptyString = (
  value: unknown,
  field: string,
  optional = false
): ExpectResult => {
  if ((isNullish(value) && optional) || isNonEmptyString(value)) return null
  return `${field} must be a non-empty string`
}

/** Validate a required or optional positive number value. */
export const expectPositiveNumber = (
  value: unknown,
  field: string,
  optional = false
): ExpectResult => {
  if ((isNullish(value) && optional) || isPositiveNumber(value)) return null
  return `${field} must be a positive number`
}

/** Validate a required or optional boolean value. */
export const expectBoolean = (
  value: unknown,
  field: string,
  optional = false
): ExpectResult => {
  if ((isNullish(value) && optional) || isBoolean(value)) return null
  return `${field} must be a boolean`
}

/** Validate a required or optional const-enum value. */
export const expectConstEnum = <T extends readonly string[]>(
  value: unknown,
  field: string,
  values: T,
  optional = false
): ExpectResult => {
  if ((isNullish(value) && optional) || isConstEnum(value, values)) return null
  return `${field} must be a valid value`
}

/** Validate a required or optional email value. */
export const expectEmail = (
  value: unknown,
  field: string,
  optional = false
): ExpectResult => {
  if ((isNullish(value) && optional) || isEmail(value)) return null
  return `${field} must be a valid email address`
}

/** Validate a required or optional absolute URL with an allowed scheme. */
export const expectUrl = (
  value: unknown,
  field: string,
  schemes: readonly UrlScheme[],
  optional = false
): ExpectResult => {
  if ((isNullish(value) && optional) || isUrl(value, schemes)) return null
  return `${field} must be a valid URL with an allowed scheme`
}

/** Validate a required or optional CompositionOne value. */
export const expectCompositionOne = <T>(
  value: unknown,
  field: string,
  guard: ExpectGuard<T>,
  optional = false
): ExpectResult => {
  if ((isNullish(value) && optional) || isCompositionOne(value, guard)) return null
  return `${field} must be a single-element composition`
}

/** Validate a required or optional CompositionOptional value. */
export const expectCompositionOptional = <T>(
  value: unknown,
  field: string,
  guard: ExpectGuard<T>,
  optional = false
): ExpectResult => {
  if ((isNullish(value) && optional) || isCompositionOptional(value, guard)) return null
  return `${field} must be an optional composition`
}

/** Validate a required or optional CompositionMany value. */
export const expectCompositionMany = <T>(
  value: unknown,
  field: string,
  guard: ExpectGuard<T>,
  optional = false
): ExpectResult => {
  if ((isNullish(value) && optional) || isCompositionMany(value, guard)) return null
  return `${field} must be an array composition`
}

/** Validate a required or optional CompositionPositive value. */
export const expectCompositionPositive = <T>(
  value: unknown,
  field: string,
  guard: ExpectGuard<T>,
  optional = false
): ExpectResult => {
  if ((isNullish(value) && optional) || isCompositionPositive(value, guard)) return null
  return `${field} must be a non-empty array composition`
}

// ────────────────────────────────────────────────────────────────────────────
// VALIDATOR SHAPES
// ────────────────────────────────────────────────────────────────────────────

/**
 * Domain validation for an abstraction's mutation boundary. Nothing implements
 * this — it references functions that already exist, so it is a data shape,
 * not a contract.
 */
export type Validator<T extends Instantiable> = {
  validateCreate: (input: CreateFromInstantiable<T>) => ExpectResult
  validateUpdate: (input: UpdateFromInstantiable<T>) => ExpectResult
}

/** Create validation for junction membership. */
export type JunctionValidator<J> = {
  validateCreate: (input: J) => ExpectResult
}

/** Domain validation for ordered junction rows and their sequence updates. */
export type OrderedJunctionValidator<J> = JunctionValidator<J> & {
  validateUpdate: (input: J) => ExpectResult
}

// ────────────────────────────────────────────────────────────────────────────
// NORMALIZERS (to*)
// ────────────────────────────────────────────────────────────────────────────

/**
 * Check a UUID v7 string and return its lowercase spelling.
 * @param value A fixed identifier generated by id().
 * @returns The checked identifier in the form used by storage.
 */
export const toId = (value: string): Id => {
  if (!isId(value)) notValid('Invalid Id: expected a UUID v7 string')
  return value.toLowerCase()
}

/**
 * Serialize a valid Date or retain a checked timestamp string without parsing.
 * @param value A valid Date or a string accepted by isWhen.
 * @returns An ISO UTC timestamp; checked strings retain their exact spelling.
 */
export const toWhen = (value: Date | string): When => {
  const MESSAGE = 'Invalid When: expected a valid Date or ISO UTC timestamp string'
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) notValid(MESSAGE)
    return value.toISOString()
  }
  if (!isWhen(value)) notValid(MESSAGE)
  return value
}

/** Normalize a string by trimming leading and trailing whitespace. */
export const toTrimmed = (value: string): string => value.trim()

/** Normalize an email address: trim and lowercase. */
export const toEmail = (value: string): string => value.trim().toLowerCase()
