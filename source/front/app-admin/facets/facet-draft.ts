/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Facet drafts                                                                 ║
║ Catalog form drafts and snapshot-based name validation.                      ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Catalog form drafts and snapshot-based name validation.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
FacetForm       Incomplete location and editable name.
├ kind          Bucket or facet.
├ id            Existing entry identity, absent for New.
├ namespace     Chosen namespace, if any.
├ bucket        Chosen parent for a facet, if any.
└ name          Editable catalog name.
FacetDraft      Validated bucket or facet save.
readFacetDraft  Validate and complete a catalog draft.
*/

import type { Id } from '@core/std'
import { Facets } from '@front/api/facets.ts'
import type { FacetEntry } from '@front/api/facets.ts'

/** Editable form values may have an unchosen catalog location. */
export type FacetForm = {
  kind: 'bucket' | 'facet'
  id?: Id
  namespace?: Id
  bucket?: Id
  name: string
}

/** Common validated catalog edit fields. */
type CatalogDraft = { kind: 'bucket' | 'facet'; id?: Id; namespace: Id; name: string }

/** A bucket save always has its parent namespace. */
type BucketDraft = CatalogDraft & { kind: 'bucket' }

/** A facet save always has its namespace and parent bucket. */
type LeafFacetDraft = CatalogDraft & { kind: 'facet'; bucket: Id }

/** Validated inputs for a catalog save. */
export type FacetDraft = BucketDraft | LeafFacetDraft

/** Validate and project the form to a draft whose location is complete. */
export const readFacetDraft = (
  form: FacetForm,
  siblings: readonly FacetEntry[]
): FacetDraft | string => {
  const { namespace, bucket } = form
  if (!namespace) return 'Choose a namespace.'
  const error = Facets.nameError(form.name)
  if (error) return error
  if (siblings.some(entry => entry.id !== form.id && entry.name === form.name)) {
    return 'A sibling already has that name.'
  }
  const base = { id: form.id, namespace, name: form.name }
  if (form.kind === 'bucket') return { ...base, kind: 'bucket' }
  if (!bucket) return 'Choose a bucket.'
  return { ...base, kind: 'facet', bucket }
}
