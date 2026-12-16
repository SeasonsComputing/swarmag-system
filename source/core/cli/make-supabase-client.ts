/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Make client implementation for API contracts over Supabase                   ║
║ Supabase bindings for read, CRUD, junction, and business-rule contracts.     ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Builds transport-agnostic read, CRUD, and junction API contracts over Supabase PostgREST
with domain-layer serialization hooks and uniform ApiError mapping.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
CrudSupabaseSpecification                CRUD Supabase configuration, including validator.
ReadSupabaseSpecification                Read model view and row adapter.
├ view                                   Supabase view.
└ adapter                                Row-to-domain mapping.
JunctionSupabaseSpecification<J>         Unordered junction configuration and key fields.
├ table                                  Junction table.
├ adapter                                Domain-to-column mapping.
├ validator                              Create validation.
├ ends                                   Pair of domain identifier fields.
└ sequence                               Omitted for unordered membership.
OrderedJunctionSupabaseSpecification<J>  Ordered junction configuration and sequence field.
├ JunctionSupabaseSpecification          Extends its table, adapter, and identifier settings.
├ validator                              Create and update validation.
├ ordered                                End that owns the order.
└ sequence                               Numeric ordering field.
BusRuleSupabaseSpecification             RPC or Edge Function configuration.
SupabaseBaseFilter                       Common SDK filter discriminant.
SupabaseScalarFilter                     Scalar equality and ordered comparisons.
SupabaseInFilter                         Membership filter.
SupabaseContainsFilter                   JSONB containment filter.
SupabaseOrFilter                         Generated alternatives.
SupabaseListFilter                       Ordered SDK filter operation union.
SupabaseListRequest<T>                   Constructed list request and paging context.
makeCrudSupabaseClient(spec)             Build CRUD/list client over Supabase.
makeReadSupabaseClient(spec)             Read identified rows from a Supabase view.
makeJunctionSupabaseClient(spec)         Read complete association rows from either end.
                                        Unordered membership can be replaced from either end.
                                        Ordered writes assign sequence and confirm affected links.
makeSupabaseListRequest(spec, options)   Construct the CRUD list request without dispatch.
makeBusRuleSupabaseRpcClient(spec)       Build business-rule client over Supabase RPC.
makeBusRuleSupabaseEdgeClient(spec)      Build business-rule client over Edge Functions.
*/

import { Supabase } from '@core/db/supabase.ts'
import { instantiable, when } from '@core/std'
import type {
  CreateFromInstantiable,
  Dictionary,
  FromInstantiable,
  Id,
  Instance,
  Instantiable,
  JunctionValidator,
  OrderedJunctionValidator,
  ScopedUpdate,
  StringSet,
  UpdateFromInstantiable,
  Validator,
  When
} from '@core/std'
import type {
  ApiBusRuleContract,
  ApiCrudContract,
  ApiErrorDetail,
  ApiJunctionContract,
  ApiOrderedJunctionContract,
  ApiReadContract,
  DeleteResult,
  JunctionEnd,
  JunctionEnds,
  JunctionListContract,
  JunctionReads,
  ListOptions,
  ListQuery,
  ListResult,
  OrderedJunctionWrite,
  QueryOperator,
  QueryScalar
} from '@core/stdx'
import {
  ApiError,
  checkApiError,
  checkValidatorError,
  listPage,
  listPageLimit,
  listQuery,
  MAX_LIMIT,
  readListCursor,
  readListQuery,
  resolveQueryFields,
  throwApiError
} from '@core/stdx'
import type { Adapter, AdapterPatch, ScopedUpdateAdapter } from '@core/stdx'

// ────────────────────────────────────────────────────────────────────────────
// SPECIFICATIONS
// ────────────────────────────────────────────────────────────────────────────

/** Configuration for a CRUD Supabase API client. */
export type CrudSupabaseSpecification<T extends Instantiable> = {
  table: string
  adapter: Adapter<T>
  validator: Validator<T>
}

/** Configuration for a read model over a Supabase view. */
export type ReadSupabaseSpecification<T extends Instance> = {
  view: string
  adapter: Adapter<T>
}

/** Configuration for an unordered junction. */
export type JunctionSupabaseSpecification<J, E extends JunctionFields<J>> = {
  table: string
  adapter: Adapter<J>
  validator: JunctionValidator<J>
  ends: E
  ordered?: never
  sequence?: never
}

/** Configuration for an ordered junction. */
export type OrderedJunctionSupabaseSpecification<
  J,
  E extends JunctionFields<J>,
  O extends E[number],
  S extends SequenceField<J>
