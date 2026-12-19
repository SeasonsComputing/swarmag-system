/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Helm widget maker                                                            ║
║ Bound toolbar commands, titled menus, and the Tasks menu.                    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Binds application behavior without importing application APIs. The toolbar
renders its items inline and in order: a command as its icon, named and titled
by its label; an action as its icon, then its visible label; a menu as its
icon, the trigger of a popover headed by its label, then its commands and
status lines. The @theme item is a menu of the configured
themes, its trigger the current theme's glyph. The @tasks item is a menu whose
items are the current reports, or an empty state while none exist; it closes
when the last one clears. Popovers are mutually exclusive and commands close before
execution. Status readers and disabled predicates stay reactive. Expected
command failures belong to the operation; unexpected async rejections are
observed and raised as programming errors, never converted into task reports.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
makeHelmWidget  Bind commands/status and return a dashboard widget component.
*/

import { isNonEmptyString, notValid } from '@core/std'
import type { Dictionary } from '@core/std'
import { createEffect, createMemo, createSignal, For } from '@solid-js'
import type { WidgetComponent } from '@ux/shell/dashboard/widget-contract.ts'
import { BackgroundTasks } from '@ux/shell/runtime/background-tasks.ts'
import { ThemeState } from '@ux/shell/runtime/theme-state.ts'
import { useShellNavigate } from '@ux/shell/runtime/use-shell-navigate.ts'
import { UiActionButton, UiLayout, UiPopover, UiText } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { BackgroundTaskList } from './background-task-list.tsx'
import { readHelmToolbar } from './helm-widget-contract.ts'
import type {
  HelmAction,
  HelmBindings,
  HelmCommand,
  HelmMenu,
  HelmMenuItem,
  HelmToolbarItem
} from './helm-widget-contract.ts'

import './helm-widget.css'

/** Presentation and content of a menu popover. */
type HelmMenuSpec = {
  icon: string
  disabled: () => boolean
  columns?: HelmMenu['columns']
  content: () => UiComponent
  status?: () => UiComponent
}

