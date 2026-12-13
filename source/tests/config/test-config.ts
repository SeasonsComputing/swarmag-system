/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Test runtime configuration                                                   ║
║ Register Deno environment configuration for shared API tests.                ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Test runtime configuration bootstrap.

Registers Supabase settings and the local database name before API imports.
Environment values win when present. Placeholder fallbacks let bootstrap-only
tests run without an environment; they never reach a network.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
Config       Initialized runtime configuration singleton.
├ init(...)  Initialize configuration once; already invoked by this module.
├ get(name)  Read a registered configuration value.
└ fail(msg)  Terminate on a configuration invariant failure.
*/

import { Config } from '@core/cfg/config.ts'
import { DenoProvider } from '@core/cfg/deno-provider.ts'
import type { StringDictionary } from '@core/std'

const Provider = new DenoProvider()

/** Placeholder values used only when the environment does not supply a key. */
const Fallbacks: StringDictionary = {
  SUPABASE_RDBMS_URL: 'http://localhost:54321',
  SUPABASE_PUBLIC_KEY: 'test-public-key',
  SUPABASE_CLIENT_MODE: 'browser',
  DOCUMENT_INBOX_DB_NAME: 'test-docstore-inbox',
  ATTACHMENTS_SERVER_ROOT: 'offline-attachments',
  FIELD_BINDER_SERVER_ROOT: 'offline-binder',
  FIELD_BINDER_INBOX_DB_NAME: 'test-field-binder-inbox',
  FIELD_BINDER_DB_NAME: 'test-field-binder',
  LOCAL_DB_NAME: 'test-app'
}

Config.init({
  get: name => Provider.get(name) ?? Fallbacks[name],
  fail: message => Provider.fail(message)
}, [
  'SUPABASE_RDBMS_URL',
  'SUPABASE_PUBLIC_KEY',
  'SUPABASE_CLIENT_MODE',
  'DOCUMENT_INBOX_DB_NAME',
  'ATTACHMENTS_SERVER_ROOT',
  'FIELD_BINDER_SERVER_ROOT',
  'FIELD_BINDER_INBOX_DB_NAME',
  'FIELD_BINDER_DB_NAME',
  'LOCAL_DB_NAME'
])

export { Config }
