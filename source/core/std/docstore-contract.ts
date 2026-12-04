/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Document store contracts                                                     ║
║ Node operations, nominal identities, and provider lineage.                   ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Defines the document hierarchy, namespace ─* bucket ─* document, independently
of storage. Registry supplies the path grammar and RegistryCatalogContract the
shared operations. The kernel and providers exchange plain RegistryLineage.

IDENTITIES
───────────────────────────────────────────────────────────────────────────────
NamespaceId, BucketId, DocumentId  Exact-level nominal identities.
NodeId                             Any level's identity.
DocumentIdentities                 Produce exact-level document store identities.
├ namespace                        Construct a namespace identity.
├ bucket                           Construct a bucket identity.
├ document                         Construct a document identity.
└ from                             Read a stored reference without a lookup.

METADATA
───────────────────────────────────────────────────────────────────────────────
NodeMetadata                       Metadata shared by all levels.
├ id                               Exact-level nominal identity.
├ name                             Human name, not necessarily unique.
├ createdAt                        Creation timestamp.
└ count                            Children or document bytes.
DocumentLink                       Temporary document access.
├ url                              URL for browser display.
└ expiresAt                        Fixed issuance-time expiry.

ADDRESSES
───────────────────────────────────────────────────────────────────────────────
DocumentAddress                    A Registry path at any of the three depths.

NODE CONTRACTS
───────────────────────────────────────────────────────────────────────────────
NamespaceContract                  Extends RegistryCatalogContract.
└ create                           Create a named namespace.
BucketContract                     Extends RegistryCatalogContract.
└ create                           Create within a namespace.
DocumentContract                   Extends RegistryCatalogContract.
├ create                           Create immutable content in a bucket.
├ read                             Read document bytes.
└ link                             Mint a temporary browser URL.
ApiDocumentStoreContract           The three node levels.
├ namespace                        Namespace operations.
├ bucket                           Bucket operations.
└ document                         Document operations.

PROVIDER CONTRACT
───────────────────────────────────────────────────────────────────────────────
LineageMetadata                    Provider metadata.
├ lineage                          Unbranded identity.
├ name                             Human name.
├ createdAt                        Creation timestamp.
└ count                            Children or document bytes.
DocumentProviderContract           Storage over validated lineage.
├ get                              Read metadata.
├ find                             Match child names.
├ list                             Read children.
├ create                           Store a node and optional bytes.
├ update                           Rename a node.
├ delete                           Remove a node.
├ read                             Read document bytes.
└ link                             Implement a kernel-supplied expiry.

DESIGN PRINCIPLES
───────────────────────────────────────────────────────────────────────────────
Names are for people and ids for code: only names need resolving.
A node's identity is its lineage, fixed at creation, since nothing moves.
Only the store produces identities; a consumer never builds one.
A provider receives plain lineage, already validated, and never an address.
*/

import type { NominalType } from './adt.ts'
import type { DeleteResult } from './api-contracts.ts'
import type { When } from './datetime.ts'
import type { Id } from './identifier.ts'
import type { RegistryCatalogContract } from './registry-catalog-contract.ts'
import { Registry } from './registry-grammar.ts'
import type { RegistryLineage, RegistryPath } from './registry-grammar.ts'
import { notValid } from './validators.ts'

// ────────────────────────────────────────────────────────────────────────────
// IDENTITIES
// ────────────────────────────────────────────────────────────────────────────

/** Namespace identity; produced only by the store. */
declare const namespaceBrand: unique symbol
export type NamespaceId = NominalType<{ readonly namespace: Id }, typeof namespaceBrand>

/** Bucket identity; produced only by the store. */
declare const bucketBrand: unique symbol
export type BucketId = NominalType<
  { readonly namespace: Id; readonly bucket: Id },
  typeof bucketBrand
>

/** Document identity; produced only by the store or its reference grammar. */
declare const documentBrand: unique symbol
export type DocumentId = NominalType<
  { readonly namespace: Id; readonly bucket: Id; readonly entry: Id },
  typeof documentBrand
>

/** Identities of the three node levels. */
export type NodeId = NamespaceId | BucketId | DocumentId

