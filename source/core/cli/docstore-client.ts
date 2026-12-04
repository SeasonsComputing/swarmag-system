/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Document store client kernal implementation                                  ║
║ Boundary validation and address resolution over a provider.                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Composes the hierarchy over an injected provider. Applications use the shared
contract and address grammar; providers own persistence.
Supplied Id values are already canonical; only raw address text is parsed.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
DocumentStore                            Storage-neutral document kernel.
├ constructor(provider, settings)        Fix provider and link lifetime.
├ namespace                              Namespace operations.
├ bucket                                 Bucket operations.
└ document                               Document operations.
*/

import { id, Registry, toWhen, ValidatorError } from '@core/std'
import type { Id, RegistryLineage } from '@core/std'
import { ApiError, DocumentIdentities } from '@core/stdx'
import type {
  ApiDocumentStoreContract,
  BucketId,
  DeleteResult,
  DocumentAddress,
  DocumentId,
  DocumentLink,
  DocumentProviderContract,
  LineageMetadata,
  NamespaceId,
  NodeId,
  NodeMetadata,
  RegistryCatalogContract
} from '@core/stdx'

/** Document hierarchy over a provider; link lifetime is in milliseconds. */
export class DocumentStore implements ApiDocumentStoreContract {
  readonly namespace: ApiDocumentStoreContract['namespace']
  readonly bucket: ApiDocumentStoreContract['bucket']
  readonly document: ApiDocumentStoreContract['document']

  constructor(
    provider: DocumentProviderContract,
    settings: { linkLifetime: number }
  ) {
    const { linkLifetime } = settings

    /** A provider's metadata with its lineage produced as this level's nominal identity. */
    const metadata = <I extends NodeId>(
      row: LineageMetadata,
      produce: (node: RegistryLineage) => I
    ): NodeMetadata<I> => ({
      id: produce(row.lineage),
      name: row.name,
      createdAt: row.createdAt,
      count: row.count
    })

    /** The operations every level shares, at its depth and producing its identity. */
    const common = <I extends NodeId, P extends RegistryLineage | void>(
      depth: number,
      produce: (node: RegistryLineage) => I
    ): RegistryCatalogContract<I, NodeMetadata<I>, P> => {
      return {
        async get(node: I): Promise<NodeMetadata<I>> {
          return metadata(await provider.get(node), produce)
        },
        async find(parent: P, name: string): Promise<readonly NodeMetadata<I>[]> {
          readDocumentStoreName(name)
          return (await provider.find(depth === 1 ? null : parent as RegistryLineage, name)).map(row =>
            metadata(row, produce)
          )
        },
        async list(parent: P): Promise<readonly NodeMetadata<I>[]> {
          return (await provider.list(depth === 1 ? null : parent as RegistryLineage)).map(row =>
            metadata(row, produce)
          )
        },
        async resolve(address: string | DocumentAddress): Promise<NodeMetadata<I>> {
          const segments = readDocumentStoreAddress(address)
          if (segments.length !== depth) throw new ApiError('Address has the wrong node depth', 400)
          let parent: RegistryLineage | null = null
          let found: LineageMetadata | undefined
          for (const segment of segments) {
            if (typeof segment === 'string') {
              const matches = await provider.find(parent, segment)
              if (matches.length === 0) throw new ApiError('Document store node not found', 404)
              if (matches.length > 1) throw new ApiError('Document store name is ambiguous', 409)
              found = matches[0]
            } else {
              found = await provider.get(childLineage(parent, segment.id))
            }
            parent = found.lineage
          }
          return metadata(found!, produce)
        },
        async update(node: I, name: string): Promise<NodeMetadata<I>> {
          readDocumentStoreName(name)
          return metadata(await provider.update(node, name), produce)
        },
        async delete(node: I): Promise<DeleteResult> {
          return await provider.delete(node)
        }
      }
    }

    this.namespace = {
      ...common<NamespaceId, void>(1, DocumentIdentities.namespace),
      async create(name: string, suppliedId?: Id): Promise<NodeMetadata<NamespaceId>> {
        readDocumentStoreName(name)
        return metadata(
          await provider.create({ namespace: suppliedId ?? id() }, name),
          DocumentIdentities.namespace
        )
      }
    }
    this.bucket = {
      ...common<BucketId, NamespaceId>(2, DocumentIdentities.bucket),
      async create(parent: NamespaceId, name: string, suppliedId?: Id): Promise<NodeMetadata<BucketId>> {
        readDocumentStoreName(name)
        return metadata(
          await provider.create(childLineage(parent, suppliedId ?? id()), name),
          DocumentIdentities.bucket
        )
      }
    }
    this.document = {
      ...common<DocumentId, BucketId>(3, DocumentIdentities.document),
      async create(
        parent: BucketId,
        name: string,
        body: Blob,
        suppliedId?: Id
      ): Promise<NodeMetadata<DocumentId>> {
        readDocumentStoreName(name)
        const node = childLineage(parent, suppliedId ?? id())
        return metadata(await provider.create(node, name, body), DocumentIdentities.document)
      },
      async read(node: DocumentId): Promise<Blob> {
        return await provider.read(node)
      },
      async link(node: DocumentId): Promise<DocumentLink> {
        const expiresAt = toWhen(new Date(Date.now() + linkLifetime))
        return { url: await provider.link(node, expiresAt), expiresAt }
      }
    }
  }
}

/** Validate a node name by the address grammar, failing as a 422 ApiError. */
const readDocumentStoreName = (name: string): void => {
  try {
    Registry.build(name)
  } catch (error) {
    if (error instanceof ValidatorError) throw new ApiError(error.message, 422)
    throw error
  }
}

/** A child's lineage: its parent's lineage extended by its own id. */
const childLineage = (parent: RegistryLineage | null, child: Id): RegistryLineage => {
  if (parent === null) return { namespace: child }
  if (parent.bucket === undefined) return { namespace: parent.namespace, bucket: child }
  return { namespace: parent.namespace, bucket: parent.bucket, entry: child }
}

/** Parse raw text, mapping validation failures to 422; trust an existing Registry path. */
const readDocumentStoreAddress = (address: string | DocumentAddress): DocumentAddress => {
  if (typeof address !== 'string') return address
  try {
    return Registry.parse(address)
  } catch (error) {
    if (error instanceof ValidatorError) throw new ApiError(error.message, 422)
    throw error
  }
}
