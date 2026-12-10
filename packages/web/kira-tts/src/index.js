/**
 * Kira text-to-speech: one Host implementation shared by the `generate_speech` agent tool,
 * the `/kira-tts` command, and the Web page's private RPC channel.
 *
 * Speech is synthesized via https://kiraai.vn/api/v1/audio/speech using the `KIRA_API_KEY`
 * credential reference resolved per request. Returned PCM/WAV/MP3 bytes are saved into the
 * Session working directory under `kira-voices/`.
 * @module @deepseek-ai/dsh-kira-tts
 */

/** Cordis plugin name used by Loader diagnostics. */
export const name = 'kira-tts'

/** Services this plugin waits for before mounting. */
export const inject = ['tools', 'fs', 'workingDirectory', 'credentials', 'connection']

/** Official Kira AI OpenAI-compatible API base URL. */
export const KIRA_BASE_URL = 'https://kiraai.vn/api/v1'

/** Path of the TTS operation under {@link KIRA_BASE_URL}. */
export const AUDIO_SPEECH_PATH = '/audio/speech'

/** Credential reference holding the Kira AI API key. */
export const KIRA_API_KEY_ENV = 'KIRA_API_KEY'

/** Default active TTS models from https://kiraai.vn/api/v1/models (instant fallback when offline). */
export const DEFAULT_TTS_MODEL_CATALOG = [
  { id: 'kira-3.0-flash-tts', name: 'Kira 3.0 TTS' },
  { id: 'kira-2.0-flash-tts', name: 'Kira 2.0 TTS' },
  { id: 'gemini-3.1-flash-tts-preview', name: 'Gemini 3.1 Flash TTS' },
  { id: 'gemini-2.5-flash-tts', name: 'Gemini 2.5 Flash TTS' },
]

/** Default TTS model IDs. */
export const TTS_MODELS = DEFAULT_TTS_MODEL_CATALOG.map(m => m.id)

/** Official 30 Kira AI voices from kiraai.vn with Vietnamese and English descriptions. */
export const KIRA_VOICES = [
  { name: 'Kore', descVi: 'Mạnh mẽ', descEn: 'Powerful' },
  { name: 'Aoede', descVi: 'Thoải mái', descEn: 'Relaxed' },
  { name: 'Fenrir', descVi: 'Sôi nổi', descEn: 'Energetic' },
  { name: 'Puck', descVi: 'Tự tin', descEn: 'Confident' },
  { name: 'Charon', descVi: 'Thông tin', descEn: 'Informative' },
  { name: 'Achernar', descVi: 'Nhẹ nhàng', descEn: 'Gentle' },
  { name: 'Achird', descVi: 'Thân thiện', descEn: 'Friendly' },
  { name: 'Algieba', descVi: 'Mượt mà', descEn: 'Smooth' },
  { name: 'Algenib', descVi: 'Trầm ấm', descEn: 'Warm deep' },
  { name: 'Alnilam', descVi: 'Chắc chắn', descEn: 'Confident' },
  { name: 'Autonoe', descVi: 'Rạng rỡ', descEn: 'Bright' },
  { name: 'Callirrhoe', descVi: 'Dễ chịu', descEn: 'Pleasant' },
  { name: 'Despina', descVi: 'Ấm áp', descEn: 'Warm' },
  { name: 'Enceladus', descVi: 'Thì thầm', descEn: 'Whispering' },
  { name: 'Erinome', descVi: 'Rõ ràng', descEn: 'Clear' },
  { name: 'Gacrux', descVi: 'Chín chắn', descEn: 'Mature' },
  { name: 'Iapetus', descVi: 'Trong trẻo', descEn: 'Crisp' },
  { name: 'Laomedeia', descVi: 'Vui tươi', descEn: 'Playful' },
  { name: 'Leda', descVi: 'Trẻ trung', descEn: 'Youthful' },
  { name: 'Orus', descVi: 'Trầm ổn', descEn: 'Calm deep' },
  { name: 'Pulcherrima', descVi: 'Cuốn hút', descEn: 'Charming' },
  { name: 'Rasalgethi', descVi: 'Dẫn dắt', descEn: 'Guiding' },
  { name: 'Sadachbia', descVi: 'Linh hoạt', descEn: 'Versatile' },
  { name: 'Sadaltager', descVi: 'Uyên bác', descEn: 'Scholarly' },
  { name: 'Schedar', descVi: 'Cân bằng', descEn: 'Balanced' },
  { name: 'Sulafat', descVi: 'Thuyết phục', descEn: 'Persuasive' },
  { name: 'Umbriel', descVi: 'Đáng tin', descEn: 'Trustworthy' },
  { name: 'Vindemiatrix', descVi: 'Dịu dàng', descEn: 'Soft' },
  { name: 'Zephyr', descVi: 'Nhiệt huyết', descEn: 'Passionate' },
  { name: 'Zubenelgenubi', descVi: 'Phóng khoáng', descEn: 'Expressive' },
]

