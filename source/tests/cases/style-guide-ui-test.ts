/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Style guide diagnostics browser scenario                                     ║
║ Every ux/ui control mounts and opens without an unknown Solid diagnostic.    ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { assertEquals } from '@std/assert'
import { withStyleGuideBrowser } from '@tests/fixtures/ui-harness.ts'
import type { Page } from 'playwright'

/** One Solid dev diagnostic: its code and the component its report names. */
type Diagnostic = { code: string; component: string }

// Kobalte 2.1's Select reads its merged props once, in its component bodies, and its TabsList relays the
// selected tab's element through an effect; that report names no component, so it is known by its file.
const KnownDiagnostics: readonly Diagnostic[] = [
  { code: 'EFFECT_RELAY_TEAR', component: 'ux/ui/components/ui-tabs.tsx' },
  { code: 'STRICT_READ_UNTRACKED', component: '<SelectBase>' },
  { code: 'STRICT_READ_UNTRACKED', component: '<Select.Trigger>' },
  { code: 'STRICT_READ_UNTRACKED', component: '<Select.Value>' },
  { code: 'STRICT_READ_UNTRACKED', component: '<Select.Listbox>' }
]

/** Reads a report's headline, `[CODE] … in <Component> …`; one that names no component is known by its `at` file. */
const diagnosticOf = (text: string): Diagnostic | undefined => {
  const [headline, ...rest] = text.split('\n')
  const code = /^\[([A-Z_]+)\]/.exec(headline)?.[1]
  if (code === undefined) return undefined
  const named = / in (<[^>]+>)/.exec(headline)?.[1]
  const at = rest.map(line => line.trim()).find(line => line.startsWith('at '))
  const file = at?.replace(/^at (\.\.\/)*/, '').replace(/:\d+:\d+$/, '')
  return { code, component: named ?? file ?? headline }
}

const isKnown = (diagnostic: Diagnostic): boolean =>
  KnownDiagnostics.some(known =>
    known.code === diagnostic.code && known.component === diagnostic.component
  )

/** Opens each control that mounts its content on demand, then closes it, and steps each editable time. */
const openEach = async (page: Page): Promise<void> => {
  for (const trigger of await page.locator('[aria-haspopup]:visible:not([disabled])').all()) {
    await trigger.click()
    await page.keyboard.press('Escape')
  }
  for (const tab of await page.getByRole('tab', { disabled: false }).all()) await tab.click()
  for (
    const header of await page.locator('[aria-expanded]:visible:not([aria-haspopup]):not([disabled])')
      .all()
  ) {
    await header.click()
  }
  for (
    const segment of await page.locator(
      '[data-ui="time"] [role="spinbutton"]:not([aria-disabled="true"])'
    ).all()
  ) {
    await segment.focus()
    await page.keyboard.press('ArrowUp')
  }
}

Deno.test('Style guide controls mount and open without an unknown Solid diagnostic', async () => {
  await withStyleGuideBrowser(async page => {
    const diagnostics = new Map<string, Diagnostic>()
    page.on('console', message => {
      const diagnostic = diagnosticOf(message.text())
      if (diagnostic) diagnostics.set(`${diagnostic.code} ${diagnostic.component}`, diagnostic)
    })
    await page.getByRole('heading', { name: 'UiButton' }).waitFor()
    await openEach(page)
    const unknown = [...diagnostics.values()].filter(diagnostic => !isKnown(diagnostic))
    assertEquals(unknown, [])
  })
})
