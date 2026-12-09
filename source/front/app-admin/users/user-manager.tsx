/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ User manager                                                                 ║
║ User management provider.                                                    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Composes the User workbench with its collection, draft state, and Direct writes.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
USERS_QUERY_KEY   TanStack Query cache key for the User collection.
UserManagerProps  Props for the User Manager route workbench.
└ onCancel        Return to the dashboard.
UserManager       User collection and editor host.
*/

import { USER_STATUSES } from '@domain/abstractions/user.ts'
import type { User, UserStatus } from '@domain/abstractions/user.ts'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
import { scopes } from '@front/api/scopes.ts'
import { StatusBadge } from '@front/app/shell/display/status-badge.tsx'
import { makeAttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import type { AttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import { createCollectionSearch, enumIn } from '@front/app/shell/retrieval/collection-search.tsx'
import { onCleanup } from '@solid-js'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import type { AbstractionManagerContract } from '@ux/shell/workbench/abstraction-manager-contract.ts'
import { AbstractionManager } from '@ux/shell/workbench/abstraction-manager.tsx'
import { UiText } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { createUserState, userDraft } from './user-state.ts'
import type { UserDraft } from './user-state.ts'
import { UserStepDetail } from './user-step-detail.tsx'

import './user-manager.css'

/** TanStack Query cache key for the User collection. */
export const USERS_QUERY_KEY = ['users'] as const

/** Props for the User Manager route workbench. */
export type UserManagerProps = {
  onCancel: () => void
}

/** User collection and editor host. */
export const UserManager = (props: UserManagerProps): UiComponent => {
  const scope = scopes.Users.detail
  const search = createCollectionSearch({
    key: USERS_QUERY_KEY,
    client: api.Users,
    build: ({ term, enums }) =>
      queries.Users.search.build({
        search: term,
        where: enumIn('status', USER_STATUSES, enums)
      }),
    placeholder: 'Search by name, email, or phone',
    facets: {
      enums: [{
        field: 'status',
        label: 'Status',
        values: USER_STATUSES,
        color: (value: UserStatus) => value === 'active' ? 'green' : 'gray'
      }]
    }
  })

  let save: AttachmentSave<User, UserDraft>
  const provider: AbstractionManagerContract<User, UserDraft> = {
    formTitle: 'User Manager',
    entityLabel: 'User',
    listColumns: [
      {
        label: 'User',
        render: user => (
          <PanelRowIdentity
            pill={
              <StatusBadge
                color={user.status === 'active' ? 'green' : 'gray'}
                label={UiText.label(user.status)}
              />
            }
            title={user.displayName}
            subtitle={user.primaryEmail}
            annotation={<UserListIdentity user={user} />}
          />
        )
      }
    ],
    list: search.list,
    isListLoading: search.isLoading,
    listError: search.error,
    itemLabel: user => user.displayName,
    refresh: search.refresh,
    search: search.contract,
    create: draft => save.create(draft),
    update: (record, draft) => save.update(record, draft),
    actions: [
      {
        name: 'delete',
        label: 'Delete',
        icon: 'trash',
        confirmation: {
          title: 'Delete user?',
          message: user =>
            `Delete ${user.displayName} and remove their application access? This cannot be undone.`
        },
        handler: async user => {
          await api.Users.delete(user.id)
        }
      },
      {
        name: 'eject',
        label: 'Eject',
        icon: 'circle-backslash',
        confirmation: {
          title: 'Eject user?',
          message: user =>
            `Eject ${user.displayName}? This removes their sign-in identity and marks the user inactive.`
        },
        handler: async user => {
          await api.Users.eject(user.id)
        }
      }
    ],
    detail: user => {
      const state = createUserState(user)
      save = makeAttachmentSave<User, UserDraft>({
        create: draft => api.Users.create(scope.toCreate(draft)),
        update: (user, draft) => api.Users.update(scope.toUpdate(user.id, draft)),
        address: (owner, draft) => ({
          ...draft,
          notes: api.Attachments.Users.address(owner, draft.notes)
        }),
        reconcile: draft => state.setNotes(draft.notes)
      })
      const editorSave = save
      onCleanup(() => {
        void editorSave.discard()
      })
      return {
        steps: [{
          name: 'detail',
          title: 'User details',
          render: context => <UserStepDetail attach={editorSave.stage} context={context} state={state} />
        }],
        draft: () => userDraft(state)
      }
    }
  }

  return (
    <div data-app='users-page'>
      <AbstractionManager provider={provider} onCancel={props.onCancel} />
    </div>
  )
}

/** Supply the User identity's annotation content. */
function UserListIdentity(props: { user: User }): UiComponent {
  return <>{props.user.roles.map(UiText.label).join(', ')}</>
}
