/**
 * Kira video generation: one Host implementation shared by the `generate_video` agent tool,
 * the `/kira-video` command, and the Web page's private RPC channel.
 *
 * Video tasks are submitted to https://kiraai.vn/api/v1/videos/generations and polled via
 * https://kiraai.vn/api/v1/videos/operations/:id until complete. Both synchronous base64
 * responses, Vertex LRO base64 responses, and Seedance/Yeta content downloads are supported,
 * saving the final MP4 into the Session working directory under `kira-videos/`.
 * @module @deepseek-ai/dsh-kira-video
 */

/** Cordis plugin name used by Loader diagnostics. */
export const name = 'kira-video'

/** Services this plugin waits for before mounting. */
export const inject = ['tools', 'fs', 'workingDirectory', 'credentials', 'connection']

/** Official Kira AI OpenAI-compatible API base URL. */
export const KIRA_BASE_URL = 'https://kiraai.vn/api/v1'

/** Origin of Kira AI for resolving relative content URLs. */
const KIRA_ORIGIN = 'https://kiraai.vn'

/** Path of the video generation operation under {@link KIRA_BASE_URL}. */
export const VIDEO_GENERATIONS_PATH = '/videos/generations'

/** Credential reference holding the Kira AI API key. */
export const KIRA_API_KEY_ENV = 'KIRA_API_KEY'

/** Default active video models from https://kiraai.vn/api/v1/models (instant fallback when offline). */
export const DEFAULT_VIDEO_MODEL_CATALOG = [
  { id: 'kira-3.0-video', name: 'Kira 3.0 Video' },
  { id: 'kira-3.0-video-flash', name: 'Kira 3.0 Video Flash' },
  { id: 'seedance-2.0-mini', name: 'Seedance 2.0 Mini' },
  { id: 'seedance-2.0-fast', name: 'Seedance 2.0 Fast' },
  { id: 'seedance-2.0-pro', name: 'Seedance 2.0 Pro' },
  { id: 'seedance-2.5', name: 'Seedance 2.5' },
]

/** Default video model IDs. */
export const VIDEO_MODELS = DEFAULT_VIDEO_MODEL_CATALOG.map(m => m.id)

/** Aspect ratios accepted by Kira video models. */
export const ASPECT_RATIOS = ['16:9', '9:16', '1:1', '4:3', '3:4']

/** Supported video durations in seconds. */
export const DURATIONS = [4, 6, 8, 10]

/** Supported video resolutions (used by Seedance models). */
export const RESOLUTIONS = ['480p', '720p', '1080p', '4K']

/** Generic Connection RPC channel owned by this plugin. */
export const KIRA_VIDEO_CHANNEL = '/kira-video'

/** RPC methods of {@link KIRA_VIDEO_CHANNEL}. */
export const KIRA_VIDEO_METHODS = {
  status: 'status',
  start: 'start',
  poll: 'poll',
  generate: 'generate',
}

const DEFAULT_MODEL = 'kira-3.0-video'
const DEFAULT_ASPECT_RATIO = '16:9'
const DEFAULT_DURATION = 6
const DEFAULT_RESOLUTION = '720p'
const OUTPUT_DIRECTORY = 'kira-videos'
const SUBMIT_TIMEOUT_MS = 180_000
const POLL_REQUEST_TIMEOUT_MS = 60_000
const DOWNLOAD_TIMEOUT_MS = 180_000
const POLL_INTERVAL_MS = 4_000
const MAX_POLL_DURATION_MS = 10 * 60_000
const MAX_VIDEO_BYTES = 256 * 1024 * 1024
const MAX_REFERENCE_BYTES = 10 * 1024 * 1024
const MODEL_CACHE_TTL_MS = 10 * 60_000

let cachedVideoCatalog = null
let cachedVideoCatalogAt = 0

