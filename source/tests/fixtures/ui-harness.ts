/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Admin browser harness                                                        ║
║ Runs the real Admin entry point against the test backend.                    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Serve Admin with isolated configuration and sign in through its normal form.
Serve the style guide, which needs no backend and no sign-in.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
withAdminBrowser       Run a scenario in a fresh browser session.
withStyleGuideBrowser  Run a scenario against the style guide's dev server.
*/

import { chromium } from 'playwright'
import type { Page } from 'playwright'
import { createServer } from 'vite'
import { makeMemoryBackend, TEST_BACKEND, TEST_CODE } from './memory-backend.ts'
import { UserSamples } from './user-samples.ts'

const ADMIN_ROOT = new URL('../../front/app-admin/', import.meta.url).pathname
const STYLE_GUIDE_ROOT = new URL('../../front/app-style-guide/', import.meta.url).pathname
const TestEnv = {
  VITE_PACKAGE_APP_ID: 'swarmag-app-admin',
  VITE_PACKAGE_TARGET: 'dev',
  VITE_PACKAGE_VERSION: '0.0.0-test',
  VITE_PRODUCT_NAME: 'swarmAg Operations System',
  VITE_APPLICATION_NAME: 'Administration Portal',
  VITE_SUPABASE_EDGE_URL: TEST_BACKEND,
  VITE_SUPABASE_RDBMS_URL: TEST_BACKEND,
  VITE_SUPABASE_PUBLIC_KEY: 'public-test-key',
  VITE_SUPABASE_CLIENT_MODE: 'browser',
  VITE_SERVICE_WORKER_ENABLED: 'false',
  VITE_LOCAL_DB_NAME: 'swarmag-browser-test',
  VITE_DOCUMENT_INBOX_DB_NAME: 'swarmag-browser-attachments',
  VITE_ATTACHMENTS_SERVER_ROOT: 'attachments-test',
  VITE_FIELD_BINDER_SERVER_ROOT: 'binder-test',
  VITE_FIELD_BINDER_INBOX_DB_NAME: 'swarmag-browser-binder-inbox',
  VITE_FIELD_BINDER_DB_NAME: 'swarmag-browser-binder'
}

/** Run a scenario through the real login and Admin shell. */
export const withAdminBrowser = async (
  scenario: (page: Page) => Promise<void>,
  beforeRead?: (table: string) => Promise<void>
): Promise<void> => {
  const scratch = await Deno.makeTempDir({ prefix: 'swarmag-ui-' })
  try {
    const server = await createServer({
      root: ADMIN_ROOT,
      envPrefix: 'SWARMAG_UI_FIXTURE_',
      define: Object.fromEntries(
        Object.entries(TestEnv).map(([key, value]) => [`import.meta.env.${key}`, JSON.stringify(value)])
      ),
      cacheDir: `${scratch}/node_modules/.vite`,
      server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
      logLevel: 'error'
    })
    try {
      await server.listen()
      const address = server.httpServer?.address()
      if (!address || typeof address === 'string') throw new Error('Admin test server has no TCP port.')
      const origin = `http://127.0.0.1:${address.port}`
      const browser = await chromium.launch()
      try {
        const context = await browser.newContext({ baseURL: origin, serviceWorkers: 'block' })
        const backend = makeMemoryBackend(beforeRead)
        await context.route('**/*', async route => {
          const incoming = route.request()
          const url = new URL(incoming.url())
          if (url.origin === origin) return await route.continue()
          if (url.origin !== TEST_BACKEND) return await route.abort('blockedbyclient')
          const response = await backend(
            new Request(url, {
              method: incoming.method(),
              headers: await incoming.allHeaders(),
              body: incoming.postData()
            })
          )
          await route.fulfill({
            status: response.status,
            headers: {
              ...Object.fromEntries(response.headers),
              'access-control-allow-origin': origin,
              'access-control-allow-headers': '*',
              'access-control-allow-methods': 'GET,POST,PATCH,OPTIONS'
            },
            body: await response.text()
          })
        })
        const page = await context.newPage()
        const errors: Error[] = []
        page.on('pageerror', error => errors.push(error))
        page.setDefaultTimeout(8_000)
        try {
          await page.goto(`${origin}/login`)
          await page.getByLabel('Email').fill(UserSamples.administrator.primaryEmail)
          await page.getByRole('button', { name: 'Send Code' }).click()
          await page.getByLabel('Code').fill(TEST_CODE)
          await page.getByRole('button', { name: 'Login' }).click()
          await page.getByRole('navigation', { name: 'Primary actions' }).waitFor()
          await scenario(page)
        } catch (error) {
          const state = await page.locator('body').innerText().catch(() => '')
          throw new AggregateError(
            [error, ...errors],
            `Admin browser scenario failed at ${page.url()}\n${state}`
          )
        }
        if (errors.length) throw new AggregateError(errors, 'Admin reported browser errors.')
      } finally {
        await browser.close()
      }
    } finally {
      await server.close()
    }
  } finally {
    await Deno.remove(scratch, { recursive: true })
  }
}

/** Run a scenario against the style guide, served in development so Solid's diagnostics report. */
export const withStyleGuideBrowser = async (scenario: (page: Page) => Promise<void>): Promise<void> => {
  const scratch = await Deno.makeTempDir({ prefix: 'swarmag-ui-' })
  try {
    const server = await createServer({
      root: STYLE_GUIDE_ROOT,
      envPrefix: 'SWARMAG_UI_FIXTURE_',
      cacheDir: `${scratch}/node_modules/.vite`,
      server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
      logLevel: 'error'
    })
    try {
      await server.listen()
      const address = server.httpServer?.address()
      if (!address || typeof address === 'string') {
        throw new Error('Style guide test server has no TCP port.')
      }
      const origin = `http://127.0.0.1:${address.port}`
      const browser = await chromium.launch()
      try {
        const context = await browser.newContext({ baseURL: origin, serviceWorkers: 'block' })
        await context.route('**/*', async route => {
          const url = new URL(route.request().url())
          if (url.origin === origin) return await route.continue()
          return await route.abort('blockedbyclient')
        })
        const page = await context.newPage()
        const errors: Error[] = []
        page.on('pageerror', error => errors.push(error))
        page.setDefaultTimeout(8_000)
        try {
          await page.goto(origin)
          await scenario(page)
        } catch (error) {
          throw new AggregateError(
            [error, ...errors],
            `Style guide browser scenario failed at ${page.url()}`
          )
        }
        if (errors.length) throw new AggregateError(errors, 'The style guide reported browser errors.')
      } finally {
        await browser.close()
      }
    } finally {
      await server.close()
    }
  } finally {
    await Deno.remove(scratch, { recursive: true })
  }
}