> =
  & Omit<JunctionSupabaseSpecification<J, E>, 'validator' | 'ordered' | 'sequence'>
  & {
    validator: OrderedJunctionValidator<J>
    ordered: O
    sequence: S
  }

/** Configuration for a Supabase business-rule client. */
export type BusRuleSupabaseSpecification = {
  fn: string
}

// ────────────────────────────────────────────────────────────────────────────
// MAKERS
// ────────────────────────────────────────────────────────────────────────────

/** Bind full association reads and replacement to a junction specification. */
export function makeJunctionSupabaseClient<
  J,
  const E extends JunctionFields<J>,
  const O extends E[number],
  const S extends SequenceField<J>
>(spec: OrderedJunctionSupabaseSpecification<J, E, O, S>): ApiOrderedJunctionContract<J, E[number], O, S>
export function makeJunctionSupabaseClient<J, const E extends JunctionFields<J>>(
  spec: JunctionSupabaseSpecification<J, E>
): ApiJunctionContract<J, E[number]>
export function makeJunctionSupabaseClient<
  J,
  const E extends JunctionFields<J>,
  const O extends E[number],
  const S extends SequenceField<J>
>(
  spec: JunctionSupabaseSpecification<J, E> | OrderedJunctionSupabaseSpecification<J, E, O, S>
): ApiJunctionContract<J, E[number]> | ApiOrderedJunctionContract<J, E[number], O, S> {
  const { table, adapter, validator, ends } = spec
  if (ends[0] === ends[1]) throw new ApiError('Junction ends must be distinct', 422)
  const reads = makeJunctionReads<J, E[number]>(table, adapter, ends, spec.ordered, spec.sequence)
  if (spec.ordered !== undefined) {
    return makeOrderedJunctionClient(spec as OrderedJunctionSupabaseSpecification<J, E, O, S>, reads)
  }
  const replace = async (end: JunctionEnd<E[number]>, partnerIds: readonly Id[]): Promise<void> => {
    const field = junctionField(ends, end)
    const other = oppositeField(ends, field)
    const target = end[field] as Id
    const requested: StringSet = new Set(partnerIds)
    const current: StringSet = new Set((await reads.links(end)).map(link => link[other] as Id))
    const added = [...requested].filter(partner => !current.has(partner)).map(partner => {
      const pair = { [field]: target, [other]: partner } as J
      checkValidatorError(validator.validateCreate(pair))
      return adapter.fromDomain(pair as AdapterPatch<J>)
    })
    const removed = [...current].filter(partner => !requested.has(partner))
    if (removed.length > 0) {
      const { error } = await Supabase.client().from(table).delete()
        .eq(adapter[field].column, target).in(adapter[other].column, removed)
      checkApiError(error, 'Failed to delete junction links', Supabase.errorToStatus)
    }
    if (added.length > 0) {
      const { error } = await Supabase.client().from(table).insert(added)
      checkApiError(error, 'Failed to insert junction links', Supabase.errorToStatus)
    }
  }
  return { ...reads, replace }
}

/**
 * Maker to produce a CRUD/list API client over Supabase.
 * @param spec API specification with table and domain mappers.
 * @returns API client object with CRUD/list methods.
 */
