/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ swarmAg session coordinator                                                  ║
║ Application identity preparation and auth session synchronization.           ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Clears transient task reports on session clear. Owns swarmAg user eligibility
and the auth subscription. Holds the prepared User through UserProvider.
Initialization runs under the shell's Solid mount owner so subscription cleanup
follows application disposal.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
SessionCoordinator  Configure and run application session preparation.
├ serve             Bind the application session services.
├ init              Observe authentication and prepare session data.
└ clear             Discard prepared data and reset the session.
*/

import type { Session } from '@core/stdx'
import { api } from '@front/api/api.ts'
import { batch, onCleanup } from '@solid-js'
import type {
  SessionCoordinatorContract,
  SessionServiceContract
} from '@ux/shell/runtime/session-contracts.ts'
import { UserProvider } from './user-provider.ts'

/** Application-owned identity preparation and auth subscription. */
class AppSessionCoordinator implements SessionCoordinatorContract {
  #services: readonly SessionServiceContract[] = []
  #generation = 0
  #preparing = false

  /** Declare the services needed by this application. */
  serve(...services: SessionServiceContract[]): SessionCoordinatorContract {
    this.#services = services
    return this
  }

  /** Start persisted-session resolution and subscribe under the active mount owner. */
  init(): void {
    void this.#syncSession()
    const unsubscribe = api.Auth.onAuthStateChange(session => void this.#applySession(session))
    onCleanup(() => {
      unsubscribe()
      this.clear()
    })
  }

  /** Clear both application preparation and generic session state. */
  clear(): void {
    this.#generation++
    this.#preparing = false
    batch(() => {
      for (const service of this.#services) service.clear()
      api.BackgroundTasks.clearAll()
      UserProvider.clear()
      api.SessionState.clear()
    })
  }

  /** Resolve the initial session unless auth events or cleanup supersede it. */
  async #syncSession(): Promise<void> {
    const owner = this.#generation
    const session = await api.Auth.getSession()
    if (owner === this.#generation) await this.#applySession(session)
  }

  /** Apply auth identity, then prepare application-specific eligibility and readiness. */
  async #applySession(session: Session | null): Promise<void> {
    if (!session) {
      this.clear()
      return
    }

    batch(() => {
      if (api.SessionState.store.userId !== session.userId) this.clear()
      api.SessionState.setAuth(session.userId)
    })
    if (this.#preparing || UserProvider.id() === session.userId) return

    this.#preparing = true
    const owner = this.#generation
    try {
      const user = await api.Users.get(session.userId)
      if (owner !== this.#generation) return
      if (user.deletedAt !== undefined || user.status !== 'active') {
        try {
          await api.Auth.logout()
        } finally {
          if (owner === this.#generation) this.clear()
        }
        return
      }
      UserProvider.set(user)
      for (const service of this.#services) {
        await service.init()
        if (owner !== this.#generation) return
      }
      api.SessionState.setReady(UserProvider)
    } catch (error) {
      if (owner === this.#generation) {
        batch(() => {
          for (const service of this.#services) service.clear()
          UserProvider.clear()
        })
      }
      throw error
    } finally {
      if (owner === this.#generation) this.#preparing = false
    }
  }
}

/** Shared suite session coordinator. */
export const SessionCoordinator = new AppSessionCoordinator()
