/**
 * Kira Stickman Video Studio (adapted from KiraVeo): end-to-end multi-scene video creation
 * pipeline powered by the Kira AI API (`chat/completions`, `images/generations`, `audio/speech`,
 * `videos/generations`) and FFmpeg MP4 rendering.
 *
 * Projects are stored cleanly as JSON + media assets under `<workspace>/kira-stickman/<projectId>/`.
 * @module @deepseek-ai/dsh-kira-stickman
 */

import { execFile } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

/** Cordis plugin name used by Loader diagnostics. */
export const name = 'kira-stickman'

/** Services this plugin waits for before mounting. */
export const inject = ['tools', 'fs', 'workingDirectory', 'credentials', 'connection']

/** Official Kira AI OpenAI-compatible API base URL. */
export const KIRA_BASE_URL = 'https://kiraai.vn/api/v1'
const KIRA_ORIGIN = 'https://kiraai.vn'

/** Credential reference holding the Kira AI API key. */
export const KIRA_API_KEY_ENV = 'KIRA_API_KEY'

/** Generic Connection RPC channel owned by this plugin. */
export const KIRA_STICKMAN_CHANNEL = '/kira-stickman'

/** RPC methods of {@link KIRA_STICKMAN_CHANNEL}. */
export const KIRA_STICKMAN_METHODS = {
  status: 'status',
  loadProject: 'loadProject',
  saveProject: 'saveProject',
  generateScript: 'generateScript',
  generateSceneImage: 'generateSceneImage',
  generateSceneAudio: 'generateSceneAudio',
  generateSceneVideo: 'generateSceneVideo',
  exportVideo: 'exportVideo',
}

/** Output root directory relative to the Session working directory. */
const OUTPUT_DIRECTORY = 'kira-stickman'

const DEFAULT_CHAT_MODELS = [
  { id: 'kira-3.5-flash', name: 'Kira 3.5 Flash' },
  { id: 'kira-3.5-pro', name: 'Kira 3.5 Pro' },
  { id: 'kira-2.5-flash', name: 'Kira 2.5 Flash' },
  { id: 'kira-auto', name: 'Kira Auto' },
]

const DEFAULT_IMAGE_MODELS = [
  { id: 'kira-3.0-image', name: 'Kira 3.0 Image' },
  { id: 'kira-2.5-image', name: 'Kira 2.5 image' },
  { id: 'kira-2.0-image', name: 'Kira 2.0 image' },
  { id: 'gemini-3.1-flash-image-preview', name: 'Nano Banana 2' },
]

const DEFAULT_VIDEO_MODELS = [
  { id: 'kira-3.0-video-flash', name: 'Kira 3.0 Video Flash' },
  { id: 'kira-3.0-video', name: 'Kira 3.0 Video' },
  { id: 'seedance-2.0-fast', name: 'Seedance 2.0 Fast' },
  { id: 'seedance-2.0-pro', name: 'Seedance 2.0 Pro' },
]

const DEFAULT_TTS_MODELS = [
  { id: 'kira-3.0-flash-tts', name: 'Kira 3.0 TTS' },
  { id: 'kira-2.0-flash-tts', name: 'Kira 2.0 TTS' },
  { id: 'gemini-3.1-flash-tts-preview', name: 'Gemini 3.1 Flash TTS' },
  { id: 'gemini-2.5-flash-tts', name: 'Gemini 2.5 Flash TTS' },
]

export const KIRA_VOICES = [
  { name: 'Kore', descVi: 'Mạnh mẽ', descEn: 'Powerful' },
  { name: 'Aoede', descVi: 'Thoải mái', descEn: 'Relaxed' },
  { name: 'Fenrir', descVi: 'Sôi nổi', descEn: 'Energetic' },
  { name: 'Puck', descVi: 'Tự tin', descEn: 'Confident' },
  { name: 'Charon', descVi: 'Thông tin', descEn: 'Informative' },
  { name: 'Achernar', descVi: 'Nhẹ nhàng', descEn: 'Gentle' },
  { name: 'Achird', descVi: 'Thân thiện', descEn: 'Friendly' },
  { name: 'Despina', descVi: 'Ấm áp', descEn: 'Warm' },
  { name: 'Erinome', descVi: 'Rõ ràng', descEn: 'Clear' },
  { name: 'Leda', descVi: 'Trẻ trung', descEn: 'Youthful' },
  { name: 'Orus', descVi: 'Trầm ổn', descEn: 'Calm deep' },
  { name: 'Sulafat', descVi: 'Thuyết phục', descEn: 'Persuasive' },
  { name: 'Umbriel', descVi: 'Đáng tin', descEn: 'Trustworthy' },
  { name: 'Vindemiatrix', descVi: 'Dịu dàng', descEn: 'Soft' },
  { name: 'Zephyr', descVi: 'Nhiệt huyết', descEn: 'Passionate' },
]

const STYLES = [
  {
    id: 'stickman',
    labelVi: 'Người que tối giản (Stickman)',
    labelEn: 'Minimalist Stickman',
    guidance: 'Phong cách: Hoạt hình người que tối giản (Stickman). Nền trắng sạch, nhân vật nét đen biểu cảm.',
    basePrompt: 'Nhân vật người que đơn giản với đầu tròn, nét vẽ đen mượt, phong cách tối giản, khuôn mặt biểu cảm, tỷ lệ nhất quán, minh họa phẳng hiện đại, nền trắng tối giản, tông cảm xúc nhẹ nhàng phù hợp câu chuyện.',
    sceneStart: 'Sử dụng cùng nhân vật người que như trước.',
  },
  {
    id: 'animation',
    labelVi: 'Hoạt hình 2D/3D',
    labelEn: '2D/3D Animation',
    guidance: 'Phong cách: Hoạt hình 2D/3D màu sắc tươi sáng. Ánh sáng mềm, nhân vật biểu cảm, nghệ thuật số hiện đại chi tiết.',
    basePrompt: 'Nhân vật phong cách hoạt hình 2D số hiện đại với đường viền mượt, màu sắc phong phú, nét mặt biểu cảm, ánh sáng sạch, thiết kế nhất quán xuyên suốt các cảnh.',
    sceneStart: 'Sử dụng cùng nhân vật hoạt hình như trước.',
  },
  {
    id: 'real_avatar',
    labelVi: 'Nhân vật người thật',
    labelEn: 'Realistic Character',
    guidance: 'Phong cách: Chân dung người thật. Ảnh chân thực, ánh sáng studio mềm, chi tiết nét mặt rõ ràng.',
    basePrompt: 'Phong cách chân dung nhân vật siêu thực, ánh sáng studio mềm, nét mặt biểu cảm chi tiết cao, nền tự nhiên sạch.',
    sceneStart: 'Sử dụng cùng nhân vật như trước.',
  },
]

