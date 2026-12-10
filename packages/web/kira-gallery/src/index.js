/**
 * Kira Media Gallery: unified workspace media browser for generated images,
 * voices, videos, and stickman projects under kira-images/, kira-voices/,
 * kira-videos/, and kira-stickman/.
 * @module @deepseek-ai/dsh-kira-gallery
 */
import fs from 'node:fs/promises'
import path from 'node:path'

/** Cordis plugin name used by Loader diagnostics. */
export const name = 'kira-gallery'

/** Services required by the Host half of Kira Gallery. */
export const inject = ['workingDirectory', 'connection']

const CHANNEL = '/kira-gallery'

const MEDIA_DIRS = [
  { dir: 'kira-images', category: 'image' },
  { dir: 'kira-voices', category: 'audio' },
  { dir: 'kira-videos', category: 'video' },
  { dir: 'kira-stickman', category: 'stickman' },
]

const EXT_MEDIA = new Map([
  ['.png', { kind: 'image', mimeType: 'image/png' }],
  ['.jpg', { kind: 'image', mimeType: 'image/jpeg' }],
  ['.jpeg', { kind: 'image', mimeType: 'image/jpeg' }],
  ['.webp', { kind: 'image', mimeType: 'image/webp' }],
  ['.gif', { kind: 'image', mimeType: 'image/gif' }],
  ['.wav', { kind: 'audio', mimeType: 'audio/wav' }],
  ['.mp3', { kind: 'audio', mimeType: 'audio/mpeg' }],
  ['.ogg', { kind: 'audio', mimeType: 'audio/ogg' }],
  ['.m4a', { kind: 'audio', mimeType: 'audio/mp4' }],
  ['.mp4', { kind: 'video', mimeType: 'video/mp4' }],
  ['.webm', { kind: 'video', mimeType: 'video/webm' }],
  ['.mov', { kind: 'video', mimeType: 'video/quicktime' }],
])

/**
 * Resolve the working directory for a page request.
 * @param ctx - Cordis context.
 * @param sessionId - active session id from the client, if any.
 * @returns absolute workspace directory path.
 */
function directoryFor(ctx, sessionId) {
  const agent = typeof sessionId === 'string' ? ctx.get('agents')?.get(sessionId) : undefined
  return agent === undefined ? ctx.workingDirectory.defaultDirectory : ctx.workingDirectory.get(agent.session)
}

/**
 * Recursively scan a media directory up to maxDepth and collect recognized media files.
 * @param rootCwd - workspace root directory.
 * @param dirPath - current directory to scan.
 * @param category - gallery category ('image' | 'audio' | 'video' | 'stickman').
 * @param depth - current recursion depth.
 * @param maxDepth - maximum recursion depth.
 * @param out - output list.
 */
async function scanDir(rootCwd, dirPath, category, depth, maxDepth, out) {
  let entries
  try {
    entries = await fs.readdir(dirPath, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    const fullPath = path.join(dirPath, entry.name)
    if (entry.isDirectory()) {
      if (depth < maxDepth) {
        await scanDir(rootCwd, fullPath, category, depth + 1, maxDepth, out)
      }
      continue
    }
    if (!entry.isFile()) continue
    const ext = path.extname(entry.name).toLowerCase()
    const meta = EXT_MEDIA.get(ext)
    if (meta === undefined) continue
    let stat
    try {
      stat = await fs.stat(fullPath)
    } catch {
      continue
    }
    const relativePath = path.relative(rootCwd, fullPath).split(path.sep).join('/')
    let projectName
    if (category === 'stickman') {
      const parts = relativePath.split('/')
      if (parts.length >= 3) projectName = parts[1]
    }
    out.push({
      id: relativePath,
      path: fullPath,
      relativePath,
      name: entry.name,
      category,
      mediaKind: meta.kind,
      mimeType: meta.mimeType,
      size: stat.size,
      mtimeMs: stat.mtimeMs,
      ...projectName === undefined ? {} : { projectName },
    })
  }
}

/**
 * List all media items across kira-images/, kira-voices/, kira-videos/, and kira-stickman/.
 * @param cwd - workspace root directory.
 * @returns sorted gallery listing with per-category counts.
 */
async function listMedia(cwd) {
  const items = []
  await Promise.all(
    MEDIA_DIRS.map(({ dir, category }) =>
      scanDir(cwd, path.join(cwd, dir), category, 0, category === 'stickman' ? 3 : 2, items),
    ),
  )
  items.sort((a, b) => b.mtimeMs - a.mtimeMs)
  const counts = {
    all: items.length,
    image: 0,
    audio: 0,
    video: 0,
    stickman: 0,
  }
  for (const item of items) {
    if (item.category in counts) counts[item.category] += 1
  }
  return { cwd, items, counts }
}

/**
 * Safely delete one media file only if it resides inside one of the four Kira media directories.
 * @param cwd - workspace root directory.
 * @param targetPath - absolute or workspace-relative path to delete.
 * @returns deletion result.
 */
async function deleteMedia(cwd, targetPath) {
  if (typeof targetPath !== 'string' || targetPath.trim() === '') {
    throw new Error('Missing file path.')
  }
  const resolved = path.isAbsolute(targetPath)
    ? path.resolve(targetPath)
    : path.resolve(cwd, targetPath)
  const allowedRoots = MEDIA_DIRS.map(({ dir }) => path.resolve(cwd, dir) + path.sep)
  const isAllowed = allowedRoots.some(root => resolved.startsWith(root))
  if (!isAllowed) {
    throw new Error('Chỉ được phép xóa file nằm trong thư mục kira-images/, kira-voices/, kira-videos/ hoặc kira-stickman/.')
  }
  const stat = await fs.stat(resolved)
  if (!stat.isFile()) {
    throw new Error('Đường dẫn không phải là tập tin hợp lệ.')
  }
  await fs.unlink(resolved)
  return { ok: true, deletedPath: resolved }
}

/**
 * Mount the Kira Gallery Host RPC channel.
 * @param ctx - Cordis root context.
 */
export function apply(ctx) {
  ctx.inject(['connection', 'webServer'], (scope) => {
    scope.connection.rpc.handle(CHANNEL, async (method, payload, signal, peer) => {
      if (peer.principal.kind !== 'owner') {
        return {
          ok: false,
          error: { code: 'kira-gallery/forbidden', message: 'Gallery requires owner access.', details: {} },
        }
      }
      try {
        signal.throwIfAborted()
        const request = payload !== null && typeof payload === 'object' ? payload : {}
        const cwd = directoryFor(ctx, request.sessionId)
        if (method === 'list') {
          return { ok: true, value: await listMedia(cwd) }
        }
        if (method === 'delete') {
          return { ok: true, value: await deleteMedia(cwd, request.path) }
        }
        return {
          ok: false,
          error: { code: 'kira-gallery/unknown-method', message: `Unknown method ${String(method)}.`, details: {} },
        }
      } catch (error) {
        if (signal.aborted) throw error
        return {
          ok: false,
          error: {
            code: 'kira-gallery/error',
            message: error instanceof Error ? error.message : String(error),
            details: {},
          },
        }
      }
    })
  })
}
