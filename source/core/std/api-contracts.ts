/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ API contracts for read, CRUD, junction & business rule operations            ║
║ Shared transport-agnostic contracts and pagination helpers                   ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Defines the canonical client contracts used across the API composition layer:
read models, CRUD operations, junction membership, business-rule operations,
uniform delete and list result shapes, and keyset cursor validation. Groups run
from the client contracts down to the parts they are built from.

CLIENT CONTRACTS
───────────────────────────────────────────────────────────────────────────────
ApiCrudContract<T>          CRUD over adapter-translated stores.
└ Extends                   CrudBase, AdaptedUpdate, and CrudList contracts.
ApiReadContract<T>          Read identified rows from a backing store.
└ Extends                   CrudGetContract and CrudListContract.
ApiJunctionContract         Unordered reads and replacement from either end.
├ Extends                   JunctionReads.
└ replace(end, partners)    Validate all additions before deleting any links.
ApiOrderedJunctionContract  Either-end reads and ordered-end writes.
├ Extends                   JunctionReads.
├ replace(end, partners)    Replace membership in order; links keep attributes.
├ replaceLinks(links)       Replace whole links for the ordered-end ids given.
└ list(end)                 Load a confirmed mutator bound to the ordered end.
ApiBusRuleContract<P, R>    Generic business-rule execution contract.
└ run(params)               Execute business rule and return typed result.

WRITE CONTRACTS
───────────────────────────────────────────────────────────────────────────────
CrudBaseContract<T>         CRUD primitives shared across backing stores.
├ Extends                   CrudGetContract.
├ create(input)             Create one resource.
└ delete(id)                Delete one resource and return DeleteResult.
AdaptedUpdateContract<T>    Scoped update through a client-side adapter.
└ update(scoped, source)    Update declared fields through an adapter.
DirectUpdateContract<T>     Scoped update with no adapter translation (HTTP).
└ update(source)            Update declared fields directly.
DeleteResult                Uniform soft-delete response payload.
├ id                        Deleted resource id.
└ deletedAt                 Soft-delete timestamp.

JUNCTION CONTRACTS
───────────────────────────────────────────────────────────────────────────────
JunctionEnd / JunctionEnds  One declared end with one id or several ids.
JunctionReads               Read association rows from either end.
├ links(end)                Read complete rows for one id.
├ linksOf(ends)             Read complete rows grouped by requested id.
└ count(end)                Count links without reading rows.
JunctionListContract        One ordered end's confirmed association rows.
├ links()                   Read an isolated snapshot.
├ add(link)                 Append a link at the next position.
├ update(link)              Replace attributes; omissions clear, position stays.
├ remove(partner)           Remove one link without renumbering.
├ moveBack(partner)         Move one place earlier in the sequence.
└ moveForward(partner)      Move one place later in the sequence.
OrderedJunctionWrite        Link input whose sequence is assigned by the client.

LISTING CONSUMERS
───────────────────────────────────────────────────────────────────────────────
listAll(client, query)      Iterate records with paging internal.
listPageLimit(number)       Clamp the numeric page size.

LISTING STORE SUPPORT
───────────────────────────────────────────────────────────────────────────────
listQuery(options)          Resolve a CRUD query or its default ordering.
readListQuery(options)      Resolve a read-model query or its default ordering.
resolveQueryFields(...)     Resolve query fields or throw ApiError 400.
ListQuery<T>                Resolved query data without a brand.
listPage(rows, ...)         Assemble a page and its cursor.
listFingerprint(query)      Stable criteria/search fingerprint.
readListCursor(...)         Validate a store-local keyset cursor.
writeListCursor(...)        Encode a keyset cursor.
ListCursor                  Decoded store-local cursor.

READ CONTRACTS
───────────────────────────────────────────────────────────────────────────────
CrudGetContract<T>          Read by id.
└ get(id)                   Read one resource.
CrudListContract<T>         Paginated listing.
└ list(options?)            List resources with pagination.
ListOptions<T>              Query and pagination request options.
├ query                     Built query, or unfiltered default ordering.
├ limit                     Requested page size.
└ cursor                    Requested pagination cursor.
ListResult<T>               Pagination response payload.
├ data                      Page data set.
├ cursor                    Cursor for next read position.
└ hasMore                   True when more rows remain.
DEFAULT_LIMIT               Default list page size.
MAX_LIMIT                   Maximum list page size.