export const makeCrudSupabaseClient = <T extends Instantiable>(
  { table, adapter, validator }: CrudSupabaseSpecification<T>
): ApiCrudContract<T> => ({
  /** Create record in Supabase from create payload and return mapped entity. */
  async create(input: CreateFromInstantiable<T>): Promise<T> {
    checkValidatorError(validator.validateCreate(input))
    const record = adapter.fromDomain(instantiable<T>(input) as AdapterPatch<T>)
    const { data, error } = await Supabase.client()
      .from(table)
      .insert(record)
      .select()
      .single()
    checkApiError(error, 'Failed to create record', Supabase.errorToStatus)
    return adapter.toDomain(data)
  },

  /** Get record by id from Supabase, including soft-deleted reference targets. */
  get: id => getSupabaseRecord(table, adapter, id),

  /** Apply a declared-scope update patch to an existing non-deleted Supabase record. */
  async update<K extends keyof FromInstantiable<T>>(
    scoped: ScopedUpdateAdapter<T, K>,
    source: ScopedUpdate<T, K>
  ): Promise<T> {
    checkValidatorError(validator.validateUpdate(source as UpdateFromInstantiable<T>))
    const { id, ...patch } = source
    const record = scoped.fromDomain(patch as Pick<AdapterPatch<T>, K>)
    const { data, error } = await Supabase.client()
      .from(table)
      .update({ ...record, updated_at: when() })
      .eq('id', id)
      .is('deleted_at', null)
      .select()
      .single()
    checkApiError(error, 'Failed to update record', Supabase.errorToStatus)
    return adapter.toDomain(data)
  },

  /** Soft-delete record in Supabase and return delete contract payload. */
  async delete(id: Id): Promise<DeleteResult> {
    const now = when()
    const del: Dictionary = { deleted_at: now, updated_at: now }
    const { data, error } = await Supabase.client()
      .from(table)
      .update(del)
      .eq('id', id)
      .is('deleted_at', null)
      .select('id, deleted_at')
      .single()
    checkApiError(error, 'Failed to delete record', Supabase.errorToStatus)
    const row = data as Dictionary
    return { id: row['id'] as Id, deletedAt: row['deleted_at'] as When }
  },

  /** List non-deleted records through typed criteria and a store-local keyset cursor. */
  async list(options?: ListOptions<T>): Promise<ListResult<T>> {
    const request = makeSupabaseListRequest({ table, adapter }, options)
    return await listSupabaseRecords(table, adapter, request)
  }
})

/**
 * Read and list rows from a Supabase view that defines their visibility.
 * @param spec View name and adapter for the projected row.
 * @returns A client exposing get and list.
 */
export const makeReadSupabaseClient = <T extends Instance>(
  { view, adapter }: ReadSupabaseSpecification<T>
): ApiReadContract<T> => ({
  get: id => getSupabaseRecord(view, adapter, id),
  async list(options?: ListOptions<T>): Promise<ListResult<T>> {
    const request = supabaseListRequest(view, adapter, readListQuery(options), options)
    return await listSupabaseRecords(view, adapter, request)
  }
})

/** Common discriminant for targeted SDK filters and generated alternatives. */
export type SupabaseBaseFilter = {
  method: Exclude<QueryOperator, 'hasAny' | 'hasAll'> | 'contains' | 'is' | 'or'
}

/** Targeted scalar equality or ordered comparison. */
export type SupabaseScalarFilter = SupabaseBaseFilter & {
  method: Exclude<QueryOperator, 'in' | 'hasAny' | 'hasAll'>
  column: string
  value: QueryScalar
}

/** Targeted membership filter. */
export type SupabaseInFilter = SupabaseBaseFilter & {
  method: 'in'
  column: string
  value: readonly QueryScalar[]
}

/** JSONB containment; the SDK must receive a JSON string, not a Postgres array. */
export type SupabaseContainsFilter = SupabaseBaseFilter & {
  method: 'contains'
  column: string
  value: string
}

/** Generated alternatives preserving complete PostgREST operands. */
export type SupabaseOrFilter = SupabaseBaseFilter & {
  method: 'or'
  expression: string
}

/** Null check on a storage column. */
type SupabaseIsFilter = SupabaseBaseFilter & {
  method: 'is'
  column: string
  value: null
}

/** Ordered SDK filter operations, exposed only to test request construction. */
export type SupabaseListFilter =
  | SupabaseScalarFilter
  | SupabaseInFilter
  | SupabaseContainsFilter
  | SupabaseIsFilter
  | SupabaseOrFilter

/** Constructed Supabase request and paging context. */
export type SupabaseListRequest<T> = {
  query: ListQuery<T>
  issuer: string
  column: string
  filters: SupabaseListFilter[]
  limit: number
}

/**
 * Translate a CRUD list request without dispatching it to Supabase: the request CRUD sends,
 * soft-deleted records excluded first.
 * @param spec Table identity and field-column metadata.
 * @param options Typed query and optional paging token.
 * @returns Ordered SDK filters, ordering, limit, and cursor context.
 */
export const makeSupabaseListRequest = <T extends Instantiable>(
  spec: Pick<CrudSupabaseSpecification<T>, 'table' | 'adapter'>,
  options?: ListOptions<T>
): SupabaseListRequest<T> => {
  const request = supabaseListRequest(spec.table, spec.adapter, listQuery(options), options)
  const live: SupabaseListFilter = { method: 'is', column: 'deleted_at', value: null }
  return { ...request, filters: [live, ...request.filters] }
}

/**
 * Maker to produce a business-rule client over a Supabase RPC function.
 * @param spec RPC specification with the Postgres function name.
 * @returns Business-rule client with typed params and result.
 */
