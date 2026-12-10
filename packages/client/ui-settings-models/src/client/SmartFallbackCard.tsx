/** Smart Model Fallback configuration card inside Settings → Models. */
import { useCallback, useEffect, useMemo, useState } from 'react'
import styles from './SmartFallbackCard.module.css'

const STORAGE_KEY = 'kira.smartFallback.v1'
const CHANGE_EVENT = 'kira:smart-fallback-changed'

/** Persisted Smart Model Fallback preference shared with the chat composer. */
export interface SmartFallbackSettings {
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

function writeSettings(next: SmartFallbackSettings): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(next))
    globalThis.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: next }))
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

/** One selectable model option for the Smart Fallback dropdowns. */
export interface FallbackModelOption {
  readonly key: string
  readonly providerName: string
  readonly modelId: string
  readonly modelName: string
  readonly isFree: boolean
}

export interface SmartFallbackCardProps {
  readonly loadOptions?: () => Promise<readonly FallbackModelOption[]>
}

/**
 * Settings card letting the user configure 1–2 fallback models and toggle
 * between 1-click manual fallback banner and automatic switch-and-retry.
 */
export function SmartFallbackCard({ loadOptions }: SmartFallbackCardProps) {
  const [settings, setSettings] = useState<SmartFallbackSettings>(readSettings)
  const [options, setOptions] = useState<readonly FallbackModelOption[]>([])

  useEffect(() => {
    if (loadOptions === undefined) return
    let cancelled = false
    void loadOptions().then((list) => {
      if (!cancelled) setOptions(list)
    }).catch(() => {
      // Catalog load is best-effort; fallback still works with automatic free-model picking.
    })
    return () => { cancelled = true }
  }, [loadOptions])

  useEffect(() => {
    const sync = (): void => { setSettings(readSettings()) }
    globalThis.addEventListener(CHANGE_EVENT, sync)
    globalThis.addEventListener('storage', sync)
    return () => {
      globalThis.removeEventListener(CHANGE_EVENT, sync)
      globalThis.removeEventListener('storage', sync)
    }
  }, [])

  const update = useCallback((patch: Partial<SmartFallbackSettings>): void => {
    setSettings((prev) => {
      const next: SmartFallbackSettings = { ...prev, ...patch }
      writeSettings(next)
      return next
    })
  }, [])

  const freeQuickPicks = useMemo(
    () => options.filter(opt => opt.isFree).slice(0, 5),
    [options],
  )

  return (
    <section className={styles.card ?? ''} aria-label="Chuyển model dự phòng thông minh">
      <div className={styles.header ?? ''}>
        <div className={styles.titleGroup ?? ''}>
          <h3 className={styles.title ?? ''}>
            Chuyển model dự phòng thông minh
            <span className={styles.badge ?? ''}>Kira AI</span>
          </h3>
          <p className={styles.desc ?? ''}>
            Khi model đang dùng bị quá tải (429/503) hoặc hết gói, hiển thị nút chuyển nhanh 1-click hoặc tự động chuyển sang model dự phòng và gửi lại.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.enabled}
          aria-label="Bật chuyển model dự phòng thông minh"
          className={`${styles.switch ?? ''} ${settings.enabled ? (styles.switchOn ?? '') : ''}`}
          onClick={() => { update({ enabled: !settings.enabled }) }}
        >
          <span className={styles.knob ?? ''} />
        </button>
      </div>

      <div className={styles.toggleRow ?? ''}>
        <div className={styles.toggleText ?? ''}>
          <span className={styles.toggleLabel ?? ''}>Tự động chuyển &amp; gửi lại ngay</span>
          <span className={styles.toggleHint ?? ''}>
            {settings.autoSwitch
              ? 'Tự động đổi sang model dự phòng và gửi lại 1 lần khi gặp lỗi.'
              : 'Mặc định: chỉ hiện thanh gợi ý 1-click ở khung chat để bạn chủ động bấm.'}
          </span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.autoSwitch}
          aria-label="Tự động chuyển model dự phòng"
          disabled={!settings.enabled}
          className={`${styles.switch ?? ''} ${settings.autoSwitch ? (styles.switchOn ?? '') : ''}`}
          onClick={() => { update({ autoSwitch: !settings.autoSwitch }) }}
        >
          <span className={styles.knob ?? ''} />
        </button>
      </div>

      <div className={styles.grid ?? ''}>
        <label className={styles.field ?? ''}>
          <span className={styles.fieldLabel ?? ''}>Model dự phòng ưu tiên 1</span>
          <select
            className={styles.select ?? ''}
            disabled={!settings.enabled}
            value={settings.primaryFallback}
            onChange={(e) => { update({ primaryFallback: e.target.value }) }}
          >
            <option value="">Tự chọn model miễn phí khả dụng</option>
            {options.map(opt => (
              <option key={opt.key} value={opt.key}>
                {opt.modelName} ({opt.providerName})
              </option>
            ))}
          </select>
        </label>

        <label className={styles.field ?? ''}>
          <span className={styles.fieldLabel ?? ''}>Model dự phòng ưu tiên 2 (tùy chọn)</span>
          <select
            className={styles.select ?? ''}
            disabled={!settings.enabled}
            value={settings.secondaryFallback}
            onChange={(e) => { update({ secondaryFallback: e.target.value }) }}
          >
            <option value="">Không dùng</option>
            {options.map(opt => (
              <option key={opt.key} value={opt.key}>
                {opt.modelName} ({opt.providerName})
              </option>
            ))}
          </select>
        </label>
      </div>

      {freeQuickPicks.length > 0 && settings.enabled && (
        <div className={styles.quickRow ?? ''}>
          <span className={styles.quickLabel ?? ''}>Chọn nhanh model miễn phí:</span>
          {freeQuickPicks.map(opt => (
            <button
              key={opt.key}
              type="button"
              className={`${styles.chip ?? ''} ${settings.primaryFallback === opt.key ? (styles.chipActive ?? '') : ''}`}
              onClick={() => { update({ primaryFallback: opt.key }) }}
            >
              {opt.modelName}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
