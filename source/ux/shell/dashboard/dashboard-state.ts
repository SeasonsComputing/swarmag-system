/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Dashboard state store                                                        ║
║ Reactive dashboard layout state and IndexedDB persistence orchestration.     ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Single source of truth for dashboard header widgets and row/widget layout
state. All dashboard mutations flow through this module and persist through
@core/db/indexeddb.ts --> browser IndexedDB.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
DashboardStoreWidget   Stored widget (Instance)
DashboardStoreWidgets  Stored widget collection
DashboardStoreHeader   Stored header widget strip
DashboardStoreRow      Stored row: header and widgets (Instance)
DashboardStoreView     Stored dashboard view (Instance)
DashboardStateSeed     Dashboard seed data, from JSON
DashboardStateContract Contract for the DashboardState singleton

DashboardState - Dashboard state and mutation methods
├ store          Reactive dashboard view snapshot.
│ ├ settings     Dashboard layout and display settings.
│ ├ header       Header widget strip.
│ └ rows         Dashboard row collection.
├ init(seed)     Hydrate dashboard state from seed or IndexedDB.
├ headerWidgets  Header widget mutation contract.
├ rows           Dashboard row mutation contract.
└ rowWidgets     Row widget mutation contract.

dir: MoveDirection = 'backward' | 'forward'

headerWidgets: DashboardHeaderContract - Header widget mutation contract
├ add(widget)           Create and persist a header widget.
├ update(widget)        Persist header widget updates.
├ remove(id)            Delete header widget.
└ move(id, dir)         Reorder header widgets.

rows: DashboardRowsContract - Dashboard row mutation contract
├ add(row)              Create and persist a dashboard row.
├ remove(id)            Remove row from store and persistence.
└ move(id, dir)         Reorder rows.

rowWidgets: DashboardWidgetsContract - Widget mutation contract
├ add(row, widget)      Create and persist a widget.
├ update(row, widget)   Persist widget updates.
├ remove(row, id)       Delete widget from store and persistence.
└ move(row, id, dir)    Reorder widgets.
*/

import { Config } from '@core/cfg/config.ts'
import { IndexedDb } from '@core/db/indexeddb.ts'
import { djb2hash, id, isDictionary, toId } from '@core/std'
import type { Dictionary, Instance } from '@core/std'
import { ApiError, apiError } from '@core/stdx'
import { createStore, produce } from '@solid-js/store'
import type {
  DashboardRowHeader,
  DashboardSettings,
  DashboardWidget,
  DashboardWidgetSettings
} from '@ux/shell/dashboard/dashboard-contract.ts'

// ───────────────────────────────────────────────────────────────────────────────
// DASHBOARD STATE STORE & CONTRACT
// ───────────────────────────────────────────────────────────────────────────────

/** Dashboard state store  */
export type DashboardStoreWidget = Instance & DashboardWidget
export type DashboardStoreWidgets = { widgets: DashboardStoreWidget[] }
export type DashboardStoreHeader = DashboardStoreWidgets
export type DashboardStoreRow = Instance & DashboardRowHeader & DashboardStoreWidgets
export type DashboardStoreView = Instance & {
  settings: DashboardSettings
  header: DashboardStoreHeader
  rows: DashboardStoreRow[]
}

/** Movement of widgets in the layout */
export type MoveDirection = 'backward' | 'forward'

/** Widget contract */
export interface DashboardWidgetsContract {
  add(rowId: string | null, widget: DashboardWidget): Promise<DashboardStoreWidget>
  update(rowId: string | null, widget: DashboardStoreWidget): Promise<void>
  remove(rowId: string | null, widgetId: string): Promise<void>
  move(rowId: string | null, widgetId: string, direction: MoveDirection): Promise<void>
}

/** Header contract */
export interface DashboardHeaderContract {
  add(widget: DashboardWidget): Promise<DashboardStoreWidget>
  update(widget: DashboardStoreWidget): Promise<void>
  remove(widgetId: string): Promise<void>
  move(widgetId: string, direction: MoveDirection): Promise<void>
}

/** Row contract */
export interface DashboardRowsContract {
  add(row: DashboardRowHeader): Promise<DashboardStoreRow>
  remove(rowId: string): Promise<void>
  move(rowId: string, direction: MoveDirection): Promise<void>
}

/** Dashboard configuration seed data (from json) */
export type DashboardStateSeed = unknown

/** Dashboard reactive state and mutation contract. */
export interface DashboardStateContract {
  store: DashboardStoreView
  init(seed: DashboardStateSeed): Promise<void>
  headerWidgets: DashboardHeaderContract
  rows: DashboardRowsContract
  rowWidgets: DashboardWidgetsContract
}

// ───────────────────────────────────────────────────────────────────────────────
// DASHBOARD STATE IMPLEMENTATION
// ───────────────────────────────────────────────────────────────────────────────

/** Dashboard store */
const DASHBOARD_STORE = 'DashboardStore'
const DASHBOARD_ID = toId('019daa39-2d7c-76fb-877f-495169374178')