const MODEL_CACHE_TTL_MS = 10 * 60_000
let cachedCatalogs = null
let cachedCatalogsAt = 0

async function loadModelCatalogs() {
  if (cachedCatalogs !== null && Date.now() - cachedCatalogsAt < MODEL_CACHE_TTL_MS) {
    return cachedCatalogs
  }
  try {
    const response = await fetch(`${KIRA_BASE_URL}/models`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    })
    if (response.ok) {
      const payload = await response.json()
      const rawList = Array.isArray(payload) ? payload
        : Array.isArray(payload?.models) ? payload.models
          : Array.isArray(payload?.data) ? payload.data
            : []
      const groups = { chat: [], image: [], video: [], audio: [] }
      const seen = new Set()
      for (const item of rawList) {
        if (item === null || typeof item !== 'object') continue
        if (typeof item.status === 'string' && item.status !== 'active') continue
        const id = typeof item.id === 'string' ? item.id.trim() : ''
        if (id === '' || seen.has(id)) continue
        const type = item.type
        if (!(type in groups)) continue
        seen.add(id)
        const baseName = typeof item.name === 'string' && item.name.trim() !== '' ? item.name.trim() : id
        const displayName = item.is_free === true && !/\(free\)\s*$/i.test(baseName) ? `${baseName} (Free)` : baseName
        groups[type].push({ id, name: displayName })
      }
      cachedCatalogs = {
        chatModels: groups.chat.length > 0 ? groups.chat : DEFAULT_CHAT_MODELS,
        imageModels: groups.image.length > 0 ? groups.image : DEFAULT_IMAGE_MODELS,
        videoModels: groups.video.length > 0 ? groups.video : DEFAULT_VIDEO_MODELS,
        ttsModels: groups.audio.length > 0 ? groups.audio : DEFAULT_TTS_MODELS,
      }
      cachedCatalogsAt = Date.now()
      return cachedCatalogs
    }
  } catch {
    // Fall back to preloaded catalogs when offline or timed out.
  }
  return cachedCatalogs ?? {
    chatModels: DEFAULT_CHAT_MODELS,
    imageModels: DEFAULT_IMAGE_MODELS,
    videoModels: DEFAULT_VIDEO_MODELS,
    ttsModels: DEFAULT_TTS_MODELS,
  }
}

/** One plugin-owned failure with a machine-readable code. */
export class KiraStickmanError extends Error {
  constructor(message, code) {
    super(message)
    this.name = 'KiraStickmanError'
    this.code = code
  }
}

function codeOf(error) {
  return typeof error?.code === 'string' ? error.code : 'kira-stickman/failed'
}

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
    throw new KiraStickmanError(
      `No Kira AI API key is configured. Set ${KIRA_API_KEY_ENV} on the Models page or in the launching environment.`,
      'kira-stickman/no-api-key',
    )
  }
  return value.trim()
}

let cachedFfmpegPath
function findFfmpegPath() {
  if (cachedFfmpegPath !== undefined) return cachedFfmpegPath
  const candidates = ['ffmpeg', '/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg', '/usr/bin/ffmpeg']
  for (const bin of candidates) {
    if (bin.includes('/') && !fs.existsSync(bin)) continue
    cachedFfmpegPath = bin
    return bin
  }
  cachedFfmpegPath = null
  return null
}

function runFfmpeg(args, signal) {
  const ffmpeg = findFfmpegPath()
  if (!ffmpeg) {
    return Promise.reject(new KiraStickmanError('FFmpeg is not installed on this machine. Install ffmpeg (e.g. brew install ffmpeg) to export MP4.', 'kira-stickman/no-ffmpeg'))
  }
  return new Promise((resolve, reject) => {
    const proc = execFile(ffmpeg, args, { maxBuffer: 64 * 1024 * 1024 }, (error, stdout, stderr) => {
      signal?.removeEventListener('abort', onAbort)
      if (error) {
        if (signal?.aborted) { reject(signal.reason); return }
        reject(new KiraStickmanError(`FFmpeg failed: ${(stderr || error.message).slice(-500)}`, 'kira-stickman/ffmpeg-error'))
        return
      }
      resolve({ stdout, stderr })
    })
    const onAbort = () => { proc.kill('SIGTERM') }
    if (signal) {
      if (signal.aborted) { proc.kill('SIGTERM'); return }
      signal.addEventListener('abort', onAbort, { once: true })
    }
  })
}

function probeMediaDuration(filePath) {
  const ffmpeg = findFfmpegPath()
  if (!ffmpeg || !filePath || !fs.existsSync(filePath)) return Promise.resolve(0)
  return new Promise((resolve) => {
    execFile(ffmpeg, ['-i', filePath], (_err, stdout, stderr) => {
      const out = `${stdout || ''}${stderr || ''}`
      const match = out.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/u)
      if (match) {
        resolve(Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]))
        return
      }
      resolve(0)
    })
  })
}

function checkFfmpegAvailable() {
  const ffmpeg = findFfmpegPath()
  if (!ffmpeg) return Promise.resolve(false)
  return new Promise((resolve) => {
    execFile(ffmpeg, ['-version'], (err) => { resolve(!err) })
  })
}

function slugifyTopic(topic) {
  const clean = String(topic || 'stickman')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 32)
  return clean || 'stickman'
}

function projectDirFor(cwd, projectId) {
  const safeId = String(projectId || '').replace(/[^a-zA-Z0-9_-]/gu, '')
  if (safeId === '') throw new KiraStickmanError('Invalid project ID.', 'kira-stickman/invalid-request')
  return path.join(cwd, OUTPUT_DIRECTORY, safeId)
}

