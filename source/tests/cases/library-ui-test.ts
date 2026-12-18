/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Library browser scenario                                                     ║
║ Verifies nested Library navigation and sheet dismissal in Admin.             ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { AssetSamples } from '@tests/fixtures/asset-samples.ts'
import { withAdminBrowser } from '@tests/fixtures/ui-harness.ts'

Deno.test('Library opens an asset record, returns to topics, and closes', async () => {
  await withAdminBrowser(async page => {
    await page.goto('/library')
    await page.getByRole('row', { name: 'Assets', exact: true }).click()
    await page.getByRole('row', { name: AssetSamples.drone.label, exact: true }).click()
    await page.getByText('This record has no documents.', { exact: true }).waitFor()

    const up = page.getByRole('button', { name: 'Up', exact: true })
    await up.click()
    await page.getByRole('row', { name: AssetSamples.drone.label, exact: true }).waitFor()
    await up.click()
    await page.getByRole('row', { name: 'Assets', exact: true }).waitFor()

    await page.getByRole('row', { name: 'Assets', exact: true }).click()
    const asset = page.getByRole('row', { name: AssetSamples.drone.label, exact: true })
    await asset.waitFor()
    await page.getByRole('button', { name: 'Close', exact: true }).click()
    await asset.waitFor({ state: 'hidden' })
    await page.waitForURL(url => url.pathname !== '/library')
  })
})
