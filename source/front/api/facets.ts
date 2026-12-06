/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Facet catalog                                                                ║
║ Registry levels over the seeded classification catalog.                      ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Projects a catalog snapshot into Registry levels. Writes validate the
snapshot before replacing the stored path collection; the last save wins.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
FacetEntry     Extends RegistryVerboseSegment.
└ path         Verbose Registry path.
FacetLevels    Registry levels bound to one snapshot.
├ namespace    Fixed namespace operations.
├ bucket       Curated bucket operations.
├ facet        Curated facet operations.
├ label        Current label of a stored reference, or its saved label when retired.
├ lineage      Labels of a reference's lineage, namespace to facet.
├ order        Sort references in catalog order.
└ includes     Match facet references by identity.
Facets         Facet catalog provider.
├ nameError    Validate a bucket or facet name.
├ namespaces   Fixed namespace declarations.
├ constructor  Bind the catalog record client.
├ read         Read the seeded catalog.
└ levels       Bind catalog level operations to a snapshot.
*/

import { id, immutable, notValid, Registry, toId } from '@core/std'
import type { Id, RegistryDeclaration, RegistryPath, RegistryVerboseSegment, When } from '@core/std'
import { ApiError, makeAdaptedScope } from '@core/stdx'
import type { ApiCrudContract, DeleteResult, RegistryCatalogContract } from '@core/stdx'
import type { FacetCatalog } from '@domain/abstractions/common.ts'
import { FacetCatalogAdapter } from '@domain/adapters/common-adapter.ts'

/** Catalog node with its current name and verbose path. */
export type FacetEntry = RegistryVerboseSegment & { readonly path: string }

/** Registry operations and synchronous access to the indexed children. */
type FacetLevel<Parent extends Id | void> = RegistryCatalogContract<Id, FacetEntry, Parent> & {
  childrenOf: (parent: Parent) => readonly FacetEntry[]
  has: (id: Id) => boolean
}

type CuratedLevel = FacetLevel<Id> & {
  create: (parent: Id, name: string, id?: Id) => Promise<FacetEntry>
}

/** Registry levels and reference reads bound to one catalog snapshot. */
export type FacetLevels = {
  namespace: FacetLevel<void>
  bucket: CuratedLevel
  facet: CuratedLevel
  label: (path: string) => string
  lineage: (path: string) => readonly string[]
  order: (paths: readonly string[]) => string[]
  includes: (paths: readonly string[], path: string) => boolean
}

// ────────────────────────────────────────────────────────────────────────────
// CATALOG
// ────────────────────────────────────────────────────────────────────────────

const CATALOG_ID = toId('01a23e4e-c4d7-7673-aeff-9a2371d84579')
const CatalogScope = makeAdaptedScope({ fields: [FacetCatalogAdapter.facets], defaults: {} })

const Work: RegistryDeclaration = immutable({
  id: toId('01a23e4e-c4d7-7ec6-954b-5d17077b5ec9'),
  name: 'Work'
})
const Target: RegistryDeclaration = immutable({
  id: toId('01a23e4e-c4d7-770d-9d40-85d894814cf3'),
  name: 'Target'
})
const Site: RegistryDeclaration = immutable({
  id: toId('01a23e4e-c4d7-7322-831a-de51cd820d24'),
  name: 'Site'
})
const Activity: RegistryDeclaration = immutable({
  id: toId('01a23e4e-c4d7-730f-93ef-a73d160ccdcb'),
  name: 'Activity'
})
const Equipment: RegistryDeclaration = immutable({
  id: toId('01a23e4e-c4d7-72a1-9ff2-0298108575a8'),
  name: 'Equipment'
})
const Material: RegistryDeclaration = immutable({
  id: toId('01a23e4e-c4d7-7bea-93c9-5aa37e86619e'),
  name: 'Material'
})

// ────────────────────────────────────────────────────────────────────────────
// FACET CATALOG
// ────────────────────────────────────────────────────────────────────────────

/** Registry levels projected over the stored facet catalog. */
export class Facets {
  /** Naming rule shared by catalog writes and curation forms. */
  static nameError(name: string): string | null {
    const words = name.split('-')
    const valid = words.every((word, index) =>
      !/^(and|or)$/i.test(word) && (
        NAME_WORD.test(word)
        || (index > 0 && index < words.length - 1 && NAME_CONNECTORS.has(word))
      )
    )
    return valid ? null : 'Use Title-Case letters or digits joined by hyphens.'
  }