export const makeBusRuleSupabaseRpcClient = <
  TParams extends Dictionary = Dictionary,
  TResult = Dictionary
>({ fn }: BusRuleSupabaseSpecification): ApiBusRuleContract<TParams, TResult> => ({
  async run(params: TParams): Promise<TResult> {
    const { data, error } = await Supabase.client().rpc(fn, params)
    checkApiError(error, `RPC '${fn}' failed`, Supabase.errorToStatus)
    return data as TResult
  }
})

/**
 * Maker to produce a business-rule client over a Supabase Edge Function.
 * @param spec Edge Function specification with the function name.
 * @returns Business-rule client with typed params and result.
 */
export const makeBusRuleSupabaseEdgeClient = <
  TParams extends Dictionary = Dictionary,
  TResult = Dictionary
>({ fn }: BusRuleSupabaseSpecification): ApiBusRuleContract<TParams, TResult> => ({
  async run(params: TParams): Promise<TResult> {
    const { data, error } = await Supabase.client().functions.invoke(fn, { body: params })
    if (error) {
      throwApiError(
        await edgeErrorDetail(error),
        `Edge Function '${fn}' failed`,
        edgeErrorStatus(error)
      )
    }
    return unwrapEdgeData<TResult>(data)
  }
})

// ────────────────────────────────────────────────────────────────────────────
// INTERNALS
// ────────────────────────────────────────────────────────────────────────────

/** Return an edge response's data, or throw the error it carries. */
const unwrapEdgeData = <TResult>(data: unknown): TResult => {
  const body = data as Dictionary
  if (body['error']) {
    throwApiError(
      {
        message: body['error'] as string,
        details: body['details'] as string | undefined
      },
      'Edge Function failed',
      500
    )
  }
  return body['data'] as TResult
}

/** Extract message, status, and details from a failed edge invocation. */
const edgeErrorDetail = async (error: unknown): Promise<ApiErrorDetail> => {
  const detail = error as Dictionary
  const body = await edgeErrorBody(detail['context'])
  return {
    message: body?.['error'] as string | undefined ?? detail['message'] as string | undefined,
    status: edgeErrorStatus(error),
    details: body?.['details'] as string | undefined
  }
}

/**
 * Read a failed edge response's JSON body, when it has one.
 * Non-2xx edge responses carry `{ error, details? }`; gateway failures may not be JSON.
 */
const edgeErrorBody = async (context: unknown): Promise<Dictionary | undefined> => {
  if (!(context instanceof Response)) return undefined
  try {
    return await context.json() as Dictionary
  } catch {
    return undefined
  }
}

/** HTTP status of a failed edge invocation, or 500 when it has no response. */
const edgeErrorStatus = (error: unknown): number => {
  const context = (error as Dictionary)['context']
  return context instanceof Response ? context.status : 500
}

/**
 * Quote a value as a PostgREST operand: escape backslash and quote, then wrap.
 * PostgREST consumes a backslash plus its next character; JSON control escapes would alter values.
 */
const filterValue = (value: unknown): string =>
  '"' + String(value).replaceAll('\\', '\\\\').replaceAll('"', '\\"') + '"'

/** Translate one criterion operator into an SDK filter or a generated alternative. */
const translateOperator = (
  column: string,
  operator: QueryOperator,
  value: unknown
): SupabaseListFilter => {
  switch (operator) {
    case 'eq':
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte':
      return { method: operator, column, value: value as QueryScalar }
    case 'in':
      return { method: 'in', column, value: value as readonly QueryScalar[] }
    case 'hasAll':
      return { method: 'contains', column, value: JSON.stringify(value) }
    case 'hasAny':
      return {
        method: 'or',
        expression: (value as readonly QueryScalar[]).map(item =>
          `${column}.cs.${filterValue(JSON.stringify([item]))}`
        ).join(',')
      }
  }
}

// ────────────────────────────────────────────────────────────────────────────
// JUNCTIONS
// ────────────────────────────────────────────────────────────────────────────

/** The two declared identifier fields of a junction. */
type IdKey<J> = { [K in keyof J]-?: J[K] extends Id ? K : never }[keyof J]
type JunctionFields<J> = readonly [IdKey<J>, IdKey<J>]
type SequenceField<J> = { [K in keyof J]-?: J[K] extends number ? K : never }[keyof J]

