/** Sidebar gift claim card for Kira Harness exclusive token/request packages. */
import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import type {
  KiraClaimedGiftDetail,
  KiraClaimGiftResult,
  KiraHarnessGiftItem,
  KiraHarnessGiftsResult,
} from '@deepseek-ai/dsh-deepseek-account/types'
import css from './HarnessGiftCard.module.css'

export interface HarnessGiftCardProps {
  readonly signedIn: boolean
  readonly getKiraHarnessGifts?: () => Promise<KiraHarnessGiftsResult>
  readonly claimKiraHarnessGift?: (packageId: string) => Promise<KiraClaimGiftResult>
  readonly onClaimed?: (detail: KiraClaimedGiftDetail) => void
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
        const now = new Date()
        const fallbackEnd = new Date(now.getTime() + Math.max(1, current.durationDays) * 86400_000)
        onClaimed?.(res.claimedPackage ?? {
          packageName: current.name,
          packageType: current.packageType,
          totalTokens: current.tokenAmount,
          totalRequests: current.requestAmount,
          models: current.models,
          durationDays: current.durationDays,
          startAt: now.toISOString(),
          expiresAt: fallbackEnd.toISOString(),
        })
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

const CONFETTI_COLORS = ['#38bdf8', '#4ade80', '#fbbf24', '#f472b6', '#a78bfa', '#fb923c'] as const

const CONFETTI_PIECES = Array.from({ length: 36 }, (_, idx) => ({
  id: idx,
  left: `${(idx * 2.8 + (idx % 5) * 1.7) % 100}%`,
  color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length]!,
  delay: `${(idx % 9) * 0.08}s`,
  dur: `${2.0 + (idx % 6) * 0.25}s`,
  drift: `${(idx % 2 === 0 ? 1 : -1) * (20 + (idx % 5) * 18)}px`,
  rot: `${(idx % 2 === 0 ? 1 : -1) * (360 + (idx % 4) * 180)}deg`,
}))

function formatVnDateTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const mo = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  return `${hh}:${mm} ${dd}/${mo}/${yyyy}`
}

/**
 * Celebratory modal with confetti animation showing the claimed package's quota, models,
 * start/end timestamps, and direct navigation to Settings → Gói tokens.
 * @param props - Claimed package details and modal actions.
 * @returns Portaled celebration modal.
 */
export function GiftClaimedModal({
  detail,
  onClose,
  onOpenPackages,
}: {
  readonly detail: KiraClaimedGiftDetail
  readonly onClose: () => void
  readonly onOpenPackages: () => void
}) {
  const isReq = detail.packageType === 'requests'
  const amountText = formatAmount(isReq ? detail.totalRequests : detail.totalTokens)
  const unitText = isReq ? 'requests' : 'tokens'

  return createPortal(
    <>
      <div className={css.confettiLayer} aria-hidden="true">
        {CONFETTI_PIECES.map(piece => (
          <span
            key={piece.id}
            className={css.confettiPiece}
            style={{
              left: piece.left,
              backgroundColor: piece.color,
              '--delay': piece.delay,
              '--dur': piece.dur,
              '--drift': piece.drift,
              '--rot': piece.rot,
            } as CSSProperties}
          />
        ))}
      </div>
      <div className={css.modalBackdrop} role="dialog" aria-modal="true" onClick={onClose}>
        <div className={css.modalCard} onClick={(e) => { e.stopPropagation() }}>
          <div className={css.modalHeader}>
            <div className={css.celebrateBadge} aria-hidden="true">🎉</div>
            <h3 className={css.modalTitle}>Chúc mừng! Nhận quà thành công</h3>
            <p className={css.modalSubtitle}>{detail.packageName}</p>
          </div>

          <div className={css.modalHighlight}>
            <div className={css.modalAmount}>
              +{amountText} {unitText}
            </div>
            {detail.models.length > 0 && (
              <div className={css.modelsList} style={{ justifyContent: 'center' }}>
                {detail.models.map(modelId => (
                  <span key={modelId} className={css.modelChip}>{modelId}</span>
                ))}
              </div>
            )}
          </div>

          <div className={css.modalDetails}>
            <div className={css.detailRow}>
              <span className={css.detailLabel}>Thời gian bắt đầu</span>
              <span className={css.detailValue}>{formatVnDateTime(detail.startAt)}</span>
            </div>
            <div className={css.detailRow}>
              <span className={css.detailLabel}>Thời gian kết thúc</span>
              <span className={css.detailValue}>{formatVnDateTime(detail.expiresAt)}</span>
            </div>
            <div className={css.detailRow}>
              <span className={css.detailLabel}>Thời hạn sử dụng</span>
              <span className={css.detailValue}>{detail.durationDays} ngày</span>
            </div>
          </div>

          <div className={css.modalActions}>
            <button type="button" className={css.modalBtnSecondary} onClick={onClose}>
              Đóng
            </button>
            <button type="button" className={css.modalBtnPrimary} onClick={onOpenPackages}>
              Đến gói của tôi
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body,
  )
}
