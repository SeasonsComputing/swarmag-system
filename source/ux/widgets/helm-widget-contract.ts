/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Helm bindings and configuration                                              ║
║ Explicit application behavior and the validated dashboard toolbar.           ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Applications supply command execution/disabled predicates and reactive status
readers; settings supply data only. A toolbar holds commands, actions, and
menus, in order; an action shows its icon, then its label. A menu has a label,
an icon, and one level of commands and status lines; menus do not nest. Its
columns are single by default; double fills the left column first. The
container decides presentation, so no item carries a label mode. Routes start
with /; application commands are adorned with @. Reserved @theme and @tasks
cannot be bound, and @tasks is valid only in the toolbar. Bound commands own
expected failures and retry.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
HelmCommandBinding  Application command execute and optional disabled predicate.
HelmBindings        Optional commands and status reader dictionaries.
HelmToolbar         The Helm's items, in order.
HelmToolbarItem     A toolbar command, action, or menu.
HelmCommand         Command, label, and icon.
HelmAction          Labelled toolbar action: action, label, and icon.
HelmMenu            Label/icon, optional columns, and one level of menu items.
HelmMenuItem        A menu command or status line.
HelmStatus          Status binding name.
readHelmToolbar     Validate settings toolbar against supplied bindings.
*/

import { isDictionary, isNonEmptyString, notValid } from '@core/std'
import type { Dictionary } from '@core/std'

/** Executable application command; expected failures are reported by its owner. */
export type HelmCommandBinding = {
  execute: () => void | Promise<void>
  disabled?: () => boolean
}

/** Executable behavior supplied at the application composition root. */
export type HelmBindings = {
  commands?: Dictionary<HelmCommandBinding>
  status?: Dictionary<() => string>
}

/** The Helm's items, rendered inline and in order. */
export type HelmToolbar = { items: readonly HelmToolbarItem[] }

/** One toolbar item: a command, an action, or a menu. */
export type HelmToolbarItem = HelmCommand | HelmAction | HelmMenu

/** Configured command: a route or an application command. */
export type HelmCommand = { command: string; label: string; icon: string }

/** A page's labelled action: icon at start, then its label. */
export type HelmAction = { action: string; label: string; icon: string }

/** Icon trigger for a titled popover of one level of items. */
export type HelmMenu = {
  label: string
  icon: string
  columns?: 'single' | 'double'
  items: readonly HelmMenuItem[]
}

/** One menu item: a command or a status line. */
export type HelmMenuItem = HelmCommand | HelmStatus

/** Noninteractive text supplied by a reactive status binding. */
export type HelmStatus = { status: string }

/** Validate the configured toolbar and fail before rendering on missing or invalid bindings. */
export const readHelmToolbar = (value: unknown, bindings: HelmBindings): HelmToolbar => {
  for (const [name, binding] of Object.entries(bindings.commands ?? {})) {
    if (!name.startsWith('@') || name.length === 1 || name === '@theme' || name === '@tasks') {
      notValid(`Invalid Helm command binding: ${name}`)
    }
    if (!isDictionary(binding) || typeof binding.execute !== 'function') {
      notValid(`Helm command ${name} requires execute`)
    }
    if (binding.disabled !== undefined && typeof binding.disabled !== 'function') {
      notValid(`Helm command ${name} disabled must be a function`)
    }
  }
  for (const [name, read] of Object.entries(bindings.status ?? {})) {
    if (!isNonEmptyString(name) || typeof read !== 'function') notValid('Invalid Helm status binding')
  }
  const toolbar = readHelmDictionary(value, 'HelmWidget settings.toolbar')
  const items = readHelmItems(toolbar.items, 'HelmWidget settings.toolbar.items')
  return {
    items: items.map((item, index): HelmToolbarItem => {
      const field = `HelmWidget settings.toolbar.items[${index}]`
      const record = readHelmDictionary(item, field)
      if (Object.hasOwn(record, 'items')) return readHelmMenu(record, field, bindings)
      if (Object.hasOwn(record, 'action')) return readHelmAction(record, field, bindings)
      if (Object.hasOwn(record, 'status')) notValid(`${field} status belongs inside a menu`)
      return readHelmCommand(record, field, bindings)
    })
  }
}

// ────────────────────────────────────────────────────────────────────────────
// HELPERS
// ────────────────────────────────────────────────────────────────────────────

/** The fields a command record may carry. */
const HELM_COMMAND_KEYS: readonly string[] = ['command', 'label', 'icon']

