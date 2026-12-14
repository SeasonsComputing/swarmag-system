/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Browser test backend                                                         ║
║ Serves isolated Supabase responses for Admin browser scenarios.              ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Provides the authenticated administrator and a fresh set of tables per test.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
TEST_BACKEND     Origin intercepted by the browser.
TEST_CODE        Code accepted by test authentication.
makeMemoryBackend  Build an isolated request handler.
*/

import type { Dictionary } from '@core/std'
import { AssetAdapter } from '@domain/adapters/asset-adapter.ts'
import { UserAdapter } from '@domain/adapters/user-adapter.ts'
import { AssetSamples } from './asset-samples.ts'
import { UserSamples } from './user-samples.ts'

/** Origin intercepted by the browser. */
export const TEST_BACKEND = 'https://swarmag-ui.invalid'
/** Code accepted by test authentication. */
export const TEST_CODE = '123456'

/** Build an isolated Supabase request handler. */
export const makeMemoryBackend = (
  beforeRead?: (table: string) => Promise<void>
): (request: Request) => Promise<Response> => {
  const administrator = UserSamples.administrator
  const user = {
    id: administrator.id,
    role: 'authenticated',
    aud: 'authenticated',
    email: administrator.primaryEmail,
    app_metadata: {},
    user_metadata: {},
    created_at: administrator.createdAt
  }
  const first = {
    id: '018cc251-f400-7000-8000-000000000001',
    label: 'Inspect the equipment',
    facets: [],
    notes: [],
    created_at: administrator.createdAt,
    updated_at: administrator.updatedAt
  }
  const tables = new Map<string, Dictionary[]>([
    ['users', [UserAdapter.fromDomain(administrator)]],
    ['facet_catalogs', [{
      id: '01a23e4e-c4d7-7673-aeff-9a2371d84579',
      facets: [],
      created_at: administrator.createdAt,
      updated_at: administrator.updatedAt
    }]],
    ['asset_types', []],
    ['assets', [AssetAdapter.fromDomain(AssetSamples.drone)]],
    ['tasks', [first]],
    ['task_questions', []]
  ])
  return async request => {
    const url = new URL(request.url)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204 })
    if (url.pathname === '/rest/v1/rpc/user_has_access') {
      const input = await request.json()
      return Response.json(input.p_email === user.email)
    }
    if (url.pathname === '/auth/v1/otp') return Response.json({})
    if (url.pathname === '/auth/v1/verify') {
      const input = await request.json()
      if (input.token !== TEST_CODE || input.email !== user.email) {
        return Response.json({ message: 'Invalid test credentials' }, { status: 400 })
      }
      const issued = Math.floor(Date.now() / 1000)
      const token = [
        btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' })),
        btoa(JSON.stringify({ sub: user.id, iat: issued, exp: issued + 3600 })),
        'test'
      ].join('.')
      return Response.json({
        access_token: token,
        refresh_token: 'test',
        token_type: 'bearer',
        expires_in: 3600,
        user
      })
    }
    if (url.pathname === '/auth/v1/user') return Response.json(user)
    if (url.pathname.startsWith('/storage/v1/')) {
      return Response.json({ statusCode: '404', message: 'Object not found' }, { status: 404 })
    }
    const table = url.pathname.split('/').at(-1) ?? ''
    const rows = url.pathname.startsWith('/rest/v1/') && tables.get(table)
    if (!rows) {
      return Response.json({ message: `Unexpected test request: ${request.method} ${url.pathname}` }, {
        status: 501
      })
    }
    if (request.method === 'POST') {
      const row = await request.json() as Dictionary
      rows.push(row)
      return Response.json(row)
    }
    const filter = url.searchParams.get('id')?.slice(3)
    if (request.method === 'PATCH') {
      const row = rows.find(row => row.id === filter)
      if (!row) return Response.json({ code: 'PGRST116', message: 'No record' }, { status: 406 })
      Object.assign(row, await request.json())
      return Response.json(row)
    }
    await beforeRead?.(table)
    const active = url.searchParams.get('deleted_at') === 'is.null'
    const match = rows.filter(row =>
      (!filter || row.id === filter)
      && (!active || !row.deleted_at)
    )
    const single = request.headers.get('accept')?.includes('vnd.pgrst.object')
    if (single && match.length !== 1) {
      return Response.json({ code: 'PGRST116', message: 'Expected one record' }, { status: 406 })
    }
    return Response.json(single ? match[0] : match)
  }
}
