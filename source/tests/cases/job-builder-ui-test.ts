/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job Builder browser test                                                     ║
║ Exercises stored job display and the first Save through the Admin shell.     ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { CustomerSamples } from '../fixtures/customer-samples.ts'
import { JobSamples } from '../fixtures/job-samples.ts'
import { withAdminBrowser } from '../fixtures/ui-harness.ts'

Deno.test('Job Builder opens a hub from the Lister and reloads a new job after Save', async () => {
  const releaseRead = Promise.withResolvers<void>()
  await withAdminBrowser(async page => {
    const customer = CustomerSamples.blueMesaRanch.name
    const hubRequest = page.waitForRequest(request =>
      new URL(request.url()).pathname === '/rest/v1/job_hubs'
    )
    await page.goto('/jobs')
    const lister = page.getByRole('dialog')
    try {
      await hubRequest
      await lister.getByRole('button', { name: 'New', exact: true }).waitFor()
    } finally {
      releaseRead.resolve()
    }
    await lister.getByText(customer, { exact: true }).click()
    await page.waitForURL(`**/jobs/${JobSamples.ranchMappingAssessment.jobId}`)
    const heading = page.getByRole('heading', { name: customer, level: 1 })
    await heading.getByRole('group', { name: customer }).and(page.getByTitle(customer)).waitFor()
    await page.getByRole('group', { name: 'Job status' }).getByText('Cancelled').waitFor()
    await page.getByText('Use the north gate', { exact: true }).waitFor()
    await page.setViewportSize({ width: 640, height: 900 })
    await page.getByRole('heading', { name: 'Materials', exact: true }).waitFor()

    await page.getByRole('button', { name: 'New', exact: true }).click()
    const draftTitle = page.getByRole('heading', { name: 'New Job', level: 1 })
    await draftTitle.waitFor()
    await page.getByRole('button', { name: 'Choose customer', exact: true }).click()
    await page.getByRole('dialog').getByText(customer, { exact: true }).click()
    await draftTitle.waitFor()
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await draftTitle.waitFor({ state: 'hidden' })
    await page.getByRole('heading', { name: customer, level: 1 }).waitFor()
    await page.getByRole('button', { name: 'Initial assessment', exact: true }).waitFor()
  }, table => {
    if (table !== 'job_hubs') return Promise.resolve()
    return releaseRead.promise
  })
})
