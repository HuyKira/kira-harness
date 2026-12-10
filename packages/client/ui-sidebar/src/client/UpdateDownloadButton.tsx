/** Prominent download icon beside the sidebar brand logo when a newer GitHub Release exists. */
import { memo, useCallback, useEffect, useState } from 'react'
import { Button, Modal, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives/client'
import css from './UpdateDownloadButton.module.css'

const RELEASE_API = 'https://api.github.com/repos/HuyKira/kira-harness/releases/latest'
const CACHE_KEY = 'kira.updateCheck.v1'
/** Minimum gap between focus-triggered checks so tab-switching stays light. */
const FOCUS_COOLDOWN_MS = 3 * 60 * 1000
/** Periodic background check interval while the app stays open. */
const POLL_INTERVAL_MS = 10 * 60 * 1000
/** Current shipped Kira Harness release version displayed under the brand logo and compared against GitHub Releases. */
export const KIRA_RELEASE_VERSION = '1.0.3'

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
  readonly etag?: string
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
  return KIRA_RELEASE_VERSION
}

function readCache(): CachedRelease | null {
  try {
    const raw = globalThis.localStorage?.getItem(CACHE_KEY)
    if (raw === null || raw === undefined || raw === '') return null
    return JSON.parse(raw) as CachedRelease
  } catch {
    return null
  }
}

function writeCache(entry: CachedRelease): void {
  try {
    globalThis.localStorage?.setItem(CACHE_KEY, JSON.stringify(entry))
  } catch {
    // Ignore cache write errors.
  }
}

async function checkLatestRelease(options?: { readonly force?: boolean }): Promise<UpdateInfo | null> {
  const current = currentAppVersion()
  const force = options?.force === true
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
  } catch {
    // Ignore preview override read failures.
  }

  const cached = readCache()
  if (!force && cached !== null && Date.now() - cached.checkedAt < FOCUS_COOLDOWN_MS) {
    return cached.info !== null && isNewerVersion(cached.info.latestVersion, current) ? cached.info : null
  }

  try {
    const headers: Record<string, string> = { Accept: 'application/vnd.github+json' }
    if (cached?.etag !== undefined && cached.etag !== '') {
      headers['If-None-Match'] = cached.etag
    }
    const resp = await fetch(RELEASE_API, {
      headers,
      signal: AbortSignal.timeout(8_000),
    })
    // 304 Not Modified does not count against GitHub's unauthenticated rate limit.
    if (resp.status === 304 && cached !== null) {
      writeCache({ ...cached, checkedAt: Date.now() })
      return cached.info !== null && isNewerVersion(cached.info.latestVersion, current) ? cached.info : null
    }
    if (!resp.ok) {
      return cached?.info !== null && cached?.info !== undefined && isNewerVersion(cached.info.latestVersion, current)
        ? cached.info
        : null
    }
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
    const etag = resp.headers.get('etag') ?? undefined
    writeCache({ checkedAt: Date.now(), ...(etag !== undefined ? { etag } : {}), info })
    return isNewerVersion(latestVersion, current) ? info : null
  } catch {
    return cached?.info !== null && cached?.info !== undefined && isNewerVersion(cached.info.latestVersion, current)
      ? cached.info
      : null
  }
}

/**
 * Renders a prominent download icon right next to the sidebar brand logo whenever
 * a newer release is published on HuyKira/kira-harness. Clicking opens an update
 * modal with direct installer download and quick CLI update command.
 */
export const UpdateDownloadButton = memo(function UpdateDownloadButton() {
  const [update, setUpdate] = useState<UpdateInfo | null>(() => {
    const cached = readCache()
    return cached?.info !== null && cached?.info !== undefined && isNewerVersion(cached.info.latestVersion, currentAppVersion())
      ? cached.info
      : null
  })
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let cancelled = false
    const runCheck = (force: boolean): void => {
      void checkLatestRelease({ force }).then((info) => {
        if (!cancelled) setUpdate(info)
      })
    }

    // Always check immediately when the app opens.
    runCheck(true)

    // Re-check periodically while the user keeps the app open.
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') runCheck(true)
    }, POLL_INTERVAL_MS)

    // Re-check when the user returns to the app window (respecting cooldown).
    const onFocusOrVisible = (): void => {
      if (document.visibilityState === 'visible') runCheck(false)
    }
    window.addEventListener('focus', onFocusOrVisible)
    document.addEventListener('visibilitychange', onFocusOrVisible)

    return () => {
      cancelled = true
      window.clearInterval(interval)
      window.removeEventListener('focus', onFocusOrVisible)
      document.removeEventListener('visibilitychange', onFocusOrVisible)
    }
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