ERRORS
───────────────────────────────────────────────────────────────────────────────
apiError(error)             Runtime type guard and logger for ApiError.
checkApiError(error, ...)   Throw ApiError when a provider error exists.
throwApiError(error, ...)   Always throw ApiError from a provider error.
checkValidatorError(result) Throw ApiError 422 on a rejected payload.
ApiError                    Standard API failure error shape.
├ message                   Error message.
├ status                    HTTP-like status code.
└ details                   Optional provider detail/code.
ApiErrorDetail              Normalized error detail shape for mapping.
├ message                   Optional provider message.
├ status                    Optional provider status.
├ details                   Optional provider detail.
└ code                      Optional provider code.

SEMANTICS
───────────────────────────────────────────────────────────────────────────────
Paging    listAll pages at MAX_LIMIT until the cursor is null; a caller may
          stop early. listPageLimit clamps to 1–MAX_LIMIT, default
          DEFAULT_LIMIT. Without a query, read models order by id and CRUD lists
          order by createdAt then id, ascending. resolveQueryFields rejects
          unknown fields before a store evaluates the query.
Ordering  Consistent within each store; cross-store parity is not promised.
          Local text ordering and cursor comparison share Intl.Collator
          ('en-US'), ties included. Chronological local timestamp comparison
          awaits one timestamp form; this contract does not canonicalize When.
Cursors   base64url JSON holding the exact sort value, id, order and
          direction, issuing store and resource, and a criteria/search
          fingerprint. No cursor starts a list; a final page returns cursor
          null and hasMore false. Clients fetch one extra row. A malformed,
          foreign, or mismatched cursor throws ApiError 400. Keyset paging is
          not a snapshot across concurrent edits. Supabase timestamp
          predicates compare instants at full returned precision.
Stores    Supabase uses targeted SDK filters and JSONB containment; generated
          alternatives use separate OR parameters, ANDed by PostgREST, whose
          operands escape only backslashes and quotes. Search uses escaped
          ilike; local evaluation uses toLocaleLowerCase('en-US'). HTTP
          clients forward query data unchanged.
*/

import type { Dictionary } from './adt.ts'
import { isDictionary } from './adt.ts'
import type { When } from './datetime.ts'
import { isId } from './identifier.ts'
import type { Id } from './identifier.ts'
import type { FromInstantiable, Instance, Instantiable } from './instance.ts'
import type { Adapter, AnyFieldAdapter, FieldAdapter, ScopedUpdateAdapter } from './make-adapter.ts'
import type { Query, QueryDirection } from './make-query.ts'
import type { CreateFromInstantiable, ScopedUpdate } from './protocols.ts'
import type { ExpectResult } from './validators.ts'

// ────────────────────────────────────────────────────────────────────────────
// CLIENT CONTRACTS
// ────────────────────────────────────────────────────────────────────────────

/** CRUD API contract for adapter-translated backing stores (Supabase, IndexedDB). */
export interface ApiCrudContract<T extends Instantiable>
  extends CrudBaseContract<T>, AdaptedUpdateContract<T>, CrudListContract<T>
{}

/** Read and list identified rows through a store-independent contract. */
export interface ApiReadContract<T extends Instance> extends CrudGetContract<T>, CrudListContract<T> {}

/** Replace unordered membership as a set from either end. An empty set clears membership. */
export interface ApiJunctionContract<J, E extends keyof J> extends JunctionReads<J, E> {
  replace(end: JunctionEnd<E>, partners: readonly Id[]): Promise<void>
}

/**
 * Ordered-end writes use array order and reject duplicate partners.
 * Replacement across requests is non-atomic and converges on replay without competing writers.
 */
export interface ApiOrderedJunctionContract<J, E extends keyof J, O extends E, S extends keyof J>
  extends JunctionReads<J, E>
{
  /** Preserve attributes for retained links. An empty array clears this end. */
  replace(end: JunctionEnd<O>, partners: readonly Id[]): Promise<void>
  /** Replace whole links for each named ordered-end id. Empty input changes nothing. */
  replaceLinks(links: readonly OrderedJunctionWrite<J, S>[]): Promise<void>
  /** Load one ordered end. Gaps are valid and tied positions reject opening. */
  list(end: JunctionEnd<O>): Promise<JunctionListContract<J, S>>
}