/** Initializa local and transient stores */
IndexedDb.registerStore(DASHBOARD_STORE)
const [dashboardStore, setDashboardStore] = createStore<DashboardStoreView>({
  id: '',
  settings: { layout: 'rows' },
  header: { widgets: [] },
  rows: []
})

/** Stored record type — includes seed fingerprint for staleness detection. */
type DashboardRecord = DashboardStoreView & { seedHash: string }

/** Compute a djb2 fingerprint of the seed for change detection. */
const seedFingerprint = (seed: DashboardStateSeed): string => djb2hash(JSON.stringify(seed))

/** Initialize store from db or seed */
async function dashboardInit(seed: DashboardStateSeed): Promise<void> {
  try {
    const db = await IndexedDb.connection()
    const fingerprint = seedFingerprint(seed)
    let record = await db.get(DASHBOARD_STORE, DASHBOARD_ID) as DashboardRecord | undefined
    if (record !== undefined && record.seedHash !== fingerprint) {
      await db.delete(DASHBOARD_STORE, DASHBOARD_ID)
      record = undefined
    }
    if (record === undefined) {
      record = { ...readDashboardStoreView(seed), seedHash: fingerprint }
      await db.put(DASHBOARD_STORE, record)
    }
    setDashboardStore(record)
  } catch (error) {
    if (apiError(error)) Config.fail((error as ApiError).message)
    else Config.fail(`Dashboard init failed: ${IndexedDb.errorToStatus(error)}`)
  }
}

/** Persist dashboard to local store */
async function dashboardSave(): Promise<void> {
  try {
    const idb = await IndexedDb.connection()
    await idb.put(DASHBOARD_STORE, dashboardStore)
  } catch (error) {
    if (apiError(error)) console.error((error as ApiError).message)
    else console.error(`Dashboard init failed: ${IndexedDb.errorToStatus(error)}`)
  }
}

/** Widgets contract provider */
const dashboardWidgets: DashboardWidgetsContract = {
  /** Create and persist a widget, then append to local store. */
  add: async (rowId: string | null, widget: DashboardWidget): Promise<DashboardStoreWidget> => {
    if (rowId && !dashboardStore.rows.some(row => row.id === rowId)) {
      throw new ApiError('Dashboard row not found', 404)
    }
    const storeWidget: DashboardStoreWidget = { id: id(), ...widget }
    setDashboardStore(
      produce(store => {
        const widgets = rowId
          ? store.rows.find(row => row.id === rowId)?.widgets
          : store.header.widgets
        if (!widgets) return

        widgets.push(storeWidget)
      })
    )
    await dashboardSave()
    return storeWidget
  },

  /** Persist widget updates and keep store in sync. */
  update: async (rowId: string | null, widget: DashboardStoreWidget): Promise<void> => {
    setDashboardStore(
      produce(store => {
        const widgets = rowId
          ? store.rows.find(row => row.id === rowId)?.widgets
          : store.header.widgets
        if (!widgets) return

        const index = widgets.findIndex(item => item.id === widget.id)
        if (index < 0) widgets.push(widget)
        else widgets[index] = widget
      })
    )
    await dashboardSave()
  },

  /** Delete widget from store and persistence layer. */
  remove: async (rowId: string | null, id: string): Promise<void> => {
    setDashboardStore(
      produce(store => {
        const widgets = rowId
          ? store.rows.find(row => row.id === rowId)?.widgets
          : store.header.widgets
        if (!widgets) return

        const index = widgets.findIndex(widget => widget.id === id)
        if (index < 0) return
        widgets.splice(index, 1)
      })
    )
    await dashboardSave()
  },

  /** Reorder widgets by swapping positional/sort fields. */
  move: async (rowId: string | null, id: string, direction: MoveDirection): Promise<void> => {
    setDashboardStore(
      produce(store => {
        const widgets = rowId
          ? store.rows.find(row => row.id === rowId)?.widgets
          : store.header.widgets
        if (!widgets) return

        const index = widgets.findIndex(widget => widget.id === id)
        if (index < 0) return

        const target = direction === 'backward' ? index - 1 : index + 1
        if (target < 0 || target >= widgets.length) return

        const [current] = widgets.splice(index, 1)
        widgets.splice(target, 0, current)
      })
    )
    await dashboardSave()
  }
}

/** Header contract provider */
const dashboardHeader: DashboardHeaderContract = {
  add: async (w: DashboardWidget): Promise<DashboardStoreWidget> => await dashboardWidgets.add(null, w),
  update: async (w: DashboardStoreWidget): Promise<void> => await dashboardWidgets.update(null, w),
  remove: async (id: string): Promise<void> => await dashboardWidgets.remove(null, id),
  move: async (id: string, dir: MoveDirection): Promise<void> =>
    await dashboardWidgets.move(null, id, dir)
}