/** Generic Connection RPC channel owned by this plugin. */
export const KIRA_TTS_CHANNEL = '/kira-tts'

/** RPC methods of {@link KIRA_TTS_CHANNEL}. */
export const KIRA_TTS_METHODS = { generate: 'generate', status: 'status' }

const DEFAULT_MODEL = 'kira-3.0-flash-tts'
const DEFAULT_VOICE = 'Kore'
const OUTPUT_DIRECTORY = 'kira-voices'
const MAX_INPUT_CHARS = 4000
const REQUEST_TIMEOUT_MS = 180_000
const MAX_RESPONSE_BYTES = 64 * 1024 * 1024
const MODEL_CACHE_TTL_MS = 10 * 60_000

let cachedTtsCatalog = null
let cachedTtsCatalogAt = 0

/** Fetch all active audio/TTS models live from https://kiraai.vn/api/v1/models with 10-minute cache. */
async function loadTtsModelCatalog() {
  if (cachedTtsCatalog !== null && Date.now() - cachedTtsCatalogAt < MODEL_CACHE_TTL_MS) {
    return cachedTtsCatalog
  }
  try {
    const response = await fetch(`${KIRA_BASE_URL}/models`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) return cachedTtsCatalog ?? DEFAULT_TTS_MODEL_CATALOG
    const payload = await response.json()
    const rawList = Array.isArray(payload) ? payload
      : Array.isArray(payload?.models) ? payload.models
        : Array.isArray(payload?.data) ? payload.data
          : []
    const parsed = []
    const seen = new Set()
    for (const item of rawList) {
      if (item === null || typeof item !== 'object') continue
      if (item.type !== 'audio') continue
      if (typeof item.status === 'string' && item.status !== 'active') continue
      const id = typeof item.id === 'string' ? item.id.trim() : ''
      if (id === '' || seen.has(id)) continue
      seen.add(id)
      const baseName = typeof item.name === 'string' && item.name.trim() !== '' ? item.name.trim() : id
      const displayName = item.is_free === true && !/\(free\)\s*$/i.test(baseName) ? `${baseName} (Free)` : baseName
      parsed.push({ id, name: displayName })
    }
    if (parsed.length > 0) {
      cachedTtsCatalog = parsed
      cachedTtsCatalogAt = Date.now()
      return parsed
    }
  } catch {
    // Fall back to preloaded catalog when offline or timed out.
  }
  return cachedTtsCatalog ?? DEFAULT_TTS_MODEL_CATALOG
}

/** One plugin-owned failure with a machine-readable code. */
export class KiraTtsError extends Error {
  /**
   * @param message - user-facing explanation.
   * @param code - stable failure code.
   */
  constructor(message, code) {
    super(message)
    this.name = 'KiraTtsError'
    this.code = code
  }
}

function codeOf(error) {
  return typeof error?.code === 'string' ? error.code : 'kira-tts/failed'
}

/** Read KIRA_API_KEY from credentials store or environment. */
async function kiraApiKey(ctx) {
  const credentials = ctx.get('credentials')
  let value
  if (credentials !== undefined) {
    const resolved = await credentials.resolve(KIRA_API_KEY_ENV)
    value = resolved?.value
  } else {
    value = process.env[KIRA_API_KEY_ENV]
  }
  if (typeof value !== 'string' || value.trim() === '') {
    throw new KiraTtsError(
      `No Kira AI API key is configured. Set ${KIRA_API_KEY_ENV} on the Models page or in the launching environment.`,
      'kira-tts/no-api-key',
    )
  }
  return value.trim()
}

