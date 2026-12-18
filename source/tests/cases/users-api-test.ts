/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Users API tests                                                              ║
║ Verify the stage Users CRUD lifecycle and soft-delete contract.              ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
CRUD contract tests for Users API.
Runs through real RLS and edge functions as the seeded Test Administrator;
the session fixture verifies identity and signs out locally after the test.
Runs only when RUN_STAGE_TESTS=1; the stage configuration and API load after it.
*/

import { DenoProvider } from '@core/cfg/deno-provider.ts'
import { ApiError } from '@core/stdx'
import type { UserCreate } from '@domain/protocols/user-protocol.ts'
import { assert, assertEquals, assertRejects } from '@std/assert'
import { StageSession } from '@tests/fixtures/stage-session.ts'

// Stage access is opt-in: configuration loads, and the API imports, only when RUN_STAGE_TESTS=1.
const RUN_STAGE_TESTS = new DenoProvider().get('RUN_STAGE_TESTS') === '1'
if (RUN_STAGE_TESTS) await import('../config/stage-config.ts')

Deno.test({
  name: 'users API supports full CRUD lifecycle with soft delete',
  ignore: !RUN_STAGE_TESTS,
  async fn(context) {
    const { api } = await import('@front/api/api.ts')
    const { scopes } = await import('@front/api/scopes.ts')
    await StageSession.run(async () => {
      if (!api.Users.list) throw new Error('Users API list contract is required for this test')

      const nonce = `${Date.now()}`
      const createInput: UserCreate = {
        roles: ['operations'],
        displayName: `Ops User ${nonce}`,
        primaryEmail: `ops-${nonce}@swarmag.example`,
        phoneNumber: `+1-325-555-${nonce.slice(-4)}`,
        preferredChannel: 'text',
        notes: [],
        status: 'active'
      }

      const created = await api.Users.create(createInput)
      assert(created.id)
      assertEquals(created.displayName, createInput.displayName)
      assertEquals(created.primaryEmail, createInput.primaryEmail)
      assertEquals(created.preferredChannel, createInput.preferredChannel)
      assertEquals(created.notes, createInput.notes)
      assertEquals(created.status, 'active')

      const fetched = await api.Users.get(created.id)
      assertEquals(fetched.id, created.id)
      assertEquals(fetched.primaryEmail, createInput.primaryEmail)
      assertEquals(fetched.preferredChannel, createInput.preferredChannel)
      assertEquals(fetched.notes, createInput.notes)

      const updated = await api.Users.update(scopes.Users.detail.toUpdate(created.id, {
        roles: fetched.roles,
        notes: fetched.notes,
        displayName: `Updated Ops User ${nonce}`,
        primaryEmail: fetched.primaryEmail,
        phoneNumber: fetched.phoneNumber,
        preferredChannel: fetched.preferredChannel,
        status: 'active'
      }))
      assertEquals(updated.id, created.id)
      assertEquals(updated.displayName, `Updated Ops User ${nonce}`)
      assertEquals(updated.status, 'active')

      await context.step('User detail update persists', async () => {
        const stored = await api.Users.get(created.id)
        assertEquals(stored.displayName, updated.displayName)
        assertEquals(stored.status, 'active')
      })

      const deleted = await api.Users.delete(created.id)
      assertEquals(deleted.id, created.id)
      assert(deleted.deletedAt.length > 0)

      const deletedUser = await api.Users.get(created.id)
      assertEquals(deletedUser.id, created.id)
      assertEquals(deletedUser.deletedAt, deleted.deletedAt)
      assertEquals(deletedUser.displayName, updated.displayName)
      assertEquals(deletedUser.status, 'active')

      const updateError = await assertRejects(
        () =>
          api.Users.update(scopes.Users.detail.toUpdate(created.id, {
            ...updated,
            displayName: 'Cannot update deleted User'
          })),
        ApiError
      )
      assertEquals(updateError.status, 404)
      const deleteError = await assertRejects(() => api.Users.delete(created.id), ApiError)
      assertEquals(deleteError.status, 404)
      assertEquals(await api.Users.get(created.id), deletedUser)

      const listed = await api.Users.list({ limit: 100 })
      assertEquals(listed.data.some(user => user.id === created.id), false)
    })
  }
})
