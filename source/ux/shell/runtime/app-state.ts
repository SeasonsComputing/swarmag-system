/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ App state store                                                              ║
║ Per-app reactive preferences, persisted to IndexedDB.                        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Holds the application's preferences in a reactive store and persists each change
through `Preferences`.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
AppStateStore    - Application preferences (StringDictionary)
AppStateContract - App state singleton contract
AppState         - Singleton API for reading and writing persisted app state values.
├ store            Reactive app-state preference snapshot.
├ init()           Load all preferences from persistent storage.
├ set(key, value)  Persist a preference and refresh reactive cache.
└ clear()          Clear reactive app-state cache.
*/

import { Preferences } from '@core/cli/preferences.ts'
import { toId } from '@core/std'
import type { StringDictionary } from '@core/std'
import { createStore } from '@solid-js'

/** Per application preferences state. */
export type AppStateStore = StringDictionary

/** Contract for the app state singleton and its mutation methods. */
export interface AppStateContract {
  store: AppStateStore
  init: () => Promise<void>
  set: (key: string, value: string) => Promise<void>
  clear: () => void
}

/** App-state object store and stable row identity. */
const APP_STATE_STORE = 'AppStateStore'
const APP_STATE_ID = toId('01a18023-e2d9-7ac0-8652-9f67d97e1c96')

/** Reactive storage */
const [appStateStore, setAppStateStore] = createStore<AppStateStore>({})

/** Persistent storage */
const appStatePrefs = new Preferences(APP_STATE_STORE, APP_STATE_ID)

/** Load application state from preferences into store */
async function initAppState(): Promise<void> {
  const preferences = await appStatePrefs.state()
  setAppStateStore(() => preferences)
}

/** Set preference and persist */
async function setAppStatePreference(key: string, value: string): Promise<void> {
  setAppStateStore(draft => {
    draft[key] = value
  })
  await appStatePrefs.set(key, value)
}

/** Reset cache */
const clearAppState = (): void => setAppStateStore(() => ({}))

/** AppState store singleton */
export const AppState: AppStateContract = {
  store: appStateStore,
  init: initAppState,
  set: setAppStatePreference,
  clear: clearAppState
}
