/** Token packages settings section mirroring https://kiraai.vn/my-packages/. */
import { useCallback, useEffect, useState } from 'react'
import type {
  KiraDeletePackageResult,
  KiraPackagesResult,
  KiraTogglePackagesModeResult,
  KiraTokenPackageItem,
} from '@deepseek-ai/dsh-deepseek-account/types'
import type { AccountSnapshot } from './AccountSection.tsx'
import type { PackagesKey } from './packages-locales.ts'
import styles from './PackagesSection.module.css'

/** Host operations injected into {@link PackagesSection}. */
export interface PackagesSectionInjected {
  readonly hooks: {
    readonly account: {
      readonly getSnapshot: () => AccountSnapshot
      readonly subscribe: (listener: () => void) => () => void
    }
  }
  readonly getKiraPackages: () => Promise<KiraPackagesResult>
  readonly toggleKiraOnlyUsePackages: (enabled: boolean) => Promise<KiraTogglePackagesModeResult>
  readonly deleteKiraPackage: (packageId: string) => Promise<KiraDeletePackageResult>
  readonly showLogin: (visible: boolean) => void
  readonly isVietnamese: () => boolean
}

export interface PackagesSectionProps extends Omit<PackagesSectionInjected, 'hooks'> {
  readonly useAccount: <R>(selector: (snapshot: AccountSnapshot) => R) => R
  readonly active?: boolean
  readonly t: (key: PackagesKey, params?: Record<string, string | number>) => string
}

function formatDateTime(iso: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const mo = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  return `${hh}:${mm} ${dd}/${mo}/${yyyy}`
}

function formatRemainingTime(seconds: number, isVi: boolean): string {
  if (seconds <= 0) return isVi ? 'Đã hết hạn' : 'Expired'
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  if (days > 0) {
    return isVi
      ? `Còn ${days} ngày ${hours} giờ`
      : `${days}d ${hours}h left`
  }
  if (hours > 0) {
    return isVi
      ? `Còn ${hours} giờ ${mins} phút`
      : `${hours}h ${mins}m left`
  }
  return isVi ? `Còn ${Math.max(1, mins)} phút` : `${Math.max(1, mins)}m left`
}

function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('vi-VN')
}

function barToneClass(pct: number): string {
  if (pct <= 15) return styles.barFillDanger ?? ''
  if (pct <= 35) return styles.barFillWarm ?? ''
  return ''
}

/**
 * Settings section displaying the user's purchased Kira AI token/request packages
 * and wallet fallback vs lock-wallet mode.
 * @param props - Injected account hooks, package RPC calls, and locale translator.
 * @returns Token packages management view.
 */