/** The fields an action record may carry. */
const HELM_ACTION_KEYS: readonly string[] = ['action', 'label', 'icon']

/** The fields a menu record may carry. */
const HELM_MENU_KEYS: readonly string[] = ['label', 'icon', 'columns', 'items']

/** Parse one menu; its items are commands and status lines, never menus. */
const readHelmMenu = (record: Dictionary, field: string, bindings: HelmBindings): HelmMenu => {
  for (const key of Object.keys(record)) {
    if (!HELM_MENU_KEYS.includes(key)) notValid(`${field} menu cannot have ${key}`)
  }
  const columns = record.columns
  if (columns !== undefined && columns !== 'single' && columns !== 'double') {
    return notValid(`${field}.columns must be 'single' or 'double'`)
  }
  return {
    label: readHelmString(record.label, `${field}.label`),
    icon: readHelmString(record.icon, `${field}.icon`),
    ...(columns === undefined ? {} : { columns }),
    items: readHelmItems(record.items, `${field}.items`).map((child, index): HelmMenuItem => {
      const childField = `${field}.items[${index}]`
      const entry = readHelmDictionary(child, childField)
      if (Object.hasOwn(entry, 'items')) notValid(`${childField} cannot be a nested menu`)
      if (Object.hasOwn(entry, 'action')) notValid(`${childField}.action is not accepted in a menu`)
      const command = Object.hasOwn(entry, 'command')
      if (command === Object.hasOwn(entry, 'status')) {
        notValid(`${childField} needs exactly one command or status`)
      }
      if (command) {
        const item = readHelmCommand(entry, childField, bindings)
        if (item.command === '@tasks') notValid(`${childField} @tasks belongs in the toolbar`)
        if (item.command === '@theme') notValid(`${childField} @theme belongs in the toolbar`)
        return item
      }
      if (Object.keys(entry).length !== 1) notValid(`${childField} status only accepts a binding name`)
      const name = readHelmString(entry.status, `${childField}.status`)
      if (!Object.hasOwn(bindings.status ?? {}, name)) notValid(`Missing Helm status: ${name}`)
      return { status: name }
    })
  }
}

/** Parse one command record; an application command must have a supplied binding. */
const readHelmCommand = (
  record: Dictionary,
  field: string,
  bindings: HelmBindings
): HelmCommand => {
  for (const key of Object.keys(record)) {
    if (!HELM_COMMAND_KEYS.includes(key)) notValid(`${field}.${key} is not accepted`)
  }
  const command = readHelmString(record.command, `${field}.command`)
  readHelmTarget(command, bindings)
  return {
    command,
    label: readHelmString(record.label, `${field}.label`),
    icon: readHelmString(record.icon, `${field}.icon`)
  }
}

/** Parse one toolbar action record; its action is validated exactly like a command. */
const readHelmAction = (
  record: Dictionary,
  field: string,
  bindings: HelmBindings
): HelmAction => {
  for (const key of Object.keys(record)) {
    if (!HELM_ACTION_KEYS.includes(key)) notValid(`${field}.${key} is not accepted`)
  }
  const action = readHelmString(record.action, `${field}.action`)
  if (action === '@theme' || action === '@tasks') notValid(`${field}.action cannot be ${action}`)
  readHelmTarget(action, bindings)
  return {
    action,
    label: readHelmString(record.label, `${field}.label`),
    icon: readHelmString(record.icon, `${field}.icon`)
  }
}

/** A route, a reserved Helm command, or an application command with a supplied binding. */
const readHelmTarget = (target: string, bindings: HelmBindings): void => {
  if (target === '@theme' || target === '@tasks' || target.startsWith('/')) return
  if (!Object.hasOwn(bindings.commands ?? {}, target)) notValid(`Missing Helm command: ${target}`)
}

/** Require a non-empty array of items. */
const readHelmItems = (value: unknown, field: string): readonly unknown[] => {
  if (Array.isArray(value) && value.length > 0) return value
  return notValid(`${field} must be a non-empty array`)
}

/** Require an object dictionary. */
const readHelmDictionary = (value: unknown, field: string): Dictionary => {
  if (isDictionary(value)) return value
  return notValid(`${field} must be an object`)
}

/** Require a non-empty string. */
const readHelmString = (value: unknown, field: string): string => {
  if (isNonEmptyString(value)) return value
  return notValid(`${field} must be a non-empty string`)
}