/** Describe readiness, live models, voices, and output directory for the Web page. */
async function status(ctx) {
  const credentials = ctx.get('credentials')
  let ready = false
  try {
    ready = credentials !== undefined
      ? (await credentials.describe(KIRA_API_KEY_ENV)).configured
      : typeof process.env[KIRA_API_KEY_ENV] === 'string' && process.env[KIRA_API_KEY_ENV] !== ''
  } catch {
    ready = false
  }
  const modelOptions = await loadTtsModelCatalog()
  return {
    ready,
    models: modelOptions.map(m => m.id),
    modelOptions,
    voices: KIRA_VOICES,
    outputDirectory: OUTPUT_DIRECTORY,
    maxChars: MAX_INPUT_CHARS,
  }
}

/** Validate and normalize a TTS generation request. */
function normalizeRequest(request) {
  const invalid = message => new KiraTtsError(message, 'kira-tts/invalid-request')
  if (request === null || typeof request !== 'object') throw invalid('The speech request must be an object.')
  const rawText = typeof request.input === 'string' ? request.input : (typeof request.text === 'string' ? request.text : '')
  const input = rawText.trim()
  if (input === '') throw invalid('A non-empty text input is required.')
  if (input.length > MAX_INPUT_CHARS) throw invalid(`Input text exceeds ${MAX_INPUT_CHARS} characters.`)
  const model = request.model === undefined ? DEFAULT_MODEL : (typeof request.model === 'string' ? request.model.trim() : '')
  if (model === '') throw invalid('TTS model must be a non-empty string.')
  const voice = request.voice === undefined ? DEFAULT_VOICE : (typeof request.voice === 'string' ? request.voice.trim() : '')
  if (voice === '') throw invalid('Voice must be a non-empty string.')
  return { input, model, voice }
}

/**
 * Wrap raw 16-bit signed little-endian PCM bytes in a standard 44-byte RIFF/WAV header so
 * HTMLAudioElement and desktop media players can play the file directly.
 */
function wrapPcmAsWav(pcmBuffer, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const byteRate = sampleRate * channels * (bitsPerSample / 8)
  const blockAlign = channels * (bitsPerSample / 8)
  const header = Buffer.alloc(44)
  header.write('RIFF', 0, 'ascii')
  header.writeUInt32LE(36 + pcmBuffer.byteLength, 4)
  header.write('WAVE', 8, 'ascii')
  header.write('fmt ', 12, 'ascii')
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(channels, 22)
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(byteRate, 28)
  header.writeUInt16LE(blockAlign, 32)
  header.writeUInt16LE(bitsPerSample, 34)
  header.write('data', 36, 'ascii')
  header.writeUInt32LE(pcmBuffer.byteLength, 40)
  return Buffer.concat([header, pcmBuffer])
}

/** Normalize raw response bytes and MIME type to a playable audio buffer and file extension. */
function normalizeAudioBytes(rawBuffer, contentType) {
  const lower = String(contentType || '').toLowerCase()
  const isRiffWav = rawBuffer.length >= 12
    && rawBuffer.toString('ascii', 0, 4) === 'RIFF'
    && rawBuffer.toString('ascii', 8, 12) === 'WAVE'
  if (isRiffWav) return { data: rawBuffer, extension: 'wav', mimeType: 'audio/wav' }

  if (lower.includes('l16') || lower.includes('pcm') || lower.includes('linear')) {
    const rateMatch = lower.match(/rate=(\d+)/u)
    const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000
    return { data: wrapPcmAsWav(rawBuffer, sampleRate, 1, 16), extension: 'wav', mimeType: 'audio/wav' }
  }
  if (lower.includes('ogg')) return { data: rawBuffer, extension: 'ogg', mimeType: 'audio/ogg' }
  if (lower.includes('wav')) return { data: rawBuffer, extension: 'wav', mimeType: 'audio/wav' }
  return { data: rawBuffer, extension: 'mp3', mimeType: 'audio/mpeg' }
}