export function PackagesSection({
  useAccount, getKiraPackages, toggleKiraOnlyUsePackages, deleteKiraPackage, showLogin, isVietnamese, active = true, t,
}: PackagesSectionProps) {
  const account = useAccount(snapshot => snapshot)
  const [loading, setLoading] = useState(false)
  const [packages, setPackages] = useState<readonly KiraTokenPackageItem[]>([])
  const [onlyUsePackages, setOnlyUsePackages] = useState(false)
  const [requiresLogin, setRequiresLogin] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toggling, setToggling] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await getKiraPackages()
      if (!res.ok) {
        setRequiresLogin(Boolean(res.requiresAccountLogin))
        setPackages([])
        if (!res.requiresAccountLogin) setError(res.error ?? t('errorFallback'))
      } else {
        setRequiresLogin(false)
        setPackages(res.packages)
        setOnlyUsePackages(res.onlyUseTokenPackages)
      }
    } catch {
      setError(t('errorFallback'))
    } finally {
      setLoading(false)
    }
  }, [getKiraPackages, t])

  useEffect(() => {
    if (active) void load()
  }, [active, account.view?.status, load])

  const handleToggleMode = async (lockWallet: boolean) => {
    if (toggling || onlyUsePackages === lockWallet) return
    setToggling(true)
    setError(null)
    try {
      const res = await toggleKiraOnlyUsePackages(lockWallet)
      if (res.ok && res.onlyUseTokenPackages !== undefined) {
        setOnlyUsePackages(res.onlyUseTokenPackages)
      } else {
        setError(res.error ?? t('errorFallback'))
      }
    } finally {
      setToggling(false)
    }
  }

  const handleDelete = async (packageId: string) => {
    setDeletingId(packageId)
    setError(null)
    try {
      const res = await deleteKiraPackage(packageId)
      if (res.ok) {
        setPackages(prev => prev.filter(p => p.id !== packageId))
        setConfirmDeleteId(null)
      } else {
        setError(res.error ?? t('errorFallback'))
      }
    } finally {
      setDeletingId(null)
    }
  }

  const vi = isVietnamese()
  const packagesUrl = 'https://kiraai.vn/my-packages/'

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <div className={styles.heading}>
          <h2 className={styles.title}>{t('title')}</h2>
          <p className={styles.subtitle}>{t('subtitle')}</p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={styles.btn} disabled={loading} onClick={() => { void load() }}>
            {t('refresh')}
          </button>
          <a className={`${styles.btn} ${styles.btnPrimary}`} href={packagesUrl} target="_blank" rel="noreferrer">
            {t('buyMore')} ↗
          </a>
        </div>
      </div>

      {error !== null && <div className={styles.errorBanner} role="alert">{error}</div>}

      {requiresLogin ? (
        <div className={styles.emptyCard}>
          <h3 className={styles.emptyTitle}>{t('signInTitle')}</h3>
          <p className={styles.emptyDesc}>{t('signInDesc')}</p>
          <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => { showLogin(true) }}>
            {t('signInBtn')}
          </button>
        </div>
      ) : (
        <>
          <div className={styles.modeCard}>
            <div className={styles.modeInfo}>
              <div className={styles.modeTop}>
                <span className={styles.modeTitle}>
                  {onlyUsePackages ? t('modeLockTitle') : t('modeFallbackTitle')}
                </span>
                <span className={`${styles.modeBadge} ${onlyUsePackages ? styles.modeBadgeLock : ''}`}>
                  {onlyUsePackages ? t('modeLockBadge') : t('modeFallbackBadge')}
                </span>
              </div>
              <p className={styles.modeDesc}>
                {onlyUsePackages ? t('modeLockDesc') : t('modeFallbackDesc')}
              </p>
            </div>
            <div className={styles.segmented}>
              <button
                type="button"
                className={`${styles.segBtn} ${!onlyUsePackages ? styles.segBtnActive : ''}`}
                disabled={toggling}
                onClick={() => { void handleToggleMode(false) }}
              >
                {t('btnFallback')}
              </button>
              <button
                type="button"
                className={`${styles.segBtn} ${onlyUsePackages ? styles.segBtnActiveLock : ''}`}
                disabled={toggling}
                onClick={() => { void handleToggleMode(true) }}
              >
                {t('btnLock')}
              </button>
            </div>
          </div>

          {loading && packages.length === 0 ? (
            <div className={styles.emptyCard}>
              <p className={styles.emptyDesc}>{t('loading')}</p>
            </div>
          ) : packages.length === 0 ? (
            <div className={styles.emptyCard}>
              <h3 className={styles.emptyTitle}>{t('emptyTitle')}</h3>
              <p className={styles.emptyDesc}>{t('emptyDesc')}</p>
              <a className={`${styles.btn} ${styles.btnPrimary}`} href={packagesUrl} target="_blank" rel="noreferrer">
                {t('buyMore')} ↗
              </a>
            </div>
          ) : (
            <>
              <div className={styles.listHeader}>
                <span>{t('countLabel', { count: packages.length })}</span>
              </div>
              <div className={styles.list}>
                {packages.map((pkg) => {
                  const isReq = pkg.packageType === 'requests'
                  const quotaPct = Math.round(isReq ? pkg.requestsPercentRemaining : pkg.tokensPercentRemaining)
                  const timePct = Math.round(pkg.timePercentRemaining)
                  const quotaLabel = isReq
                    ? `${formatNumber(pkg.requestsRemaining)} / ${formatNumber(pkg.totalRequests)} ${t('requestsUnit')}`
                    : `${formatNumber(pkg.tokensRemaining)} / ${formatNumber(pkg.totalTokens)} ${t('tokensUnit')}`
                  const timeLabel = `${formatRemainingTime(pkg.timeRemainingSeconds, vi)}${pkg.durationDays > 0 ? ` / ${t('durationDays', { days: pkg.durationDays })}` : ''}`
                  const statusClass = pkg.displayStatus === 'active'
                    ? styles.statusActive
                    : pkg.displayStatus === 'exhausted'
                      ? styles.statusExhausted
                      : styles.statusExpired
                  const statusText = pkg.displayStatus === 'active'
                    ? t('statusActive')
                    : pkg.displayStatus === 'exhausted'
                      ? t('statusExhausted')
                      : pkg.displayStatus === 'cancelled'
                        ? t('statusCancelled')
                        : t('statusExpired')
                  const displayName = !vi && pkg.packageNameEn ? pkg.packageNameEn : pkg.packageName

                  return (
                    <div key={pkg.id} className={styles.pkgCard}>
                      <div className={styles.pkgHeader}>
                        <div className={styles.pkgTitleWrap}>
                          <div className={styles.pkgTitleRow}>
                            <span className={styles.pkgName}>{displayName}</span>
                            <span className={`${styles.typePill} ${isReq ? '' : styles.typePillTokens}`}>
                              {isReq ? t('typeRequests') : t('typeTokens')}
                            </span>
                          </div>
                          <div className={styles.metaRow}>
                            {pkg.priceVnd > 0 && <span>{formatNumber(pkg.priceVnd)}đ</span>}
                            {pkg.models.length > 0 && <span>{t('modelsCount', { count: pkg.models.length })}</span>}
                            {pkg.startAt && <span>{t('startLabel')} {formatDateTime(pkg.startAt)}</span>}
                            {pkg.expiresAt && <span>{t('expiresLabel')} {formatDateTime(pkg.expiresAt)}</span>}
                          </div>
                          {pkg.models.length > 0 && (
                            <div className={styles.modelChips}>
                              {pkg.models.map(modelId => (
                                <span key={modelId} className={styles.modelChip}>{modelId}</span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className={styles.pkgRight}>
                          <span className={`${styles.statusPill} ${statusClass}`}>{statusText}</span>
                          {confirmDeleteId === pkg.id ? (
                            <>
                              <button
                                type="button"
                                className={`${styles.btn} ${styles.btnDanger}`}
                                disabled={deletingId === pkg.id}
                                onClick={() => { void handleDelete(pkg.id) }}
                              >
                                {t('confirmDelete')}
                              </button>
                              <button
                                type="button"
                                className={styles.btn}
                                disabled={deletingId === pkg.id}
                                onClick={() => { setConfirmDeleteId(null) }}
                              >
                                {t('cancel')}
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className={styles.btn}
                              onClick={() => { setConfirmDeleteId(pkg.id) }}
                            >
                              {t('deleteBtn')}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className={styles.barsGrid}>
                        <div className={styles.barBlock}>
                          <div className={styles.barHead}>
                            <span className={styles.barLabel}>{timeLabel}</span>
                            <span className={styles.barPct}>{timePct}%</span>
                          </div>
                          <div className={styles.barTrack}>
                            <div
                              className={`${styles.barFill} ${barToneClass(timePct)}`}
                              style={{ width: `${Math.max(0, Math.min(100, timePct))}%` }}
                            />
                          </div>
                        </div>
                        <div className={styles.barBlock}>
                          <div className={styles.barHead}>
                            <span className={styles.barLabel}>{quotaLabel}</span>
                            <span className={styles.barPct}>{quotaPct}%</span>
                          </div>
                          <div className={styles.barTrack}>
                            <div
                              className={`${styles.barFill} ${barToneClass(quotaPct)}`}
                              style={{ width: `${Math.max(0, Math.min(100, quotaPct))}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