/** Fetch all active video models live from https://kiraai.vn/api/v1/models with 10-minute cache. */
async function loadVideoModelCatalog() {
  if (cachedVideoCatalog !== null && Date.now() - cachedVideoCatalogAt < MODEL_CACHE_TTL_MS) {
    return cachedVideoCatalog
  }
  try {
    const response = await fetch(`${KIRA_BASE_URL}/models`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) return cachedVideoCatalog ?? DEFAULT_VIDEO_MODEL_CATALOG
    const payload = await response.json()
    const rawList = Array.isArray(payload) ? payload
      : Array.isArray(payload?.models) ? payload.models
        : Array.isArray(payload?.data) ? payload.data
          : []
    const parsed = []
    const seen = new Set()
    for (const item of rawList) {
      if (item === null || typeof item !== 'object') continue
      if (item.type !== 'video') continue
      if (typeof item.status === 'string' && item.status !== 'active') continue
      const id = typeof item.id === 'string' ? item.id.trim() : ''
      if (id === '' || seen.has(id)) continue
      seen.add(id)
      const baseName = typeof item.name === 'string' && item.name.trim() !== '' ? item.name.trim() : id
      const displayName = item.is_free === true && !/\(free\)\s*$/i.test(baseName) ? `${baseName} (Free)` : baseName
      parsed.push({ id, name: displayName })
    }
    if (parsed.length > 0) {
      cachedVideoCatalog = parsed
      cachedVideoCatalogAt = Date.now()
      return parsed
    }
  } catch {
    // Fall back to preloaded catalog when offline or timed out.
  }
  return cachedVideoCatalog ?? DEFAULT_VIDEO_MODEL_CATALOG
}

/** One plugin-owned failure with a machine-readable code. */
export class KiraVideoError extends Error {
  /**
   * @param message - user-facing explanation.
   * @param code - stable failure code.
   */
  constructor(message, code) {
    super(message)
    this.name = 'KiraVideoError'
    this.code = code
  }
}

function codeOf(error) {
  return typeof error?.code === 'string' ? error.code : 'kira-video/failed'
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
    throw new KiraVideoError(
      `No Kira AI API key is configured. Set ${KIRA_API_KEY_ENV} on the Models page or in the launching environment.`,
      'kira-video/no-api-key',
    )
  }
  return value.trim()
}

/** Describe readiness, live video models, options, and output directory for the Web page. */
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
  const modelOptions = await loadVideoModelCatalog()
  return {
    ready,
    models: modelOptions.map(m => m.id),
    modelOptions,
    aspectRatios: [...ASPECT_RATIOS],
    durations: [...DURATIONS],
    resolutions: [...RESOLUTIONS],
    outputDirectory: OUTPUT_DIRECTORY,
  }
}

function sniffImageMimeType(base64) {
  const head = Buffer.from(base64.slice(0, 24), 'base64')
  if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) return 'image/png'
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'image/jpeg'
  if (head.length >= 12 && head.toString('ascii', 0, 4) === 'RIFF' && head.toString('ascii', 8, 12) === 'WEBP') return 'image/webp'
  return 'image/png'
}

