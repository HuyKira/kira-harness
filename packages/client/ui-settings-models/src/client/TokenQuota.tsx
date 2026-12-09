/** Kira account pool visualization in the Models provider card. */
import { useState, type ReactNode } from 'react'
import type { KiraTokenPools, AccountModelQuota } from '@deepseek-ai/dsh-deepseek-account/types'
import type { en } from './locales.ts'
import styles from './ModelsSection.module.css'

function formatPercent(percent: number): string {
  const rounded = Math.round(percent * 10) / 10
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toLocaleString('vi-VN')}%`
}

/** Validated view of the user's one pool, without inventing amounts. */
function Pool({ title: titleLabel, value, limit, data, t }: {
  readonly title: string
  readonly value: 'unlimited' | number
  readonly limit?: number | undefined
  readonly data: readonly AccountModelQuota[]
  readonly t: (key: keyof typeof en) => string
}) : ReactNode {
  const [open, setOpen] = useState(true)
  const percent = value === 'unlimited'
    ? 100
    : limit !== undefined && limit > 0
      ? Math.max(0, Math.min(100, (value / limit) * 100))
      : value > 0 ? 100 : 0
  const showPercent = value === 'unlimited' || (limit !== undefined && limit > 0)
  const tone = percent <= 5 ? 'danger' : percent <= 20 ? 'warning' : 'normal'
  return <section className={styles['quotaPool']} aria-label={titleLabel}>
    <div className={styles['quotaLine']}>
      <span>{titleLabel}</span>
      <strong>
        {value === 'unlimited' ? t('unlimited') : `${value.toLocaleString('vi-VN')} ${t('tokens')}`}
        {showPercent && <span className={styles['quotaPercent']}>({formatPercent(percent)})</span>}
      </strong>
    </div>
    <div className={styles['quotaProgressTrack']} role="progressbar" aria-label={titleLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)}>
      <div className={styles['quotaProgressFill']} data-tone={tone} style={{ width: `${percent}%` }} />
    </div>
    {data.length > 0 && <button className={styles['quotaDisclosure']} type="button" aria-expanded={open} onClick={() => { setOpen(!open) }}>
      {t('modelList')} ({data.length})
    </button>}
    {open && data.length > 0 && <ul className={styles['quotaModels']}>{data.map(model => <li key={model.id} title={model.id}>{model.name}</li>)}</ul>}
  </section>
}

/** Read-only daily live pools fetched by the page store. None when no credential or no clear quota server. */
export function TokenQuota({ quota, t }: { readonly quota?: KiraTokenPools | undefined; readonly t: (key: keyof typeof en) => string }): ReactNode | null {
  if (quota === undefined) return null
  const titles = { kira: t('kiraTokens'), free: t('freeTokens') }
  return <div className={styles['quotaCard']}>
    <Pool title={titles.kira} value={quota.kira.remaining} limit={quota.kira.limit} data={quota.kira.models} t={t} />
    {quota.free === undefined ? null : <Pool title={titles.free} value={quota.free.remaining} limit={quota.free.limit} data={quota.free.models} t={t} />}
  </div>
}
