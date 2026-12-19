/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job Builder browser test                                                     ║
║ Exercises stored job display and the first Save through the Admin shell.     ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { instantiable, toId } from '@core/std'
import type { Service } from '@domain/abstractions/service.ts'
import type { Workflow } from '@domain/abstractions/workflow.ts'
import { AssetTypeAdapter } from '@domain/adapters/asset-adapter.ts'
import { FacetCatalogAdapter } from '@domain/adapters/common-adapter.ts'
import { ServiceAdapter } from '@domain/adapters/service-adapter.ts'
import { WorkflowAdapter } from '@domain/adapters/workflow-adapter.ts'
import { assert, assertEquals } from '@std/assert'
import { AssetSamples } from '@tests/fixtures/asset-samples.ts'
import { CustomerSamples } from '@tests/fixtures/customer-samples.ts'
import { FacetSamples } from '@tests/fixtures/facet-samples.ts'
import { JobSamples } from '@tests/fixtures/job-samples.ts'
import { makeMemoryRestBackend, TEST_BACKEND } from '@tests/fixtures/memory-backend.ts'
import { withAdminBrowser } from '@tests/fixtures/ui-harness.ts'
import type { Locator } from 'playwright'

const assertSearchEndsWith = async (dialog: Locator, label: string): Promise<void> => {
  const control = dialog.getByRole('button', { name: label, exact: true })
  await control.waitFor()
  // Clear search, when shown, is the first line's last control.
  const clear = dialog.locator('[data-app=collection-search-clear]')
  const last = await clear.isVisible() ? clear : control
  const action = await last.boundingBox()
  const field = await dialog.locator('[data-app=collection-search-field]').boundingBox()
  assert(action && field)
  const trailingGap = field.x + field.width - action.x - action.width
  assert(trailingGap >= 0 && trailingGap < 12, `${label} is ${trailingGap}px from the field edge`)
}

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
    await manager.getByRole('button', { name: 'Done', exact: true }).click()
    await manager.waitFor({ state: 'hidden' })
    await page.getByText('1.5 hours', { exact: true }).waitFor()
    await page.getByRole('group', { name: 'Assessment', exact: true })
      .getByText('Unscheduled', { exact: true }).waitFor()
  }, table => {
    if (table !== 'job_hubs') return Promise.resolve()
    return releaseRead.promise
  })
})