function readProjectFile(projectDir) {
  const filePath = path.join(projectDir, 'project.json')
  if (!fs.existsSync(filePath)) {
    throw new KiraStickmanError(`Project not found at ${filePath}.`, 'kira-stickman/not-found')
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

function writeProjectFile(projectDir, project) {
  fs.mkdirSync(projectDir, { recursive: true })
  const filePath = path.join(projectDir, 'project.json')
  fs.writeFileSync(filePath, `${JSON.stringify(project, null, 2)}\n`, 'utf8')
  return project
}

function listProjects(cwd) {
  const root = path.join(cwd, OUTPUT_DIRECTORY)
  if (!fs.existsSync(root)) return []
  const items = []
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const filePath = path.join(root, entry.name, 'project.json')
    if (!fs.existsSync(filePath)) continue
    try {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'))
      items.push({
        id: data.id ?? entry.name,
        topic: data.topic ?? entry.name,
        style: data.style ?? 'stickman',
        aspectRatio: data.aspectRatio ?? '9:16',
        sceneCount: Array.isArray(data.scenes) ? data.scenes.length : 0,
        finalVideoPath: data.finalVideoPath ?? null,
        updatedAt: data.updatedAt ?? data.createdAt ?? '',
      })
    } catch {
      // Skip unreadable project metadata.
    }
  }
  items.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
  return items.slice(0, 30)
}

async function status(ctx, cwd) {
  const credentials = ctx.get('credentials')
  let ready = false
  try {
    ready = credentials !== undefined
      ? (await credentials.describe(KIRA_API_KEY_ENV)).configured
      : typeof process.env[KIRA_API_KEY_ENV] === 'string' && process.env[KIRA_API_KEY_ENV] !== ''
  } catch {
    ready = false
  }
  const [catalogs, ffmpegReady] = await Promise.all([loadModelCatalogs(), checkFfmpegAvailable()])
  return {
    ready,
    ffmpegReady,
    ...catalogs,
    voices: KIRA_VOICES,
    styles: STYLES.map(s => ({ id: s.id, labelVi: s.labelVi, labelEn: s.labelEn })),
    projects: listProjects(cwd),
    outputDirectory: OUTPUT_DIRECTORY,
    cwd,
  }
}

/** Step 1: Generate multi-scene stickman script via Kira AI Chat API (adapted from KiraVeo). */
async function generateScript(ctx, request, signal, cwd) {
  const topic = typeof request?.topic === 'string' ? request.topic.trim() : ''
  if (topic === '') throw new KiraStickmanError('A non-empty topic is required.', 'kira-stickman/invalid-request')
  const description = typeof request?.description === 'string' ? request.description.trim() : ''
  const styleId = typeof request?.style === 'string' ? request.style : 'stickman'
  const styleDef = STYLES.find(s => s.id === styleId) ?? STYLES[0]
  const aspectRatio = request?.aspectRatio === '16:9' ? '16:9' : '9:16'
  const sceneCount = Math.min(20, Math.max(2, Math.round(Number(request?.sceneCount) || 6)))
  const chatModel = typeof request?.chatModel === 'string' && request.chatModel.trim() !== '' ? request.chatModel.trim() : 'kira-3.5-flash'
  const imageModel = typeof request?.imageModel === 'string' && request.imageModel.trim() !== '' ? request.imageModel.trim() : 'kira-3.0-image'
  const videoModel = typeof request?.videoModel === 'string' && request.videoModel.trim() !== '' ? request.videoModel.trim() : 'kira-3.0-video-flash'
  const ttsModel = typeof request?.ttsModel === 'string' && request.ttsModel.trim() !== '' ? request.ttsModel.trim() : 'kira-3.0-flash-tts'
  const voice = typeof request?.voice === 'string' && request.voice.trim() !== '' ? request.voice.trim() : 'Kore'

  const apiKey = await kiraApiKey(ctx)
  signal.throwIfAborted()

  const totalDuration = Math.round(sceneCount * 5.5)
  const perSceneDuration = Math.max(3, Math.round(totalDuration / sceneCount))

  const systemPrompt = `Bạn là một chuyên gia sáng tạo nội dung video YouTube Shorts / TikTok và kể chuyện bằng hình ảnh chuyên nghiệp.

NHIỆM VỤ:
Tạo một kịch bản video hoàn chỉnh dài khoảng ${totalDuration} giây, chia thành CHÍNH XÁC ${sceneCount} phân cảnh (mỗi cảnh ~${perSceneDuration} giây).
Chủ đề: ${topic}${description === '' ? '' : `\nMô tả chi tiết & yêu cầu kịch bản (PHẢI bám sát):\n${description}`}
Phong cách: ${styleDef.guidance}
Tỷ lệ khung hình: ${aspectRatio}

YÊU CẦU ĐỊNH DẠNG ĐẦU RA:
Bạn PHẢI trả lời CHỈ bằng một đối tượng JSON hợp lệ duy nhất. KHÔNG bao gồm dấu markdown code block hay bất kỳ văn bản nào ngoài JSON.

Cấu trúc JSON BẮT BUỘC:
{
  "characterBasePrompt": "${styleDef.basePrompt}",
  "scenes": [
    {
      "sceneNumber": 1,
      "imagePrompt": "Bắt đầu bằng: ${styleDef.sceneStart} Sau đó mô tả chi tiết: Tư thế, Hành động, Biểu cảm khuôn mặt, Đạo cụ (bắt buộc có ít nhất 1 đạo cụ), và nền sạch tối giản. Ghi rõ tỷ lệ khung hình ${aspectRatio}.",
      "motionPrompt": "Hướng dẫn chuyển động ngắn gọn bằng tiếng Việt. Chỉ chuyển động cánh tay, đầu, biểu cảm khuôn mặt, hoặc đạo cụ. Thân giữ tĩnh. Chuyển động chậm, tự nhiên, tối giản.",
      "voiceoverText": "Lời dẫn hấp dẫn cho cảnh 1 (1-2 câu, giọng tự nhiên, gần gũi, bằng tiếng Việt)."
    }
  ]
}

QUY TẮC TOÀN CỤC:
- PHẢI có đủ CHÍNH XÁC ${sceneCount} phân cảnh (sceneNumber từ 1 đến ${sceneCount}).
- TOÀN BỘ nội dung (imagePrompt, motionPrompt, voiceoverText) PHẢI viết bằng TIẾNG VIỆT.
- Giữ nhất quán nhân vật xuyên suốt cả ${sceneCount} phân cảnh.
- Cấu trúc: Mở đầu (Câu hook), Phát triển (Nội dung chính), Kết thúc (Giải pháp/Bài học).`

  const response = await fetch(`${KIRA_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: chatModel,
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: description === ''
            ? `Hãy tạo kịch bản ${sceneCount} phân cảnh cho đề tài: "${topic}"`
            : `Hãy tạo kịch bản ${sceneCount} phân cảnh cho đề tài: "${topic}"\n\nMô tả chi tiết & yêu cầu cần bám sát:\n${description}`,
        },
      ],
      temperature: 0.7,
      max_tokens: sceneCount > 12 ? 8192 : 4096,
    }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(120_000)]),
  })

  const rawText = await response.text()
  if (!response.ok) {
    let detail = rawText.slice(0, 300)
    try { detail = JSON.parse(rawText)?.error?.message ?? detail } catch {}
    throw new KiraStickmanError(`Kira Chat API error (HTTP ${response.status}): ${detail}`, 'kira-stickman/api-error')
  }

  const data = JSON.parse(rawText)
  let content = String(data?.choices?.[0]?.message?.content ?? '').trim()
  if (content.startsWith('```')) {
    content = content.replace(/^```[a-z]*\n?/iu, '').replace(/\n?```$/u, '').trim()
  }
  const firstBrace = content.indexOf('{')
  const lastBrace = content.lastIndexOf('}')
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    content = content.slice(firstBrace, lastBrace + 1)
  }

  let parsed
  try {
    parsed = JSON.parse(content)
  } catch (err) {
    throw new KiraStickmanError(`Could not parse script JSON from AI: ${err instanceof Error ? err.message : String(err)}`, 'kira-stickman/parse-error')
  }
  if (!Array.isArray(parsed?.scenes) || parsed.scenes.length === 0) {
    throw new KiraStickmanError('AI returned no scenes in the script.', 'kira-stickman/parse-error')
  }

  const stamp = new Date().toISOString().replace(/[:.]/gu, '-').slice(0, 19)
  const projectId = `${slugifyTopic(topic)}-${stamp}`
  const projectDir = projectDirFor(cwd, projectId)
  const now = new Date().toISOString()

  const project = {
    id: projectId,
    dir: projectDir,
    topic,
    description,
    style: styleDef.id,
    aspectRatio,
    chatModel,
    imageModel,
    videoModel,
    ttsModel,
    voice,
    characterBasePrompt: typeof parsed.characterBasePrompt === 'string' && parsed.characterBasePrompt.trim() !== ''
      ? parsed.characterBasePrompt.trim()
      : styleDef.basePrompt,
    scenes: parsed.scenes.map((scene, idx) => ({
      sceneNumber: Number(scene.sceneNumber) || idx + 1,
      imagePrompt: String(scene.imagePrompt ?? '').trim(),
      motionPrompt: String(scene.motionPrompt ?? '').trim(),
      voiceoverText: String(scene.voiceoverText ?? '').trim(),
      imagePath: null,
      audioPath: null,
      audioDuration: 0,
      videoPath: null,
    })),
    finalVideoPath: null,
    createdAt: now,
    updatedAt: now,
  }

  return writeProjectFile(projectDir, project)
}

