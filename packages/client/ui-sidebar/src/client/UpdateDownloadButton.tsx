/** Prominent download icon beside the sidebar brand logo when a newer GitHub Release exists. */
import { memo, useCallback, useEffect, useState } from 'react'
import { Button, Modal, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives/client'
import css from './UpdateDownloadButton.module.css'

const RELEASE_API = 'https://api.github.com/repos/HuyKira/kira-harness/releases/latest'
const CACHE_KEY = 'kira.updateCheck.v1'
const CACHE_TTL_MS = 6 * 60 * 60 * 1000
const FALLBACK_VERSION = '0.2.3-alpha.4'

interface ReleaseAsset {
  readonly name: string
  readonly browser_download_url: string
}

interface UpdateInfo {
  readonly latestVersion: string
  readonly tagName: string
  readonly htmlUrl: string
  readonly downloadUrl: string
  readonly publishedAt: string
  readonly notes: string
}

interface CachedRelease {
  readonly checkedAt: number
  readonly info: UpdateInfo | null
}

function parseSemver(raw: string): readonly [number, number, number, string] {
  const cleaned = raw.trim().replace(/^v/i, '')
  const [core = '0.0.0', pre = ''] = cleaned.split('-', 2)
  const parts = core.split('.').map(n => Number.parseInt(n, 10) || 0)
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, pre]
}

function isNewerVersion(candidate: string, current: string): boolean {
  const [cMaj, cMin, cPat, cPre] = parseSemver(candidate)
  const [curMaj, curMin, curPat, curPre] = parseSemver(current)
  if (cMaj !== curMaj) return cMaj > curMaj
  if (cMin !== curMin) return cMin > curMin
  if (cPat !== curPat) return cPat > curPat
  // Stable release (no prerelease tag) is newer than a prerelease of the same core version.
  if (curPre !== '' && cPre === '') return true
  if (curPre === '' && cPre !== '') return false
  return cPre > curPre
}

function pickPlatformDownloadUrl(assets: readonly ReleaseAsset[], fallbackUrl: string): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : ''
  const isWin = ua.includes('windows')
  const isMac = ua.includes('mac os') || ua.includes('macintosh')
  if (isWin) {
    const exe = assets.find(a => a.name.toLowerCase().endsWith('.exe'))
    if (exe !== undefined) return exe.browser_download_url
  }
  if (isMac) {
    const armDmg = assets.find(a => a.name.toLowerCase().includes('arm64') && a.name.toLowerCase().endsWith('.dmg'))
    if (armDmg !== undefined) return armDmg.browser_download_url
    const anyDmg = assets.find(a => a.name.toLowerCase().endsWith('.dmg'))
    if (anyDmg !== undefined) return anyDmg.browser_download_url
  }
  return fallbackUrl
}

function currentAppVersion(): string {
  const envVer = typeof process !== 'undefined' ? process.env.DSH_CLIENT_VERSION : undefined
  if (typeof envVer === 'string' && envVer.trim() !== '') return envVer.trim()
  return FALLBACK_VERSION
}

async function checkLatestRelease(): Promise<UpdateInfo | null> {
  const current = currentAppVersion()
  try {
    const previewVer = globalThis.localStorage?.getItem('kira.updatePreviewVersion')?.trim()
    if (previewVer !== undefined && previewVer !== '' && isNewerVersion(previewVer, current)) {
      return {
        latestVersion: previewVer.replace(/^v/i, ''),
        tagName: previewVer.startsWith('v') ? previewVer : `v${previewVer}`,
        htmlUrl: 'https://github.com/HuyKira/kira-harness/releases/latest',
        downloadUrl: 'https://github.com/HuyKira/kira-harness/releases/latest',
        publishedAt: new Date().toISOString(),
        notes: 'Phiên bản mới Kira Harness đã sẵn sàng với nhiều cải tiến hiệu năng và tính năng mới.',
      }
    }
    const cachedRaw = globalThis.localStorage?.getItem(CACHE_KEY)
    if (cachedRaw !== null && cachedRaw !== undefined && cachedRaw !== '') {
      const cached = JSON.parse(cachedRaw) as CachedRelease
      if (Date.now() - cached.checkedAt < CACHE_TTL_MS) {
        if (cached.info !== null && isNewerVersion(cached.info.latestVersion, current)) {
          return cached.info
        }
        return null
      }
    }
  } catch {
    // Ignore cache read failures.
  }

  try {
    const resp = await fetch(RELEASE_API, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(8_000),
    })
    if (!resp.ok) return null
    const data = await resp.json() as {
      tag_name?: string
      html_url?: string
      published_at?: string
      body?: string
      assets?: ReleaseAsset[]
    }
    const tag = typeof data.tag_name === 'string' ? data.tag_name.trim() : ''
    if (tag === '') return null
    const latestVersion = tag.replace(/^v/i, '')
    const htmlUrl = typeof data.html_url === 'string' && data.html_url !== ''
      ? data.html_url
      : 'https://github.com/HuyKira/kira-harness/releases/latest'
    const assets = Array.isArray(data.assets) ? data.assets : []
    const info: UpdateInfo = {
      latestVersion,
      tagName: tag,
      htmlUrl,
      downloadUrl: pickPlatformDownloadUrl(assets, htmlUrl),
      publishedAt: typeof data.published_at === 'string' ? data.published_at : '',
      notes: typeof data.body === 'string' && data.body.trim() !== ''
        ? data.body.trim()
        : 'Đã có bản phát hành mới của Kira Harness trên GitHub Releases.',
    }
    try {
      const entry: CachedRelease = { checkedAt: Date.now(), info }
      globalThis.localStorage?.setItem(CACHE_KEY, JSON.stringify(entry))
    } catch {
      // Ignore cache write errors.
    }
    return isNewerVersion(latestVersion, current) ? info : null
  } catch {
    return null
  }
}