  /** Namespace identities shared with genesis. */
  static readonly namespaces = immutable([Work, Target, Site, Activity, Equipment, Material])

  readonly #client: Pick<ApiCrudContract<FacetCatalog>, 'get' | 'update'>

  /** Bind the catalog to its record client. */
  constructor(client: Pick<ApiCrudContract<FacetCatalog>, 'get' | 'update'>) {
    this.#client = client
  }

  /** Read the catalog record seeded by genesis. */
  async read(): Promise<FacetCatalog> {
    const catalog = await this.#client.get(CATALOG_ID)
    if (catalog.deletedAt !== undefined) throw new ApiError('The facet catalog is deleted.', 404)
    return catalog
  }

  /** Bind all three levels to one snapshot and one validated save. */
  levels(baseline: FacetCatalog, accept?: (catalog: FacetCatalog) => void): FacetLevels {
    const snapshot = new CatalogSnapshot(baseline, paths => this.#save(paths, accept))

    /** The Registry contract over this snapshot; reads are answered from the index. */
    const common = <Parent extends Id | void>(depth: number): FacetLevel<Parent> => ({
      get: id => Promise.resolve(toEntry(snapshot.require(id, depth))),
      find: (parent, name) => {
        const node = snapshot.find(depth, parent, name)
        return Promise.resolve(node ? [toEntry(node)] : [])
      },
      list: parent => Promise.resolve(snapshot.children(depth, parent).map(toEntry)),
      resolve: path => Promise.resolve(toEntry(snapshot.resolve(depth, path))),
      async update(id, name) {
        return await snapshot.rename(depth, id, name)
      },
      async delete(id) {
        return await snapshot.retire(depth, id)
      },
      childrenOf: parent => snapshot.children(depth, parent).map(toEntry),
      has: id => snapshot.has(id, depth)
    })

    return {
      namespace: common<void>(1),
      bucket: {
        ...common<Id>(2),
        async create(parent, name, id) {
          return await snapshot.create(2, parent, name, id)
        }
      },
      facet: {
        ...common<Id>(3),
        async create(parent, name, id) {
          return await snapshot.create(3, parent, name, id)
        }
      },
      label: path => snapshot.label(path),
      lineage: path => snapshot.lineage(path),
      order: paths => snapshot.order(paths),
      includes: (paths, path) => {
        const identity = canonical(path)
        return identity !== undefined && paths.some(candidate => canonical(candidate) === identity)
      }
    }
  }

  /** Validate and replace the paths; the last save wins. */
  async #save(
    paths: readonly RegistryPath[],
    accept?: (catalog: FacetCatalog) => void
  ): Promise<When> {
    const facets = paths.map(path => {
      const verbose = Registry.verbose(path)
      readCatalogPath(verbose)
      return verbose
    })
    const saved = await this.#client.update(CatalogScope.adapter, { id: CATALOG_ID, facets })
    accept?.(saved)
    return saved.updatedAt
  }
}

// ────────────────────────────────────────────────────────────────────────────
// SNAPSHOT
// ────────────────────────────────────────────────────────────────────────────

type CatalogNode = FacetEntry & {
  readonly pathSegments: RegistryPath
  readonly parent?: Id
  depth: number
}

/** A parsed snapshot shared across levels, with ids unique across the catalog. */
class CatalogSnapshot {
  readonly #paths: readonly RegistryPath[]
  readonly #nodes = new Map<Id, CatalogNode>()
  readonly #children = new Map<Id | void, Map<string, CatalogNode>>()
  readonly #rank = new Map<Id, number>()
  readonly #save: (paths: readonly RegistryPath[]) => Promise<When>

  /** Parse the record once and index its namespace, bucket, and facet identities. */
  constructor(catalog: FacetCatalog, save: (paths: readonly RegistryPath[]) => Promise<When>) {
    this.#paths = catalog.facets.map(readCatalogPath)
    this.#save = save
    for (const namespace of Facets.namespaces) this.#index(Registry.build(namespace), 1)
    for (const path of this.#paths) {
      this.#index(build(path.slice(0, 2)), 2)
      if (path.length === 3) this.#index(path, 3)
    }
    this.#walk(1, undefined)
  }

