/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Shell compiler                                                               ║
║ TanStack route compilation for declared application shells.                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Compiles declared application shells and shell routes into TanStack router
routes. Keeps route compilation separate from runtime bootstrap and shell
declaration factories.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
compileApplicationRoutes  Compile an application declaration into a route tree.
*/

import { onSettled } from '@solid-js'
import { type AnyRoute, createRootRoute, createRoute } from '@tanstack/solid-router'
import { UiDialog } from '@ux/ui'
import { ShellRedirect } from './shell-navigate.tsx'
import type {
  Shell,
  ShellApplication,
  ShellOverlayOptions,
  ShellOverlayView,
  ShellRoute,
  ShellTransition
} from './shell.ts'
import { type ShellNavigate, useShellNavigate } from './use-shell-navigate.ts'

/** Compile an application declaration into a TanStack route tree. */
export const compileApplicationRoutes = (application: ShellApplication): AnyRoute => {
  const rootRoute = createRootRoute()
  return rootRoute.addChildren(
    application.shells.map((shell, index) => compileShell(rootRoute, shell, index))
  )
}

/** Compile one shell instance as a pathless TanStack layout route. */
const compileShell = (rootRoute: AnyRoute, shell: Shell, index: number): AnyRoute => {
  const ShellComponent = shell.component
  const shellRoute = createRoute({
    getParentRoute: () => rootRoute,
    id: `shell-${index}`,
    component: () => <ShellComponent />
  })
  return shellRoute.addChildren(shell.routes.map(route => compileRoute(shellRoute, route)))
}

/** Compile one declared route beneath its owning shell layout route. */
const compileRoute = (parentRoute: AnyRoute, route: ShellRoute): AnyRoute => {
  return createRoute({
    getParentRoute: () => parentRoute,
    path: route.path,
    component: routeComponent(route)
  })
}

/** Compile one declared route to its route component. */
const routeComponent = (route: ShellRoute) => {
  switch (route.kind) {
    case 'index': {
      return () => null
    }
    case 'page': {
      const PageComponent = route.component
      return () => <PageComponent />
    }
    case 'overlay': {
      return () => (
        <ShellOverlayRoute
          component={route.component}
          options={route.options}
        />
      )
    }
    case 'redirect': {
      return () => <ShellRedirect to={route.destination} />
    }
    case 'transition': {
      return () => <ShellTransitionRoute transition={route} />
    }
  }
}

/** Route component that supplies shared close navigation to shell overlays. */
const ShellOverlayRoute = (props: {
  component: ShellOverlayView
  options: ShellOverlayOptions
}) => {
  const navigate = useShellNavigate()
  const OverlayComponent = props.component

  /** Close the overlay route by navigating back to the shell root. */
  const close = (): void => {
    void navigate.redirect('/')
  }

  /** Converts dialog dismissal into route navigation. */
  const onOpenChange = (open: boolean): void => {
    if (!open) close()
  }

  return (
    <UiDialog
      open
      label={props.options.label}
      size={props.options.size}
      surface={props.options.surface}
      dismissible={props.options.dismissible}
      onOpenChange={onOpenChange}
    >
      <OverlayComponent onCancel={close} />
    </UiDialog>
  )
}

/** Headless route component that runs a transition before navigating to its destination. */
const ShellTransitionRoute = (props: { transition: ShellTransition }) => {
  const navigate = useShellNavigate()
  onSettled(() => void runShellTransition(props.transition, navigate))
  return null
}

/** Run transition work and always navigate to its declared destination. */
async function runShellTransition(
  transition: ShellTransition,
  navigate: ShellNavigate
): Promise<void> {
  try {
    await transition.run()
  } catch (error) {
    console.error('[shell-transition] transition failed', error)
  } finally {
    await navigate.replace(transition.destination)
  }
}
