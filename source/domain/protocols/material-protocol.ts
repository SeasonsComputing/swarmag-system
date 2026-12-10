/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Material protocol types                                                      ║
║ Boundary payload contracts for material topic abstractions.                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Defines create and update protocol payload shapes for material abstractions.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
MaterialCreate  Create payload for Material.
MaterialUpdate  Update payload for Material.
*/

import type { CreateFromInstantiable, UpdateFromInstantiable } from '@core/std'
import type { Material } from '@domain/abstractions/material.ts'

/* Material protocol */
export type MaterialCreate = CreateFromInstantiable<Material>
export type MaterialUpdate = UpdateFromInstantiable<Material>