/** Step 2: Generate illustration PNG for one scene via Kira AI Image API. */
async function generateSceneImage(ctx, request, signal, cwd) {
  const projectDir = projectDirFor(cwd, request?.projectId)
  const project = readProjectFile(projectDir)
  const sceneNumber = Number(request?.sceneNumber)
  const scene = project.scenes.find(s => s.sceneNumber === sceneNumber)
  if (!scene) throw new KiraStickmanError(`Scene ${sceneNumber} not found.`, 'kira-stickman/not-found')

  const apiKey = await kiraApiKey(ctx)
  signal.throwIfAborted()

  const model = typeof request?.imageModel === 'string' && request.imageModel.trim() !== ''
    ? request.imageModel.trim()
    : (project.imageModel || 'kira-3.0-image')
  const fullPrompt = `${project.characterBasePrompt}\n\n${scene.imagePrompt}`.trim()

  const response = await fetch(`${KIRA_BASE_URL}/images/generations`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      prompt: fullPrompt,
      aspect_ratio: project.aspectRatio || '9:16',
    }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(180_000)]),
  })

  const rawText = await response.text()
  if (!response.ok) {
    let detail = rawText.slice(0, 300)
    try { detail = JSON.parse(rawText)?.error?.message ?? detail } catch {}
    throw new KiraStickmanError(`Kira Image API error (HTTP ${response.status}): ${detail}`, 'kira-stickman/api-error')
  }

  const payload = JSON.parse(rawText)
  const first = Array.isArray(payload?.data) ? payload.data[0] : undefined
  let imgBuffer = null
  if (typeof first?.b64_json === 'string' && first.b64_json !== '') {
    imgBuffer = Buffer.from(first.b64_json, 'base64')
  } else if (typeof first?.url === 'string' && first.url !== '') {
    const dl = await fetch(first.url, { signal })
    imgBuffer = Buffer.from(await dl.arrayBuffer())
  }
  if (!imgBuffer || imgBuffer.byteLength === 0) {
    throw new KiraStickmanError('Kira Image API returned no image data.', 'kira-stickman/empty-response')
  }

  const imagesDir = path.join(projectDir, 'images')
  fs.mkdirSync(imagesDir, { recursive: true })
  const outPath = path.join(imagesDir, `scene-${String(sceneNumber).padStart(2, '0')}.png`)
  fs.writeFileSync(outPath, imgBuffer)

  scene.imagePath = outPath
  project.imageModel = model
  project.updatedAt = new Date().toISOString()
  return writeProjectFile(projectDir, project)
}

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

/** Step 3: Generate TTS voiceover for one scene via Kira AI Audio API. */
async function generateSceneAudio(ctx, request, signal, cwd) {
  const projectDir = projectDirFor(cwd, request?.projectId)
  const project = readProjectFile(projectDir)
  const sceneNumber = Number(request?.sceneNumber)
  const scene = project.scenes.find(s => s.sceneNumber === sceneNumber)
  if (!scene) throw new KiraStickmanError(`Scene ${sceneNumber} not found.`, 'kira-stickman/not-found')
  if (!scene.voiceoverText || scene.voiceoverText.trim() === '') {
    throw new KiraStickmanError(`Scene ${sceneNumber} has empty voiceover text.`, 'kira-stickman/invalid-request')
  }

  const apiKey = await kiraApiKey(ctx)
  signal.throwIfAborted()

  const model = typeof request?.ttsModel === 'string' && request.ttsModel.trim() !== ''
    ? request.ttsModel.trim()
    : (project.ttsModel || 'kira-3.0-flash-tts')
  const voice = typeof request?.voice === 'string' && request.voice.trim() !== ''
    ? request.voice.trim()
    : (project.voice || 'Kore')

  const response = await fetch(`${KIRA_BASE_URL}/audio/speech`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model, input: scene.voiceoverText, voice }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(180_000)]),
  })

  const contentType = (response.headers.get('content-type') || '').toLowerCase()
  if (!response.ok) {
    const rawText = await response.text()
    let detail = rawText.slice(0, 300)
    try { detail = JSON.parse(rawText)?.error?.message ?? detail } catch {}
    throw new KiraStickmanError(`Kira TTS API error (HTTP ${response.status}): ${detail}`, 'kira-stickman/api-error')
  }

  const rawBuffer = Buffer.from(await response.arrayBuffer())
  if (rawBuffer.byteLength === 0) {
    throw new KiraStickmanError('Kira TTS API returned empty audio.', 'kira-stickman/empty-response')
  }

  let finalBuffer = rawBuffer
  let ext = 'mp3'
  const isRiff = rawBuffer.length >= 12 && rawBuffer.toString('ascii', 0, 4) === 'RIFF'
  if (isRiff) {
    ext = 'wav'
  } else if (contentType.includes('l16') || contentType.includes('pcm') || contentType.includes('linear')) {
    const rateMatch = contentType.match(/rate=(\d+)/u)
    const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000
    finalBuffer = wrapPcmAsWav(rawBuffer, sampleRate, 1, 16)
    ext = 'wav'
  } else if (contentType.includes('wav')) {
    ext = 'wav'
  }

  const audiosDir = path.join(projectDir, 'audios')
  fs.mkdirSync(audiosDir, { recursive: true })
  const outPath = path.join(audiosDir, `scene-${String(sceneNumber).padStart(2, '0')}.${ext}`)
  fs.writeFileSync(outPath, finalBuffer)

  const duration = await probeMediaDuration(outPath)
  scene.audioPath = outPath
  scene.audioDuration = duration > 0 ? Number(duration.toFixed(2)) : 5
  project.ttsModel = model
  project.voice = voice
  project.updatedAt = new Date().toISOString()
  return writeProjectFile(projectDir, project)
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(signal.reason); return }
    const timer = setTimeout(() => { signal.removeEventListener('abort', onAbort); resolve() }, ms)
    const onAbort = () => { clearTimeout(timer); reject(signal.reason) }
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

