/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Theme state                                                                  ║
║ Assigned login theme and persisted authenticated theme selection.            ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Uses the HTML-assigned theme until the session is prepared, then applies the
saved AppState preference. Initialize within the application Solid owner.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
ThemeStore          Applied application theme.
ThemeStateContract  Contract for the ThemeState singleton.
ThemeState          Application theme state.
├ store             Reactive applied theme.
├ init()            Capture the assigned theme and follow session preferences.
└ choose(name)      Persist a theme selection through AppState.
*/

import { createEffect } from '@solid-js'
import { createStore } from '@solid-js'
import { AppState } from './app-state.ts'
import { SessionState } from './session-state.ts'

/** Applied application theme. */
export type ThemeStore = { theme: string }

/** Contract for the theme state singleton and its mutation methods. */
export interface ThemeStateContract {
  store: ThemeStore
  init: () => void
  choose: (name: string) => Promise<void>
}

/** Reactive storage */
const [themeStore, setThemeStore] = createStore<ThemeStore>({ theme: '' })

/** Follow session readiness and the saved preference within the Solid owner. */
function initTheme(): void {
  const assigned = document.documentElement.dataset.theme!
  createEffect(
    () => SessionState.isPrepared() ? AppState.store.theme ?? assigned : assigned,
    theme => {
      document.documentElement.dataset.theme = theme
      setThemeStore(draft => {
        draft.theme = theme
      })
    }
  )
}

/** Persist the selected theme; the reactive effect applies it. */
async function chooseTheme(name: string): Promise<void> {
  await AppState.set('theme', name)
}

/** Application theme state. */
export const ThemeState: ThemeStateContract = {
  store: themeStore,
  init: initTheme,
  choose: chooseTheme
}