/** Row contract provider */
const dashboardRows: DashboardRowsContract = {
  /** Create and persist a dashboard row, then append to local store. */
  add: async (row: DashboardRowHeader): Promise<DashboardStoreRow> => {
    const storeRow: DashboardStoreRow = { id: id(), ...row, widgets: [] }
    setDashboardStore('rows', produce(rows => rows.push(storeRow)))
    await dashboardSave()
    return storeRow
  },

  /** Remove row from store and persistence; rely on cascading widget cleanup. */
  remove: async (id: string): Promise<void> => {
    setDashboardStore(
      'rows',
      produce(rows => {
        const index = rows.findIndex(row => row.id === id)
        if (index < 0) return
        rows.splice(index, 1)
      })
    )
    await dashboardSave()
  },

  /** Reorder rows by swapping positional/sort fields and persisting changes. */
  move: async (id: string, dir: MoveDirection): Promise<void> => {
    setDashboardStore(
      produce(store => {
        const index = store.rows.findIndex(row => row.id === id)
        if (index < 0) return

        const target = dir === 'backward' ? index - 1 : index + 1
        if (target < 0 || target >= store.rows.length) return

        const [current] = store.rows.splice(index, 1)
        store.rows.splice(target, 0, current)
      })
    )
    await dashboardSave()
  }
}

// ───────────────────────────────────────────────────────────────────────────────
// DASHBOARD JSON -> VIEW CONVERSION
// ───────────────────────────────────────────────────────────────────────────────

/** Validate and convert input to dashboard store */
function readDashboardStoreView(seed: DashboardStateSeed): DashboardStoreView {
  const view = readDashboardDictionary(seed, 'Dashboard view')
  const settings = readDashboardSettings(view['settings'], 'Dashboard view.settings')
  const header = readDashboardDictionary(view['header'], 'Dashboard view.header')
  const rows = readDashboardArray(view['rows'], 'Dashboard view.rows')
  return {
    id: DASHBOARD_ID,
    settings,
    header: { widgets: readDashboardStoreWidgets(header['widgets'], 'Dashboard view.header.widgets') },
    rows: rows.map((r, i) => readDashboardStoreRow(r, `Dashboard view.rows[${i}]`))
  }
}

/** Require an object dictionary. */
function readDashboardDictionary(input: unknown, field: string): Dictionary {
  if (!isDictionary(input)) {
    throw new ApiError(`${field} must be an object`, 400)
  }
  return input
}

/** Require an array value. */
function readDashboardArray(input: unknown, field: string): unknown[] {
  if (!Array.isArray(input)) throw new ApiError(`${field} must be an array`, 400)
  return input
}

/** Require a non-empty string value. */
function readDashboardString(input: unknown, field: string): string {
  if (typeof input !== 'string' || input.trim().length === 0) {
    throw new ApiError(`${field} must be a non-empty string`, 400)
  }
  return input
}

/** Validate one dashboard widget. */
function readDashboardStoreWidget(input: unknown, field: string): DashboardStoreWidget {
  const widget = readDashboardDictionary(input, field)
  const type = readDashboardString(widget['type'], `${field}.type`)
  const settings = readDashboardWidgetSettings(widget['settings'], `${field}.settings`)
  return { id: id(), type, settings }
}

/** Validate dashboard widget settings. */
function readDashboardWidgetSettings(input: unknown, field: string): DashboardWidgetSettings {
  const settings = readDashboardDictionary(input, field)
  const shape = readDashboardString(settings['shape'], `${field}.shape`)
  if (shape !== 'compact' && shape !== 'landscape') {
    throw new ApiError(`${field}.shape must be compact or landscape`, 400)
  }
  return { ...settings, shape }
}

/** Validate a dashboard widget array. */
function readDashboardStoreWidgets(input: unknown, field: string): DashboardStoreWidget[] {
  return readDashboardArray(input, field).map((w, i) => readDashboardStoreWidget(w, `${field}[${i}]`))
}

/** Validate dashboard settings. */
function readDashboardSettings(input: unknown, field: string): DashboardSettings {
  return readDashboardDictionary(input, field)
}

/** Validate one dashboard row. */
function readDashboardStoreRow(input: unknown, field: string): DashboardStoreRow {
  const row = readDashboardDictionary(input, field)
  const size = readDashboardString(row['size'], `${field}.size`)
  if (size !== 'standard' && size !== 'short') {
    throw new ApiError(`${field}.size must be standard or short`, 400)
  }
  const label = readDashboardString(row['label'], `${field}.label`)
  const widgets = readDashboardStoreWidgets(row['widgets'], `${field}.widgets`)
  return { id: id(), size, label, widgets }
}

// ───────────────────────────────────────────────────────────────────────────────
// DASHBOARD STATE
// ───────────────────────────────────────────────────────────────────────────────

/** Dashboard state store singleton. */
export const DashboardState: DashboardStateContract = {
  store: dashboardStore,
  init: dashboardInit,
  headerWidgets: dashboardHeader,
  rows: dashboardRows,
  rowWidgets: dashboardWidgets
}