async function downloadVideoPayload(payload, apiKey, signal) {
  const first = Array.isArray(payload?.data) ? payload.data[0] : undefined
  if (typeof first?.b64_json === 'string' && first.b64_json !== '') {
    return Buffer.from(first.b64_json, 'base64')
  }
  let url = null
  let sendAuth = false
  if (typeof payload?.content_url === 'string' && payload.content_url !== '') {
    const raw = payload.content_url
    url = raw.startsWith('http') ? raw : (raw.startsWith('/api/') ? `${KIRA_ORIGIN}${raw}` : (raw.startsWith('/v1/') ? `${KIRA_ORIGIN}/api${raw}` : `${KIRA_BASE_URL}/${raw.replace(/^\/+/u, '')}`))
    sendAuth = url.startsWith(KIRA_ORIGIN)
  } else if (typeof payload?.url === 'string' && payload.url !== '') {
    url = payload.url
    sendAuth = url.startsWith(KIRA_ORIGIN)
  }
  if (!url) throw new KiraStickmanError('Video API completed without video data.', 'kira-stickman/empty-response')
  const dl = await fetch(url, { headers: sendAuth ? { authorization: `Bearer ${apiKey}` } : {}, signal })
  if (!dl.ok) throw new KiraStickmanError(`Failed to download scene video (HTTP ${dl.status}).`, 'kira-stickman/download-failed')
  return Buffer.from(await dl.arrayBuffer())
}

/** Step 4 (Optional): Animate one scene's PNG into a motion MP4 via Kira AI Video API. */
async function generateSceneVideo(ctx, request, signal, cwd) {
  const projectDir = projectDirFor(cwd, request?.projectId)
  const project = readProjectFile(projectDir)
  const sceneNumber = Number(request?.sceneNumber)
  const scene = project.scenes.find(s => s.sceneNumber === sceneNumber)
  if (!scene) throw new KiraStickmanError(`Scene ${sceneNumber} not found.`, 'kira-stickman/not-found')

  const apiKey = await kiraApiKey(ctx)
  signal.throwIfAborted()

  const model = typeof request?.videoModel === 'string' && request.videoModel.trim() !== ''
    ? request.videoModel.trim()
    : (project.videoModel || 'kira-3.0-video-flash')

  const body = {
    model,
    prompt: scene.motionPrompt || scene.imagePrompt,
    aspect_ratio: project.aspectRatio || '9:16',
    duration_seconds: 6,
    seconds: 6,
    audio: false,
  }
  if (scene.imagePath && fs.existsSync(scene.imagePath)) {
    const b64 = fs.readFileSync(scene.imagePath).toString('base64')
    body.reference_images = [{ mime_type: 'image/png', data: b64 }]
  }

  const initRes = await fetch(`${KIRA_BASE_URL}/videos/generations`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(body),
    signal: AbortSignal.any([signal, AbortSignal.timeout(180_000)]),
  })
  const initText = await initRes.text()
  if (!initRes.ok) {
    let detail = initText.slice(0, 300)
    try { detail = JSON.parse(initText)?.error?.message ?? detail } catch {}
    throw new KiraStickmanError(`Kira Video API error (HTTP ${initRes.status}): ${detail}`, 'kira-stickman/api-error')
  }
  let payload = JSON.parse(initText)
  let videoBytes = null

  if (payload.done === true || payload.status === 'completed') {
    videoBytes = await downloadVideoPayload(payload, apiKey, signal)
  } else {
    const taskId = payload.id || payload.operation_name
    if (!taskId) throw new KiraStickmanError('Video API did not return an operation ID.', 'kira-stickman/malformed-response')
    const params = new URLSearchParams({ model })
    if (payload.operation_name) params.set('operation_name', payload.operation_name)
    const pollUrl = `${KIRA_BASE_URL}/videos/operations/${encodeURIComponent(taskId)}?${params.toString()}`
    const deadline = Date.now() + 8 * 60_000
    while (Date.now() < deadline) {
      await sleep(4500, signal)
      const pollRes = await fetch(pollUrl, { headers: { authorization: `Bearer ${apiKey}` }, signal })
      const pollText = await pollRes.text()
      if (!pollRes.ok) {
        let detail = pollText.slice(0, 300)
        try { detail = JSON.parse(pollText)?.error?.message ?? detail } catch {}
        throw new KiraStickmanError(`Video poll error (HTTP ${pollRes.status}): ${detail}`, 'kira-stickman/api-error')
      }
      payload = JSON.parse(pollText)
      if (payload.status === 'failed' || payload.error) {
        throw new KiraStickmanError(payload?.error?.message ?? 'Scene video generation failed.', 'kira-stickman/api-error')
      }
      if (payload.done === true || payload.status === 'completed') {
        videoBytes = await downloadVideoPayload(payload, apiKey, signal)
        break
      }
    }
  }

  if (!videoBytes || videoBytes.byteLength === 0) {
    throw new KiraStickmanError('Timed out waiting for scene video.', 'kira-stickman/timeout')
  }

  const videosDir = path.join(projectDir, 'videos')
  fs.mkdirSync(videosDir, { recursive: true })
  const outPath = path.join(videosDir, `scene-${String(sceneNumber).padStart(2, '0')}.mp4`)
  fs.writeFileSync(outPath, videoBytes)

  scene.videoPath = outPath
  project.videoModel = model
  project.updatedAt = new Date().toISOString()
  return writeProjectFile(projectDir, project)
}

