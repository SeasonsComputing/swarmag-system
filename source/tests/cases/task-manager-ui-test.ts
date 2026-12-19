/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Task Manager browser scenarios                                               ║
║ Exercises loading, keyboard focus, and editor changes in Admin.              ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { assert, assertEquals } from '@std/assert'
import { withAdminBrowser } from '@tests/fixtures/ui-harness.ts'

Deno.test('Task Manager loads through Admin and saves or discards the intended draft', async () => {
  await withAdminBrowser(async page => {
    await page.goto('/tasks')
    await page.getByText('Inspect the equipment', { exact: true }).waitFor()
    await page.getByRole('complementary').getByRole('button', { name: 'New', exact: true }).click()

    const label = page.getByRole('textbox', { name: /^Label\b/ })
    await label.waitFor()
    const detail = page.getByRole('dialog').getByRole('main')
    const contextTitle = detail.locator('[data-shell-panel=header-context-title]:visible')
    await detail.getByRole('heading', { name: 'Task', exact: true }).waitFor()
    assertEquals(await contextTitle.textContent(), 'New')
    await page.waitForFunction(() => document.activeElement?.getAttribute('name') === 'task-label')
    await label.fill('Discard this draft')
    await page.getByRole('complementary').getByRole('button', { name: 'New', exact: true }).click()
    const confirmation = page.getByRole('dialog', { name: 'Discard unsaved changes?' })
    await confirmation.getByRole('button', { name: 'Discard', exact: true }).click()
    await confirmation.waitFor({ state: 'hidden' })
    assertEquals(await label.inputValue(), '')

    await label.fill('Inspect the spare equipment')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await page.getByText('Created Inspect the spare equipment.', { exact: true }).waitFor()
    await page.reload()
    await page.getByText('Inspect the spare equipment', { exact: true }).waitFor()
    await page.setViewportSize({ width: 640, height: 900 })
    await page.getByText('Inspect the spare equipment', { exact: true }).click()
    await detail.getByRole('heading', { name: 'Task', exact: true }).waitFor()
    assertEquals(await contextTitle.textContent(), 'Edit')
    const copy = page.getByRole('button', { name: 'Copy', exact: true })
    const back = page.getByRole('button', { name: 'Back', exact: true })
    await back.waitFor()
    const copyPosition = await copy.boundingBox()
    const backPosition = await back.boundingBox()
    assert(copyPosition && backPosition && copyPosition.x < backPosition.x)
  })
})

Deno.test('Task Manager replaces the pending list with its loaded rows', async () => {
  const ready = Promise.withResolvers<void>()
  try {
    await withAdminBrowser(async page => {
      await page.goto('/tasks')
      await page.getByLabel('Loading tasks').waitFor()
      ready.resolve()
      await page.getByText('Inspect the equipment', { exact: true }).waitFor()
    }, table => table === 'tasks' ? ready.promise : Promise.resolve())
  } finally {
    ready.resolve()
  }
})
