/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Registry grammar tests                                                       ║
║ Verify path forms, labels, declarations, and offline identity lineage.       ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { id, ValidatorError } from '@core/std'
import { Registry, toDocumentId } from '@core/stdx'
import type { RegistryDeclaration, RegistryPath, RegistrySegment } from '@core/stdx'
import { assert, assertEquals, assertThrows } from '@std/assert'

Deno.test('Registry round-trips every mixed segment form at each depth', () => {
  const ids = [id(), id(), id()]
  const names = [' Services ', 'Application:Type', 'Aerial 日本語.pdf']
  const forms = ids.map((
    id,
    index
  ): readonly RegistrySegment[] => [names[index], { id }, { id, name: names[index] }])
  for (let depth = 1; depth <= 3; depth++) {
    for (let combination = 0; combination < 3 ** depth; combination++) {
      const path: RegistryPath = forms.slice(0, depth).map((form, index) =>
        form[Math.floor(combination / 3 ** index) % 3]
      )
      const text = Registry.format(path)
      assert(Registry.validate(text))
      assertEquals(Registry.parse(text), path)
      const verbose = path.every(segment => typeof segment !== 'string' && 'name' in segment)
      if (verbose) assertEquals(Registry.verbose(path), text)
      else assertThrows(() => Registry.verbose(path), ValidatorError)
    }
  }
})

Deno.test('Registry declarations give offline lineage; stale labels retain canonical matching', () => {
  const Library: RegistryDeclaration<'Chemicals'> = {
    id: id(),
    name: 'Library',
    Chemicals: { id: id(), name: 'Chemicals' }
  }
  const entry = { id: id(), name: 'Label: SDS.pdf' }
  const path = Registry.build(Library, Library.Chemicals, entry)
  const lineage = { namespace: Library.id, bucket: Library.Chemicals.id, entry: entry.id }
  const canonical = `id:${Library.id}/id:${Library.Chemicals.id}/id:${entry.id}`
  assertEquals(Registry.lineage([Library]), { namespace: Library.id })
  assertEquals(Registry.lineage([Library, Library.Chemicals]), {
    namespace: Library.id,
    bucket: Library.Chemicals.id
  })
  assertEquals(Registry.lineage(path), lineage)
  assertEquals(Registry.canonical(path), canonical)
  assertEquals(toDocumentId(Registry.verbose(path)), toDocumentId(canonical))
  assertEquals({ ...toDocumentId(path) }, lineage)
  const renamed = [{ ...Library, name: 'Renamed' }, Library.Chemicals, { ...entry, name: 'Current' }]
  assertEquals(Registry.canonical(renamed), canonical)
  assertEquals(Registry.parse(Registry.verbose(path)), [
    { id: Library.id, name: Library.name },
    Library.Chemicals,
    entry
  ])
  assertThrows(() => Registry.canonical(['Library']), ValidatorError)
  assertThrows(() => Registry.lineage(['Library']), ValidatorError)
  assertThrows(() => toDocumentId([Library, Library.Chemicals]), ValidatorError)
})

Deno.test('Registry normalizes raw ids while retaining the full spelling of labels', () => {
  const value = id()
  const label = ' Mixed:Case 日本語 '
  const raw = `id:${value.toUpperCase()}:${label}`
  assertEquals(Registry.parse(raw), [{ id: value, name: label }])
  assertEquals(Registry.format(Registry.parse(raw)), `id:${value}:${label}`)
  assertEquals(Registry.canonical(Registry.parse(raw)), `id:${value}`)
})

Deno.test('Registry rejects malformed names, reserved prefixes, ids, and path depths', () => {
  const value = id()
  for (
    const text of [
      '',
      ' ',
      '/a',
      'a/',
      'a//b',
      'a/b/c/d',
      'id:',
      'id:bad',
      `id:${value}:`,
      `id:${value}: `,
      `id:${value}suffix`,
      `id:${value}:id:reserved`
    ]
  ) {
    assertEquals(Registry.validate(text), false, text)
    assertThrows(() => Registry.parse(text), ValidatorError)
  }
  for (const name of ['', ' ', 'a/b', 'id:reserved']) {
    assertThrows(() => Registry.build(name), ValidatorError)
    assertThrows(() => Registry.build({ id: value, name }), ValidatorError)
  }
  assertThrows(() => Registry.build('namespace', undefined, 'entry'), ValidatorError)
  assertThrows(() => Registry.format([]), ValidatorError)
  assertThrows(
    () => Registry.lineage([{ id: value }, { id: value }, { id: value }, { id: value }]),
    ValidatorError
  )
})