/** Business rule API contract. Type parameters default to Dictionary for backward compatibility. */
export interface ApiBusRuleContract<
  TParams extends Dictionary = Dictionary,
  TResult = Dictionary
> {
  run(params: TParams): Promise<TResult>
}

// ────────────────────────────────────────────────────────────────────────────
// WRITE CONTRACTS
// ────────────────────────────────────────────────────────────────────────────

/** Create, get, and delete primitives shared by every CRUD realization. */
export interface CrudBaseContract<T extends Instantiable> extends CrudGetContract<T> {
  create(input: CreateFromInstantiable<T>): Promise<T>
  delete(id: Id): Promise<DeleteResult>
}

/** Scoped adapter-based update (Supabase, IndexedDB). */
export interface AdaptedUpdateContract<T extends Instantiable> {
  update<K extends keyof FromInstantiable<T>>(
    scoped: ScopedUpdateAdapter<T, K>,
    source: ScopedUpdate<T, K>
  ): Promise<T>
}

/** Scoped update with no adapter translation (abstraction-oriented HTTP endpoints). */
export interface DirectUpdateContract<T extends Instantiable> {
  update<K extends keyof FromInstantiable<T>>(source: ScopedUpdate<T, K>): Promise<T>
}

/** Deletion result with timestamp. */
export type DeleteResult = {
  id: Id
  deletedAt: When
}

// ────────────────────────────────────────────────────────────────────────────
// JUNCTION CONTRACTS
// ────────────────────────────────────────────────────────────────────────────

/** One id at exactly one declared end of a junction. */
export type JunctionEnd<E extends PropertyKey> = {
  [K in E]: { [P in K]: Id } & { [P in Exclude<E, K>]?: never }
}[E]

/** Several ids at exactly one declared end of a junction. */
export type JunctionEnds<E extends PropertyKey> = {
  [K in E]: { [P in K]: readonly Id[] } & { [P in Exclude<E, K>]?: never }
}[E]

/** Complete association rows from either end. Ordered-end reads follow sequence. */
export interface JunctionReads<J, E extends keyof J> {
  links(end: JunctionEnd<E>): Promise<readonly J[]>
  /** Includes an empty array for each requested id without links. */
  linksOf(ends: JunctionEnds<E>): Promise<ReadonlyMap<Id, readonly J[]>>
  count(end: JunctionEnd<E>): Promise<number>
}

/**
 * Commands serialize within this instance. Failed or unconfirmed writes invalidate the instance.
 * Reopen to reconcile persisted state. Boundary moves perform no write.
 */
export interface JunctionListContract<J, S extends keyof J> {
  links(): readonly J[]
  add(link: OrderedJunctionWrite<J, S>): Promise<void>
  /** Match the bound end and an existing partner. Clear omitted attributes and preserve sequence. */
  update(link: OrderedJunctionWrite<J, S>): Promise<void>
  remove(partner: Id): Promise<void>
  moveBack(partner: Id): Promise<void>
  moveForward(partner: Id): Promise<void>
}

/** A whole-link write supplies the pair and attributes. The client assigns sequence. */
export type OrderedJunctionWrite<J, S extends keyof J> = Omit<J, S> & { [K in S]?: never }

// ────────────────────────────────────────────────────────────────────────────
// LISTING CONSUMERS
// ────────────────────────────────────────────────────────────────────────────

/**
 * Every record a list yields, in order; paging is internal.
 * @param client List capability to read.
 * @param query Optional built query; omission uses the client's default order.
 * @returns Records across MAX_LIMIT pages; callers may stop iteration early.
 */
export async function* listAll<T>(
  client: CrudListContract<T>,
  query?: Query<T>
): AsyncGenerator<T> {
  let cursor: string | undefined
  do {
    const page = await client.list({ query, limit: MAX_LIMIT, cursor })
    yield* page.data
    cursor = page.cursor ?? undefined
  } while (cursor !== undefined)
}

/**
 * Clamp a numeric page limit to 1–MAX_LIMIT, defaulting when omitted.
 * @param limit Requested number of records.
 * @returns Integer page size within the contract's limits.
 */
export const listPageLimit = (limit: number = DEFAULT_LIMIT): number =>
  Number.isNaN(limit) ? DEFAULT_LIMIT : Math.max(1, Math.min(Math.floor(limit), MAX_LIMIT))

// ────────────────────────────────────────────────────────────────────────────
// LISTING STORE SUPPORT
// ────────────────────────────────────────────────────────────────────────────

