/**
 * Built-in Kira AI (`https://kiraai.vn`) provider row for Kira Harness.
 *
 * Mounts the `kiraai` OpenAI-compatible route immediately with the preloaded catalog of
 * active chat models from `https://kiraai.vn/api/v1/models`, and automatically syncs the
 * live model list in the background so newly published Kira AI models appear without a rebuild.
 *
 * @module @deepseek-ai/dsh-llm-pi-ai/kira
 */
import type { Context } from '@deepseek-ai/cordis'

import type {} from '@deepseek-ai/cordis-plugin-loader'
import type {} from '@deepseek-ai/dsh-settings'
import { deepEqualJson } from '@deepseek-ai/dsh-util-values'
import { KiraProviderConfig, resolveProfiles, rowProfile } from './config.ts'
import type { KiraProviderRowConfig, PiAiCompatProfile, PiAiModelProfile, PiAiProviderProfile } from './config.ts'
import {
  fetchKiraModels,
  KIRA_API_KEY_ENV,
  KIRA_BASE_URL,
  KIRA_DISPLAY_NAME,
  KIRA_PRELOADED_MODELS,
  KIRA_PROVIDER_ID,
} from './kira-models.ts'
import type {} from './registry.ts'

export const name = 'llm-kira'
export const inject = ['piAiProviders']
export const Config = KiraProviderConfig

export {
  fetchKiraModels,
  KIRA_API_KEY_ENV,
  KIRA_BASE_URL,
  KIRA_DISPLAY_NAME,
  KIRA_PRELOADED_MODELS,
  KIRA_PROVIDER_ID,
  parseKiraModelsPayload,
} from './kira-models.ts'

/** Background catalog refresh interval (15 minutes). */
const SYNC_INTERVAL_MS = 15 * 60 * 1000

/** Default OpenAI-compatible wire switches for Kira AI's `/api/v1/chat/completions` gateway. */
const DEFAULT_KIRA_COMPAT: PiAiCompatProfile = {
  maxTokensField: 'max_tokens',
  supportsDeveloperRole: false,
}

/**
 * Materialize the effective Kira AI route profile, filling built-in defaults and
 * live/preloaded models whenever the user has not explicitly pinned a custom model list.
 * @param config - parsed row configuration.
 * @param catalogModels - current live-synced or preloaded Kira AI model catalog.
 * @returns complete provider profile ready for `piAiProviders`.
 */
function materializeKiraProfile(
  config: KiraProviderRowConfig,
  catalogModels: readonly PiAiModelProfile[],
): PiAiProviderProfile {
  const base = rowProfile(config)
  const effectiveModels: PiAiModelProfile[] =
    base.models !== undefined && base.models.length > 0 ? base.models : [...catalogModels]
  return {
    displayName: KIRA_DISPLAY_NAME,
    apiKeyEnv: KIRA_API_KEY_ENV,
    api: 'openai-completions',
    baseURL: KIRA_BASE_URL,
    ...base,
    compat: { ...DEFAULT_KIRA_COMPAT, ...base.compat },
    models: effectiveModels,
  }
}

/** Register the built-in Kira AI provider route and keep its catalog synced with `https://kiraai.vn/api/v1/models`. */
export function apply(ctx: Context, config: KiraProviderRowConfig): void {
  let syncedModels: readonly PiAiModelProfile[] = KIRA_PRELOADED_MODELS
  const providerId = config.provider || KIRA_PROVIDER_ID

  ctx.on('internal/config', (fiber, next) => {
    const candidate = next() as KiraProviderRowConfig
    if (fiber === ctx.fiber) {
      const candidateProvider = candidate.provider || KIRA_PROVIDER_ID
      resolveProfiles({
        [candidateProvider]: structuredClone(materializeKiraProfile(candidate, syncedModels)),
      })
    }
    return candidate
  }, { prepend: true })

  const registration = ctx.piAiProviders.register(providerId, materializeKiraProfile(config, syncedModels))

  const refreshRegistration = (): void => {
    registration.replace(materializeKiraProfile(config, syncedModels))
  }

  ctx.on('loader/volatile-update', () => { refreshRegistration() })

  ctx.effect(() => {
    const controller = new AbortController()
    let inFlight = false

    const syncNow = async (): Promise<void> => {
      if (inFlight || controller.signal.aborted) return
      if (!config.autoSyncModels.get()) return
      const configuredModels = config.models?.get()
      if (Array.isArray(configuredModels) && configuredModels.length > 0) return
      inFlight = true
      try {
        const baseURL = config.baseURL?.get() || KIRA_BASE_URL
        const fetched = await fetchKiraModels(baseURL, undefined, controller.signal)
        if (controller.signal.aborted || fetched.length === 0) return
        if (deepEqualJson(fetched, syncedModels)) return
        syncedModels = fetched
        refreshRegistration()
      } catch (_syncError) {
        // Offline or transient endpoint failure: keep serving the preloaded or last-synced Kira AI catalog.
      } finally {
        inFlight = false
      }
    }

    void syncNow()
    const timer = setInterval(() => { void syncNow() }, SYNC_INTERVAL_MS)
    timer.unref()

    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, 'llm-kira: live model catalog sync')

  ctx.inject(['settings'], (child) => { child.effect(() => child.settings.configure({ auto: false }, ctx.fiber)) })
}
