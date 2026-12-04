/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ IndexedDB connection manager                                                 ║
║ Singleton browser database connections with registered object stores.        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Manages IndexedDB connections by configured database name. Upgrades each
database when registered stores or indexes are missing. Maps storage errors
to status.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
IndexedDbStore         Optional store configuration.
├ keyPath              Stored key path; defaults to id.
└ indexes              Named index declarations.
IndexedDbIndex         Index configuration.
├ keyPath              Indexed field or compound fields.
├ unique               Reject duplicate index keys when true.
└ multiEntry           Index each array member when true.
IndexedDb              IndexedDB connection manager.
├ registerStore(...)   Register a store, optional key path, and indexes.
├ connection(dbKey?)   Return the singleton connection for the configured database.
├ delete(dbKey?)       Close the cached connection and delete the configured database.
└ errorToStatus(error) Map standard DOMExceptions to HTTP-style status codes.
*/

import { Config } from '@core/cfg/config.ts'
import type { Dictionary } from '@core/std'
import { deleteDB, type IDBPDatabase, openDB } from '@idb'

/** Index declaration applied during database upgrade. */
export type IndexedDbIndex = {
  keyPath: string | string[]
  unique?: boolean
  multiEntry?: boolean
}

/** Optional store configuration; absent key paths retain the legacy id key. */
export type IndexedDbStore = {
  keyPath?: string | string[]
  indexes?: Dictionary<IndexedDbIndex>
}

/** Internal cache type for named database connections. */
type ConnectionCache = Dictionary<Promise<IDBPDatabase>>

/** Internal registry type for tracking stores per database namespace. */
type StoreRegistry = Dictionary<Dictionary<IndexedDbStore>>

/** IndexedDB connection manager for the configured databases. */
export class IndexedDb {
  /** Internal registry of store names. */
  static #registry: StoreRegistry = {}

  /** Singleton connection instance cache indexed by database name. */
  static #cache: ConnectionCache = {}

  /**
   * Register a store name for the database named by a configuration key.
   * MUST be called during module evaluation before the first connection.
   */
  static registerStore(
    storeName: string,
    specification: IndexedDbStore = {},
    dbKey = 'LOCAL_DB_NAME'
  ): void {
    const dbName = Config.get(dbKey)
    const stores = this.#registry[dbName] ??= {}
    const declared = structuredClone(specification)
    const previous = stores[storeName]

    if (previous !== undefined) {
      if (JSON.stringify(previous) !== JSON.stringify(declared)) {
        Config.fail(`IndexedDB store already registered with another specification: ${storeName}`)
      }
      return
    }
    stores[storeName] = declared
  }

  /** Return the singleton connection for the configured database. */
  static connection(dbKey = 'LOCAL_DB_NAME'): Promise<IDBPDatabase> {
    const name = Config.get(dbKey)

    // 1. If the Promise exists in the Dictionary, return it immediately.
    if (this.#cache[name] !== undefined) return this.#cache[name]

    // 2. Initialize the Promise and store it in the Dictionary.
    const stores = this.#registry[name] ?? {}
    const connectionPromise = this.#openConnection(name, stores)

    this.#cache[name] = connectionPromise
    return connectionPromise
  }

  /** Close the cached connection and delete the configured database. */
  static async delete(dbKey = 'LOCAL_DB_NAME'): Promise<void> {
    const name = Config.get(dbKey)
    const cached = this.#cache[name]
    delete this.#cache[name]
    await cached?.then(db => db.close(), () => undefined)
    await deleteDB(name)
  }

  /** Add missing stores and indexes without replacing existing stores or records. */
  static async #openConnection(
    name: string,
    stores: Dictionary<IndexedDbStore>
  ): Promise<IDBPDatabase> {
    const handleBlocking = () => {
      this.#cache[name]?.then(db => db.close(), () => undefined)
      delete this.#cache[name]
    }

    const db = await openDB(name, undefined, { blocking: handleBlocking })
    let needsUpgrade = false

    try {
      for (const [storeName, specification] of Object.entries(stores)) {
        if (!db.objectStoreNames.contains(storeName)) {
          needsUpgrade = true
          continue
        }

        const tx = db.transaction(storeName)
        const store = tx.objectStore(storeName)

        if (JSON.stringify(store.keyPath) !== JSON.stringify(specification.keyPath ?? 'id')) {
          Config.fail(`IndexedDB key path differs from its declaration: ${storeName}`)
        }

        for (const [indexName, declaration] of Object.entries(specification.indexes ?? {})) {
          if (!store.indexNames.contains(indexName)) {
            needsUpgrade = true
            continue
          }

          const index = store.index(indexName)
          const isValidIndex = JSON.stringify(index.keyPath) === JSON.stringify(declaration.keyPath)
            && index.unique === (declaration.unique ?? false)
            && index.multiEntry === (declaration.multiEntry ?? false)

          if (!isValidIndex) {
            Config.fail(`IndexedDB index differs from its declaration: ${storeName}.${indexName}`)
          }
        }

        await tx.done
      }
    } catch (error) {
      db.close()
      throw error
    }

    if (!needsUpgrade) return db

    const nextVersion = db.version + 1
    db.close()

    return await openDB(name, nextVersion, {
      upgrade(upgradeDb, _oldVersion, _newVersion, tx) {
        for (const [storeName, specification] of Object.entries(stores)) {
          const store = upgradeDb.objectStoreNames.contains(storeName)
            ? tx.objectStore(storeName)
            : upgradeDb.createObjectStore(storeName, { keyPath: specification.keyPath ?? 'id' })

          for (const [indexName, declaration] of Object.entries(specification.indexes ?? {})) {
            if (!store.indexNames.contains(indexName)) {
              store.createIndex(indexName, declaration.keyPath, {
                unique: declaration.unique ?? false,
                multiEntry: declaration.multiEntry ?? false
              })
            }
          }
        }
      },
      blocking: handleBlocking
    })
  }

  /** Utility to map standard DOMExceptions to HTTP-style status codes.  */
  static errorToStatus(error: unknown): number {
    if (error instanceof Error) {
      if (error.name === 'NotFoundError') return 404
      if (error.name === 'ConstraintError') return 409
      if (error.name === 'VersionError') return 500
      if (error.name === 'QuotaExceededError') return 507
    }
    return 500
  }
}