function formatAssTime(sec) {
  const totalCs = Math.max(0, Math.round(sec * 100))
  const cs = totalCs % 100
  const totalSec = Math.floor(totalCs / 100)
  const s = totalSec % 60
  const m = Math.floor(totalSec / 60) % 60
  const h = Math.floor(totalSec / 3600)
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`
}

function hexToAssColor(hex, fallback = '&H00FFFFFF') {
  const m = String(hex || '').trim().match(/^#?([0-9a-f]{6})$/iu)
  if (!m) return fallback
  const rgb = m[1]
  const r = rgb.slice(0, 2)
  const g = rgb.slice(2, 4)
  const b = rgb.slice(4, 6)
  return `&H00${b}${g}${r}`.toUpperCase()
}

/** Build a clean ASS subtitle file chunked into configurable word groups aligned across the scene duration. */
function buildAssFile(text, durationSec, width, height, outPath, subConfig = {}) {
  const wordsPerLine = Math.min(10, Math.max(2, Math.round(Number(subConfig.wordsPerLine) || 5)))
  const words = String(text || '').trim().split(/\s+/u).filter(Boolean)
  const chunks = []
  for (let i = 0; i < words.length; i += wordsPerLine) {
    chunks.push(words.slice(i, i + wordsPerLine).join(' '))
  }
  const defaultSize = width >= height ? 54 : 58
  const fontSize = Math.min(96, Math.max(24, Math.round(Number(subConfig.fontSize) || defaultSize)))
  const primaryColor = hexToAssColor(subConfig.primaryColor, '&H00FFFFFF')
  const outlineColor = hexToAssColor(subConfig.outlineColor, '&H00101010')
  const pos = subConfig.position === 'top' ? 'top' : (subConfig.position === 'center' ? 'center' : 'bottom')
  const alignment = pos === 'top' ? 8 : (pos === 'center' ? 5 : 2)
  const marginV = pos === 'center' ? 40 : (width >= height ? 72 : 220)
  const header = `[Script Info]
ScriptType: v4.00+
PlayResX: ${width}
PlayResY: ${height}

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,${fontSize},${primaryColor},&H0000FFFF,${outlineColor},&H80000000,-1,0,0,0,100,100,0,0,1,4,2,${alignment},48,48,${marginV},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`
  const totalChars = chunks.reduce((sum, c) => sum + c.length, 0) || 1
  let cursor = 0
  const lines = chunks.map((chunk, idx) => {
    const share = (chunk.length / totalChars) * durationSec
    const start = cursor
    const end = idx === chunks.length - 1 ? durationSec : Math.min(durationSec, cursor + share)
    cursor = end
    const safeText = chunk.replace(/[{}\\]/gu, '')
    return `Dialogue: 0,${formatAssTime(start)},${formatAssTime(end)},Default,,0,0,0,,${safeText}`
  })
  fs.writeFileSync(outPath, `${header}${lines.join('\n')}\n`, 'utf8')
}

function escapeFfmpegFilterPath(filePath) {
  return filePath.replace(/\\/gu, '/').replace(/:/gu, '\\:').replace(/'/gu, "\\'")
}

const XFADE_TRANSITIONS = {
  fade: 'fade',
  slideleft: 'slideleft',
  slideright: 'slideright',
  slideup: 'slideup',
  slidedown: 'slidedown',
  zoomin: 'smoothup',
  wipeleft: 'wipeleft',
}

/** Step 5: Assemble all scenes using timelineConfig (order, speed, trim, transitions, custom subtitles) into final.mp4. */
async function exportVideo(ctx, request, signal, cwd) {
  const projectDir = projectDirFor(cwd, request?.projectId)
  const project = readProjectFile(projectDir)
  const timeline = (request?.timelineConfig !== null && typeof request?.timelineConfig === 'object')
    ? request.timelineConfig
    : (project.timelineConfig ?? {})
  const subConfig = timeline.subtitle ?? { enabled: request?.subtitles !== false }
  const includeSubtitles = subConfig.enabled !== false
  const transConfig = timeline.transition ?? { type: 'none', duration: 0.4 }
  const ffmpegTransition = XFADE_TRANSITIONS[String(transConfig.type || 'none')] ?? null
  const transDur = Math.max(0.2, Math.min(1.0, Number(transConfig.duration) || 0.4))

  const width = project.aspectRatio === '16:9' ? 1280 : 720
  const height = project.aspectRatio === '16:9' ? 720 : 1280
  const fps = 30

  const sceneMap = new Map(project.scenes.map(s => [s.sceneNumber, s]))
  const clipConfigs = Array.isArray(timeline.clips) && timeline.clips.length > 0
    ? timeline.clips
    : project.scenes.map(s => ({ sceneNumber: s.sceneNumber, enabled: true, speed: 1, trimStart: 0, trimDuration: 0, muteOriginalAudio: true }))

  const orderedEntries = []
  for (const clip of clipConfigs) {
    if (clip.enabled === false) continue
    const scene = sceneMap.get(Number(clip.sceneNumber))
    if (!scene) continue
    const hasMedia = (scene.videoPath && fs.existsSync(scene.videoPath)) || (scene.imagePath && fs.existsSync(scene.imagePath))
    if (!hasMedia) continue
    orderedEntries.push({ scene, clip })
  }

  if (orderedEntries.length === 0) {
    throw new KiraStickmanError('Generate at least one enabled scene image or video before exporting MP4.', 'kira-stickman/no-media')
  }

  const tempDir = path.join(projectDir, 'temp')
  fs.mkdirSync(tempDir, { recursive: true })
  const segPaths = []
  const segDurations = []
  let totalDuration = 0

  for (let idx = 0; idx < orderedEntries.length; idx += 1) {
    signal.throwIfAborted()
    const { scene, clip } = orderedEntries[idx]
    const hasVideo = Boolean(scene.videoPath && fs.existsSync(scene.videoPath))
    const hasAudio = Boolean(scene.audioPath && fs.existsSync(scene.audioPath))
    const speed = Math.min(2.5, Math.max(0.5, Number(clip.speed) || 1.0))
    const trimStart = Math.max(0, Number(clip.trimStart) || 0)
    const customDur = Math.max(0, Number(clip.trimDuration) || 0)
    const muteOriginal = clip.muteOriginalAudio !== false

    const audioDur = hasAudio ? (await probeMediaDuration(scene.audioPath) || scene.audioDuration || 5) : 0
    const videoDur = hasVideo ? (await probeMediaDuration(scene.videoPath) || 6) : 0
    const autoDur = audioDur > 0 ? audioDur + 0.25 : (videoDur > 0 ? videoDur / speed : 5)
    const targetDur = Math.max(1.5, customDur > 0 ? customDur : autoDur)
    totalDuration += targetDur

    const segPath = path.join(tempDir, `seg-${String(idx + 1).padStart(2, '0')}-${Date.now()}.mp4`)
    const args = ['-y']

    if (hasVideo) {
      if (trimStart > 0) args.push('-ss', trimStart.toFixed(2))
      args.push('-stream_loop', '-1', '-i', scene.videoPath)
    } else {
      args.push('-loop', '1', '-t', targetDur.toFixed(3), '-i', scene.imagePath)
    }

    if (hasAudio) {
      args.push('-i', scene.audioPath)
    } else {
      args.push('-f', 'lavfi', '-t', targetDur.toFixed(3), '-i', 'anullsrc=r=44100:cl=stereo')
    }

    const filters = []
    if (hasVideo) {
      filters.push(`scale=${width}:${height}:force_original_aspect_ratio=decrease`)
      filters.push(`pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:white`)
      if (Math.abs(speed - 1.0) > 0.01) {
        filters.push(`setpts=${(1 / speed).toFixed(4)}*PTS`)
      }
    } else {
      const frames = Math.max(1, Math.ceil(targetDur * fps))
      const zoomStep = (0.0005 * speed).toFixed(5)
      filters.push(`scale=${width * 2}:${height * 2}:force_original_aspect_ratio=decrease`)
      filters.push(`pad=${width * 2}:${height * 2}:(ow-iw)/2:(oh-ih)/2:white`)
      filters.push(`zoompan=z='min(zoom+${zoomStep},1.10)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${width}x${height}:fps=${fps}`)
    }

    if (includeSubtitles && scene.voiceoverText && scene.voiceoverText.trim() !== '') {
      const assPath = path.join(tempDir, `sub-${String(idx + 1).padStart(2, '0')}.ass`)
      buildAssFile(scene.voiceoverText, targetDur, width, height, assPath, subConfig)
      filters.push(`ass='${escapeFfmpegFilterPath(assPath)}'`)
    }
    filters.push('format=yuv420p')

    if (hasVideo && !muteOriginal && hasAudio) {
      args.push(
        '-filter_complex', `[0:v]${filters.join(',')}[vout];[0:a][1:a]amix=inputs=2:duration=longest[aout]`,
        '-map', '[vout]',
        '-map', '[aout]',
      )
    } else {
      args.push(
        '-vf', filters.join(','),
        '-map', '0:v:0',
        '-map', hasVideo && !muteOriginal && !hasAudio ? '0:a?' : '1:a:0',
      )
    }

    args.push(
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '22',
      '-r', String(fps),
      '-c:a', 'aac',
      '-b:a', '128k',
      '-ar', '44100',
      '-ac', '2',
      '-t', targetDur.toFixed(3),
      segPath,
    )

    await runFfmpeg(args, signal)
    segPaths.push(segPath)
    segDurations.push(targetDur)
  }

  const finalPath = path.join(projectDir, `final-${Date.now()}.mp4`)

  if (ffmpegTransition !== null && segPaths.length > 1) {
    const mergeArgs = ['-y']
    for (const seg of segPaths) mergeArgs.push('-i', seg)
    const vFilters = []
    const aFilters = []
    let offset = Math.max(0.2, segDurations[0] - transDur)
    for (let i = 1; i < segPaths.length; i += 1) {
      const prevV = i === 1 ? '[0:v]' : `[v${i - 1}]`
      const outV = i === segPaths.length - 1 ? '[vout]' : `[v${i}]`
      vFilters.push(`${prevV}[${i}:v]xfade=transition=${ffmpegTransition}:duration=${transDur.toFixed(2)}:offset=${offset.toFixed(3)}${outV}`)

      const prevA = i === 1 ? '[0:a]' : `[a${i - 1}]`
      const outA = i === segPaths.length - 1 ? '[aout]' : `[a${i}]`
      aFilters.push(`${prevA}[${i}:a]acrossfade=d=${transDur.toFixed(2)}${outA}`)

      offset = Math.max(offset + 0.2, offset + segDurations[i] - transDur)
    }
    mergeArgs.push(
      '-filter_complex', `${vFilters.join(';')};${aFilters.join(';')}`,
      '-map', '[vout]',
      '-map', '[aout]',
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '21',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
      finalPath,
    )
    await runFfmpeg(mergeArgs, signal)
  } else {
    const concatListPath = path.join(tempDir, 'concat.txt')
    fs.writeFileSync(
      concatListPath,
      `${segPaths.map(p => `file '${p.replace(/'/gu, "'\\''")}'`).join('\n')}\n`,
      'utf8',
    )
    await runFfmpeg([
      '-y',
      '-f', 'concat',
      '-safe', '0',
      '-i', concatListPath,
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '21',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
      finalPath,
    ], signal)
  }

  project.timelineConfig = timeline
  project.finalVideoPath = finalPath
  project.updatedAt = new Date().toISOString()
  writeProjectFile(projectDir, project)

  const stat = fs.statSync(finalPath)
  return {
    project,
    path: finalPath,
    bytes: stat.size,
    durationSeconds: Number(totalDuration.toFixed(1)),
  }
}

