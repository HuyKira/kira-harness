/**
 * Kira AI (https://kiraai.vn) built-in provider constants, preloaded model catalog,
 * and live model-list loader for GET https://kiraai.vn/api/v1/models.
 *
 * @module dsh-llm-pi-ai/kira-models
 */
import type { PiAiModality, PiAiModelProfile } from './catalog.ts'

/** Built-in provider route identifier for Kira AI. */
export const KIRA_PROVIDER_ID = 'kiraai'

/** Default display name for the Kira AI provider. */
export const KIRA_DISPLAY_NAME = 'Kira AI'

/** Official Kira AI website URL. */
export const KIRA_SITE_URL = 'https://kiraai.vn'

/** Official Kira AI OpenAI-compatible API base URL. */
export const KIRA_BASE_URL = 'https://kiraai.vn/api/v1'

/** Official Kira AI public models catalog endpoint. */
export const KIRA_MODELS_URL = 'https://kiraai.vn/api/v1/models'

/** Default credential reference name for the Kira AI API key. */
export const KIRA_API_KEY_ENV = 'KIRA_API_KEY'

/** Default Kira AI model identifier for new sessions. */
export const KIRA_DEFAULT_MODEL = 'kira-3.5-flash'

const DEFAULT_KIRA_CONTEXT_WINDOW = 128_000
const DEFAULT_KIRA_MAX_TOKENS = 65_536
const MIN_VALID_TOKEN_LIMIT = 1024
const KIRA_MODELS_TIMEOUT_MS = 15_000

interface KiraRawModelEntry {
  id?: unknown
  name?: unknown
  display_name?: unknown
  type?: unknown
  status?: unknown
  is_free?: unknown
  input_limit?: unknown
  output_limit?: unknown
  input_types?: unknown
  context_window?: unknown
  context_length?: unknown
  max_tokens?: unknown
  max_output_tokens?: unknown
}

function positiveLimit(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= MIN_VALID_TOKEN_LIMIT
    ? Math.trunc(value)
    : undefined
}

function parseInputModalities(value: unknown): PiAiModality[] {
  if (Array.isArray(value) && value.some(item => typeof item === 'string' && item.toLowerCase() === 'image')) {
    return ['text', 'image']
  }
  return ['text']
}

/**
 * Parse a Kira AI `/api/v1/models` JSON payload into validated chat model profiles.
 * @param payload - Parsed JSON response from Kira AI's models endpoint.
 * @returns active chat models in endpoint order with sanitized token limits.
 */
export function parseKiraModelsPayload(payload: unknown): PiAiModelProfile[] {
  if (payload === null || typeof payload !== 'object') return []
  const data = (payload as { data?: unknown }).data
  if (!Array.isArray(data)) return []
  const models: PiAiModelProfile[] = []
  const seen = new Set<string>()
  for (const raw of data) {
    if (raw === null || typeof raw !== 'object') continue
    const entry = raw as KiraRawModelEntry
    if (typeof entry.id !== 'string') continue
    const id = entry.id.trim()
    if (id === '' || seen.has(id)) continue
    if (typeof entry.status === 'string' && entry.status.toLowerCase() !== 'active') continue
    if (typeof entry.type === 'string' && entry.type.toLowerCase() !== 'chat') continue
    seen.add(id)
    const baseName = typeof entry.name === 'string' && entry.name.trim() !== ''
      ? entry.name.trim()
      : (typeof entry.display_name === 'string' && entry.display_name.trim() !== '' ? entry.display_name.trim() : id)
    const rawName = entry.is_free === true && !/\(free\)$/i.test(baseName)
      ? `${baseName} (Free)`
      : baseName
    const contextWindow = positiveLimit(entry.input_limit)
      ?? positiveLimit(entry.context_window)
      ?? positiveLimit(entry.context_length)
      ?? DEFAULT_KIRA_CONTEXT_WINDOW
    const rawMaxTokens = positiveLimit(entry.output_limit)
      ?? positiveLimit(entry.max_output_tokens)
      ?? positiveLimit(entry.max_tokens)
      ?? DEFAULT_KIRA_MAX_TOKENS
    const maxTokens = Math.min(rawMaxTokens, contextWindow)
    models.push({
      id,
      name: rawName,
      contextWindow,
      maxTokens,
      input: parseInputModalities(entry.input_types),
    })
  }
  return models
}

