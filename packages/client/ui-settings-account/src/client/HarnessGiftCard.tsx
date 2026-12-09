/** Sidebar gift claim card for Kira Harness exclusive token/request packages. */
import { useCallback, useEffect, useState } from 'react'
import type {
  KiraClaimGiftResult,
  KiraHarnessGiftItem,
  KiraHarnessGiftsResult,
} from '@deepseek-ai/dsh-deepseek-account/types'
import css from './HarnessGiftCard.module.css'

export interface HarnessGiftCardProps {
  readonly signedIn: boolean
  readonly getKiraHarnessGifts?: () => Promise<KiraHarnessGiftsResult>
  readonly claimKiraHarnessGift?: (packageId: string) => Promise<KiraClaimGiftResult>
  readonly onClaimed?: (gift: KiraHarnessGiftItem) => void
}

function formatAmount(value: number): string {
  return Math.round(value).toLocaleString('en-US')
}

/**
 * Renders the first unclaimed Kira Harness gift package directly above the sidebar account bar.
 * Automatically advances to the next gift if multiple exclusive gifts are active, and hides once all are claimed.
 * @param props - Sign-in state and host gift RPC callbacks.
 * @returns Gift claim card or null when no gifts are available.
 */
export function HarnessGiftCard({
  signedIn, getKiraHarnessGifts, claimKiraHarnessGift, onClaimed,
}: HarnessGiftCardProps) {
  const [gifts, setGifts] = useState<readonly KiraHarnessGiftItem[]>([])
  const [dismissedIds, setDismissedIds] = useState<ReadonlySet<string>>(() => new Set())
  const [claimingId, setClaimingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadGifts = useCallback(async () => {
    if (!signedIn || getKiraHarnessGifts === undefined) {
      setGifts([])
      return
    }
    try {
      const res = await getKiraHarnessGifts()
      if (res.ok) setGifts(res.gifts)
    } catch {
      // Non-blocking promotional card; ignore transient network errors.
    }
  }, [signedIn, getKiraHarnessGifts])

  useEffect(() => {
    void loadGifts()
    if (!signedIn || getKiraHarnessGifts === undefined) return
    // Re-check every 15 minutes so gifts reappear automatically after 00:00 VN reset.
    const timer = window.setInterval(() => { void loadGifts() }, 15 * 60_000)
    return () => { window.clearInterval(timer) }
  }, [signedIn, getKiraHarnessGifts, loadGifts])

  const visible = gifts.filter(g => !dismissedIds.has(g.id))
  const current = visible[0]
  if (!signedIn || current === undefined) return null

  const isReq = current.packageType === 'requests'
  const amountText = formatAmount(isReq ? current.requestAmount : current.tokenAmount)
  const unitText = isReq ? 'requests' : 'tokens'
  const claiming = claimingId === current.id

  const handleClaim = async () => {
    if (claimKiraHarnessGift === undefined || claiming) return
    setClaimingId(current.id)
    setError(null)
    try {
      const res = await claimKiraHarnessGift(current.id)
      if (res.ok) {
        setGifts(prev => prev.filter(g => g.id !== current.id))
        onClaimed?.(current)
      } else {
        setError(res.error ?? 'Không thể nhận quà.')
      }
    } catch {
      setError('Không thể kết nối đến kiraai.vn.')
    } finally {
      setClaimingId(null)
    }
  }

  return (
    <div className={css.card}>
      <div className={css.topRow}>
        <div className={css.brandRow}>
          <img className={css.logo} src="https://kiraai.vn/images/logo.png" alt="Kira" />
          <span className={css.brandTitle}>
            KIRA AI
            <span className={css.brandSub}>{current.badge || current.name}</span>
          </span>
        </div>
        <div className={css.topRight}>
          {visible.length > 1 && <span className={css.counter}>1/{visible.length}</span>}
          <button
            type="button"
            className={css.closeBtn}
            aria-label="Đóng"
            onClick={() => {
              setError(null)
              setDismissedIds(prev => new Set([...prev, current.id]))
            }}
          >
            ×
          </button>
        </div>
      </div>

      <div className={css.amountRow}>
        <span className={css.amount}>{amountText}</span>
        <span className={css.unit}>{unitText}</span>
      </div>

      {current.models.length > 0 && (
        <div className={css.modelsList}>
          {current.models.map(modelId => (
            <span key={modelId} className={css.modelChip}>{modelId}</span>
          ))}
        </div>
      )}

      <div className={css.bottomRow}>
        <span className={css.meta}>
          {current.durationDays > 0 ? `Hạn dùng: ${current.durationDays} ngày` : ''}
        </span>
        <button
          type="button"
          className={css.claimBtn}
          disabled={claiming}
          onClick={() => { void handleClaim() }}
        >
          {claiming ? '…' : 'Nhận quà'}
        </button>
      </div>

      {error !== null && <div className={css.error} role="alert">{error}</div>}
    </div>
  )
}