  /** Require the id at the requested level. */
  require(id: Id, depth: number): CatalogNode {
    const node = this.#nodes.get(id)
    if (node?.depth !== depth) throw new ApiError('Catalog node was not found.', 404)
    return node
  }

  /** Check the level of a known id. */
  has(id: Id, depth: number): boolean {
    return this.#nodes.get(id)?.depth === depth
  }

  /** Find a child by its exact name within its parent. */
  find(depth: number, parent: Id | void, name: string): CatalogNode | undefined {
    const node = this.#children.get(parent)?.get(name)
    return node?.depth === depth ? node : undefined
  }

  /** List direct children, including the parentless namespaces. */
  children(depth: number, parent: Id | void): readonly CatalogNode[] {
    return [...(this.#children.get(parent)?.values() ?? [])].filter(node => node.depth === depth)
  }

  /** Resolve an exact lineage by walking each segment. */
  resolve(depth: number, reference: string | RegistryPath): CatalogNode {
    const path = typeof reference === 'string' ? Registry.parse(reference) : reference
    if (path.length !== depth) return notValid('Registry path has the wrong depth for this level.')
    let parent: Id | undefined
    let found: CatalogNode | undefined
    for (const [index, segment] of path.entries()) {
      const level = index + 1
      found = typeof segment === 'string'
        ? this.find(level, parent, segment)
        : this.require(segment.id, level)
      if (!found || found.parent !== parent) throw new ApiError('Catalog node was not found.', 404)
      parent = found.id
    }
    return found!
  }

  /** The node's current label; a retired reference keeps the label it was saved with. */
  label(reference: string): string {
    const path = parseReference(reference)
    return path ? this.#label(path, reference) : reference
  }

  /** The labels of a reference's lineage, from its namespace to the reference itself. */
  lineage(reference: string): readonly string[] {
    const path = parseReference(reference)
    if (!path) return [reference]
    return path.map((_, index) => this.#label(build(path.slice(0, index + 1)), reference))
  }

  /** Sort references in catalog order; one no longer in the catalog follows, as given. */
  order(references: readonly string[]): string[] {
    const rank = (reference: string): number => {
      const path = parseReference(reference)
      const node = path ? this.#current(path) : undefined
      return node ? this.#rank.get(node.id) ?? Number.MAX_SAFE_INTEGER : Number.MAX_SAFE_INTEGER
    }
    return [...references].sort((a, b) => rank(a) - rank(b))
  }

  /** Create a child without reusing an id from another lineage. */
  async create(depth: number, parent: Id, name: string, nodeId = id()): Promise<FacetEntry> {
    const owner = this.require(parent, depth === 2 ? 1 : 2)
    const existing = this.#nodes.get(nodeId)
    if (existing?.depth === depth && existing.parent === parent) return toEntry(existing)
    if (existing) throw idConflict()
    this.#checkName(depth, parent, name)
    const path = build([...owner.pathSegments, { id: nodeId, name }])
    const next = this.#paths.filter(saved =>
      Registry.canonical(saved) !== Registry.canonical(owner.pathSegments)
    )
    await this.#save([...next, path])
    return { id: nodeId, name, path: Registry.verbose(path) }
  }

  /** Rename a node across every stored path that descends from it. */
  async rename(depth: number, id: Id, name: string): Promise<FacetEntry> {
    if (depth === 1) return fixedNamespace()
    const node = this.require(id, depth)
    this.#checkName(depth, node.parent, name, id)
    const prefix = Registry.canonical(node.pathSegments)
    const rename = (path: RegistryPath) =>
      build(path.map((segment, index) => index === depth - 1 ? { id, name } : segment))
    await this.#save(this.#paths.map(path => under(path, depth, prefix) ? rename(path) : path))
    return { id, name, path: Registry.verbose(rename(node.pathSegments)) }
  }

  /** Remove a node, retaining the bucket when its last facet is retired. */
  async retire(depth: number, id: Id): Promise<DeleteResult> {
    if (depth === 1) return fixedNamespace()
    const node = this.require(id, depth)
    const prefix = Registry.canonical(node.pathSegments)
    const next = this.#paths.filter(path => !under(path, depth, prefix))
    if (depth === 3) {
      const parent = build(node.pathSegments.slice(0, 2))
      if (!next.some(path => under(path, 2, Registry.canonical(parent)))) next.push(parent)
    }
    return { id, deletedAt: await this.#save(next) }
  }

  /** Rank every node in the order the levels list them. */
  #walk(depth: number, parent: Id | void): void {
    for (const node of this.children(depth, parent)) {
      this.#rank.set(node.id, this.#rank.size)
      if (depth < 3) this.#walk(depth + 1, node.id)
    }
  }

  /** The indexed node the path still names, if any. */
  #current(path: RegistryPath): CatalogNode | undefined {
    const last = path.at(-1)
    const node = isVerbose(last) ? this.#nodes.get(last.id) : undefined
    return node && Registry.canonical(node.pathSegments) === Registry.canonical(path)
      ? node
      : undefined
  }

  /** The node's current label, else the label the path was saved with. */
  #label(path: RegistryPath, fallback: string): string {
    const last = path.at(-1)
    return this.#current(path)?.name ?? (isVerbose(last) ? last.name : fallback)
  }

