/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Shell dashboard                                                              ║
║ Data-driven dashboard renderer for shared application shell widgets.         ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Renders the dashboard layout hydrated in DashboardState and resolves widget
type names through the supplied widget registry.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
Dashboard  Shared shell dashboard component.
*/

import { For, Show } from '@solid-js'
import { dynamic } from '@solidjs/web'
import { ShellFrame } from '@ux/shell/runtime/shell-frame.tsx'
import { UiCard } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import type { DashboardStateContract, DashboardStoreWidget } from './dashboard-state.ts'
import type { WidgetComponent, WidgetRegistry } from './widget-contract.ts'

import './dashboard.css'

/** Shared shell dashboard component. */
export const Dashboard = (props: {
  state: DashboardStateContract
  widgets: WidgetRegistry
  footer: () => UiComponent
}): UiComponent => {
  const dashboard = props.state.store
  const widgets = props.widgets

  /** Primary dashboard identity widget in the header. */
  const headerIdentity = () => dashboard.header.widgets[0]

  /** Dashboard header widgets rendered between identity and terminal slots. */
  const headerFields = () => dashboard.header.widgets.slice(1, -1)

  /** Optional terminal dashboard header widget. */
  const headerTerminal = () => {
    const headerWidgets = dashboard.header.widgets
    return headerWidgets.length > 1 ? headerWidgets.at(-1) : undefined
  }

  return (
    <ShellFrame
      header={{
        get brand() {
          return (
            <Show when={headerIdentity()}>{widget => <DashboardWidgetContent widget={widget()} />}</Show>
          )
        },
        get fields() {
          return <For each={headerFields()}>{widget => <DashboardWidgetContent widget={widget} />}</For>
        },
        get toolbar() {
          const widget = headerTerminal()
          return widget ? <DashboardWidgetContent widget={widget} /> : undefined
        }
      }}
      footer={props.footer}
    >
      <div data-shell='dashboard-body'>
        <For each={dashboard.rows}>
          {row => (
            <section data-shell='dashboard-row' data-shell-size={row.size}>
              <h2 data-shell='dashboard-row-label'>{row.label}</h2>
              <div data-shell='dashboard-row-widgets'>
                <For each={row.widgets}>
                  {widget => <DashboardWidget widget={widget} />}
                </For>
              </div>
            </section>
          )}
        </For>
      </div>
    </ShellFrame>
  )

  /** Dashboard widget frame for card-backed body widgets. */
  function DashboardWidget(props: { widget: DashboardStoreWidget }): UiComponent {
    return (
      <div
        data-shell='dashboard-widget'
        data-shell-type={props.widget.type}
        data-shell-shape={props.widget.settings.shape}
      >
        <UiCard decoration='gradient'>
          <DashboardWidgetContent widget={props.widget} />
        </UiCard>
      </div>
    )
  }

  /** Resolve and render the registered component for a dashboard widget. */
  function DashboardWidgetContent(props: { widget: DashboardStoreWidget }): UiComponent {
    const registered = () => widgets[props.widget.type] as WidgetComponent | undefined
    const Widget = dynamic(registered)
    return (
      <Show when={registered()} fallback={<MissingWidget type={props.widget.type} />}>
        <Widget settings={props.widget.settings} />
      </Show>
    )
  }
}

/** Missing widget marker for dashboard seed/catalog drift. */
const MissingWidget = (props: { type: string }): UiComponent => (
  <span data-shell='dashboard-missing-widget'>Missing widget: {props.type}</span>
)