/**
 * Renders a prominent download icon right next to the sidebar brand logo whenever
 * a newer release is published on HuyKira/kira-harness. Clicking opens an update
 * modal with direct installer download and quick CLI update command.
 */
export const UpdateDownloadButton = memo(function UpdateDownloadButton() {
  const [update, setUpdate] = useState<UpdateInfo | null>(null)
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let cancelled = false
    void checkLatestRelease().then((info) => {
      if (!cancelled) setUpdate(info)
    })
    return () => { cancelled = true }
  }, [])

  const isDesktop = typeof globalThis !== 'undefined' && 'dshDesktop' in globalThis
  const quickCmd = 'curl -fsSL https://raw.githubusercontent.com/HuyKira/kira-harness/main/scripts/install.sh | bash'

  const openDownload = useCallback((): void => {
    if (update === null) return
    window.open(update.downloadUrl, '_blank', 'noopener,noreferrer')
    setOpen(false)
  }, [update])

  const copyCommand = useCallback((): void => {
    void navigator.clipboard?.writeText(quickCmd).then(() => {
      setCopied(true)
      setTimeout(() => { setCopied(false) }, 2000)
    }).catch(() => undefined)
  }, [])

  if (update === null) return null

  const formattedDate = (() => {
    if (update.publishedAt === '') return ''
    try {
      return new Date(update.publishedAt).toLocaleDateString('vi-VN')
    } catch {
      return ''
    }
  })()

  return (
    <>
      <Tooltip label={`Có bản mới ${update.tagName} · Bấm để cập nhật`} side="right" delayMs={200} portal>
        <button
          type="button"
          className={css.trigger ?? ''}
          data-kira-update-button=""
          aria-label={`Cập nhật phiên bản mới ${update.tagName}`}
          onClick={(e) => {
            e.stopPropagation()
            setOpen(true)
          }}
        >
          <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M8 2.2v7.6" />
            <path d="m4.8 6.8 3.2 3.2 3.2-3.2" />
            <path d="M2.5 12.2v.6a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-.6" />
          </svg>
          <span className={css.pulseDot ?? ''} aria-hidden="true" />
        </button>
      </Tooltip>

      <Modal
        open={open}
        onClose={() => { setOpen(false) }}
        title={`Có phiên bản mới ${update.tagName}`}
        closeLabel="Đóng"
        footer={(
          <>
            <Button variant="outline" onClick={() => { setOpen(false) }}>Để sau</Button>
            <Button variant="primary" onClick={openDownload}>Tải &amp; cập nhật ngay</Button>
          </>
        )}
      >
        <div className={css.metaRow ?? ''}>
          <span>Hiện tại: <strong>v{currentAppVersion()}</strong></span>
          <span>→</span>
          <span className={css.verBadge ?? ''}>{update.tagName}</span>
          {formattedDate !== '' && <span>· {formattedDate}</span>}
        </div>
        <div className={css.notes ?? ''}>{update.notes}</div>
        {!isDesktop && (
          <div className={css.cmdBox ?? ''}>
            <span className={css.cmdText ?? ''} title={quickCmd}>{quickCmd}</span>
            <Button variant="outline" onClick={copyCommand}>
              {copied ? 'Đã chép' : 'Sao chép'}
            </Button>
          </div>
        )}
      </Modal>
    </>
  )
})
