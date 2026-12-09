/** Permanent session deletion confirmation dialog. */
import { useCallback, useState } from 'react'
import { Button, Modal } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { SnapshotSelectorHook } from '@deepseek-ai/dsh-client-store'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { WorkspaceKey } from '../locales.ts'
import browserCss from '../rows/WorkspaceBrowser.module.css'

/** Pending permanent session deletion request held in the plugin overlay store. */
export interface SessionDeleteConfirmRequest {
  readonly sessionId: SessionId
  readonly displayTitle: string
}

/** Host operations injected into {@link SessionDeleteConfirmDialog}. */
export interface SessionDeleteConfirmInjected {
  readonly hooks: {
    readonly deleteRequest: {
      readonly getSnapshot: () => SessionDeleteConfirmRequest | null
      readonly subscribe: (listener: () => void) => () => void
    }
  }
  readonly settleSessionDelete: () => void
  readonly deleteSession: (sessionId: SessionId) => Promise<void>
}

export interface SessionDeleteConfirmProps extends Omit<SessionDeleteConfirmInjected, 'hooks'> {
  readonly useDeleteRequest: SnapshotSelectorHook<SessionDeleteConfirmRequest | null>
  readonly t: (key: WorkspaceKey | 'close' | 'cancel', params?: Record<string, string | number>) => string
}

/**
 * Confirmation modal for permanently deleting a session from disk and workspace state.
 * @param props - Injected request hook, delete action, settlement callback, and translator.
 * @returns The open confirmation dialog, or null when idle.
 */
export function SessionDeleteConfirmDialog({
  useDeleteRequest, settleSessionDelete, deleteSession, t,
}: SessionDeleteConfirmProps) {
  const request = useDeleteRequest(pending => pending)
  if (request === null) return null
  return (
    <DeleteConfirmForm
      key={request.sessionId}
      request={request}
      deleteSession={deleteSession}
      onSettle={settleSessionDelete}
      t={t}
    />
  )
}

function DeleteConfirmForm({ request, deleteSession, onSettle, t }: {
  request: SessionDeleteConfirmRequest
  deleteSession: SessionDeleteConfirmInjected['deleteSession']
  onSettle: () => void
  t: SessionDeleteConfirmProps['t']
}) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const close = useCallback((): void => {
    if (deleting) return
    onSettle()
  }, [deleting, onSettle])
  const confirm = useCallback((): void => {
    setDeleting(true)
    setError(null)
    deleteSession(request.sessionId).then(() => {
      setDeleting(false)
      onSettle()
    }).catch((reason: unknown) => {
      setDeleting(false)
      setError(reason instanceof Error ? reason.message : String(reason))
    })
  }, [deleteSession, onSettle, request.sessionId])

  return (
    <Modal
      open
      onClose={close}
      closeLabel={t('close')}
      title={t('deleteSession.title')}
      description={t('deleteSession.desc', { title: request.displayTitle })}
      footer={(
        <>
          <Button variant="outline" disabled={deleting} onClick={close}>{t('cancel')}</Button>
          <Button
            variant="outline"
            className={browserCss.deleteAction}
            disabled={deleting}
            onClick={confirm}
          >
            {deleting ? t('deleteSession.deleting') : t('deleteSession.confirm')}
          </Button>
        </>
      )}
    >
      {error !== null && <p role="alert" style={{ margin: 0, fontSize: 12, color: 'var(--dsw-alias-label-danger, #f87171)' }}>{error}</p>}
    </Modal>
  )
}