const junctionField = <E extends PropertyKey>(ends: readonly [E, E], key: object): E => {
  const [field, extra] = Object.keys(key)
  if (extra === undefined) {
    for (const end of ends) if (end === field) return end
  }
  throw new ApiError('Name exactly one junction end', 422)
}

const oppositeField = <E>(ends: readonly [E, E], field: E): E => field === ends[0] ? ends[1] : ends[0]

/** Bind set-based reads and exact counts in both directions. */
const makeJunctionReads = <J, E extends keyof J>(
  table: string,
  adapter: Adapter<J>,
  ends: readonly [E, E],
  ordered?: E,
  sequence?: keyof J
): JunctionReads<J, E> => {
  const read = async (field: E, ids: readonly Id[]): Promise<ReadonlyMap<Id, readonly J[]>> => {
    const rows = await readJunctionRows(
      table,
      adapter[field].column,
      adapter[oppositeField(ends, field)].column,
      ids,
      field === ordered && sequence !== undefined ? adapter[sequence].column : undefined
    )
    return new Map([...rows].map(([id, links]) => [id, links.map(adapter.toDomain)]))
  }
  return {
    async links(end) {
      const field = junctionField(ends, end)
      const id = end[field] as Id
      return (await read(field, [id])).get(id)!
    },
    linksOf(endsById) {
      const field = junctionField(ends, endsById)
      return read(field, endsById[field] as readonly Id[])
    },
    async count(end) {
      const field = junctionField(ends, end)
      const { count, error } = await Supabase.client().from(table)
        .select('*', { count: 'exact', head: true }).eq(adapter[field].column, end[field] as Id)
      checkApiError(error, 'Failed to count junction links', Supabase.errorToStatus)
      if (count === null) throw new ApiError('Junction count was not returned', 502)
      return count
    }
  }
}

/** Bind complete membership reads to declared columns; cursors use immutable pair keys. */
const readJunctionRows = async (
  table: string,
  ownerColumn: string,
  partnerColumn: string,
  ownerIds: readonly Id[],
  sequenceColumn?: string
): Promise<Map<Id, Dictionary[]>> => {
  const grouped = new Map<Id, Dictionary[]>(ownerIds.map(ownerId => [ownerId, []]))
  const owners = [...grouped.keys()]
  // Fifty UUIDs keep each owner filter below 2 KB, leaving room for paging and the endpoint.
  const OWNER_BATCH_LIMIT = 50
  for (let start = 0; start < owners.length; start += OWNER_BATCH_LIMIT) {
    const batch = owners.slice(start, start + OWNER_BATCH_LIMIT)
    let after: { owner: Id; partner: Id } | undefined
    while (true) {
      let builder = Supabase.client().from(table).select('*', { count: 'exact' })
        .in(ownerColumn, batch).order(ownerColumn).order(partnerColumn).limit(MAX_LIMIT)
      if (after !== undefined) {
        builder = builder.or(
          `${ownerColumn}.gt.${after.owner},`
            + `and(${ownerColumn}.eq.${after.owner},${partnerColumn}.gt.${after.partner})`
        )
      }
      const { data, error, count } = await builder.returns<Dictionary[]>()
      checkApiError(error, 'Failed to read junction partners', Supabase.errorToStatus)
      const rows = data as Dictionary[]
      if (rows.length === 0) break
      for (const row of rows) grouped.get(row[ownerColumn] as Id)!.push(row)
      if (rows.length === count) break
      const last = rows[rows.length - 1]
      after = { owner: last[ownerColumn] as Id, partner: last[partnerColumn] as Id }
    }
  }
  if (sequenceColumn !== undefined) {
    for (const rows of grouped.values()) {
      rows.sort((a, b) =>
        (a[sequenceColumn] as number) - (b[sequenceColumn] as number)
        || (a[partnerColumn] as Id).localeCompare(b[partnerColumn] as Id)
      )
    }
  }
  return grouped
}

/** Bind ordered mutations to the declared end and sequence field. */
const makeOrderedJunctionClient = <
  J,
  E extends JunctionFields<J>,
  O extends E[number],
  S extends SequenceField<J>
