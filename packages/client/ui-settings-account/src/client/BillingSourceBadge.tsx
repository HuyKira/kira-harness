/** Live Kira AI billing source badge mounted in the chat composer dock. */
import { memo, useEffect, useRef, useState } from 'react'
import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { HostObservable, InjectFace, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import type {} from '@deepseek-ai/dsh-api-session-controller/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-session-stats/client'
import type { KiraModelBillingBadge } from '@deepseek-ai/dsh-deepseek-account/types'
import type { AccountSnapshot } from './AccountSection.tsx'
import css from './BillingSourceBadge.module.css'

/** Injected dependencies for the composer live billing badge. */
export interface BillingSourceBadgeInjected {
  hooks: {
    account: HostObservable<AccountSnapshot>
  }
  getActiveModelBillingBadge: (modelId: string, forceRefresh?: boolean) => Promise<KiraModelBillingBadge>
  openSettingsSection: (sectionId: 'packages' | 'account') => void
}

type BillingSourceBadgeProps = PropsRuntime<'conversation.composer.dock'>
  & InjectFace<BillingSourceBadgeInjected>

function variantClass(badge: KiraModelBillingBadge): string {
  if (badge.source === 'package') return css.package ?? ''
  if (badge.source === 'free') return css.free ?? ''
  if (badge.source === 'kira_tokens') return css.kiraTokens ?? ''
  if (badge.onlyUseTokenPackages === true) return css.locked ?? ''
  return css.wallet ?? ''
}

/**
 * Compact clickable badge displaying whether the active model bills against a
 * Kira Token Package, Free quota, Kira Tokens, or VND Wallet. Refreshes on
 * model switch and after each completed turn.
 */
export const BillingSourceBadge = memo(function BillingSourceBadge({
  useProjection,
  useAccount,
  getActiveModelBillingBadge,
  openSettingsSection,
}: BillingSourceBadgeProps) {
  const signedIn = useAccount(state => state.view?.status === 'credential-stored')
  const modelSelection = useProjection('modelSelection')
  const sessionStats = useProjection('sessionStats')
  const modelId = modelSelection?.next?.model ?? ''
  const turns = sessionStats?.turns ?? 0
  const [badge, setBadge] = useState<KiraModelBillingBadge | null>(null)
  const lastTurnsRef = useRef<number>(turns)

  useEffect(() => {
    if (!signedIn || modelId === '') {
      setBadge(null)
      return
    }
    const turnAdvanced = turns !== lastTurnsRef.current
    lastTurnsRef.current = turns
    let cancelled = false
    void getActiveModelBillingBadge(modelId, turnAdvanced).then((res) => {
      if (cancelled) return
      if (res.ok && res.label !== '') setBadge(res)
      else setBadge(null)
    }).catch(() => {
      if (!cancelled) setBadge(null)
    })
    return () => { cancelled = true }
  }, [signedIn, modelId, turns, getActiveModelBillingBadge])

  if (badge === null) return null

  return (
    <Tooltip label={badge.detail ?? badge.label} side="top" delayMs={300} portal>
      <button
        type="button"
        className={`${css.pill ?? ''} ${variantClass(badge)}`}
        data-composer-stat="kira-billing"
        onClick={() => { openSettingsSection(badge.targetSection) }}
      >
        <span className={css.dot} aria-hidden />
        <span className={css.label}>{badge.label}</span>
      </button>
    </Tooltip>
  )
})
