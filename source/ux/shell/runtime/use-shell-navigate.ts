/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Use shell navigate                                                           ║
║ Shell-owned navigation seam over the current route runtime.                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Provides the shell navigation API consumed by shell-adjacent presentation code.
The hook confines router-vendor navigation details to the shell runtime boundary.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
ShellNavigate       Shell-owned route navigation contract.
useShellNavigate()  Return shell navigation functions for component scope.
useShellParam(name) Return one path parameter of the current route, as `$name` declares it.
*/

import type { Accessor } from '@solid-js'
import { useNavigate, useParams } from '@tanstack/solid-router'

/** Shell-owned route navigation contract. */
export type ShellNavigate = {
  redirect: (path: string) => Promise<void>
  replace: (path: string) => Promise<void>
}

/** Return shell navigation functions for component scope. */
export const useShellNavigate = (): ShellNavigate => {
  const navigate = useNavigate()
  return {
    redirect: (path: string): Promise<void> => navigate({ to: path }),
    replace: (path: string): Promise<void> => navigate({ to: path, replace: true })
  }
}

/** Return one path parameter of the current route, as its path declares it (`/workflows/$workflowId`). */
export const useShellParam = (name: string): Accessor<string | undefined> => {
  const params = useParams({ strict: false })
  return () => {
    const value: unknown = Object(params())[name]
    return typeof value === 'string' ? value : undefined
  }
}
