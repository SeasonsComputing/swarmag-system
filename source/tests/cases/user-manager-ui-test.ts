/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ User Manager browser scenario                                                ║
║ Verifies that an existing User stays open when focus enters the Detail.      ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { assertEquals } from '@std/assert'
import { UserSamples } from '@tests/fixtures/samples.ts'
import { withAdminBrowser } from '@tests/fixtures/ui-harness.ts'

Deno.test('User Manager keeps the selected User open when focus enters the Detail', async () => {
  await withAdminBrowser(async page => {
    const user = UserSamples.administrator
    await page.goto('/users')
    const row = page.getByRole('complementary').getByRole('row').filter({ hasText: user.displayName })
    await row.focus()
    await row.getByText(user.displayName, { exact: true }).click()

    const detail = page.getByRole('dialog').getByRole('main')
    const name = detail.getByRole('textbox', { name: /^Name\b/ })
    const email = detail.getByRole('textbox', { name: /^Email\b/ })
    await page.waitForFunction(() => document.activeElement?.getAttribute('name') === 'displayName')
    assertEquals(await name.inputValue(), user.displayName)
    assertEquals(await email.inputValue(), user.primaryEmail)
    await detail.getByRole('heading', { name: 'User', exact: true }).waitFor()
    const contextTitle = detail.locator('[data-shell-panel=header-context-title]:visible')
    assertEquals(await contextTitle.textContent(), 'Edit')
  })
})