>(
  { table, adapter, validator, ends, ordered, sequence }: OrderedJunctionSupabaseSpecification<
    J,
    E,
    O,
    S
  >,
  reads: JunctionReads<J, E[number]>
): ApiOrderedJunctionContract<J, E[number], O, S> => {
  const partner = oppositeField(ends, ordered)
  const ownerColumn = adapter[ordered].column
  const partnerColumn = adapter[partner].column
  const sequenceColumn = adapter[sequence].column
  const pairColumns = `${ownerColumn},${partnerColumn}`
  const positionColumns = `${pairColumns},${sequenceColumn}`
  const position = (link: J): number => link[sequence] as number
  const partnerId = (link: J): Id => link[partner] as Id
  const pair = (owner: Id, target: Id): J => ({ [ordered]: owner, [partner]: target }) as J
  const withPosition = (link: J | OrderedJunctionWrite<J, S>, at: number): J =>
    ({ ...link, [sequence]: at }) as J

  const ownerId = (end: JunctionEnd<O>): Id => {
    if (junctionField(ends, end) !== ordered) {
      throw new ApiError('Expected the ordered junction end', 422)
    }
    return end[ordered] as Id
  }
  const readLinks = (owner: Id): Promise<readonly J[]> =>
    reads.links({ [ordered]: owner } as JunctionEnd<E[number]>)

  const positionRow = (link: J): Dictionary =>
    adapter.fromDomain({
      [ordered]: link[ordered],
      [partner]: link[partner],
      [sequence]: link[sequence]
    } as AdapterPatch<J>)
  const wholeRow = (link: J): Dictionary => {
    const patch = { ...link } as Dictionary
    for (const key of Object.keys(adapter)) {
      if (typeof adapter[key as keyof J] === 'object' && patch[key] === undefined) patch[key] = null
    }
    return adapter.fromDomain(patch as AdapterPatch<J>)
  }
  const validate = (link: J, creating: boolean): void =>
    checkValidatorError(creating ? validator.validateCreate(link) : validator.validateUpdate(link))

  const confirm = (
    requested: readonly Dictionary[],
    returned: Dictionary[] | null,
    columns: readonly string[]
  ): void => {
    const remaining = new Map(requested.map(record => [record[partnerColumn] as Id, record]))
    if (returned === null) throw new ApiError('Junction write does not confirm the requested links', 409)
    for (const record of returned) {
      const expected = remaining.get(record[partnerColumn] as Id)
      if (
        expected === undefined
        || columns.some(column => !sameJunctionValue(record[column], expected[column]))
      ) {
        throw new ApiError('Junction write does not confirm the requested links', 409)
      }
      remaining.delete(record[partnerColumn] as Id)
    }
    if (remaining.size) throw new ApiError('Junction write does not confirm the requested links', 409)
  }
  const write = async (rows: Dictionary[], merge: boolean, columns: string): Promise<void> => {
    const target = Supabase.client().from(table)
    const request = merge ? target.upsert(rows, { onConflict: pairColumns }) : target.insert(rows)
    const { data, error } = await request.select(columns).returns<Dictionary[]>()
    checkApiError(error, 'Failed to write ordered junction links', Supabase.errorToStatus)
    confirm(rows, data, Object.keys(rows[0]))
  }
  const removeLinks = async (ownerId: Id, partners: readonly Id[]): Promise<void> => {
    const { data, error } = await Supabase.client().from(table).delete()
      .eq(ownerColumn, ownerId).in(partnerColumn, partners).select(pairColumns).returns<Dictionary[]>()
    checkApiError(error, 'Failed to delete ordered junction partners', Supabase.errorToStatus)
    const requested = partners.map(partnerId => ({ [ownerColumn]: ownerId, [partnerColumn]: partnerId }))
    confirm(requested, data, [ownerColumn, partnerColumn])
  }
  const plan = (current: readonly J[], requested: readonly J[], whole: boolean) => {
    const existing = new Map(current.map(link => [partnerId(link), link]))
    const retained = new Set<Id>()
    const changed: Dictionary[] = []
    for (const [index, input] of requested.entries()) {
      const target = partnerId(input)
      if (retained.has(target)) throw new ApiError('Duplicate ordered junction partner', 422)
      retained.add(target)
      const previous = existing.get(target)
      const next = withPosition(whole ? input : previous ?? input, index + 1)
      const row = whole ? wholeRow(next) : positionRow(next)
      if (previous && sameJunctionValue(row, whole ? wholeRow(previous) : positionRow(previous))) {
        continue
      }
      validate(next, previous === undefined)
      changed.push(row)
    }
    return { removed: [...existing.keys()].filter(id => !retained.has(id)), changed }
  }

  const apply = async (owner: Id, changes: ReturnType<typeof plan>, columns: string): Promise<void> => {
    if (changes.removed.length) await removeLinks(owner, changes.removed)
    if (changes.changed.length) await write(changes.changed, true, columns)
  }
  const replace = async (end: JunctionEnd<O>, partners: readonly Id[]): Promise<void> => {
    const owner = ownerId(end)
    const current = await readLinks(owner)
    await apply(
      owner,
      plan(current, partners.map(target => pair(owner, target)), false),
      positionColumns
    )
  }

  const replaceLinks = async (links: readonly OrderedJunctionWrite<J, S>[]): Promise<void> => {
    if (!links.length) return
    const grouped = new Map<Id, J[]>()
    for (const input of links) {
      const link = withPosition(input, 0)
      const owner = link[ordered] as Id
      const group = grouped.get(owner)
      if (group) group.push(link)
      else grouped.set(owner, [link])
    }
    const current = await reads.linksOf({ [ordered]: [...grouped.keys()] } as JunctionEnds<E[number]>)
    const replacements = [...grouped].map(([owner, group]) => ({
      owner,
      changes: plan(current.get(owner)!, group, true)
    }))
    for (const { owner, changes } of replacements) await apply(owner, changes, '*')
  }

  const list = async (end: JunctionEnd<O>): Promise<JunctionListContract<J, S>> => {
    const owner = ownerId(end)
    let links = await readLinks(owner)
    if (new Set(links.map(position)).size !== links.length) {
      throw new ApiError('Ordered junction list requires distinct sequence positions', 422)
    }
    const requireBound = (link: J): Id => {
      if (link[ordered] !== owner) throw new ApiError('Link does not match the bound junction end', 422)
      return partnerId(link)
    }
    let valid = true
    let pending = Promise.resolve()
    const requireValid = (): void => {
      if (!valid) throw new ApiError('Reopen the junction list after a failed write', 409)
    }
    const indexOf = (target: Id): number => {
      const index = links.findIndex(link => partnerId(link) === target)
      if (index < 0) throw new ApiError('Partner is not linked to this owner', 404)
      return index
    }
    const commit = async (write: () => Promise<void>, next: readonly J[]): Promise<void> => {
      try {
        await write()
      } catch (error) {
        valid = false
        throw error
      }
      links = next
    }
    const mutate = (operation: () => Promise<void>): Promise<void> => {
      const previous = pending
      let release!: () => void
      pending = new Promise<void>(resolve => {
        release = resolve
      })
      return (async () => {
        await previous
        try {
          requireValid()
          await operation()
        } finally {
          release()
        }
      })()
    }
    const move = (partnerId: Id, step: number): Promise<void> =>
      mutate(async () => {
        const index = indexOf(partnerId)
        const adjacent = index + step
        if (adjacent < 0 || adjacent >= links.length) return
        const first = withPosition(links[index], position(links[adjacent]))
        const second = withPosition(links[adjacent], position(links[index]))
        validate(first, false)
        validate(second, false)
        const next = [...links]
        next[index] = second
        next[adjacent] = first
        // Both positions are written in one statement.
        await commit(() => write([positionRow(first), positionRow(second)], true, positionColumns), next)
      })
    return {
      links: () => {
        requireValid()
        return structuredClone(links)
      },
      add: input =>
        mutate(async () => {
          const last = links.at(-1)
          const link = withPosition(input, (last ? position(last) : 0) + 1)
          const target = requireBound(link)
          if (links.some(existing => partnerId(existing) === target)) {
            throw new ApiError('Partner is already linked to this owner', 409)
          }
          validate(link, true)
          const row = wholeRow(link)
          await commit(() => write([row], false, '*'), [...links, adapter.toDomain(row)])
        }),
      update: input =>
        mutate(async () => {
          const proposed = withPosition(input, 0)
          const index = indexOf(requireBound(proposed))
          const link = withPosition(proposed, position(links[index]))
          validate(link, false)
          const row = wholeRow(link)
          const next = [...links]
          next[index] = adapter.toDomain(row)
          await commit(async () => {
            const attributes = { ...row }
            for (const column of [ownerColumn, partnerColumn, sequenceColumn]) delete attributes[column]
            if (!Object.keys(attributes).length) return
            const { data, error } = await Supabase.client().from(table)
              .update(attributes).eq(ownerColumn, owner).eq(partnerColumn, partnerId(link))
              .select('*').returns<Dictionary[]>()
            checkApiError(error, 'Failed to update junction link', Supabase.errorToStatus)
            confirm([row], data, Object.keys(row))
          }, next)
        }),
      remove: target =>
        mutate(async () => {
          const index = indexOf(target)
          await commit(() => removeLinks(owner, [target]), links.filter((_, at) => at !== index))
        }),
      moveBack: target => move(target, -1),
      moveForward: target => move(target, 1)
    }
  }
  return { ...reads, replace, replaceLinks, list }
}