/** Exact-level document identities, from lineage or a stored reference. */
export const DocumentIdentities = {
  /** Construct a namespace identity from provider lineage. */
  namespace: (node: RegistryLineage): NamespaceId => ({ namespace: node.namespace }) as NamespaceId,

  /** Construct a bucket identity from provider lineage. */
  bucket: (node: RegistryLineage): BucketId =>
    ({ namespace: node.namespace, bucket: node.bucket }) as BucketId,

  /** Construct a document identity from validated lineage. */
  document: (node: RegistryLineage): DocumentId =>
    ({ namespace: node.namespace, bucket: node.bucket, entry: node.entry }) as DocumentId,

  /** Convert a three-level id or verbose reference without a lookup. */
  from: (reference: string | RegistryPath): DocumentId => {
    const lineage = Registry.lineage(
      typeof reference === 'string' ? Registry.parse(reference) : reference
    )
    if (lineage.bucket === undefined || lineage.entry === undefined) {
      return notValid('Document reference requires three id segments')
    }
    return DocumentIdentities.document(lineage)
  }
}

// ────────────────────────────────────────────────────────────────────────────
// METADATA
// ────────────────────────────────────────────────────────────────────────────

/** Metadata shared by every level; count denotes children or document bytes. */
export type NodeMetadata<I extends NodeId = NodeId> = {
  id: I
  name: string
  createdAt: When
  count: number
}

/** A temporary document URL with its issuance-time expiry. */
export type DocumentLink = { url: string; expiresAt: When }

// ────────────────────────────────────────────────────────────────────────────
// ADDRESSES
// ────────────────────────────────────────────────────────────────────────────

/** A namespace, bucket, or document Registry path. */
export type DocumentAddress = RegistryPath

// ────────────────────────────────────────────────────────────────────────────
// NODE CONTRACTS
// ────────────────────────────────────────────────────────────────────────────

/** Namespaces, the hierarchy's root. */
export interface NamespaceContract
  extends RegistryCatalogContract<NamespaceId, NodeMetadata<NamespaceId>>
{
  create(name: string, id?: Id): Promise<NodeMetadata<NamespaceId>>
}

/** Buckets within an existing namespace. */
export interface BucketContract
  extends RegistryCatalogContract<BucketId, NodeMetadata<BucketId>, NamespaceId>
{
  create(parent: NamespaceId, name: string, id?: Id): Promise<NodeMetadata<BucketId>>
}

/** Immutable document bytes, renameable metadata, and temporary links. */
export interface DocumentContract
  extends RegistryCatalogContract<DocumentId, NodeMetadata<DocumentId>, BucketId>
{
  create(parent: BucketId, name: string, body: Blob, id?: Id): Promise<NodeMetadata<DocumentId>>
  read(id: DocumentId): Promise<Blob>
  link(id: DocumentId): Promise<DocumentLink>
}

/** One storage-neutral contract for the three-level hierarchy. */
export interface ApiDocumentStoreContract {
  namespace: NamespaceContract
  bucket: BucketContract
  document: DocumentContract
}

// ────────────────────────────────────────────────────────────────────────────
// PROVIDER CONTRACT
// ────────────────────────────────────────────────────────────────────────────

/** Provider metadata; identities acquire their brands in the kernel. */
export type LineageMetadata = { lineage: RegistryLineage; name: string; createdAt: When; count: number }

/**
 * Public storage contract; providers never parse addresses or mint identities.
 * Creating at an existing lineage returns its unchanged node, including bytes.
 */
export interface DocumentProviderContract {
  get(node: RegistryLineage): Promise<LineageMetadata>
  find(parent: RegistryLineage | null, name: string): Promise<readonly LineageMetadata[]>
  list(parent: RegistryLineage | null): Promise<readonly LineageMetadata[]>
  create(node: RegistryLineage, name: string, body?: Blob): Promise<LineageMetadata>
  update(node: RegistryLineage, name: string): Promise<LineageMetadata>
  delete(node: RegistryLineage): Promise<DeleteResult>
  read(node: RegistryLineage): Promise<Blob>
  link(node: RegistryLineage, expiresAt: When): Promise<string>
}
