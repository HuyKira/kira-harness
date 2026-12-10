/**
 * Kira image generation: one Host implementation shared by the `generate_image` agent tool,
 * the `/kira-image` command, and the Web page's private RPC channel.
 *
 * The image model is called at https://kiraai.vn/api/v1/images/generations with the
 * `KIRA_API_KEY` credential reference resolved per request, so a changed key reaches the next
 * request without a restart. Generated PNG bytes are written into the Session's working
 * directory through the mounted filesystem provider; activation contacts no service.
 * @module @deepseek-ai/dsh-kira-image
 */

/** Cordis plugin name used by Loader diagnostics. */
export const name = 'kira-image'

/**
 * Services this plugin waits for. `tools`, `fs`, `workingDirectory`, `credentials`, and `connection`
 * are mounted by every Web profile; `systemPrompt`, `commands`, `attachments`, and `webServer` are
 * optional and reached through `ctx.inject`/`ctx.get`, so a profile without them keeps the rest.
 */
export const inject = ['tools', 'fs', 'workingDirectory', 'credentials', 'connection']

/** Official Kira AI OpenAI-compatible API base URL. */
export const KIRA_BASE_URL = 'https://kiraai.vn/api/v1'

/** Path of the image generation operation under {@link KIRA_BASE_URL}. */
export const IMAGE_GENERATIONS_PATH = '/images/generations'

/** Credential reference holding the Kira AI API key. */
export const KIRA_API_KEY_ENV = 'KIRA_API_KEY'

/** Default active image models from https://kiraai.vn/api/v1/models (used as instant fallback when offline). */
export const DEFAULT_IMAGE_MODEL_CATALOG = [
  { id: 'kira-3.0-image', name: 'Kira 3.0 Image' },
  { id: 'kira-2.5-image', name: 'Kira 2.5 image' },
  { id: 'kira-2.0-image', name: 'Kira 2.0 image' },
  { id: 'qwen-image-edit', name: 'Qwen Image Edit' },
  { id: 'qwen-image-2.1', name: 'Qwen Image 2.1' },
  { id: 'gemini-3-pro-image-preview', name: 'Nano Banana Pro' },
  { id: 'gemini-nano-banana-2.1', name: 'Nano Banana 2.1' },
  { id: 'gemini-3.1-flash-image-preview', name: 'Nano Banana 2' },
  { id: 'gemini-3.1-flash-lite-image', name: 'Nano Banana 2 Lite' },
  { id: 'gemini-2.5-flash-image', name: 'Nano Banana' },
  { id: 'gpt-image-2', name: 'GPT Image 2' },
  { id: 'gpt-image-2.5', name: 'GPT Image 2.5' },
  { id: 'agnes-image-2.1-flash', name: 'Agnes Image 2.1 Flash' },
  { id: 'agnes-image-2.5-flash', name: 'Agnes Image 2.5 Flash' },
]

/** Image model IDs offered by default. */
export const IMAGE_MODELS = DEFAULT_IMAGE_MODEL_CATALOG.map(m => m.id)

const MODEL_CACHE_TTL_MS = 10 * 60_000
let cachedImageCatalog = null
let cachedImageCatalogAt = 0

/** Fetch all active image models live from https://kiraai.vn/api/v1/models with 10-minute cache. */
async function loadImageModelCatalog() {
  if (cachedImageCatalog !== null && Date.now() - cachedImageCatalogAt < MODEL_CACHE_TTL_MS) {
    return cachedImageCatalog
  }
  try {
    const response = await fetch(`${KIRA_BASE_URL}/models`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) return cachedImageCatalog ?? DEFAULT_IMAGE_MODEL_CATALOG
    const payload = await response.json()
    const rawList = Array.isArray(payload) ? payload
      : Array.isArray(payload?.models) ? payload.models
        : Array.isArray(payload?.data) ? payload.data
          : []
    const parsed = []
    const seen = new Set()
    for (const item of rawList) {
      if (item === null || typeof item !== 'object') continue
      if (item.type !== 'image') continue
      if (typeof item.status === 'string' && item.status !== 'active') continue
      const id = typeof item.id === 'string' ? item.id.trim() : ''
      if (id === '' || seen.has(id)) continue
      seen.add(id)
      const baseName = typeof item.name === 'string' && item.name.trim() !== '' ? item.name.trim() : id
      const name = item.is_free === true && !/\(free\)\s*$/i.test(baseName) ? `${baseName} (Free)` : baseName
      parsed.push({ id, name })
    }
    if (parsed.length > 0) {
      cachedImageCatalog = parsed
      cachedImageCatalogAt = Date.now()
      return parsed
    }
  } catch {
    // Fall back to preloaded catalog when offline or timed out.
  }
  return cachedImageCatalog ?? DEFAULT_IMAGE_MODEL_CATALOG
}