function directoryFor(ctx, sessionId) {
  const agent = typeof sessionId === 'string' ? ctx.get('agents')?.get(sessionId) : undefined
  return agent === undefined ? ctx.workingDirectory.defaultDirectory : ctx.workingDirectory.get(agent.session)
}

const SCRIPT_CALL_PRESENTATION = args => ({
  card: 'generic',
  title: `Stickman script: ${String(args.topic ?? '').slice(0, 65)}`,
  kind: 'other',
})

/**
 * Register the `create_stickman_script` tool, `/kira-stickman` command, and `/kira-stickman` RPC channel.
 * @param ctx - Host context with tool, filesystem, credential, and connection services.
 */
export function apply(ctx) {
  ctx.inject(['systemPrompt'], (scope) => {
    scope.systemPrompt.section({
      name: 'tool:kira-stickman',
      order: scope.systemPrompt.getSectionOrder('TOOL_READ'),
      text: 'Use create_stickman_script to generate a multi-scene stickman video storyboard project (character prompt, image prompts, motion prompts, Vietnamese voiceover) via Kira AI and save it in kira-stickman/.',
      retirement: 'The Kira stickman video tool is no longer available. Its guidance no longer applies.',
    })
  })

  ctx.effect(() => ctx.tools.register({
    name: 'create_stickman_script',
    description: 'Create a complete multi-scene stickman video project script (image prompts, motion prompts, and Vietnamese voiceover) using Kira AI Chat API and save project.json under kira-stickman/.',
    parameters: {
      topic: { type: 'string', required: true, description: 'Video topic or story idea.' },
      description: { type: 'string', description: 'Optional detailed brief, key points, tone, or specific script requirements.' },
      sceneCount: { type: 'integer', description: 'Number of scenes (2 to 20, default 6).' },
      style: { type: 'string', enum: ['stickman', 'animation', 'real_avatar'], description: 'Visual style (default stickman).' },
      aspectRatio: { type: 'string', enum: ['9:16', '16:9'], description: 'Aspect ratio (default 9:16).' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          id: { type: 'string' },
          dir: { type: 'string' },
          topic: { type: 'string' },
          style: { type: 'string' },
          aspectRatio: { type: 'string' },
          sceneCount: { type: 'integer' },
        },
      },
      render: (_args, value) => [{
        type: 'text',
        text: `<path>${value.dir}/project.json</path>\n<type>stickman-project</type>\n<content>\nCreated stickman project "${value.topic}" (${value.sceneCount} scenes, ${value.style}, ${value.aspectRatio}). Open the Video người que studio page to generate images, voiceover, and export MP4.\n</content>`,
      }],
      presentationMeta: (_args, value) => ({ path: `${value.dir}/project.json` }),
    },
    environment: 'independent',
    execute: async (args, exec) => {
      const session = exec.agent?.session
      const cwd = session === undefined ? ctx.workingDirectory.defaultDirectory : ctx.workingDirectory.get(session)
      const project = await generateScript(ctx, args, exec.signal, cwd)
      return {
        id: project.id,
        dir: project.dir,
        topic: project.topic,
        style: project.style,
        aspectRatio: project.aspectRatio,
        sceneCount: project.scenes.length,
      }
    },
    presentCall: SCRIPT_CALL_PRESENTATION,
  }), 'kira-stickman: create_stickman_script tool')

  ctx.inject(['commands'], (scope) => {
    scope.effect(() => scope.commands.register({
      name: 'kira-stickman',
      description: 'Generate a multi-scene stickman video script project with Kira AI',
      input: { hint: '<topic> [--scenes 6] [--ratio 9:16] [--style stickman]' },
      handler: async ({ rawInput, signal }) => {
        const tokens = rawInput.trim().split(/\s+/u).filter(Boolean)
        let sceneCount
        let aspectRatio
        let style
        const words = []
        for (let i = 0; i < tokens.length; i += 1) {
          const tok = tokens[i]
          if (tok === '--scenes') sceneCount = Number(tokens[++i])
          else if (tok === '--ratio') aspectRatio = tokens[++i]
          else if (tok === '--style') style = tokens[++i]
          else words.push(tok)
        }
        const topic = words.join(' ').trim()
        if (topic === '') {
          return { kind: 'error', text: 'Usage: /kira-stickman <topic> [--scenes 6] [--ratio 9:16] [--style stickman]' }
        }
        try {
          const project = await generateScript(ctx, { topic, sceneCount, aspectRatio, style }, signal, ctx.workingDirectory.defaultDirectory)
          return { kind: 'success', text: `Created stickman project "${project.topic}" (${project.scenes.length} scenes) at ${project.dir}/project.json.` }
        } catch (error) {
          return { kind: 'error', text: error instanceof Error ? error.message : 'Failed to create stickman project.' }
        }
      },
    }), 'kira-stickman: /kira-stickman command')
  })

  ctx.inject(['connection', 'webServer'], (scope) => {
    scope.connection.rpc.handle(KIRA_STICKMAN_CHANNEL, async (method, payload, signal, peer) => {
      // oxlint-disable-next-line typescript/no-unnecessary-condition -- other plugins can define non-owner principals.
      if (peer.principal.kind !== 'owner') {
        return { ok: false, error: { code: 'kira-stickman/forbidden', message: 'Stickman video studio requires owner access.', details: {} } }
      }
      try {
        signal.throwIfAborted()
        const req = payload !== null && typeof payload === 'object' ? payload : {}
        const cwd = directoryFor(ctx, req.sessionId)

        if (method === KIRA_STICKMAN_METHODS.status) {
          return { ok: true, value: await status(ctx, cwd) }
        }
        if (method === KIRA_STICKMAN_METHODS.loadProject) {
          return { ok: true, value: readProjectFile(projectDirFor(cwd, req.projectId)) }
        }
        if (method === KIRA_STICKMAN_METHODS.saveProject) {
          const dir = projectDirFor(cwd, req.project?.id)
          const existing = readProjectFile(dir)
          const updated = {
            ...existing,
            characterBasePrompt: typeof req.project.characterBasePrompt === 'string' ? req.project.characterBasePrompt : existing.characterBasePrompt,
            scenes: Array.isArray(req.project.scenes) ? req.project.scenes : existing.scenes,
            ...req.project.timelineConfig !== undefined ? { timelineConfig: req.project.timelineConfig } : {},
            updatedAt: new Date().toISOString(),
          }
          return { ok: true, value: writeProjectFile(dir, updated) }
        }
        if (method === KIRA_STICKMAN_METHODS.generateScript) {
          return { ok: true, value: await generateScript(ctx, req, signal, cwd) }
        }
        if (method === KIRA_STICKMAN_METHODS.generateSceneImage) {
          return { ok: true, value: await generateSceneImage(ctx, req, signal, cwd) }
        }
        if (method === KIRA_STICKMAN_METHODS.generateSceneAudio) {
          return { ok: true, value: await generateSceneAudio(ctx, req, signal, cwd) }
        }
        if (method === KIRA_STICKMAN_METHODS.generateSceneVideo) {
          return { ok: true, value: await generateSceneVideo(ctx, req, signal, cwd) }
        }
        if (method === KIRA_STICKMAN_METHODS.exportVideo) {
          return { ok: true, value: await exportVideo(ctx, req, signal, cwd) }
        }
        return {
          ok: false,
          error: { code: 'kira-stickman/unknown-method', message: `Unknown method ${String(method)}.`, details: {} },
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
