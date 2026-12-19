/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job Builder browser test                                                     ║
║ Exercises stored job display and the first Save through the Admin shell.     ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { assert, assertEquals } from '@std/assert'
import { CustomerSamples } from '@tests/fixtures/customer-samples.ts'
import { JobSamples } from '@tests/fixtures/job-samples.ts'
import { withAdminBrowser } from '@tests/fixtures/ui-harness.ts'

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
    await page.getByRole('complementary', { name: 'Notes' }).waitFor({ state: 'hidden' })
    await page.getByRole('button', { name: 'Show notes', exact: true }).click()
    const notes = page.getByRole('dialog', { name: 'Notes', exact: true })
    await notes.getByText('Use the north gate', { exact: true }).waitFor()
    await notes.getByText('JOB', { exact: true }).waitFor()
    const overlay = await notes.locator('[data-app=builder-aside-dialog]').boundingBox()
    assert(overlay && Math.abs(overlay.x) < 1 && Math.abs(overlay.y) < 1, JSON.stringify(overlay))
    assertEquals(overlay.width, 640)
    assertEquals(overlay.height, 900)
    await notes.getByRole('button', { name: 'Close', exact: true }).click()
    await notes.waitFor({ state: 'hidden' })

    await page.getByRole('button', { name: 'New', exact: true }).click()
    const draftTitle = page.getByRole('heading', { name: 'New Job', level: 1 })
    await draftTitle.waitFor()
    await page.getByRole('button', { name: 'Choose customer', exact: true }).click()
    await page.getByRole('dialog').getByText(customer, { exact: true }).click()
    await draftTitle.waitFor()
    const customerDetails = page.getByRole('group', { name: 'Customer', exact: true })
    const change = customerDetails.getByRole('button', { name: 'Change customer' })
    assert(
      await change.evaluate(button => button.parentElement?.textContent?.includes('Blue Mesa Ranch'))
    )
    const services = page.locator('[data-app=job-part-header]').filter({
      has: page.getByRole('heading', { name: 'Services', exact: true })
    })
    const edit = services.getByRole('button', { name: 'Edit', exact: true })
    assertEquals((await edit.innerText()).trim(), 'Edit')
    await page.getByRole('button', { name: 'Book visit', exact: true }).click()
    const confirm = page.getByRole('dialog', { name: 'Save job changes?' })
    await confirm.getByRole('button', { name: 'Cancel' }).click()
    await draftTitle.waitFor()
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await draftTitle.waitFor({ state: 'hidden' })
    await page.getByRole('heading', { name: customer, level: 1 }).waitFor()
    const editAssessment = page.locator('[data-app=job-header-actions]')
      .getByRole('button', { name: 'Edit', exact: true })
    await editAssessment.waitFor()
    await page.locator('[aria-current=step]').filter({ hasText: 'Open' }).waitFor()
    await page.getByRole('button', { name: 'Book visit', exact: true }).click()
    await page.getByRole('alert').filter({ hasText: 'Before booking' }).waitFor()
    await editAssessment.click()
    const manager = page.getByRole('dialog', { name: 'Assessment', exact: true })
    await manager.locator('[data-shell-panel=header-context-title]')
      .filter({ hasText: /^Assessment$/ }).last().waitFor()
    await manager.getByRole('button', { name: 'Next', exact: true }).click()
    await manager.locator('#work-date').click()
    await page.locator('[data-ui=date-day][data-today]').click()
    const workTime = manager.locator('[data-ui=time][aria-labelledby=work-time-label]')
    await workTime.locator('[data-type=hour]').press('ArrowUp')
    await workTime.locator('[data-type=minute]').press('ArrowUp')
    const duration = manager.getByRole('textbox', { name: 'Duration estimate (hours)' })
    await duration.pressSequentially('1.5', { delay: 75 })
    assertEquals(await duration.inputValue(), '1.5')
    await duration.blur()
    assertEquals(await duration.inputValue(), '1.5')
    await manager.getByRole('button', { name: 'Finish', exact: true }).click()
    await manager.waitFor({ state: 'hidden' })
    await page.getByText('1.5 hours', { exact: true }).waitFor()
    await page.getByRole('group', { name: 'Assessment', exact: true })
      .getByText('Unscheduled', { exact: true }).waitFor()
  }, table => {
    if (table !== 'job_hubs') return Promise.resolve()
    return releaseRead.promise
  })
})

Deno.test('Collection search expands and collapses overflow tokens', async () => {
  await withAdminBrowser(async page => {
    await page.setViewportSize({ width: 360, height: 900 })
    await page.goto('/jobs')
    const lister = page.getByRole('dialog', { name: 'Jobs', exact: true })
    await lister.getByRole('button', { name: 'Search', exact: true }).click()
    await lister.getByRole('button', { name: 'Facets', exact: true }).click()
    const facets = page.getByRole('dialog', { name: 'Facets', exact: true })
    await facets.getByText('Status', { exact: true }).click()
    for (
      const status of [
        'Open',
        'Assessing',
        'Planning',
        'Preparing',
        'Executing',
        'Finalizing',
        'Closed',
        'Cancelled'
      ]
    ) {
      await facets.getByText(status, { exact: true }).click()
    }
    await facets.getByRole('button', { name: 'Close', exact: true }).click()
    const expand = lister.getByRole('button', { name: 'Expand facets', exact: true })
    await expand.waitFor()
    const tokens = lister.locator('[data-app=collection-search-tokens]')
    const collapsed = await tokens.evaluate(node => ({
      visibleRows: [
        ...new Set(
          Array.from(node.children)
            .filter(token => !(token as HTMLElement).inert)
            .map(token => token.getBoundingClientRect().top)
        )
      ]
    }))
    assertEquals(collapsed.visibleRows.length, 2)
    await lister.getByRole('textbox', { name: 'Search by customer name' }).fill('Ranch')
    const before = await tokens.evaluate(node => node.parentElement!.clientHeight)
    await expand.click()
    const collapse = lister.getByRole('button', { name: 'Collapse facets', exact: true })
    await collapse.waitFor()
    assertEquals(await collapse.getAttribute('aria-expanded'), 'true')
    const expanded = await tokens.evaluate(node => ({
      content: node.clientHeight,
      reserved: node.parentElement!.clientHeight,
      clipped: node.querySelectorAll('[inert]').length
    }))
    assert(expanded.content > expanded.reserved)
    assertEquals(expanded.reserved, before)
    assertEquals(expanded.clipped, 0)
    await collapse.click()
    await expand.waitFor()
    assertEquals(await expand.getAttribute('aria-expanded'), 'false')
    assert(await tokens.locator('[inert]').count() > 0)
  })
})

Deno.test('Workflow Builder opens its wrapped info panel from the Helm', async () => {
  await withAdminBrowser(async page => {
    await page.setViewportSize({ width: 640, height: 900 })
    await page.goto('/workflows/new')
    await page.getByRole('button', { name: 'Show workflow info', exact: true }).click()
    const info = page.getByRole('dialog', { name: 'Workflow info', exact: true })
    await info.getByRole('button', { name: 'Edit', exact: true }).waitFor()
    await info.getByRole('button', { name: 'Close', exact: true }).click()
    await info.waitFor({ state: 'hidden' })
  })
})