/**
 * Fetch the live active chat models from Kira AI (`GET {baseURL}/models`).
 * @param baseURL - Kira AI API base URL (defaults to `https://kiraai.vn/api/v1`).
 * @param apiKey - Optional Bearer API key.
 * @param signal - Optional cancellation signal.
 * @returns parsed active chat models, or an empty array if the response contains none.
 */
export async function fetchKiraModels(
  baseURL: string = KIRA_BASE_URL,
  apiKey?: string,
  signal?: AbortSignal,
): Promise<PiAiModelProfile[]> {
  const url = `${baseURL.replace(/\/+$/, '')}/models`
  const controller = new AbortController()
  const timer = setTimeout(() => { controller.abort() }, KIRA_MODELS_TIMEOUT_MS)
  const onAbort = (): void => { controller.abort() }
  if (signal !== undefined) {
    if (signal.aborted) {
      clearTimeout(timer)
      return []
    }
    signal.addEventListener('abort', onAbort, { once: true })
  }
  try {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (apiKey !== undefined && apiKey.trim() !== '') {
      headers.Authorization = `Bearer ${apiKey.trim()}`
    }
    const response = await fetch(url, { headers, signal: controller.signal })
    if (!response.ok) return []
    const payload: unknown = await response.json()
    return parseKiraModelsPayload(payload)
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

/** Preloaded snapshot of all active Kira AI chat models from https://kiraai.vn/api/v1/models. */
export const KIRA_PRELOADED_MODELS: readonly PiAiModelProfile[] = [
  { id: 'kira-3.5-pro', name: 'Kira 3.5 Pro', contextWindow: 128000, maxTokens: 65536, input: ['text', 'image'] },
  { id: 'kira-3.5-flash', name: 'Kira 3.5 Flash', contextWindow: 128000, maxTokens: 65536, input: ['text', 'image'] },
  { id: 'kira-3.5-flash-pdf', name: 'Kira 3.5 Flash PDF', contextWindow: 1000000, maxTokens: 65536, input: ['text', 'image'] },
  { id: 'kira-2.5-pro', name: 'Kira 2.5 Pro', contextWindow: 128000, maxTokens: 8192, input: ['text', 'image'] },
  { id: 'kira-2.5-flash', name: 'Kira 2.5 Flash', contextWindow: 128000, maxTokens: 56000, input: ['text'] },
  { id: 'kira-chatbox', name: 'Kira Chatbox', contextWindow: 131000, maxTokens: 32000, input: ['text', 'image'] },
  { id: 'kira-translate', name: 'Kira Translate', contextWindow: 32768, maxTokens: 8000, input: ['text'] },
  { id: 'kira-flash', name: 'Kira Flash', contextWindow: 153600, maxTokens: 50000, input: ['text'] },
  { id: 'kira-coding', name: 'Kira Coding', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'kira-auto', name: 'Kira Auto', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'kira-content-safety', name: 'Kira Content Safety', contextWindow: 131072, maxTokens: 32000, input: ['text', 'image'] },
  { id: 'kira-mini-1.0', name: 'Kira Mini 1.0', contextWindow: 128000, maxTokens: 33000, input: ['text', 'image'] },
  { id: 'kira-mini-2.0', name: 'Kira Mini 2.0', contextWindow: 128000, maxTokens: 33000, input: ['text', 'image'] },
  { id: 'jev-1.14', name: 'Jev 1.14', contextWindow: 128000, maxTokens: 65536, input: ['text', 'image'] },
  { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', contextWindow: 100000, maxTokens: 100000, input: ['text', 'image'] },
  { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'claude-opus-5-5', name: 'Claude Opus 5.5', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'glm-5.4', name: 'Z.ai: GLM 5.4', contextWindow: 1048576, maxTokens: 131072, input: ['text', 'image'] },
  { id: 'glm-5.3-flash-sale', name: 'GLM 5.3 Flash Sale', contextWindow: 1000000, maxTokens: 131000, input: ['text', 'image'] },
  { id: 'glm-5.3-flashx', name: 'GLM 5.3 FlashX', contextWindow: 100000, maxTokens: 100000, input: ['text', 'image'] },
  { id: 'glm-5.3-flash', name: 'GLM 5.3 Flash', contextWindow: 1000000, maxTokens: 131000, input: ['text', 'image'] },
  { id: 'glm-5.3', name: 'GLM 5.3', contextWindow: 1000000, maxTokens: 128000, input: ['text'] },
  { id: 'glm-5.2', name: 'GLM 5.2', contextWindow: 1000000, maxTokens: 128000, input: ['text'] },
  { id: 'glm-5.1', name: 'GLM 5.1', contextWindow: 1000000, maxTokens: 128000, input: ['text'] },
  { id: 'glm-4.7-flash', name: 'GLM 4.7 flash', contextWindow: 198000, maxTokens: 4000, input: ['text'] },
  { id: 'glm-4.5-air', name: 'GLM 4.5 Air', contextWindow: 128000, maxTokens: 32768, input: ['text'] },
  { id: 'deepseek-v4.1-flash-1017', name: 'DeepSeek V4.1 Flash 1017', contextWindow: 1000000, maxTokens: 384000, input: ['text', 'image'] },
  { id: 'deepseek-v4.1-flash', name: 'DeepSeek V4.1 Flash', contextWindow: 1000000, maxTokens: 384000, input: ['text', 'image'] },
  { id: 'deepseek-v4-flash-0731', name: 'Deepseek V4 Flash 0731', contextWindow: 1000000, maxTokens: 384000, input: ['text'] },
  { id: 'deepseek-v4-flash', name: 'Deepseek V4 Flash', contextWindow: 1000000, maxTokens: 128000, input: ['text'] },
  { id: 'deepseek-v4-pro', name: 'DeepSeek V4 Pro', contextWindow: 100000, maxTokens: 100000, input: ['text'] },
  { id: 'minimax-m4', name: 'MiniMax M4', contextWindow: 1000000, maxTokens: 500000, input: ['text', 'image'] },
  { id: 'minimax-m3.1-flash-sale', name: 'MiniMax M3.1 Flash Sale', contextWindow: 262000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'minimax-m3.1-flash-coding', name: 'MiniMax M3.1 Flash Coding', contextWindow: 262000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'minimax-m3.1-flash', name: 'MiniMax M3.1 Flash', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'minimax-m3', name: 'MiniMax M3', contextWindow: 1000000, maxTokens: 512000, input: ['text'] },
  { id: 'minimax-m2.7', name: 'Minimax M2.7', contextWindow: 1000000, maxTokens: 512000, input: ['text'] },
  { id: 'mercury-3', name: 'Mercury 3', contextWindow: 1000000, maxTokens: 128000, input: ['text'] },
  { id: 'mercury-2.5', name: 'Mercury 2.5', contextWindow: 128000, maxTokens: 50000, input: ['text'] },
  { id: 'mercury-2', name: 'Mercury 2', contextWindow: 128000, maxTokens: 50000, input: ['text'] },
  { id: 'kimi-k3.1-pro', name: 'Kimi K3.1 Pro', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'kimi-k2.8-preview', name: 'Kimi K2.8 Preview', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'kimi-k3', name: 'Kimi K3', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'grok-4.7', name: 'Grok 4.7', contextWindow: 500000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'grok-4.6', name: 'Grok 4.6', contextWindow: 500000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'grok-4.5', name: 'Grok 4.5', contextWindow: 500000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'qwen4-35b-a3b', name: 'Qwen4 35B A3B', contextWindow: 1048576, maxTokens: 65536, input: ['text', 'image'] },
  { id: 'qwen4-max', name: 'Qwen4-Max', contextWindow: 128000, maxTokens: 65536, input: ['text', 'image'] },
  { id: 'qwen3.8-max', name: 'Qwen 3.8 Max', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'qwen3.8-27b', name: 'Qwen3.8 27B', contextWindow: 256000, maxTokens: 256000, input: ['text', 'image'] },
  { id: 'qwen3.8-27b-sale', name: 'Qwen3.8 27B Sale', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'qwen3.8-flash-next-sale', name: 'Qwen3.8-Flash-Next Sale', contextWindow: 262144, maxTokens: 262144, input: ['text', 'image'] },
  { id: 'qwen3.8-omni-flash', name: 'Qwen3.8 Omni Flash', contextWindow: 1000000, maxTokens: 131072, input: ['text', 'image'] },
  { id: 'qwen3.8-flash', name: 'Qwen3.8 Flash', contextWindow: 1000000, maxTokens: 131072, input: ['text', 'image'] },
  { id: 'qwen3.7-max', name: 'Qwen 3.7 Max', contextWindow: 100000, maxTokens: 8192, input: ['text'] },
  { id: 'qwen3.7-plus', name: 'Qwen 3.7 Plus', contextWindow: 100000, maxTokens: 8192, input: ['text'] },
  { id: 'qwen3.6-27b', name: 'Qwen3.6 27B', contextWindow: 262144, maxTokens: 65536, input: ['text', 'image'] },
  { id: 'qwen3.6-flash', name: 'Qwen 3.6 Flash', contextWindow: 100000, maxTokens: 8192, input: ['text'] },
  { id: 'qwen3.5-flash', name: 'Qwen 3.5 Flash', contextWindow: 128000, maxTokens: 8192, input: ['text'] },
  { id: 'mimo-v2.6-flash-sale', name: 'Mimo v2.6 Flash Sale', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'coding-mimo-v2.6-flash', name: 'Coding Mimo V2.6 Flash', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'mimo-v2.6-flash', name: 'Mimo V2.6 Flash', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'mimo-v2.6-pro', name: 'Mimo V2.6 Pro', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'mimo-v2.5-pro', name: 'Mimo V2.5 Pro', contextWindow: 256000, maxTokens: 8192, input: ['text'] },
  { id: 'mimo-v2.5', name: 'Mimo V2.5', contextWindow: 262000, maxTokens: 131072, input: ['text', 'image'] },
  { id: 'gemini-4-neon', name: 'Gemini 4 Neon', contextWindow: 1048576, maxTokens: 65536, input: ['text', 'image'] },
  { id: 'gemini-4-hydrogen', name: 'Gemini 4 Hydrogen', contextWindow: 1000000, maxTokens: 260000, input: ['text', 'image'] },
  { id: 'gemini-4-carbon', name: 'Gemini 4 Carbon', contextWindow: 1000000, maxTokens: 260000, input: ['text', 'image'] },
  { id: 'gemini-4-argon', name: 'Gemini 4 Argon', contextWindow: 1000000, maxTokens: 260000, input: ['text', 'image'] },
  { id: 'gemini-3.8-flash', name: 'gemini-3.8-flash', contextWindow: 1000000, maxTokens: 65536, input: ['text', 'image'] },
  { id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash Lite', contextWindow: 1000000, maxTokens: 68000, input: ['text', 'image'] },
  { id: 'gemini-2.5-flash-lite', name: 'Gemini 2.5 Flash Lite', contextWindow: 1048576, maxTokens: 65536, input: ['text', 'image'] },
  { id: 'gpt-6.1-terra', name: 'GPT 6.1 Terra', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'gpt-6-sol', name: 'GPT-6 Sol', contextWindow: 922000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'gpt-6-luna', name: 'GPT-6 Luna', contextWindow: 922000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'gpt-6-astra', name: 'GPT-6 Astra', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'gpt-5.6-luna', name: 'GPT 5.6 Luna', contextWindow: 1050000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'gpt-5.6-terra', name: 'GPT 5.6 Terra', contextWindow: 1050000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'gpt-5.6-sol', name: 'GPT 5.6 Sol', contextWindow: 1050000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'gpt-5.4-nano', name: 'GPT  5.4  Nano', contextWindow: 400000, maxTokens: 65000, input: ['text', 'image'] },
  { id: 'gpt-oss-120b', name: 'GPT OSS 120B', contextWindow: 128000, maxTokens: 16384, input: ['text'] },
  { id: 'gpt-oss-120b-sale', name: 'GPT OSS 120B Sale', contextWindow: 128000, maxTokens: 16384, input: ['text'] },
  { id: 'gpt-oss-20b', name: 'GPT OSS 20B', contextWindow: 128000, maxTokens: 16384, input: ['text'] },
  { id: 'hy4-flash-sale', name: 'Tencent: Hy4 flash sale', contextWindow: 1048576, maxTokens: 65536, input: ['text', 'image'] },
  { id: 'hy4-flash', name: 'Tencent: Hy4 flash', contextWindow: 1048576, maxTokens: 65536, input: ['text', 'image'] },
  { id: 'hy4-preview', name: 'Tencent: Hy4 Preview', contextWindow: 1000000, maxTokens: 64000, input: ['text'] },
  { id: 'hy3', name: 'Tencent: Hy3', contextWindow: 131070, maxTokens: 131070, input: ['text'] },
  { id: 'agnes-3.0-flash', name: 'Agnes 3.0 Flash', contextWindow: 512000, maxTokens: 65536, input: ['text', 'image'] },
  { id: 'agnes-2.5-flash', name: 'Agnes 2.5 Flash', contextWindow: 512000, maxTokens: 65536, input: ['text', 'image'] },
  { id: 'muse-glimmer', name: 'Muse Glimmer', contextWindow: 131072, maxTokens: 32000, input: ['text', 'image'] },
  { id: 'nemotron-3.5-super-vl', name: 'Nemotron 3.5 Super VL', contextWindow: 1048576, maxTokens: 131072, input: ['text', 'image'] },
  { id: 'inkling-2-small', name: 'Inkling 2 Small', contextWindow: 1048576, maxTokens: 524288, input: ['text', 'image'] },
  { id: 'mistral-large', name: 'Mistral Large 4', contextWindow: 128000, maxTokens: 64000, input: ['text', 'image'] },
  { id: 'step-5-preview-sale', name: 'Step 5 Preview Sale', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'nemotron-3.5-lightning', name: 'Nemotron 3.5 Lightning', contextWindow: 262144, maxTokens: 262144, input: ['text'] },
  { id: 'nemotron-3.5-bolt', name: 'Nemotron 3.5 Bolt', contextWindow: 128000, maxTokens: 16000, input: ['text'] },
  { id: 'nemotron-3-ultra', name: 'Nemotron 3 Ultra 550b a55b', contextWindow: 1000000, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'longcat-2.5', name: 'Meituan: LongCat 2.5', contextWindow: 1048576, maxTokens: 131072, input: ['text', 'image'] },
  { id: 'otter-alpha', name: 'Otter Alpha (Free)', contextWindow: 2752512, maxTokens: 128000, input: ['text', 'image'] },
  { id: 'subq-savant-1.4', name: 'SubQ Savant 1.4 (Free)', contextWindow: 4194304, maxTokens: 128000, input: ['text', 'image'] },
]
