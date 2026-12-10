/** Smart Model Fallback 1-click banner & optional auto-switch in the chat composer dock. */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Toast } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { ModelSelection } from '@deepseek-ai/dsh-api-session-controller/types'
import type { HostObservable, InjectFace, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { ModelDirectoryState } from './directory.ts'
import css from './SmartFallbackBanner.module.css'

const STORAGE_KEY = 'kira.smartFallback.v1'
const CHANGE_EVENT = 'kira:smart-fallback-changed'

interface SmartFallbackSettings {
  readonly enabled: boolean
  readonly autoSwitch: boolean
  readonly primaryFallback: string
  readonly secondaryFallback: string
}

const DEFAULT_SETTINGS: SmartFallbackSettings = {
  enabled: true,
  autoSwitch: false,
  primaryFallback: '',
  secondaryFallback: '',
}

function readSettings(): SmartFallbackSettings {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY)
    if (raw === null || raw === undefined || raw === '') return DEFAULT_SETTINGS
    const parsed = JSON.parse(raw) as Partial<SmartFallbackSettings>
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      autoSwitch: typeof parsed.autoSwitch === 'boolean' ? parsed.autoSwitch : false,
      primaryFallback: typeof parsed.primaryFallback === 'string' ? parsed.primaryFallback : '',
      secondaryFallback: typeof parsed.secondaryFallback === 'string' ? parsed.secondaryFallback : '',
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

interface Candidate {
  readonly provider: string
  readonly model: string
  readonly label: string
}

/** Injected dependencies for {@link SmartFallbackBanner}. */
export interface SmartFallbackBannerInjected {
  readonly available: boolean
  readonly hooks: {
    readonly directory: HostObservable<ModelDirectoryState>
  }
  readonly switchAndRetry: (selection: ModelSelection) => Promise<boolean>
}

type SmartFallbackBannerProps = PropsRuntime<'conversation.composer.dock'>
  & InjectFace<SmartFallbackBannerInjected>

function resolveCandidate(
  directory: ModelDirectoryState,
  settings: SmartFallbackSettings,
): Candidate | null {
  const currentKey = directory.current !== null
    ? `${directory.current.provider}/${directory.current.model}`
    : ''
  const all: Candidate[] = []
  for (const group of directory.groups) {
    for (const m of group.models) {
      all.push({ provider: group.id, model: m.id, label: m.name })
    }
  }
  if (all.length === 0) return null

  const findByKey = (key: string): Candidate | undefined => {
    if (key === '' || key === currentKey) return undefined
    return all.find(item => `${item.provider}/${item.model}` === key)
  }

  const primary = findByKey(settings.primaryFallback)
  if (primary !== undefined) return primary

  const secondary = findByKey(settings.secondaryFallback)
  if (secondary !== undefined) return secondary

  // Automatic fallback: first available (Free) model different from current.
  const freeCandidate = all.find(item =>
    `${item.provider}/${item.model}` !== currentKey
    && (/\(free\)\s*$/i.test(item.label) || item.model.toLowerCase().includes(':free')),
  )
  return freeCandidate ?? null
}

/**
 * Displays a 1-click fallback switch-and-retry pill when a turn fails with a
 * retryable error (429 / 502 / 503 / quota). When Auto-Switch is enabled in
 * Settings → Models, automatically switches and retries once per failure seq.
 */
export const SmartFallbackBanner = memo(function SmartFallbackBanner({
  available,
  useProjection,
  useDirectory,
  switchAndRetry,
}: SmartFallbackBannerProps) {
  const failureSeq = useProjection('conversationContinuation') ?? undefined
  const directory = useDirectory(s => s)
  const [settings, setSettings] = useState<SmartFallbackSettings>(readSettings)
  const [busy, setBusy] = useState(false)
  const [dismissedSeq, setDismissedSeq] = useState<number | null>(null)
  const [toastText, setToastText] = useState<string | null>(null)
  const autoRetriedRef = useRef<Set<number>>(new Set())

  useEffect(() => {
    const sync = (): void => { setSettings(readSettings()) }
    globalThis.addEventListener(CHANGE_EVENT, sync)
    globalThis.addEventListener('storage', sync)
    return () => {
      globalThis.removeEventListener(CHANGE_EVENT, sync)
      globalThis.removeEventListener('storage', sync)
    }
  }, [])

  const candidate = useMemo(
    () => (settings.enabled ? resolveCandidate(directory, settings) : null),
    [directory, settings],
  )

  const runFallback = useCallback(async (target: Candidate, automatic: boolean): Promise<void> => {
    if (busy) return
    setBusy(true)
    try {
      const ok = await switchAndRetry({ provider: target.provider, model: target.model })
      if (ok) {
        setToastText(
          automatic
            ? `Đã tự động chuyển sang ${target.label} và gửi lại`
            : `Đã chuyển sang ${target.label} và gửi lại`,
        )
      }
    } finally {
      setBusy(false)
    }
  }, [busy, switchAndRetry])

  // Auto-switch mode: fire at most once per unique failure sequence to prevent loops.
  useEffect(() => {
    if (!available || !settings.enabled || !settings.autoSwitch) return
    if (failureSeq === undefined || candidate === null) return
    const seqNum = Number(failureSeq)
    if (autoRetriedRef.current.has(seqNum)) return
    autoRetriedRef.current.add(seqNum)
    void runFallback(candidate, true)
  }, [available, settings.enabled, settings.autoSwitch, failureSeq, candidate, runFallback])

  const toastNode = toastText !== null
    ? <Toast text={toastText} onDone={() => { setToastText(null) }} />
    : null

  if (!available || !settings.enabled || failureSeq === undefined || candidate === null) {
    return toastNode
  }
  if (dismissedSeq === Number(failureSeq)) {
    return toastNode
  }

  return (
    <>
      {toastNode}
      <div className={css.banner ?? ''} data-composer-stat="kira-smart-fallback">
        <button
          type="button"
          className={css.action ?? ''}
          disabled={busy}
          onClick={() => { void runFallback(candidate, false) }}
          title={`Chuyển sang ${candidate.label} và gửi lại`}
        >
          <span>{busy ? 'Đang chuyển model…' : `⚡ Chuyển sang ${candidate.label} & gửi lại`}</span>
        </button>
        <button
          type="button"
          className={css.dismiss ?? ''}
          aria-label="Đóng gợi ý model dự phòng"
          onClick={() => { setDismissedSeq(Number(failureSeq)) }}
        >
          ×
        </button>
      </div>
    </>
  )
})