/** Call https://kiraai.vn/api/v1/audio/speech and return playable audio bytes. */
async function requestSpeech(ctx, request, signal) {
  const apiKey = await kiraApiKey(ctx)
  signal.throwIfAborted()
  let response
  try {
    response = await fetch(`${KIRA_BASE_URL}${AUDIO_SPEECH_PATH}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: request.model,
        input: request.input,
        voice: request.voice,
      }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
    })
  } catch (error) {
    if (signal.aborted) throw error
    throw new KiraTtsError(
      `The Kira TTS API could not be reached: ${error instanceof Error ? error.message : String(error)}`,
      'kira-tts/unreachable',
    )
  }

  const contentType = response.headers.get('content-type') ?? ''
  if (!response.ok) {
    const text = await response.text()
    let detail = text.slice(0, 300)
    try {
      const payload = JSON.parse(text)
      detail = payload?.error?.message ?? payload?.message ?? detail
    } catch {
      // Keep raw text detail.
    }
    const hint = response.status === 401 || response.status === 403 ? ` Check ${KIRA_API_KEY_ENV} on the Models page.` : ''
    throw new KiraTtsError(
      `The Kira TTS API refused the request (HTTP ${response.status}): ${detail}.${hint}`,
      'kira-tts/api-error',
    )
  }

  const arrayBuffer = await response.arrayBuffer()
  if (arrayBuffer.byteLength === 0) {
    throw new KiraTtsError('The Kira TTS API returned empty audio data.', 'kira-tts/empty-response')
  }
  if (arrayBuffer.byteLength > MAX_RESPONSE_BYTES) {
    throw new KiraTtsError('The Kira TTS API returned an oversized audio file.', 'kira-tts/oversized-response')
  }
  return normalizeAudioBytes(Buffer.from(arrayBuffer), contentType)
}

let sequence = 0

function fileNameFor(stamp, extension) {
  sequence += 1
  return `kira-tts-${stamp}-${String(sequence).padStart(3, '0')}.${extension}`
}

/** Synthesize speech and save the audio file into the Session working directory. */
async function generate(ctx, request, signal, cwd = ctx.workingDirectory.defaultDirectory, policy = undefined) {
  const normalized = normalizeRequest(request)
  const { data, extension, mimeType } = await requestSpeech(ctx, normalized, signal)
  signal.throwIfAborted()
  const stamp = new Date().toISOString().replace(/[:.]/gu, '-')
  const candidate = async () => ctx.fs.resolve(`${OUTPUT_DIRECTORY}/${fileNameFor(stamp, extension)}`, { cwd, signal })
  let target = await candidate()
  while (await ctx.fs.stat(target, signal) !== undefined) target = await candidate()
  await ctx.fs.writeBytes(target, data, undefined, signal, policy)
  const path = ctx.fs.processPath(target)
  return {
    path,
    bytes: data.byteLength,
    mimeType,
    model: normalized.model,
    voice: normalized.voice,
    input: normalized.input,
  }
}

const TTS_CALL_PRESENTATION = args => ({
  card: 'generic',
  title: `Generate speech (${String(args.voice ?? DEFAULT_VOICE)}): ${String(args.input ?? '').slice(0, 60)}`,
  kind: 'other',
})

function directoryFor(ctx, sessionId) {
  const agent = typeof sessionId === 'string' ? ctx.get('agents')?.get(sessionId) : undefined
  return agent === undefined ? ctx.workingDirectory.defaultDirectory : ctx.workingDirectory.get(agent.session)
}

/**
 * Register the `generate_speech` agent tool, `/kira-tts` command, and `/kira-tts` Web RPC channel.
 * @param ctx - Host context with tool, filesystem, credential, and connection services.
 */
export function apply(ctx) {
  ctx.inject(['systemPrompt'], (scope) => {
    scope.systemPrompt.section({
      name: 'tool:kira-tts',
      order: scope.systemPrompt.getSectionOrder('TOOL_READ'),
      text: 'Use generate_speech to convert text into natural speech audio with Kira AI; it saves the audio file in the Session working directory under kira-voices/ and returns its path.',
      retirement: 'The Kira text-to-speech tool is no longer available. Its guidance no longer applies.',
    })
  })

  ctx.effect(() => ctx.tools.register({
    name: 'generate_speech',
    description: 'Synthesize natural speech audio from text with the Kira AI text-to-speech API (/v1/audio/speech) and save it in the Session working directory under kira-voices/.',
    parameters: {
      input: { type: 'string', required: true, description: 'Text content to convert into speech (up to 4000 characters).' },
      voice: { type: 'string', description: `Voice name (default ${DEFAULT_VOICE}, e.g. Kore, Aoede, Fenrir, Puck, Charon, Despina, Zephyr).` },
      model: { type: 'string', description: `TTS model ID from https://kiraai.vn/api/v1/models (default ${DEFAULT_MODEL}, e.g. ${TTS_MODELS.join(', ')}).` },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          path: { type: 'string', description: 'Canonical absolute path of the saved audio file.' },
          bytes: { type: 'integer' },
          mimeType: { type: 'string' },
          model: { type: 'string' },
          voice: { type: 'string' },
          input: { type: 'string' },
        },
      },
      render: (_args, value) => [{
        type: 'text',
        text: `<path>${value.path}</path>\n<type>audio</type>\n<content>\nGenerated speech by ${value.model} (voice: ${value.voice}), ${value.bytes} bytes (${value.mimeType}).\n</content>`,
      }],
      presentationMeta: (_args, value) => ({ path: value.path }),
    },
    environment: 'independent',
    execute: (args, exec) => {
      const session = exec.agent?.session
      return generate(
        ctx,
        args,
        exec.signal,
        session === undefined ? ctx.workingDirectory.defaultDirectory : ctx.workingDirectory.get(session),
        ctx.get('sandboxPolicy')?.resolve({ session }),
      )
    },
    presentCall: TTS_CALL_PRESENTATION,
  }), 'kira-tts: generate_speech tool')

  ctx.inject(['commands'], (scope) => {
    scope.effect(() => scope.commands.register({
      name: 'kira-tts',
      description: 'Generate speech audio with Kira AI and save it in the workspace',
      input: { hint: '<text> [--voice Kore] [--model kira-3.0-flash-tts]' },
      handler: async ({ rawInput, signal }) => {
        const tokens = rawInput.trim().split(/\s+/u).filter(Boolean)
        let voice
        let model
        const words = []
        for (let index = 0; index < tokens.length; index += 1) {
          const token = tokens[index]
          if (token === '--voice') voice = tokens[++index]
          else if (token === '--model') model = tokens[++index]
          else words.push(token)
        }
        const input = words.join(' ').trim()
        if (input === '') {
          return { kind: 'error', text: 'Usage: /kira-tts <text> [--voice Kore] [--model kira-3.0-flash-tts]' }
        }
        try {
          const result = await generate(ctx, {
            input,
            ...voice === undefined ? {} : { voice },
            ...model === undefined ? {} : { model },
          }, signal)
          return { kind: 'success', text: `Saved ${result.path} (${result.model}, voice: ${result.voice}).` }
        } catch (error) {
          return { kind: 'error', text: error instanceof Error ? error.message : 'Speech generation failed.' }
        }
      },
    }), 'kira-tts: /kira-tts command')
  })

  ctx.inject(['connection', 'webServer'], (scope) => {
    scope.connection.rpc.handle(KIRA_TTS_CHANNEL, async (method, payload, signal, peer) => {
      // oxlint-disable-next-line typescript/no-unnecessary-condition -- other plugins can define non-owner principals.
      if (peer.principal.kind !== 'owner') {
        return { ok: false, error: { code: 'kira-tts/forbidden', message: 'Speech generation requires owner access.', details: {} } }
      }
      try {
        signal.throwIfAborted()
        if (method === KIRA_TTS_METHODS.status) {
          const request = payload !== null && typeof payload === 'object' ? payload : {}
          const cwd = directoryFor(ctx, request.sessionId)
          return { ok: true, value: { ...await status(ctx), cwd } }
        }
        if (method === KIRA_TTS_METHODS.generate) {
          const request = payload !== null && typeof payload === 'object' ? payload : {}
          const cwd = directoryFor(ctx, request.sessionId)
          const session = typeof request.sessionId === 'string' ? ctx.get('agents')?.get(request.sessionId)?.session : undefined
          return { ok: true, value: await generate(ctx, request, signal, cwd, ctx.get('sandboxPolicy')?.resolve({ session })) }
        }
        return {
          ok: false,
          error: { code: 'kira-tts/unknown-method', message: `Unknown method ${String(method)}.`, details: {} },
        }
      } catch (error) {
        if (signal.aborted) throw error
        return {
          ok: false,
          error: { code: codeOf(error), message: error instanceof Error ? error.message : String(error), details: {} },
        }
      }
    })
  })
}