/** Bind application behavior; an empty binding preserves the generic default. */
export const makeHelmWidget = (bindings: HelmBindings): WidgetComponent =>
(
  props: { settings: Dictionary }
): UiComponent => {
  const navigate = useShellNavigate()
  let navigation!: HTMLElement
  const [open, setOpen] = createSignal<HelmToolbarItem | undefined>()
  const changeOpen = (surface: HelmToolbarItem, value: boolean): void => {
    if (value) setOpen(surface)
    else if (open() === surface) setOpen(undefined)
  }
  const hasReports = () => Object.keys(BackgroundTasks.store).length > 0
  const isTasks = (item: HelmToolbarItem): boolean => 'command' in item && item.command === '@tasks'
  // An open Tasks menu closes when its last report clears; opened empty, it shows its empty state.
  createEffect(() => [hasReports(), open()] as const, ([has, surface], previous) => {
    const had = previous?.[0]
    if (!had || has || surface === undefined || !isTasks(surface)) return
    setOpen(undefined)
    queueMicrotask(() => {
      const target = navigation.querySelector<HTMLButtonElement>('button:not([disabled])') ?? navigation
      target.focus()
    })
  })
  const toolbar = createMemo(() => readHelmToolbar(props.settings.toolbar, bindings))
  const themes = createMemo(() => {
    const isTheme = (item: HelmToolbarItem | HelmMenuItem) =>
      'command' in item && item.command === '@theme'
    const hasTheme = toolbar().items.some(item =>
      'items' in item ? item.items.some(isTheme) : isTheme(item)
    )
    if (!hasTheme) return []
    const value = props.settings.themes
    if (!Array.isArray(value) || value.length === 0 || !value.every(isNonEmptyString)) {
      return notValid('HelmWidget settings.themes must be a non-empty string array')
    }
    return value
  })
  const commandKey = (item: HelmCommand | HelmAction): string =>
    'action' in item ? item.action : item.command
  const disabled = (action: HelmCommand | HelmAction) =>
    bindings.commands?.[commandKey(action)]?.disabled?.() ?? false
  const themeIcon = (name: string): string =>
    name === 'dark' ? 'moon' : name === 'light' ? 'sun' : 'color-wheel'
  const icon = (action: HelmCommand | HelmAction) =>
    commandKey(action) === '@theme' ? themeIcon(ThemeState.store.theme) : action.icon
  const chooseTheme = async (name: string): Promise<void> => {
    setOpen(undefined)
    await ThemeState.choose(name)
  }
  const execute = (action: HelmCommand | HelmAction): void => {
    if (disabled(action)) return
    setOpen(undefined)
    queueMicrotask(() => {
      if (disabled(action)) return
      const key = commandKey(action)
      const pending = key.startsWith('/')
        ? navigate.redirect(key)
        : bindings.commands![key].execute()
      Promise.resolve(pending).catch(error => {
        queueMicrotask(() => {
          throw error
        })
      })
    })
  }
  const menuItem = (item: HelmMenuItem): UiComponent => {
    if ('status' in item) {
      return <span data-widget='helm-menu-status'>{bindings.status![item.status]()}</span>
    }
    return (
      <UiActionButton
        align='start'
        disabled={disabled(item)}
        icon={icon(item)}
        label={item.label}
        labelMode='visible'
        onClick={() => execute(item)}
      />
    )
  }
  const menuCommands = (items: readonly HelmMenuItem[], columns?: HelmMenu['columns']): UiComponent => {
    const commands = items.filter(item => !('status' in item))
    if (columns !== 'double') return <For each={commands}>{menuItem}</For>
    const midpoint = Math.ceil(commands.length / 2)
    return (
      <For each={[commands.slice(0, midpoint), commands.slice(midpoint)]}>
        {column => (
          <UiLayout variant='block-fit' gap='tight'>
            <For each={column}>{menuItem}</For>
          </UiLayout>
        )}
      </For>
    )
  }
  const menu = (surface: HelmToolbarItem, spec: HelmMenuSpec): UiComponent => (
    <UiPopover
      surface='liquid'
      trigger={{
        density: 'dense',
        get icon() {
          return spec.icon
        },
        label: surface.label,
        title: surface.label
      }}
      disabled={spec.disabled()}
      open={open() === surface}
      onOpenChange={value => changeOpen(surface, value)}
    >
      <UiLayout variant='block-fit' data-widget='helm-menu' data-widget-columns={spec.columns}>
        <span data-widget='helm-menu-title'>{surface.label}</span>
        <UiLayout variant='block-fit' gap='tight' data-widget='helm-menu-list'>
          {spec.content()}
        </UiLayout>
        {spec.status?.()}
      </UiLayout>
    </UiPopover>
  )

  return (
    <nav ref={navigation} tabindex={-1} aria-label='Primary actions' data-widget='helm-widget'>
      <UiLayout variant='inline-fit'>
        <For each={toolbar().items}>
          {item =>
            'items' in item
              ? menu(item, {
                icon: item.icon,
                disabled: () => false,
                columns: item.columns,
                content: () => menuCommands(item.items, item.columns),
                status: () => (
                  <For each={item.items.filter(child => 'status' in child)}>
                    {child => menuItem(child)}
                  </For>
                )
              })
              : isTasks(item)
              ? menu(item, {
                icon: 'update',
                disabled: () => false,
                content: () => <BackgroundTaskList />
              })
              : 'command' in item && item.command === '@theme'
              ? menu(item, {
                get icon() {
                  return icon(item)
                },
                disabled: () => false,
                content: () => (
                  <For each={themes()}>
                    {name => (
                      <UiActionButton
                        align='start'
                        icon={themeIcon(name)}
                        label={UiText.label(name)}
                        labelMode='visible'
                        onClick={() => chooseTheme(name)}
                      />
                    )}
                  </For>
                )
              })
              : 'action' in item
              ? (
                <UiActionButton
                  density='dense'
                  align='end'
                  decoration='ring'
                  icon={icon(item)}
                  label={item.label}
                  labelMode='visible'
                  title={item.label}
                  disabled={disabled(item)}
                  onClick={() => execute(item)}
                />
              )
              : (
                <UiActionButton
                  density='dense'
                  icon={icon(item)}
                  label={item.label}
                  title={item.label}
                  disabled={disabled(item)}
                  onClick={() => execute(item)}
                />
              )}
        </For>
      </UiLayout>
    </nav>
  )
}