/** Resolve a supplied query or the unfiltered createdAt/id ascending order. */
export const listQuery = <T extends Instantiable>(options?: ListOptions<T>): ListQuery<T> =>
  options?.query ?? { where: {}, order: { field: 'createdAt', direction: 'asc' } }

/** Resolve a supplied read-model query or the unfiltered id ascending order. */
export const readListQuery = <T extends Instance>(options?: ListOptions<T>): ListQuery<T> =>
  options?.query ?? { where: {}, order: { field: 'id', direction: 'asc' } }

/**
 * Resolve every named query field and the id tie-breaker against explicit adapter metadata.
 * @param adapter Domain adapter carrying field keys and columns.
 * @param query Resolved query, including the unfiltered default when applicable.
 * @returns Named field metadata; throws ApiError 400 on an unknown field.
 */
export const resolveQueryFields = <T>(
  adapter: Adapter<T>,
  query: Pick<Query<T>, 'where' | 'search' | 'order'>
): Dictionary<AnyFieldAdapter<T>> => {
  const resolved: Dictionary<AnyFieldAdapter<T>> = {}
  const metadata: { [K in keyof T]-?: FieldAdapter<T, K> } = adapter
  const keys = ['id', query.order.field, ...Object.keys(query.where), ...(query.search?.fields ?? [])]
  for (const key of keys) {
    const field = metadata[key as keyof T]
    if (!field || field.key !== key || typeof field.column !== 'string') {
      throw new ApiError(`Unknown query field: ${String(key)}`, 400)
    }
    resolved[key as string] = field
  }
  return resolved
}

/** Resolved list query data, including the default queryless ordering. */
export type ListQuery<T> = Pick<Query<T>, 'where' | 'search' | 'order'>

/**
 * Assemble a page from a store's limit + 1 rows and retain its exact sort value.
 * @param rows Ordered rows already restricted to at most one extra record.
 * @param limit Requested page size.
 * @param issuer Issuing store and resource identity.
 * @param query Resolved query for the page's cursor fingerprint.
 * @param sortValue Read the store-native primary sort value from a row.
 * @param identity Read a row's id, the tie-breaker.
 * @returns The visible rows and an opaque next-page cursor, or null at the end.
 */
export const listPage = <T, Row>(
  rows: readonly Row[],
  limit: number,
  issuer: string,
  query: ListQuery<T>,
  sortValue: (row: Row) => string | number,
  identity: (row: Row) => Id
): ListResult<Row> => {
  const hasMore = rows.length > limit
  const data = rows.slice(0, limit)
  const last = data[data.length - 1]
  return {
    data,
    cursor: hasMore ? writeListCursor(issuer, query, sortValue(last), identity(last)) : null,
    hasMore
  }
}

/** Stable fingerprint independent of object-key insertion order. */
export const listFingerprint = <T>(query: ListQuery<T>): string =>
  JSON.stringify(stableValue({ where: query.where, search: query.search }))

/**
 * Validate a cursor at the untrusted token boundary; absence starts the list.
 * @param token Opaque base64url cursor, or undefined for the first page.
 * @param issuer Store family and resource identity, including the local database when relevant.
 * @param query Resolved criteria, search, and order expected by the current call.
 * @returns Decoded matching cursor; throws ApiError 400 for malformed or mismatched tokens.
 */
export const readListCursor = <T>(
  token: string | undefined,
  issuer: string,
  query: ListQuery<T>
): ListCursor | undefined => {
  if (token === undefined) return undefined
  let input: Dictionary
  try {
    if (!/^[A-Za-z0-9_-]+$/.test(token)) throw new Error('Invalid base64url')
    const bytes = Uint8Array.from(
      atob(token.replaceAll('-', '+').replaceAll('_', '/')),
      char => char.charCodeAt(0)
    )
    input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    if (!isDictionary(input)) {
      throw new Error('Invalid cursor shape')
    }
  } catch {
    throw new ApiError('Malformed list cursor', 400)
  }
  if (
    typeof input.issuer !== 'string' || typeof input.field !== 'string'
    || typeof input.fingerprint !== 'string' || !isId(input.id)
    || !(typeof input.value === 'string'
      || (typeof input.value === 'number' && Number.isFinite(input.value)))
  ) {
    throw new ApiError('Malformed list cursor', 400)
  }
  if (
    input.issuer !== issuer || input.field !== query.order.field
    || input.direction !== query.order.direction || input.fingerprint !== listFingerprint(query)
  ) {
    throw new ApiError('List cursor does not match this store, resource, or query', 400)
  }
  return input as ListCursor
}

