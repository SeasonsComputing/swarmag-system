/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Registry catalog contract                                                    ║
║ Common exact-level operations for catalogs addressed by Registry paths.      ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Declares the operations shared by Registry catalogs. Each catalog owns its
identities, metadata, persistence, and level-specific creation operations.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
RegistryCatalogContract  Operations for one exact catalog level.
├ get                    Read metadata by identity.
├ find                   Match names within a parent, including ambiguity.
├ list                   Read direct children.
├ resolve                Resolve a path at this level; ambiguous names fail.
├ update                 Rename a node.
└ delete                 Remove a node under the catalog's deletion rules.
*/

import type { DeleteResult } from './api-contracts.ts'
import type { RegistryPath } from './registry-grammar.ts'

/** Shared operations; creation and metadata belong to each catalog. */
export interface RegistryCatalogContract<
  Self,
  Metadata extends { id: Self; name: string },
  Parent = void
> {
  get(id: Self): Promise<Metadata>
  find(parent: Parent, name: string): Promise<readonly Metadata[]>
  list(parent: Parent): Promise<readonly Metadata[]>
  resolve(path: string | RegistryPath): Promise<Metadata>
  update(id: Self, name: string): Promise<Metadata>
  delete(id: Self): Promise<DeleteResult>
}