Deno.test('The facet sheet and record editor share picker navigation and save to their hosts', async () => {
  const [facet] = FacetSamples.aerialSpray.facets
  const service = instantiable<Service>({
    name: 'Ranch mapping',
    sku: 'MAP',
    category: 'aerial-drone-services',
    notes: [],
    facets: [facet]
  })
  const template = instantiable<Workflow>({
    basisId: undefined,
    name: 'Inspect the ranch',
    version: '1.0',
    notes: [],
    facets: [facet]
  })
  const [assetType] = AssetSamples.types
  const backend = makeMemoryRestBackend({
    asset_types: [AssetTypeAdapter.fromDomain(assetType)],
    facet_catalogs: [FacetCatalogAdapter.fromDomain({
      ...FacetSamples.aerialSpray,
      id: toId('01a23e4e-c4d7-7673-aeff-9a2371d84579')
    })],
    services: [ServiceAdapter.fromDomain(service)],
    workflows: [WorkflowAdapter.fromDomain(template)],
    workflow_tasks: [],
    task_questions: []
  })
  await withAdminBrowser(async page => {
    await page.route(
      url =>
        url.origin === TEST_BACKEND
        && /^\/rest\/v1\/(asset_types|facet_catalogs|services|workflows|workflow_tasks|task_questions)$/
          .test(
            url.pathname
          ),
      async route => {
        const request = route.request()
        if (request.method() !== 'GET') return await route.fallback()
        const response = await backend(new Request(request.url(), { headers: request.headers() }))
        await route.fulfill({
          status: response.status,
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
          body: await response.text()
        })
      }
    )
    await page.goto('/jobs')
    await page.getByRole('button', { name: 'New', exact: true }).click()
    const edit = (name: string) =>
      page.locator('[data-app=job-part-header]').filter({
        has: page.getByRole('heading', { name, exact: true })
      }).getByRole('button', { name: 'Edit', exact: true })
    await edit('Services').click()
    const services = page.getByRole('dialog', { name: 'Services', exact: true })
    await services.getByText(service.name, { exact: true }).click()
    await services.getByRole('button', { name: 'Done', exact: true }).click()
    await services.waitFor({ state: 'hidden' })

    const writes: string[] = []
    page.on('request', request => {
      if (
        request.url().startsWith(`${TEST_BACKEND}/rest/v1/`)
        && request.method() !== 'GET' && request.method() !== 'OPTIONS'
      ) {
        writes.push(request.url())
      }
    })
    const openingRead = page.waitForRequest(request =>
      request.method() === 'GET' && new URL(request.url()).pathname === '/rest/v1/workflows'
    )
    await edit('Workflows').click()
    const sheet = page.getByRole('dialog', { name: 'Workflow templates', exact: true })
    const row = sheet.getByRole('row').filter({ hasText: template.name })
    const selected = row.getByRole('img', { name: 'Selected', exact: true })
    const search = sheet.getByRole('button', { name: 'Search', exact: true })
    const input = sheet.getByRole('textbox', { name: 'Search by name or description' })
    const token = sheet.getByRole('button', { name: /^Remove / })
    await row.waitFor()
    assertEquals(new URL((await openingRead).url()).searchParams.has('facets'), false)
    assertEquals(await search.getAttribute('aria-pressed'), 'false')
    await search.click()
    await token.waitFor({ state: 'hidden' })
    await assertSearchEndsWith(sheet, 'Choose facets')
    const facets = page.getByRole('dialog', { name: 'Facets', exact: true })
    const editFacets = async (): Promise<void> => {
      await sheet.getByRole('button', { name: 'Choose facets', exact: true }).click()
      await facets.getByRole('columnheader', { name: 'Namespaces', exact: true }).waitFor()
      await facets.getByRole('row', { name: 'Work', exact: true }).click()
      await facets.getByRole('columnheader', { name: 'Work', exact: true }).waitFor()
      await facets.getByRole('heading', { name: 'Work', exact: true }).waitFor()
      const contextTitle = facets.locator('[data-shell-panel=header-context-title]')
      assertEquals(await contextTitle.textContent(), 'Facets')
      await facets.getByRole('row', { name: 'Method', exact: true }).click()
      await facets.getByRole('columnheader', { name: 'Method', exact: true }).waitFor()
    }
    const aerial = facets.getByRole('row', { name: 'Aerial', exact: true })
    const saveFacets = facets.getByRole('button', { name: 'Done', exact: true })
    const stepCount = facets.locator('[data-app=selection-stepper-count]')
    const facetReads: string[] = []
    page.on('request', request => {
      if (new URL(request.url()).pathname === '/rest/v1/workflows') facetReads.push(request.url())
    })
    await editFacets()
    assert(await saveFacets.isDisabled())
    assertEquals(await saveFacets.getAttribute('aria-label'), 'Done')
    assertEquals(await aerial.getAttribute('aria-selected'), 'false')
    await aerial.click()
    assertEquals(await aerial.getAttribute('aria-selected'), 'true')
    assertEquals(await stepCount.textContent(), '0/1')
    const back = facets.getByRole('button', { name: 'Back', exact: true })
    await back.click()
    await facets.getByRole('row', { name: 'Method', exact: true }).waitFor()
    assertEquals(await stepCount.textContent(), '0/1')
    await back.click()
    await facets.getByRole('row', { name: 'Work', exact: true }).waitFor()
    await back.waitFor({ state: 'hidden' })
    await facets.getByRole('button', { name: 'Close', exact: true }).click()
    await token.waitFor({ state: 'hidden' })
    await editFacets()
    assertEquals(await aerial.getAttribute('aria-selected'), 'false')
    assertEquals(facetReads, [])

    const filteredTemplates = page.waitForRequest(request => {
      const url = new URL(request.url())
      return url.pathname === '/rest/v1/workflows' && url.searchParams.has('facets')
    })
    await aerial.click()
    await saveFacets.click()
    await facets.waitFor({ state: 'hidden' })
    await filteredTemplates
    await token.waitFor()

    const narrowed = page.waitForRequest(request =>
      new URL(request.url()).pathname === '/rest/v1/workflows' && request.url().includes('typed')
    )
    await input.fill('typed search')
    await narrowed
    await search.click()
    await input.waitFor({ state: 'hidden' })
    await row.waitFor()
    await search.click()
    await input.waitFor()
    await token.waitFor()
    assertEquals(await input.inputValue(), 'typed search')
    assertEquals(await search.getAttribute('aria-pressed'), 'true')

    await row.press('Space')
    await selected.waitFor()
    const saveWorkflows = sheet.getByRole('button', { name: 'Done', exact: true })
    assertEquals(await saveWorkflows.getAttribute('aria-label'), 'Done')
    await row.press('Space')
    await selected.waitFor({ state: 'hidden' })
    assertEquals(await saveWorkflows.getAttribute('aria-label'), 'Done')
    await row.press('Space')
    await selected.waitFor()
    await sheet.getByRole('button', { name: 'Close', exact: true }).click()
    await sheet.waitFor({ state: 'hidden' })
    await page.getByText('No workflows added', { exact: true }).waitFor()
    await edit('Workflows').click()
    await row.waitFor()
    await selected.waitFor({ state: 'hidden' })
    await row.click()
    await saveWorkflows.click()
    await sheet.waitFor({ state: 'hidden' })
    await page.getByText(template.name, { exact: true }).waitFor()
    assertEquals(writes, [])
    await edit('Workflows').click()
    await selected.waitFor()

    const assetWrites: string[] = []
    page.on('request', request => {
      if (
        new URL(request.url()).pathname === '/rest/v1/asset_types'
        && ['POST', 'PATCH', 'DELETE'].includes(request.method())
      ) assetWrites.push(request.url())
    })
    await page.goto('/asset-types')
    await page.getByRole('row').filter({ hasText: assetType.label }).click()
    const detail = page.locator('[data-shell-panel=form]')
    const addFacet = detail.getByRole('button', { name: 'Add', exact: true }).first()
    const openInlineFacets = async (): Promise<void> => {
      await addFacet.click()
      await detail.getByRole('columnheader', { name: 'Namespaces', exact: true }).waitFor()
      const contextTitle = detail.locator('[data-shell-panel=header-context-title]:visible')
      assertEquals(await contextTitle.textContent(), 'Facets')
      await detail.getByRole('row', { name: 'Work', exact: true }).click()
      await detail.getByRole('columnheader', { name: 'Work', exact: true }).waitFor()
      await detail.getByRole('row', { name: 'Method', exact: true }).click()
      await detail.getByRole('columnheader', { name: 'Method', exact: true }).waitFor()
    }
    const inlineFacet = detail.getByRole('row', { name: 'Aerial', exact: true })
    const inlineSave = detail.getByRole('button', { name: 'Done', exact: true })
    const inlineBack = detail.getByRole('button', { name: 'Back', exact: true })
    await openInlineFacets()
    assertEquals(await inlineSave.getAttribute('aria-label'), 'Done')
    assert(await inlineSave.isDisabled())
    await inlineFacet.click()
    assertEquals(await inlineSave.getAttribute('aria-label'), 'Done')
    await inlineBack.click()
    await detail.getByRole('columnheader', { name: 'Work', exact: true }).waitFor()
    assertEquals(await inlineSave.getAttribute('aria-label'), 'Done')
    await inlineBack.click()
    await detail.getByRole('columnheader', { name: 'Namespaces', exact: true }).waitFor()
    await inlineBack.click()
    const discard = page.getByRole('dialog', { name: 'Discard unsaved changes?', exact: true })
    await discard.getByRole('button', { name: 'Discard', exact: true }).click()
    await openInlineFacets()
    assertEquals(await inlineFacet.getAttribute('aria-selected'), 'false')
    await inlineFacet.click()
    await inlineSave.click()
    await detail.getByText('Method / Aerial', { exact: true }).waitFor()
    assertEquals(assetWrites, [])
  })
})