/** Get and adapt one row from a table or view. */
const getSupabaseRecord = async <T>(table: string, adapter: Adapter<T>, id: Id): Promise<T> => {
  const { data, error } = await Supabase.client().from(table).select('*').eq('id', id).single()
  checkApiError(error, 'Failed to get record', Supabase.errorToStatus)
  return adapter.toDomain(data)
}

/** Execute a translated list request and adapt its page. */
const listSupabaseRecords = async <T extends Instance>(
  table: string,
  adapter: Adapter<T>,
  request: SupabaseListRequest<T>
): Promise<ListResult<T>> => {
  let builder = Supabase.client().from(table).select('*')
    .order(request.column, { ascending: request.query.order.direction === 'asc' })
  if (request.column !== adapter.id.column) {
    builder = builder.order(adapter.id.column, {
      ascending: request.query.order.direction === 'asc'
    })
  }
  for (const filter of request.filters) {
    switch (filter.method) {
      case 'eq':
        builder = builder.eq(filter.column, filter.value)
        break
      case 'in':
        builder = builder.in(filter.column, filter.value)
        break
      case 'gt':
        builder = builder.gt(filter.column, filter.value)
        break
      case 'gte':
        builder = builder.gte(filter.column, filter.value)
        break
      case 'lt':
        builder = builder.lt(filter.column, filter.value)
        break
      case 'lte':
        builder = builder.lte(filter.column, filter.value)
        break
      case 'contains':
        builder = builder.contains(filter.column, filter.value)
        break
      case 'is':
        builder = builder.is(filter.column, filter.value)
        break
      case 'or':
        builder = builder.or(filter.expression)
        break
      default:
        filter satisfies never
    }
  }
  const { data, error } = await builder.limit(request.limit + 1)
  checkApiError(error, 'Failed to list records', Supabase.errorToStatus)
  const page = listPage(
    (data ?? []) as Dictionary[],
    request.limit,
    request.issuer,
    request.query,
    row => row[request.column] as string | number,
    row => row[adapter.id.column] as Id
  )
  return { ...page, data: page.data.map(row => adapter.toDomain(row)) }
}