/** Validate and normalize one video generation request. */
function normalizeRequest(request) {
  const invalid = message => new KiraVideoError(message, 'kira-video/invalid-request')
  if (request === null || typeof request !== 'object') throw invalid('The video request must be an object.')
  const prompt = typeof request.prompt === 'string' ? request.prompt.trim() : ''
  if (prompt === '') throw invalid('A non-empty prompt is required.')
  const model = request.model === undefined ? DEFAULT_MODEL : (typeof request.model === 'string' ? request.model.trim() : '')
  if (model === '') throw invalid('Video model must be a non-empty string.')
  const aspectRatio = request.aspectRatio === undefined ? DEFAULT_ASPECT_RATIO : String(request.aspectRatio).trim()
  if (!ASPECT_RATIOS.includes(aspectRatio)) throw invalid(`Unknown aspect ratio "${aspectRatio}"; use one of ${ASPECT_RATIOS.join(', ')}.`)
  const rawDuration = request.durationSeconds === undefined ? DEFAULT_DURATION : Number(request.durationSeconds)
  if (!Number.isFinite(rawDuration) || rawDuration < 2 || rawDuration > 15) {
    throw invalid('durationSeconds must be between 2 and 15 seconds.')
  }
  const durationSeconds = Math.round(rawDuration)
  const resolution = request.resolution === undefined ? DEFAULT_RESOLUTION : String(request.resolution).trim()
  if (!RESOLUTIONS.includes(resolution)) throw invalid(`Unknown resolution "${resolution}"; use one of ${RESOLUTIONS.join(', ')}.`)
  const audio = request.audio === undefined ? true : Boolean(request.audio)
  const references = request.referenceImages === undefined ? [] : request.referenceImages
  if (!Array.isArray(references)) throw invalid('referenceImages must be an array of base64 image strings.')
  for (const entry of references) {
    if (typeof entry !== 'string' || entry.trim() === '') throw invalid('Each reference image must be a non-empty base64 string.')
    if (entry.length > Math.ceil(MAX_REFERENCE_BYTES / 3) * 4) throw invalid(`A reference image exceeds ${MAX_REFERENCE_BYTES} bytes.`)
  }
  return {
    prompt,
    model,
    aspectRatio,
    durationSeconds,
    resolution,
    audio,
    referenceImages: references.map(data => ({ mimeType: sniffImageMimeType(data), data })),
  }
}

let sequence = 0

function fileNameFor(stamp) {
  sequence += 1
  return `kira-video-${stamp}-${String(sequence).padStart(3, '0')}.mp4`
}

/** Save decoded MP4 bytes to the Session working directory. */
async function saveVideoBytes(ctx, data, meta, signal, cwd, policy) {
  signal.throwIfAborted()
  const stamp = new Date().toISOString().replace(/[:.]/gu, '-')
  const candidate = async () => ctx.fs.resolve(`${OUTPUT_DIRECTORY}/${fileNameFor(stamp)}`, { cwd, signal })
  let target = await candidate()
  while (await ctx.fs.stat(target, signal) !== undefined) target = await candidate()
  await ctx.fs.writeBytes(target, data, undefined, signal, policy)
  return {
    done: true,
    status: 'completed',
    path: ctx.fs.processPath(target),
    bytes: data.byteLength,
    model: meta.model,
    aspectRatio: meta.aspectRatio,
    durationSeconds: meta.durationSeconds,
    resolution: meta.resolution,
    prompt: meta.prompt,
  }
}

/** Resolve a completed API payload (base64, content_url, or url) into MP4 bytes. */
async function extractVideoBytes(payload, apiKey, signal) {
  const first = Array.isArray(payload?.data) ? payload.data[0] : undefined
  if (typeof first?.b64_json === 'string' && first.b64_json !== '') {
    return Buffer.from(first.b64_json, 'base64')
  }

  let downloadUrl = null
  let sendAuth = false
  if (typeof payload?.content_url === 'string' && payload.content_url !== '') {
    const raw = payload.content_url
    if (raw.startsWith('http://') || raw.startsWith('https://')) {
      downloadUrl = raw
    } else if (raw.startsWith('/api/')) {
      downloadUrl = `${KIRA_ORIGIN}${raw}`
    } else if (raw.startsWith('/v1/')) {
      downloadUrl = `${KIRA_ORIGIN}/api${raw}`
    } else {
      downloadUrl = `${KIRA_BASE_URL}/${raw.replace(/^\/+/u, '')}`
    }
    sendAuth = downloadUrl.startsWith(KIRA_ORIGIN)
  } else if (typeof payload?.url === 'string' && payload.url !== '') {
    downloadUrl = payload.url
    sendAuth = downloadUrl.startsWith(KIRA_ORIGIN)
  }

  if (downloadUrl === null) {
    throw new KiraVideoError('The Kira video API completed without returning video data or a download URL.', 'kira-video/empty-response')
  }

  let response
  try {
    response = await fetch(downloadUrl, {
      method: 'GET',
      headers: sendAuth ? { authorization: `Bearer ${apiKey}` } : {},
      signal: AbortSignal.any([signal, AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS)]),
    })
  } catch (error) {
    if (signal.aborted) throw error
    throw new KiraVideoError(
      `Failed to download the generated video: ${error instanceof Error ? error.message : String(error)}`,
      'kira-video/download-failed',
    )
  }
  if (!response.ok) {
    throw new KiraVideoError(`Failed to download the generated video (HTTP ${response.status}).`, 'kira-video/download-failed')
  }
  const arrayBuffer = await response.arrayBuffer()
  if (arrayBuffer.byteLength === 0) {
    throw new KiraVideoError('Downloaded video file was empty.', 'kira-video/empty-response')
  }
  if (arrayBuffer.byteLength > MAX_VIDEO_BYTES) {
    throw new KiraVideoError('Downloaded video exceeds the maximum supported size.', 'kira-video/oversized-response')
  }
  return Buffer.from(arrayBuffer)
}