/** Aspect ratios the API accepts. */
export const ASPECT_RATIOS = ['1:1', '16:9', '9:16', '4:3', '3:4']

/** Generic Connection RPC channel owned by this plugin. */
export const KIRA_IMAGE_CHANNEL = '/kira-image'

/** RPC methods of {@link KIRA_IMAGE_CHANNEL}. */
export const KIRA_IMAGE_METHODS = { generate: 'generate', status: 'status' }

/** Default model when the caller names none. */
const DEFAULT_MODEL = 'kira-3.0-image'

/** Default aspect ratio when the caller names none. */
const DEFAULT_ASPECT_RATIO = '1:1'

/** Output directory, relative to the Session working directory. */
const OUTPUT_DIRECTORY = 'kira-images'

/** Longest wait for the image API before the request is abandoned, in milliseconds. */
const REQUEST_TIMEOUT_MS = 180_000

/** Largest API response body accepted, in bytes: a base64 PNG plus its JSON envelope. */
const MAX_RESPONSE_BYTES = 64 * 1024 * 1024

/** Largest reference image accepted for image-to-image, in bytes. */
const MAX_REFERENCE_BYTES = 10 * 1024 * 1024

/** One plugin-owned failure with a machine-readable code the tool and the page both report. */
export class KiraImageError extends Error {
  /**
   * @param message - user-facing explanation.
   * @param code - stable failure code.
   */
  constructor(message, code) {
    super(message)
    this.name = 'KiraImageError'
    this.code = code
  }
}

/** The failure code of any thrown value this plugin produced, or a generic one. */
function codeOf(error) {
  return typeof error?.code === 'string' ? error.code : 'kira-image/failed'
}

/**
 * Read the Kira API key from the profile credential store, falling back to the launching
 * environment when no store is mounted.
 * @param ctx - context carrying the optional credentials service.
 * @returns the non-empty key.
 * @throws {KiraImageError} `kira-image/no-api-key` when no key is configured.
 */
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
    throw new KiraImageError(
      `No Kira AI API key is configured. Set ${KIRA_API_KEY_ENV} on the Models page or in the launching environment.`,
      'kira-image/no-api-key',
    )
  }
  return value.trim()
}

/**
 * Describe whether generation can run now, for the page's readiness line.
 * @param ctx - context carrying the optional credentials service.
 * @returns readiness plus the models, aspect ratios, and output directory the page offers.
 */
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
  const modelOptions = await loadImageModelCatalog()
  return {
    ready,
    models: modelOptions.map(m => m.id),
    modelOptions,
    aspectRatios: [...ASPECT_RATIOS],
    outputDirectory: OUTPUT_DIRECTORY,
  }
}

/**
 * Validate and default one generation request.
 * @param request - unvalidated caller input.
 * @returns the normalized request.
 * @throws {KiraImageError} with `kira-image/invalid-request` on a malformed field.
 */
function normalizeRequest(request) {
  const invalid = message => new KiraImageError(message, 'kira-image/invalid-request')
  if (request === null || typeof request !== 'object') throw invalid('The image request must be an object.')
  const prompt = typeof request.prompt === 'string' ? request.prompt.trim() : ''
  if (prompt === '') throw invalid('A non-empty prompt is required.')
  const model = request.model === undefined ? DEFAULT_MODEL : (typeof request.model === 'string' ? request.model.trim() : '')
  if (model === '') throw invalid('Image model must be a non-empty string.')
  const aspectRatio = request.aspectRatio === undefined ? DEFAULT_ASPECT_RATIO : request.aspectRatio
  if (!ASPECT_RATIOS.includes(aspectRatio)) throw invalid(`Unknown aspect ratio "${String(aspectRatio)}"; use one of ${ASPECT_RATIOS.join(', ')}.`)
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
    referenceImages: references.map(data => ({ mimeType: sniffImageMimeType(data), data })),
  }
}