/** Translate a resolved list query using the backing resource's adapter. */
const supabaseListRequest = <T extends Instance>(
  table: string,
  adapter: Adapter<T>,
  query: ListQuery<T>,
  options?: ListOptions<T>
): SupabaseListRequest<T> => {
  const issuer = `supabase:${table}`
  const fields = resolveQueryFields(adapter, query)
  const cursor = readListCursor(options?.cursor, issuer, query)
  const column = fields[query.order.field as string].column
  const filters: SupabaseListFilter[] = []
  for (const [field, input] of Object.entries(query.where)) {
    const mapped = fields[field].column
    for (const [operator, value] of Object.entries(input as Dictionary) as [QueryOperator, unknown][]) {
      filters.push(translateOperator(mapped, operator, value))
    }
  }
  if (query.search) {
    const pattern = `%${query.search.term.replace(/[\\%_]/g, char => `\\${char}`)}%`
    filters.push({
      method: 'or',
      expression: query.search.fields.map(field =>
        `${fields[field as string].column}.ilike.${filterValue(pattern)}`
      ).join(',')
    })
  }
  if (cursor) {
    const comparison = query.order.direction === 'asc' ? 'gt' : 'lt'
    const value = filterValue(cursor.value)
    const idColumn = fields.id.column
    filters.push({
      method: 'or',
      expression: `${column}.${comparison}.${value},and(${column}.eq.${value},`
        + `${idColumn}.${comparison}.${filterValue(cursor.id)})`
    })
  }
  return { query, issuer, column, filters, limit: listPageLimit(options?.limit) }
}

/** Compare JSON storage values independently of object key order. */
const sameJunctionValue = (expected: unknown, actual: unknown): boolean => {
  if (expected === actual) return true
  if (!expected || !actual || typeof expected !== 'object' || typeof actual !== 'object') return false
  if (Array.isArray(expected) !== Array.isArray(actual)) return false
  const keys = Object.keys(expected)
  return keys.length === Object.keys(actual).length
    && keys.every(key =>
      Object.hasOwn(actual, key)
      && sameJunctionValue((expected as Dictionary)[key], (actual as Dictionary)[key])
    )
}
