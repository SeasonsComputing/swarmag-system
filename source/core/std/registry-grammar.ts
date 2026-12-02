/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Registry grammar                                                             ║
║ Storage-neutral names, paths, forms, declarations, and lineage.              ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
A Registry is an identifier for a node in a three-level hierarchy,
namespace/bucket/entry: what Id is to a record, a Registry path is to a node
in a curated catalog. It defines what a valid path is and how one is written
and read. It knows no store and persists nothing; each catalog that adopts
the grammar keeps its own identities, metadata, and persistence, and
implements RegistryCatalogContract.

A path serves two readers. Names are for people: they read well and break on
a rename. Ids are for code: they survive a rename and locate a node with no
lookup, so a reference is computed offline before its node exists. The
verbose form carries both at every level. Parsing lowercases raw ids. Format
trusts typed ids and preserves names exactly.

SEGMENTS AND PATHS
───────────────────────────────────────────────────────────────────────────────
RegistryNameSegment     An atomic human name.
RegistryIdSegment       A segment carrying an id.
RegistryVerboseSegment  A segment carrying an id and a label.
RegistrySegment         Any of the three segment forms.
RegistryPath            One to three validated segments.
RegistryLineage         Id lineage at one of the three depths.

DECLARATIONS
───────────────────────────────────────────────────────────────────────────────
RegistryDeclaration     A level fixed in code: an id and a name, its fixed
                        buckets as members (Library.Chemicals).

OPERATIONS
───────────────────────────────────────────────────────────────────────────────
Registry                Pure path operations.
├ build                 Build and validate a segmented path.
├ parse                 Read text, preserving names and normalizing raw ids.
├ format                Write each segment in its supplied form.
├ verbose               Write verbose form; every segment carries id and name.
├ canonical             Write ids only; every segment must carry one.
├ validate              Recognize valid path text.
└ lineage               Read id-bearing segments without a catalog lookup.

FORMS
───────────────────────────────────────────────────────────────────────────────
services/Application/Aerial                              name
id:0193…/id:0194…/id:0195…                               id, canonical
id:0193…:services/id:0194…:Application/id:0195…:Aerial   verbose

SEMANTICS
───────────────────────────────────────────────────────────────────────────────
A name is nonblank, has no slash, does not begin with id:, and keeps its
spelling. Names need not be unique within a parent; ids are, and a path that
matches more than one node does not resolve. Forms mix level by level. The id
form is canonical; matching compares canonical forms. In a verbose path the
ids rule: its names are labels as of writing.
*/

import type { NominalType } from './adt.ts'
import type { Id } from './identifier.ts'
import { notValid, toId, ValidatorError } from './validators.ts'

/** Segment forms: a spelling-preserving name, an id, or an id with a label. */
export type RegistryNameSegment = string
export type RegistryIdSegment = { readonly id: Id }
export type RegistryVerboseSegment = { readonly id: Id; readonly name: string }
export type RegistrySegment = RegistryNameSegment | RegistryIdSegment | RegistryVerboseSegment

/** A validated catalog path produced by Registry.build or Registry.parse. */
declare const registryPathBrand: unique symbol
export type RegistryPath = NominalType<readonly RegistrySegment[], typeof registryPathBrand>

/** Full id lineage at namespace, bucket, or entry depth. */
export type RegistryLineage =
  | { readonly namespace: Id; readonly bucket?: undefined; readonly entry?: undefined }
  | { readonly namespace: Id; readonly bucket: Id; readonly entry?: undefined }
  | { readonly namespace: Id; readonly bucket: Id; readonly entry: Id }

/** A fixed segment; a namespace may declare its fixed buckets as members. */
export type RegistryDeclaration<Buckets extends string = never> =
  & RegistryVerboseSegment
  & { readonly [B in Buckets]: RegistryDeclaration }

/** Pure identifier operations for three-level catalogs. */
export const Registry = {
  /** Build a validated path; an entry requires a bucket. */
  build(namespace: RegistrySegment, bucket?: RegistrySegment, entry?: RegistrySegment): RegistryPath {
    if (entry !== undefined && bucket === undefined) notValid('Registry entry requires a bucket')
    const path = [namespace]
    if (bucket !== undefined) path.push(bucket)
    if (entry !== undefined) path.push(entry)
    const validated: readonly RegistrySegment[] = path.map(segment => {
      if (typeof segment === 'string') {
        readRegistryName(segment)
        return segment
      }
      if ('name' in segment) {
        const { id, name } = segment
        readRegistryName(name)
        return { id, name }
      }
      return { id: segment.id }
    })
    return validated as RegistryPath
  },

  /** Parse text into one to three segments, normalizing raw UUIDs only. */
  parse(path: string): RegistryPath {
    const segments = path.split('/')
    readRegistryDepth(segments.length)
    const validated: readonly RegistrySegment[] = segments.map(segment => {
      if (!segment.startsWith(ID_PREFIX)) {
        readRegistryName(segment)
        return segment
      }
      const body = segment.slice(ID_PREFIX.length)
      const colon = body.indexOf(':')
      if (colon === -1) return { id: toId(body) }
      const name = body.slice(colon + 1)
      readRegistryName(name)
      return { id: toId(body.slice(0, colon)), name }
    })
    return validated as RegistryPath
  },

  /** Render a validated path, trusting typed ids and preserving supplied labels. */
  format(path: RegistryPath): string {
    return path.map(segment => {
      if (typeof segment === 'string') return segment
      if ('name' in segment) {
        return `${ID_PREFIX}${segment.id}:${segment.name}`
      }
      return `${ID_PREFIX}${segment.id}`
    }).join('/')
  },

  /** Write verbose form; a segment lacking an id or a name is refused. */
  verbose(path: RegistryPath): string {
    for (const segment of path) {
      if (typeof segment === 'string' || !('name' in segment)) {
        notValid('Registry verbose form requires an id and a name at every level')
      }
    }
    return Registry.format(path)
  },

  /** Write canonical id form; resolve name-only segments through a catalog first. */
  canonical(path: RegistryPath): string {
    const { namespace, bucket, entry } = Registry.lineage(path)
    const ids = [namespace, bucket, entry].filter(id => id !== undefined)
    return ids.map(id => `${ID_PREFIX}${id}`).join('/')
  },

  /** Recognize valid path text without swallowing unexpected failures. */
  validate(path: string): boolean {
    try {
      Registry.parse(path)
      return true
    } catch (error) {
      if (error instanceof ValidatorError) return false
      throw error
    }
  },

  /** Read lineage without a lookup; all segments must carry ids. */
  lineage(path: RegistryPath): RegistryLineage {
    const ids = path.map(segment => {
      if (typeof segment === 'string') return notValid('Registry lineage requires id segments')
      return segment.id
    })
    if (ids.length === 3) return { namespace: ids[0], bucket: ids[1], entry: ids[2] }
    if (ids.length === 2) return { namespace: ids[0], bucket: ids[1] }
    return { namespace: ids[0] }
  }
}

// ────────────────────────────────────────────────────────────────────────────
// IMPLEMENTATION
// ────────────────────────────────────────────────────────────────────────────

const ID_PREFIX = 'id:'

/** Reject empty paths and paths deeper than the fixed hierarchy. */
const readRegistryDepth = (depth: number): void => {
  if (depth < 1 || depth > 3) notValid('Registry path requires one to three segments')
}

/** Names are atomic labels, never trimmed or normalized. */
const readRegistryName = (name: string): void => {
  if (!name.trim() || name.includes('/') || name.startsWith(ID_PREFIX)) {
    notValid('Registry name must be nonblank, contain no slash, and not begin with id:')
  }
}