/**
 * Submit a video generation request to https://kiraai.vn/api/v1/videos/generations.
 * Returns either a completed saved result or a pending operation handle for polling.
 */
async function startVideoTask(ctx, request, signal, cwd, policy) {
  const normalized = normalizeRequest(request)
  const apiKey = await kiraApiKey(ctx)
  signal.throwIfAborted()

  const body = {
    model: normalized.model,
    prompt: normalized.prompt,
    aspect_ratio: normalized.aspectRatio,
    duration_seconds: normalized.durationSeconds,
    seconds: normalized.durationSeconds,
    resolution: normalized.resolution,
    audio: normalized.audio,
    ...normalized.referenceImages.length === 0 ? {} : {
      reference_images: normalized.referenceImages.map(image => ({ mime_type: image.mimeType, data: image.data })),
    },
  }

  let response
  try {
    response = await fetch(`${KIRA_BASE_URL}${VIDEO_GENERATIONS_PATH}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
      signal: AbortSignal.any([signal, AbortSignal.timeout(SUBMIT_TIMEOUT_MS)]),
    })
  } catch (error) {
    if (signal.aborted) throw error
    throw new KiraVideoError(
      `The Kira video API could not be reached: ${error instanceof Error ? error.message : String(error)}`,
      'kira-video/unreachable',
    )
  }

  const text = await response.text()
  let payload
  try {
    payload = JSON.parse(text)
  } catch {
    throw new KiraVideoError(
      `The Kira video API returned an unreadable response (HTTP ${response.status}).`,
      'kira-video/malformed-response',
    )
  }
  if (!response.ok) {
    const detail = payload?.error?.message ?? payload?.message ?? text.slice(0, 300)
    const hint = response.status === 401 || response.status === 403 ? ` Check ${KIRA_API_KEY_ENV} or video access on kiraai.vn.` : ''
    throw new KiraVideoError(
      `The Kira video API refused the request (HTTP ${response.status}): ${detail}.${hint}`,
      'kira-video/api-error',
    )
  }

  if (payload.done === true || payload.status === 'completed') {
    const bytes = await extractVideoBytes(payload, apiKey, signal)
    return saveVideoBytes(ctx, bytes, normalized, signal, cwd, policy)
  }

  const taskId = typeof payload.id === 'string' && payload.id !== '' ? payload.id
    : (typeof payload.operation_name === 'string' ? payload.operation_name : '')
  if (taskId === '') {
    throw new KiraVideoError('The Kira video API did not return an operation ID.', 'kira-video/malformed-response')
  }

  return {
    done: false,
    id: taskId,
    operationName: typeof payload.operation_name === 'string' ? payload.operation_name : undefined,
    status: typeof payload.status === 'string' ? payload.status : 'processing',
    progress: typeof payload.progress === 'number' ? payload.progress : 0,
    model: normalized.model,
    aspectRatio: normalized.aspectRatio,
    durationSeconds: normalized.durationSeconds,
    resolution: normalized.resolution,
    prompt: normalized.prompt,
  }
}

/** Poll one video operation once; when complete, downloads and saves the MP4 into the workspace. */
async function pollVideoTask(ctx, task, signal, cwd, policy) {
  const apiKey = await kiraApiKey(ctx)
  signal.throwIfAborted()
  const taskId = typeof task?.id === 'string' ? task.id.trim() : ''
  if (taskId === '') throw new KiraVideoError('Missing video task ID.', 'kira-video/invalid-request')

  const params = new URLSearchParams()
  if (typeof task.model === 'string' && task.model !== '') params.set('model', task.model)
  if (typeof task.operationName === 'string' && task.operationName !== '') params.set('operation_name', task.operationName)
  const query = params.toString()
  const url = `${KIRA_BASE_URL}/videos/operations/${encodeURIComponent(taskId)}${query === '' ? '' : `?${query}`}`

  let response
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.any([signal, AbortSignal.timeout(POLL_REQUEST_TIMEOUT_MS)]),
    })
  } catch (error) {
    if (signal.aborted) throw error
    throw new KiraVideoError(
      `Failed to check video generation status: ${error instanceof Error ? error.message : String(error)}`,
      'kira-video/unreachable',
    )
  }

  const text = await response.text()
  let payload
  try {
    payload = JSON.parse(text)
  } catch {
    throw new KiraVideoError(
      `The Kira video API returned an unreadable poll response (HTTP ${response.status}).`,
      'kira-video/malformed-response',
    )
  }
  if (!response.ok) {
    const detail = payload?.error?.message ?? payload?.message ?? text.slice(0, 300)
    throw new KiraVideoError(
      `Video generation failed (HTTP ${response.status}): ${detail}`,
      'kira-video/api-error',
    )
  }

  if (payload.status === 'failed' || payload.error) {
    const detail = payload?.error?.message ?? payload?.message ?? 'Video generation failed on the server.'
    throw new KiraVideoError(detail, 'kira-video/api-error')
  }

  if (payload.done === true || payload.status === 'completed') {
    const bytes = await extractVideoBytes(payload, apiKey, signal)
    return saveVideoBytes(ctx, bytes, {
      model: task.model ?? payload.model ?? DEFAULT_MODEL,
      aspectRatio: task.aspectRatio ?? DEFAULT_ASPECT_RATIO,
      durationSeconds: task.durationSeconds ?? payload.seconds ?? DEFAULT_DURATION,
      resolution: task.resolution ?? payload.resolution ?? DEFAULT_RESOLUTION,
      prompt: task.prompt ?? '',
    }, signal, cwd, policy)
  }

  return {
    done: false,
    id: taskId,
    operationName: task.operationName,
    status: typeof payload.status === 'string' ? payload.status : 'processing',
    progress: typeof payload.progress === 'number' ? payload.progress : 0,
  }
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(signal.reason); return }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      reject(signal.reason)
    }
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

/** End-to-end video generation (submit + poll until complete + save MP4). */
async function generate(ctx, request, signal, cwd = ctx.workingDirectory.defaultDirectory, policy = undefined) {
  const started = await startVideoTask(ctx, request, signal, cwd, policy)
  if (started.done) return started
  const deadline = Date.now() + MAX_POLL_DURATION_MS
  while (Date.now() < deadline) {
    await sleep(POLL_INTERVAL_MS, signal)
    const next = await pollVideoTask(ctx, started, signal, cwd, policy)
    if (next.done) return next
  }
  throw new KiraVideoError('Video generation timed out after 10 minutes.', 'kira-video/timeout')
}

async function referenceImagesOf(ctx, attachments, refPath, signal, cwd = ctx.workingDirectory.defaultDirectory) {
  const references = []
  for (const block of attachments) {
    if (block.type !== 'image') throw new KiraVideoError('Only image attachments can be reference images.', 'kira-video/invalid-request')
    const stored = await ctx.attachments.readImage(block.attachment)
    references.push(Buffer.from(stored.data).toString('base64'))
  }
  if (refPath !== undefined) {
    const source = await ctx.fs.resolve(refPath, { cwd, signal })
    const info = await ctx.fs.stat(source, signal)
    if (info?.type !== 'file') throw new KiraVideoError(`Reference image not found: ${refPath}`, 'kira-video/invalid-request')
    references.push(Buffer.from(await ctx.fs.readBytes(source, signal, MAX_REFERENCE_BYTES)).toString('base64'))
  }
  return references
}

const VIDEO_CALL_PRESENTATION = args => ({
  card: 'generic',
  title: `Generate video: ${String(args.prompt ?? '').slice(0, 70)}`,
  kind: 'other',
})

function directoryFor(ctx, sessionId) {
  const agent = typeof sessionId === 'string' ? ctx.get('agents')?.get(sessionId) : undefined
  return agent === undefined ? ctx.workingDirectory.defaultDirectory : ctx.workingDirectory.get(agent.session)
}

/**
 * Register the `generate_video` agent tool, `/kira-video` command, and `/kira-video` Web RPC channel.
 * @param ctx - Host context with tool, filesystem, credential, and connection services.
 */
export function apply(ctx) {
  ctx.inject(['systemPrompt'], (scope) => {
    scope.systemPrompt.section({
      name: 'tool:kira-video',
      order: scope.systemPrompt.getSectionOrder('TOOL_READ'),
      text: 'Use generate_video to create a video clip with Kira AI; it submits the task, waits until rendering finishes, saves the MP4 in the Session working directory under kira-videos/, and returns its path.',
      retirement: 'The Kira video generation tool is no longer available. Its guidance no longer applies.',
    })
  })

  ctx.effect(() => ctx.tools.register({
    name: 'generate_video',
    description: 'Generate a video clip with the Kira AI video API (/v1/videos/generations) and save it as an MP4 in the Session working directory under kira-videos/. Supports text-to-video and image-to-video.',
    parameters: {
      prompt: { type: 'string', required: true, description: 'Detailed scene, motion, camera angle, and style description for the video.' },
      model: { type: 'string', description: `Video model ID from https://kiraai.vn/api/v1/models (default ${DEFAULT_MODEL}, e.g. ${VIDEO_MODELS.join(', ')}).` },
      aspectRatio: { type: 'string', enum: ASPECT_RATIOS, description: `Output aspect ratio (default ${DEFAULT_ASPECT_RATIO}).` },
      durationSeconds: { type: 'integer', description: `Duration in seconds (default ${DEFAULT_DURATION}, e.g. 4, 6, 8, 10).` },
      resolution: { type: 'string', enum: RESOLUTIONS, description: `Output resolution for Seedance models (default ${DEFAULT_RESOLUTION}).` },
      audio: { type: 'boolean', description: 'Generate synchronized audio when supported by the model (default true).' },
      referenceImages: {
        type: 'array',
        items: { type: 'string' },
        description: 'Optional base64-encoded reference images (no data URL prefix) for image-to-video generation.',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          done: { type: 'boolean' },
          status: { type: 'string' },
          path: { type: 'string', description: 'Canonical absolute path of the saved MP4.' },
          bytes: { type: 'integer' },
          model: { type: 'string' },
          aspectRatio: { type: 'string' },
          durationSeconds: { type: 'integer' },
          resolution: { type: 'string' },
          prompt: { type: 'string' },
        },
      },
      render: (_args, value) => [{
        type: 'text',
        text: `<path>${value.path}</path>\n<type>video</type>\n<content>\nGenerated video by ${value.model} (${value.aspectRatio}, ${value.durationSeconds}s, ${value.resolution}), ${value.bytes} bytes.\n</content>`,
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
    presentCall: VIDEO_CALL_PRESENTATION,
  }), 'kira-video: generate_video tool')

  ctx.inject(['commands'], (scope) => {
    scope.effect(() => scope.commands.register({
      name: 'kira-video',
      description: 'Generate a video with Kira AI and save it in the workspace',
      input: { hint: '<prompt> [--ratio 16:9] [--duration 6] [--resolution 720p] [--model kira-3.0-video] [--no-audio] [--ref image.png]', attachments: true },
      handler: async ({ rawInput, attachments, signal }) => {
        const tokens = rawInput.trim().split(/\s+/u).filter(Boolean)
        let ratio
        let duration
        let resolution
        let model
        let refPath
        let audio
        const words = []
        for (let index = 0; index < tokens.length; index += 1) {
          const token = tokens[index]
          if (token === '--ratio') ratio = tokens[++index]
          else if (token === '--duration') duration = Number(tokens[++index])
          else if (token === '--resolution') resolution = tokens[++index]
          else if (token === '--model') model = tokens[++index]
          else if (token === '--ref') refPath = tokens[++index]
          else if (token === '--no-audio') audio = false
          else words.push(token)
        }
        const prompt = words.join(' ').trim()
        if (prompt === '') {
          return { kind: 'error', text: 'Usage: /kira-video <prompt> [--ratio 16:9] [--duration 6] [--resolution 720p] [--model kira-3.0-video] [--no-audio] [--ref image.png]' }
        }
        try {
          const references = await referenceImagesOf(ctx, attachments, refPath, signal)
          const result = await generate(ctx, {
            prompt,
            ...ratio === undefined ? {} : { aspectRatio: ratio },
            ...duration === undefined ? {} : { durationSeconds: duration },
            ...resolution === undefined ? {} : { resolution },
            ...model === undefined ? {} : { model },
            ...audio === undefined ? {} : { audio },
            ...references.length === 0 ? {} : { referenceImages: references },
          }, signal)
          return { kind: 'success', text: `Saved ${result.path} (${result.model}, ${result.aspectRatio}, ${result.durationSeconds}s).` }
        } catch (error) {
          return { kind: 'error', text: error instanceof Error ? error.message : 'Video generation failed.' }
        }
      },
    }), 'kira-video: /kira-video command')
  })

  ctx.inject(['connection', 'webServer'], (scope) => {
    scope.connection.rpc.handle(KIRA_VIDEO_CHANNEL, async (method, payload, signal, peer) => {
      // oxlint-disable-next-line typescript/no-unnecessary-condition -- other plugins can define non-owner principals.
      if (peer.principal.kind !== 'owner') {
        return { ok: false, error: { code: 'kira-video/forbidden', message: 'Video generation requires owner access.', details: {} } }
      }
      try {
        signal.throwIfAborted()
        const request = payload !== null && typeof payload === 'object' ? payload : {}
        const cwd = directoryFor(ctx, request.sessionId)
        const session = typeof request.sessionId === 'string' ? ctx.get('agents')?.get(request.sessionId)?.session : undefined
        const policy = ctx.get('sandboxPolicy')?.resolve({ session })

        if (method === KIRA_VIDEO_METHODS.status) {
          return { ok: true, value: { ...await status(ctx), cwd } }
        }
        if (method === KIRA_VIDEO_METHODS.start) {
          return { ok: true, value: await startVideoTask(ctx, request, signal, cwd, policy) }
        }
        if (method === KIRA_VIDEO_METHODS.poll) {
          return { ok: true, value: await pollVideoTask(ctx, request, signal, cwd, policy) }
        }
        if (method === KIRA_VIDEO_METHODS.generate) {
          return { ok: true, value: await generate(ctx, request, signal, cwd, policy) }
        }
        return {
          ok: false,
          error: { code: 'kira-video/unknown-method', message: `Unknown method ${String(method)}.`, details: {} },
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