/**
 * Name the media type of a base64 image from its first decoded bytes.
 * @param base64 - base64 image payload without a data URL prefix.
 * @returns the declared media type.
 */
function sniffImageMimeType(base64) {
  const head = Buffer.from(base64.slice(0, 24), 'base64')
  if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) return 'image/png'
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'image/jpeg'
  if (head.length >= 12 && head.toString('ascii', 0, 4) === 'RIFF' && head.toString('ascii', 8, 12) === 'WEBP') return 'image/webp'
  if (head.toString('ascii', 0, 3) === 'GIF') return 'image/gif'
  return 'image/png'
}

/**
 * One Kira image API call.
 * @param ctx - context carrying the credential reference.
 * @param request - normalized request.
 * @param signal - caller cancellation.
 * @returns the decoded PNG bytes and the API's own description.
 * @throws {KiraImageError} for a missing key, a refused request, or a malformed response.
 */
async function requestImage(ctx, request, signal) {
  const apiKey = await kiraApiKey(ctx)
  signal.throwIfAborted()
  const body = {
    model: request.model,
    prompt: request.prompt,
    aspect_ratio: request.aspectRatio,
    ...request.referenceImages.length === 0 ? {} : {
      reference_images: request.referenceImages.map(image => ({ mime_type: image.mimeType, data: image.data })),
    },
  }
  let response
  try {
    response = await fetch(`${KIRA_BASE_URL}${IMAGE_GENERATIONS_PATH}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
      signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
    })
  } catch (error) {
    if (signal.aborted) throw error
    throw new KiraImageError(
      `The Kira image API could not be reached: ${error instanceof Error ? error.message : String(error)}`,
      'kira-image/unreachable',
    )
  }
  const text = await response.text()
  if (text.length > MAX_RESPONSE_BYTES) {
    throw new KiraImageError('The Kira image API returned an oversized response.', 'kira-image/oversized-response')
  }
  let payload
  try {
    payload = JSON.parse(text)
  } catch {
    throw new KiraImageError(
      `The Kira image API returned an unreadable response (HTTP ${response.status}).`,
      'kira-image/malformed-response',
    )
  }
  if (!response.ok) {
    const detail = payload?.error?.message ?? payload?.message ?? text.slice(0, 300)
    const hint = response.status === 401 || response.status === 403 ? ` Check ${KIRA_API_KEY_ENV} on the Models page.` : ''
    throw new KiraImageError(
      `The Kira image API refused the request (HTTP ${response.status}): ${detail}.${hint}`,
      'kira-image/api-error',
    )
  }
  const first = Array.isArray(payload?.data) ? payload.data[0] : undefined
  const encoded = first?.b64_json
  if (typeof encoded !== 'string' || encoded === '') {
    throw new KiraImageError('The Kira image API returned no image data.', 'kira-image/empty-response')
  }
  return {
    data: Buffer.from(encoded, 'base64'),
    description: typeof payload.description === 'string' ? payload.description : undefined,
  }
}

/** Sequence suffix so two images generated in the same millisecond never share a file name. */
let sequence = 0

/**
 * The file name of one generated image.
 * @param stamp - filesystem-safe timestamp.
 * @returns the unique PNG file name.
 */
function fileNameFor(stamp) {
  sequence += 1
  return `kira-${stamp}-${String(sequence).padStart(3, '0')}.png`
}

/**
 * Read the intrinsic size from a PNG IHDR chunk.
 * @param data - the encoded image.
 * @returns width and height when the bytes are a PNG, otherwise undefined.
 */
function pngDimensions(data) {
  if (data.length < 24 || data[0] !== 0x89 || data.toString('ascii', 1, 4) !== 'PNG') return undefined
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) }
}

/**
 * Generate one image, write it into the Session working directory, and describe it.
 * @param ctx - context carrying filesystem, working directory, and credentials.
 * @param request - unvalidated request from the tool, command, or page.
 * @param signal - caller cancellation.
 * @param cwd - the Session working directory to save under; defaults to the deployment directory.
 * @param policy - the per-call sandbox policy that fences the write, when the composition has one.
 * @returns the written file, its dimensions, and the API description.
 */
async function generate(ctx, request, signal, cwd = ctx.workingDirectory.defaultDirectory, policy = undefined) {
  const normalized = normalizeRequest(request)
  const { data, description } = await requestImage(ctx, normalized, signal)
  signal.throwIfAborted()
  const stamp = new Date().toISOString().replace(/[:.]/gu, '-')
  // Two images in one millisecond get distinct names; a name that already exists is
  // skipped instead of overwritten.
  const candidate = async () => ctx.fs.resolve(`${OUTPUT_DIRECTORY}/${fileNameFor(stamp)}`, { cwd, signal })
  let target = await candidate()
  while (await ctx.fs.stat(target, signal) !== undefined) target = await candidate()
  // The local write publishes atomically and creates missing parent directories. The
  // policy names the Session's own workspace root, which is the directory written to.
  await ctx.fs.writeBytes(target, data, undefined, signal, policy)
  const path = ctx.fs.processPath(target)
  const dimensions = pngDimensions(data)
  return {
    path,
    bytes: data.byteLength,
    ...dimensions === undefined ? {} : dimensions,
    model: normalized.model,
    aspectRatio: normalized.aspectRatio,
    prompt: normalized.prompt,
    ...description === undefined ? {} : { description },
  }
}

/**
 * Read reference images from a command's attachments and an optional path.
 * @param ctx - context carrying attachments and the filesystem.
 * @param attachments - admitted image blocks of the command.
 * @param refPath - optional path to one more reference image.
 * @param signal - caller cancellation.
 * @returns base64 payloads in submission order.
 */
async function referenceImagesOf(ctx, attachments, refPath, signal, cwd = ctx.workingDirectory.defaultDirectory) {
  const references = []
  for (const block of attachments) {
    if (block.type !== 'image') throw new KiraImageError('Only image attachments can be reference images.', 'kira-image/invalid-request')
    const stored = await ctx.attachments.readImage(block.attachment)
    references.push(Buffer.from(stored.data).toString('base64'))
  }
  if (refPath !== undefined) {
    const source = await ctx.fs.resolve(refPath, { cwd, signal })
    const info = await ctx.fs.stat(source, signal)
    if (info?.type !== 'file') throw new KiraImageError(`Reference image not found: ${refPath}`, 'kira-image/invalid-request')
    references.push(Buffer.from(await ctx.fs.readBytes(source, signal, MAX_REFERENCE_BYTES)).toString('base64'))
  }
  return references
}

/** The call row a generated image shows in the chat transcript. */
const IMAGE_CALL_PRESENTATION = args => ({
  card: 'generic',
  title: `Generate image: ${String(args.prompt).slice(0, 80)}`,
  kind: 'other',
})

/**
 * Register the agent tool, the human command, and the page's RPC channel.
 * @param ctx - Host context with the tool, filesystem, credential, and Web services.
 */
export function apply(ctx) {
  ctx.inject(['systemPrompt'], (scope) => {
    scope.systemPrompt.section({
      name: 'tool:kira-image',
      order: scope.systemPrompt.getSectionOrder('TOOL_READ'),
      text: 'Use generate_image to create a picture with Kira AI; it saves the PNG in the Session working directory and returns its path. '
        + 'Describe the subject, style, lighting, and composition in the prompt, and pass base64 image data as referenceImages to restyle an existing picture.',
      retirement: 'The Kira image tool is no longer available. Its guidance no longer applies.',
    })
  })

  ctx.effect(() => ctx.tools.register({
    name: 'generate_image',
    description: 'Generate one image with the Kira AI image API and save it as a PNG in the Session working directory. '
      + 'Use it when the user asks for a picture, illustration, logo concept, or a restyled version of an existing image. '
      + 'The prompt should describe the subject, style, lighting, and composition; pass base64 image data as referenceImages to edit or restyle an existing picture.',
    parameters: {
      prompt: { type: 'string', required: true, description: 'What the image should show: subject, style, lighting, composition.' },
      model: { type: 'string', description: `Image model ID from https://kiraai.vn/api/v1/models (default ${DEFAULT_MODEL}, e.g. ${IMAGE_MODELS.slice(0, 6).join(', ')}).` },
      aspectRatio: { type: 'string', enum: ASPECT_RATIOS, description: `Output aspect ratio (default ${DEFAULT_ASPECT_RATIO}).` },
      referenceImages: {
        type: 'array',
        items: { type: 'string' },
        description: 'Optional base64-encoded reference images (no data URL prefix) for image-to-image editing.',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          path: { type: 'string', description: 'Canonical absolute path of the saved PNG.' },
          bytes: { type: 'integer' },
          width: { type: 'integer' },
          height: { type: 'integer' },
          model: { type: 'string' },
          aspectRatio: { type: 'string' },
          prompt: { type: 'string' },
          description: { type: 'string' },
        },
      },
      render: (_args, value) => [{
        type: 'text',
        text: `<path>${value.path}</path>\n<type>image</type>\n<content>\nGenerated by ${value.model} at ${value.aspectRatio}`
          + `${value.width === undefined ? '' : `, ${value.width}x${value.height} px`}, ${value.bytes} bytes.\n</content>`,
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
    presentCall: IMAGE_CALL_PRESENTATION,
  }), 'kira-image: generate_image tool')

  ctx.inject(['commands'], (scope) => {
    scope.effect(() => scope.commands.register({
      name: 'kira-image',
      description: 'Generate an image with Kira AI and save it in the workspace',
      input: { hint: '<prompt> [--ratio 16:9] [--model kira-3.0-image] [--ref image.png]', attachments: true },
      handler: async ({ rawInput, attachments, signal }) => {
        const tokens = rawInput.trim().split(/\s+/u).filter(Boolean)
        let ratio
        let model
        let refPath
        const words = []
        for (let index = 0; index < tokens.length; index += 1) {
          const token = tokens[index]
          if (token === '--ratio') ratio = tokens[++index]
          else if (token === '--model') model = tokens[++index]
          else if (token === '--ref') refPath = tokens[++index]
          else words.push(token)
        }
        const prompt = words.join(' ').trim()
        if (prompt === '') {
          return { kind: 'error', text: 'Usage: /kira-image <prompt> [--ratio 16:9] [--model kira-3.0-image] [--ref image.png]' }
        }
        try {
          const references = await referenceImagesOf(ctx, attachments, refPath, signal)
          const result = await generate(ctx, {
            prompt,
            ...ratio === undefined ? {} : { aspectRatio: ratio },
            ...model === undefined ? {} : { model },
            ...references.length === 0 ? {} : { referenceImages: references },
          }, signal)
          return { kind: 'success', text: `Saved ${result.path} (${result.model}, ${result.aspectRatio}).` }
        } catch (error) {
          return { kind: 'error', text: error instanceof Error ? error.message : 'Image generation failed.' }
        }
      },
    }), 'kira-image: /kira-image command')
  })

/**
 * The working directory a page request saves under: the live Session's own
 * directory when the page names one, else the deployment directory.
 * @param ctx - context carrying the optional Agent registry and working directory.
 * @param sessionId - Session id supplied by the page, if any.
 * @returns an absolute directory.
 */
function directoryFor(ctx, sessionId) {
  const agent = typeof sessionId === 'string' ? ctx.get('agents')?.get(sessionId) : undefined
  return agent === undefined ? ctx.workingDirectory.defaultDirectory : ctx.workingDirectory.get(agent.session)
}

  ctx.inject(['connection', 'webServer'], (scope) => {
    scope.connection.rpc.handle(KIRA_IMAGE_CHANNEL, async (method, payload, signal, peer) => {
      // oxlint-disable-next-line typescript/no-unnecessary-condition -- other plugins can define non-owner principals.
      if (peer.principal.kind !== 'owner') {
        return { ok: false, error: { code: 'kira-image/forbidden', message: 'Image generation requires owner access.', details: {} } }
      }
      try {
        signal.throwIfAborted()
        if (method === KIRA_IMAGE_METHODS.status) {
          const request = payload !== null && typeof payload === 'object' ? payload : {}
          const cwd = directoryFor(ctx, request.sessionId)
          return { ok: true, value: { ...await status(ctx), cwd } }
        }
        if (method === KIRA_IMAGE_METHODS.generate) {
          const request = payload !== null && typeof payload === 'object' ? payload : {}
          const cwd = directoryFor(ctx, request.sessionId)
          const session = typeof request.sessionId === 'string' ? ctx.get('agents')?.get(request.sessionId)?.session : undefined
          return { ok: true, value: await generate(ctx, request, signal, cwd, ctx.get('sandboxPolicy')?.resolve({ session })) }
        }
        return {
          ok: false,
          error: { code: 'kira-image/unknown-method', message: `Unknown method ${String(method)}.`, details: {} },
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
