/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Client genesis                                                               ║
║ Return this client to a fresh install.                                       ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
A server genesis rebuilds the database and Storage but cannot reach a browser.
Client genesis discards everything the client keeps locally, signs out, and
reloads, as if the application were installed anew.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
genesis  Sign out, delete every local database, and reload.
*/

import { AuthSupabaseClient } from '@core/cli/auth-supabase-client.ts'
import { IndexedDb } from '@core/db/indexeddb.ts'

/** Every local database a client keeps, by configuration key. */
const LOCAL_DATABASES = [
  'DOCUMENT_INBOX_DB_NAME',
  'FIELD_BINDER_INBOX_DB_NAME',
  'FIELD_BINDER_DB_NAME',
  'LOCAL_DB_NAME'
] as const

/** Sign out, delete every local database, and reload. */
export const genesis = async (): Promise<void> => {
  await AuthSupabaseClient.logout()
  for (const key of LOCAL_DATABASES) await IndexedDb.delete(key)
  location.reload()
}
