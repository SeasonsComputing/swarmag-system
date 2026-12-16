/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Supabase read client tests                                                   ║
║ Verify read-only requests, query defaults, and view pagination.              ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { makeReadSupabaseClient } from '@core/cli/make-supabase-client.ts'
import { Supabase } from '@core/db/supabase.ts'
import type { Instance } from '@core/std'
import { ApiError, makeAdapter, makeQuery } from '@core/stdx'
import { assert, assertEquals, assertRejects } from '@std/assert'
import { createClient } from '@supabase/client'

type Roster = Instance & { label: string }

const RosterAdapter = makeAdapter<Roster>({ id: ['id'], label: ['name'] })
const RosterQuery = makeQuery({ filter: [RosterAdapter.label], order: [RosterAdapter.id] })
const Rows = [
  { id: '01a30008-0000-7000-8000-000000000001', name: 'First' },
  { id: '01a30008-0000-7000-8000-000000000002', name: 'Second' }
]

Deno.test('Supabase read models expose get and list through a view', async () => {
  const original = Supabase.client
  const requests: Request[] = []
  const sdk = createClient('http://read.test', 'public-key', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init) => {
        const request = new Request(input, init)
        requests.push(request)
        const params = new URL(request.url).searchParams
        const data = params.has('id') ? Rows[0] : params.has('or') ? Rows.slice(1) : Rows
        return Promise.resolve(Response.json(data))
      }
    }
  })
  Supabase.client = () => sdk
  try {
    const client = makeReadSupabaseClient({ view: 'course_rosters', adapter: RosterAdapter })
    assertEquals(Object.keys(client).sort(), ['get', 'list'])
    assertEquals(await client.get(Rows[0].id), { id: Rows[0].id, label: 'First' })

    const first = await client.list({ limit: 1 })
    assertEquals(first.data, [{ id: Rows[0].id, label: 'First' }])
    assert(first.hasMore && first.cursor)
    assertEquals(await client.list({ limit: 1, cursor: first.cursor }), {
      data: [{ id: Rows[1].id, label: 'Second' }],
      hasMore: false,
      cursor: null
    })

    const query = RosterQuery.build({
      where: { label: { in: ['First', 'Second'] } },
      order: { field: 'id', direction: 'desc' }
    })
    await client.list({ query })
    await assertRejects(() => client.list({ query, cursor: first.cursor! }), ApiError)
    assertEquals(requests.length, 4)

    const urls = requests.map(request => {
      assertEquals(request.method, 'GET')
      const url = new URL(request.url)
      assertEquals(url.pathname, '/rest/v1/course_rosters')
      assert(!url.searchParams.has('deleted_at'))
      return url.searchParams
    })
    assertEquals(urls[0].get('id'), `eq.${Rows[0].id}`)
    assertEquals(urls[1].get('order'), 'id.asc')
    assertEquals(urls[1].get('limit'), '2')
    assertEquals(
      urls[2].get('or'),
      `(id.gt."${Rows[0].id}",and(id.eq."${Rows[0].id}",id.gt."${Rows[0].id}"))`
    )
    assertEquals(urls[3].get('name'), 'in.(First,Second)')
    assertEquals(urls[3].get('order'), 'id.desc')
  } finally {
    Supabase.client = original
  }
})