Deno.test('Collection search steps through one, two, three, and five rows over the table', async () => {
  await withAdminBrowser(async page => {
    await page.setViewportSize({ width: 360, height: 900 })
    await page.goto('/jobs')
    const lister = page.getByRole('dialog', { name: 'Jobs', exact: true })
    await lister.getByRole('button', { name: 'Search', exact: true }).click()
    const field = lister.locator('[data-app=collection-search-field]')
    const content = lister.locator('[data-app=collection-search-content]')
    const expand = lister.getByRole('button', { name: 'Expand search', exact: true })
    const collapse = lister.getByRole('button', { name: 'Collapse search', exact: true })
    await assertSearchEndsWith(lister, 'Choose facets')
    assertEquals(await field.getAttribute('data-app-rows'), '1')
    await collapse.waitFor({ state: 'hidden' })
    await expand.waitFor({ state: 'hidden' })
    await lister.getByRole('button', { name: 'Choose facets', exact: true }).click()
    const facets = page.getByRole('dialog', { name: 'Facets', exact: true })
    const save = facets.getByRole('button', { name: 'Done', exact: true })
    await facets.getByText('Status', { exact: true }).click()
    await facets.getByRole('row', { name: 'Open', exact: true }).click()
    await facets.getByRole('button', { name: 'Close', exact: true }).click()
    await facets.waitFor({ state: 'hidden' })
    assertEquals(await lister.getByRole('button', { name: 'Remove Status Open' }).count(), 0)
    await lister.getByRole('button', { name: 'Choose facets', exact: true }).click()
    await facets.getByText('Status', { exact: true }).click()
    assert(await save.isDisabled())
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
    assertEquals(await facets.locator('[data-app=selection-stepper-count]').textContent(), '0/8')
    const narrowed = page.waitForRequest(request => {
      const url = new URL(request.url())
      return url.pathname === '/rest/v1/job_hubs' && url.searchParams.has('status')
    })
    await save.click()
    await narrowed
    await collapse.waitFor()
    assertEquals(await field.getAttribute('data-app-rows'), '2')
    await assertSearchEndsWith(lister, 'Expand search')
    const up = await collapse.boundingBox()
    const down = await expand.boundingBox()
    assert(up && down)
    assertEquals(up.x, down.x)
    assert(Math.abs(up.y + up.height - down.y) < 1)
    assert(await content.evaluate(node => node.scrollHeight > node.clientHeight))
    await lister.getByRole('textbox', { name: 'Search by customer name' }).fill('Ranch')
    assertEquals(await field.getAttribute('data-app-rows'), '2')
    const table = lister.getByRole('table')
    const tableBefore = await table.boundingBox()
    const before = await field.boundingBox()
    await expand.click()
    assertEquals(await field.getAttribute('data-app-rows'), '3')
    await expand.click()
    await expand.waitFor({ state: 'hidden' })
    assertEquals(await field.getAttribute('data-app-rows'), '5')
    const expanded = await field.boundingBox()
    assert(before && expanded && expanded.height > before.height)
    assert(tableBefore && expanded.y + expanded.height > tableBefore.y)
    assertEquals((await table.boundingBox())?.y, tableBefore.y)
    for (const rows of ['3', '2', '1']) {
      await collapse.click()
      assertEquals(await field.getAttribute('data-app-rows'), rows)
    }
    await collapse.waitFor({ state: 'hidden' })
    await expand.waitFor({ state: 'hidden' })
    await assertSearchEndsWith(lister, 'Choose facets')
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
