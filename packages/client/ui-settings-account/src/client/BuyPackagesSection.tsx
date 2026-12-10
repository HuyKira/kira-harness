/** Settings section listing all purchasable Kira AI token packages with external checkout link. */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { InjectFace, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import type { KiraStorePackageItem, KiraStorePackagesResult } from '@deepseek-ai/dsh-deepseek-account/types'
import css from './BuyPackagesSection.module.css'

const PRICING_URL = 'https://kiraai.vn/bang-gia/'

/** Injected dependencies for {@link BuyPackagesSection}. */
export interface BuyPackagesSectionInjected {
  readonly isVietnamese: () => boolean
  readonly getKiraStorePackages: () => Promise<KiraStorePackagesResult>
}

export type BuyPackagesSectionProps = PropsRuntime<'settings.section'> & InjectFace<BuyPackagesSectionInjected>

type FilterTab = 'all' | 'tokens' | 'requests' | 'featured'

function formatTokens(amount: number): string {
  if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B tokens`
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1).replace(/\.0$/, '')}M tokens`
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(1).replace(/\.0$/, '')}K tokens`
  return `${amount.toLocaleString('vi-VN')} tokens`
}

function formatVnd(price: number): string {
  return `${Math.round(price).toLocaleString('vi-VN')}đ`
}

function openPricingPage(): void {
  window.open(PRICING_URL, '_blank', 'noopener,noreferrer')
}

/**
 * Displays all active purchasable token/request packages from kiraai.vn
 * `/api/user/token-packages` and directs checkout clicks to the external browser.
 */
export function BuyPackagesSection({ getKiraStorePackages, isVietnamese }: BuyPackagesSectionProps) {
  const vi = isVietnamese()
  const [packages, setPackages] = useState<readonly KiraStorePackageItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<FilterTab>('all')
  const [query, setQuery] = useState('')

  const load = useCallback(async (): Promise<void> => {
    setLoading(true)
    setError(null)
    try {
      const res = await getKiraStorePackages()
      if (!res.ok) {
        setError(res.error ?? (vi ? 'Không thể tải danh sách gói tokens.' : 'Could not load token packages.'))
        setPackages([])
      } else {
        setPackages(res.packages)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : (vi ? 'Lỗi kết nối kiraai.vn.' : 'Connection error.'))
      setPackages([])
    } finally {
      setLoading(false)
    }
  }, [getKiraStorePackages, vi])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return packages.filter((pkg) => {
      if (tab === 'tokens' && pkg.packageType !== 'tokens') return false
      if (tab === 'requests' && pkg.packageType !== 'requests') return false
      if (tab === 'featured' && !pkg.isFeatured) return false
      if (q === '') return true
      const name = (vi ? pkg.name : (pkg.nameEn ?? pkg.name)).toLowerCase()
      const desc = (vi ? (pkg.description ?? '') : (pkg.descriptionEn ?? pkg.description ?? '')).toLowerCase()
      return name.includes(q) || desc.includes(q) || pkg.models.some(m => m.toLowerCase().includes(q))
    })
  }, [packages, tab, query, vi])

  return (
    <div className={css.root ?? ''}>
      <div className={css.header ?? ''}>
        <div className={css.titleGroup ?? ''}>
          <h2 className={css.title ?? ''}>{vi ? 'Mua gói tokens' : 'Buy token packages'}</h2>
          <p className={css.subtitle ?? ''}>
            {vi
              ? 'Danh sách các gói tokens/requests đang mở bán trên kiraai.vn. Bấm mua sẽ mở trang bảng giá trên trình duyệt.'
              : 'Active token & request packages on kiraai.vn. Click buy to open the pricing page in your browser.'}
          </p>
        </div>
        <div className={css.headerActions ?? ''}>
          <Button variant="outline" disabled={loading} onClick={() => { void load() }}>
            {loading ? (vi ? 'Đang tải…' : 'Loading…') : (vi ? 'Làm mới' : 'Refresh')}
          </Button>
          <Button variant="primary" onClick={openPricingPage}>
            {vi ? 'Mở bảng giá ↗' : 'Open pricing ↗'}
          </Button>
        </div>
      </div>

      <div className={css.toolbar ?? ''}>
        <div className={css.tabs ?? ''} role="tablist">
          {([
            ['all', vi ? 'Tất cả' : 'All'],
            ['tokens', vi ? 'Theo Tokens' : 'Tokens'],
            ['requests', vi ? 'Theo Request' : 'Requests'],
            ['featured', vi ? 'Nổi bật' : 'Featured'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`${css.tab ?? ''} ${tab === id ? (css.tabActive ?? '') : ''}`}
              onClick={() => { setTab(id) }}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          type="search"
          className={css.search ?? ''}
          value={query}
          placeholder={vi ? 'Tìm gói hoặc tên model…' : 'Search package or model…'}
          onChange={(e) => { setQuery(e.target.value) }}
        />
      </div>

      {error !== null && <div className={css.error ?? ''}>{error}</div>}

      {error === null && !loading && filtered.length === 0 && (
        <div className={css.empty ?? ''}>
          {vi ? 'Không có gói tokens nào phù hợp.' : 'No matching token packages found.'}
        </div>
      )}

      {filtered.length > 0 && (
        <div className={css.grid ?? ''}>
          {filtered.map((pkg) => {
            const title = vi ? pkg.name : (pkg.nameEn ?? pkg.name)
            const desc = vi ? pkg.description : (pkg.descriptionEn ?? pkg.description)
            const badge = vi ? pkg.badge : (pkg.badgeEn ?? pkg.badge)
            const quotaLabel = pkg.packageType === 'requests'
              ? `${pkg.requestAmount.toLocaleString('vi-VN')} requests`
              : formatTokens(pkg.tokenAmount)
            const stockText = pkg.isSoldOut
              ? (vi ? 'Hết lượt hôm nay' : 'Sold out today')
              : pkg.isUnlimited || pkg.remainingQuantity === null
                ? (vi ? 'Không giới hạn' : 'Unlimited')
                : (vi ? `Còn ${pkg.remainingQuantity}/${pkg.totalQuantity} gói hôm nay` : `${pkg.remainingQuantity}/${pkg.totalQuantity} left today`)

            return (
              <div
                key={pkg.id}
                className={`${css.card ?? ''} ${pkg.isFeatured ? (css.cardFeatured ?? '') : ''}`}
              >
                <div className={css.cardTop ?? ''}>
                  <h3 className={css.pkgName ?? ''}>{title}</h3>
                  <div className={css.badges ?? ''}>
                    {pkg.isFeatured && (
                      <span className={`${css.badge ?? ''} ${css.badgeFeatured ?? ''}`}>
                        {vi ? 'Nổi bật' : 'Featured'}
                      </span>
                    )}
                    {badge !== undefined && badge !== '' && (
                      <span className={css.badge ?? ''}>{badge}</span>
                    )}
                  </div>
                </div>

                {desc !== undefined && desc !== '' && (
                  <p className={css.desc ?? ''}>{desc}</p>
                )}

                <div className={css.priceRow ?? ''}>
                  <div className={css.quota ?? ''}>
                    <span className={css.quotaValue ?? ''}>{quotaLabel}</span>
                    <span className={css.quotaMeta ?? ''}>
                      {vi ? `Thời hạn: ${pkg.durationDays} ngày` : `Duration: ${pkg.durationDays}d`}
                    </span>
                  </div>
                  <span className={css.price ?? ''}>{formatVnd(pkg.priceVnd)}</span>
                </div>

                {pkg.models.length > 0 && (
                  <div className={css.models ?? ''}>
                    {pkg.models.map(m => (
                      <span key={m} className={css.modelChip ?? ''}>{m}</span>
                    ))}
                  </div>
                )}

                <div className={css.cardFooter ?? ''}>
                  <span className={`${css.stock ?? ''} ${pkg.isSoldOut ? (css.stockSoldOut ?? '') : ''}`}>
                    {stockText}
                  </span>
                  <button
                    type="button"
                    className={`${css.buyBtn ?? ''} ${pkg.isSoldOut ? (css.buyBtnMuted ?? '') : ''}`}
                    onClick={openPricingPage}
                  >
                    {pkg.isSoldOut
                      ? (vi ? 'Xem bảng giá ↗' : 'View pricing ↗')
                      : (vi ? 'Mua ngay ↗' : 'Buy now ↗')}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