  /** Index one verbose node, allowing repeated parent prefixes. */
  #index(pathSegments: RegistryPath, depth: number): void {
    const segment = pathSegments[depth - 1]
    if (!isVerbose(segment)) return notValid('Catalog requires verbose Registry paths.')
    const parent = pathSegments[depth - 2]
    const path = Registry.verbose(pathSegments)
    const existing = this.#nodes.get(segment.id)
    if (existing?.path === path) return
    if (existing) throw idConflict()
    const parentId = isVerbose(parent) ? parent.id : undefined
    const siblings = this.#children.get(parentId) ?? new Map<string, CatalogNode>()
    if (siblings.has(segment.name)) throw new ApiError('A sibling already has that name.', 409)
    const node = { ...segment, depth, path, pathSegments, parent: parentId }
    this.#nodes.set(segment.id, node)
    siblings.set(segment.name, node)
    this.#children.set(parentId, siblings)
  }

  /** Enforce facet naming and reject duplicate sibling names. */
  #checkName(depth: number, parent: Id | void, name: string, except?: Id): void {
    readName(name)
    const node = this.find(depth, parent, name)
    if (node && node.id !== except) {
      throw new ApiError('A sibling already has that name.', 409)
    }
  }
}

// ────────────────────────────────────────────────────────────────────────────
// PATHS AND NAMES
// ────────────────────────────────────────────────────────────────────────────

const toEntry = ({ id, name, path }: CatalogNode): FacetEntry => ({ id, name, path })

const readCatalogPath = (value: string): RegistryPath => {
  const path = Registry.parse(value)
  const namespace = path[0]
  if (
    path.length < 2 || !isVerbose(namespace)
    || !Facets.namespaces.some(declared =>
      declared.id === namespace.id && declared.name === namespace.name
    )
  ) return notValid('Catalog path requires a declared namespace and a bucket.')
  for (const segment of path.slice(1)) {
    if (!isVerbose(segment)) return notValid('Catalog requires verbose Registry paths.')
    readName(segment.name)
  }
  return path
}

const isVerbose = (segment: RegistryPath[number] | undefined): segment is RegistryVerboseSegment =>
  segment !== undefined && typeof segment !== 'string' && 'name' in segment

const NAME_WORD = /^(?:[A-Z][a-z0-9]*|[A-Z0-9]+)$/
const NAME_CONNECTORS = new Set(['of', 'the', 'in', 'on', 'for', 'to', 'by', 'at'])

const readName = (name: string): void => {
  const error = Facets.nameError(name)
  if (error) notValid(error)
}

const build = (segments: readonly RegistryPath[number][]): RegistryPath =>
  Registry.build(segments[0], segments[1], segments[2])

const under = (path: RegistryPath, depth: number, prefix: string): boolean =>
  path.length >= depth && Registry.canonical(build(path.slice(0, depth))) === prefix

const parseReference = (value: string): RegistryPath | undefined => {
  if (!Registry.validate(value)) return undefined
  const path = Registry.parse(value)
  return path.some(segment => typeof segment === 'string') ? undefined : path
}

const canonical = (value: string): string | undefined => {
  const path = parseReference(value)
  return path ? Registry.canonical(path) : undefined
}

const fixedNamespace = (): never => {
  throw new ApiError('Catalog namespaces are fixed in code.', 405)
}

const idConflict = (): ApiError => new ApiError('That id already belongs to a catalog node.', 409)