/**
 * Encode a store/resource-bound cursor without reformatting the returned sort value.
 * @param issuer Store family and resource identity.
 * @param query Resolved query used to select the page.
 * @param value Exact primary sort value from the last returned row.
 * @param id Last returned row's identity, the secondary sort key.
 * @returns Opaque base64url token for the next page.
 */
export const writeListCursor = <T>(
  issuer: string,
  query: ListQuery<T>,
  value: string | number,
  id: Id
): string => {
  const cursor = {
    issuer,
    field: query.order.field,
    direction: query.order.direction,
    fingerprint: listFingerprint(query),
    value,
    id
  }
  const bytes = new TextEncoder().encode(JSON.stringify(cursor))
  return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''))
    .replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

/** Decoded cursor preserving the issuing store's exact sort value. */
export type ListCursor = {
  issuer: string
  field: string
  direction: QueryDirection
  fingerprint: string
  value: string | number
  id: Id
}

// ────────────────────────────────────────────────────────────────────────────
// READ CONTRACTS
// ────────────────────────────────────────────────────────────────────────────

/** Read one resource by id. */
export interface CrudGetContract<T> {
  get(id: Id): Promise<T>
}

/** Paginated listing. */
export interface CrudListContract<T> {
  list(options?: ListOptions<T>): Promise<ListResult<T>>
}

/** Pagination options for list operations. */
export type ListOptions<T> = { query?: Query<T>; limit?: number; cursor?: string }

/** Paginated list result. */
export type ListResult<T> = { data: T[]; cursor: string | null; hasMore: boolean }

/** Default pagination limit when not specified. */
export const DEFAULT_LIMIT = 25

/** Maximum allowed pagination limit. */
export const MAX_LIMIT = 100

// ────────────────────────────────────────────────────────────────────────────
// ERRORS
// ────────────────────────────────────────────────────────────────────────────

/** ApiError handler */
export function apiError(error: unknown): boolean {
  if (error instanceof ApiError) {
    console.error(`${error.status}: ${error.message}`)
    if (error.details) console.error(error.details)
    return true
  }
  return false
}

/**
 * Throw ApiError when provider error is present.
 * Uses fallback message when provider message is empty.
 * Details default to provider details, then provider code.
 */
export function checkApiError<T extends ApiErrorDetail>(
  error: T | null | undefined,
  fallback: string,
  status: number | ((error: T) => number),
  details?: (error: T) => string | undefined
): void {
  if (!error) return
  throwApiError(error, fallback, status, details)
}

/**
 * Always throw ApiError using provider-error details.
 * Uses fallback message when provider message is empty.
 * Details default to provider details, then provider code.
 */
export function throwApiError<T extends ApiErrorDetail>(
  error: T,
  fallback: string,
  status: number | ((error: T) => number),
  details?: (error: T) => string | undefined
): never {
  const mappedStatus = typeof status === 'function' ? status(error) : status
  const mappedDetails = details ? details(error) : error.details ?? error.code
  throw new ApiError(error.message || fallback, mappedStatus, mappedDetails)
}

/**
 * Throw ApiError 422 when a validator rejects a payload.
 * The result string is already the message — validation failures are
 * expected, user-correctable feedback, not a fault worth a console trace.
 */
export function checkValidatorError(result: ExpectResult): void {
  if (result !== null) throw new ApiError(result, 422)
}

/** Error thrown when an API call fails. */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: string
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

/** Normalized provider-error shape for ApiError mapping. */
export type ApiErrorDetail = {
  message?: string
  status?: number
  details?: string
  code?: string
}

// ────────────────────────────────────────────────────────────────────────────
// IMPLEMENTATION
// ────────────────────────────────────────────────────────────────────────────

/** Copy a value with object keys sorted and absent members dropped, for fingerprints. */
const stableValue = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(stableValue)
  if (value === null || typeof value !== 'object') return value
  const source = value as Dictionary
  const result: Dictionary = {}
  for (const key of Object.keys(source).sort()) {
    if (source[key] !== undefined) result[key] = stableValue(source[key])
  }
  return result
}
