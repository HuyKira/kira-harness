/**
 * Superpowers (obra/superpowers) native plugin for Kira Harness.
 * Registers all bundled Superpowers skills into `ctx.skills` and injects the
 * `using-superpowers` workflow bootstrap plus Kira Harness tool mapping into
 * `ctx.systemPrompt` whenever the plugin is enabled.
 *
 * @module @deepseek-ai/dsh-kira-superpowers
 */

import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { BUNDLED_SKILL_RANK } from '@deepseek-ai/dsh-skill'

/** Cordis plugin name used by Loader diagnostics. */
export const name = 'kira-superpowers'

/** Services required by this plugin. */
export const inject = ['skills']

const PROVIDER_NAME = 'kira-superpowers'
const SKILLS_ROOT = fileURLToPath(new URL('../skills/', import.meta.url))
const INVOCATION = { modelInvocable: true, userInvocable: true }

/**
 * Parse minimal YAML frontmatter (`name`, `description`) from a SKILL.md file.
 * @param raw - raw markdown contents.
 * @param fallbackName - directory name fallback when frontmatter omits `name`.
 * @returns parsed metadata and markdown body.
 */
function parseFrontmatter(raw, fallbackName) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  if (!match) {
    return { name: fallbackName, description: `Superpowers skill: ${fallbackName}`, body: raw }
  }
  const header = match[1]
  const body = match[2]
  let skillName = fallbackName
  let description = `Superpowers skill: ${fallbackName}`

  for (const line of header.split(/\r?\n/)) {
    const kv = line.match(/^\s*([A-Za-z0-9_-]+)\s*:\s*(.*)\s*$/)
    if (!kv) continue
    const key = kv[1]
    const val = kv[2].replace(/^["']|["']$/g, '').trim()
    if (key === 'name' && val !== '') skillName = val
    if (key === 'description' && val !== '') description = val
  }

  return { name: skillName, description, body }
}

/**
 * Scan the bundled `skills/` directory and build SkillCandidate descriptors.
 * @returns promise resolving to all valid Superpowers skills.
 */
async function discoverBundledSkills() {
  let entries
  try {
    entries = await readdir(SKILLS_ROOT, { withFileTypes: true })
  } catch {
    return []
  }

  const candidates = []
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue
    const skillDir = path.join(SKILLS_ROOT, entry.name)
    const skillFile = path.join(skillDir, 'SKILL.md')
    let raw
    try {
      raw = await readFile(skillFile, 'utf8')
    } catch {
      continue
    }
    const meta = parseFrontmatter(raw, entry.name)
    candidates.push({
      name: meta.name,
      description: meta.description,
      invocation: INVOCATION,
      provider: PROVIDER_NAME,
      source: 'bundled',
      resourceBase: { kind: 'directory', path: skillDir },
      rank: BUNDLED_SKILL_RANK,
      locator: pathToFileURL(skillFile),
    })
  }
  candidates.sort((a, b) => a.name.localeCompare(b.name))
  return candidates
}

/**
 * Build the system-prompt bootstrap section combining `using-superpowers`
 * and the Kira Harness tool-mapping reference.
 * @returns bootstrap prompt text.
 */
async function loadBootstrapPrompt() {
  const usingSkillPath = path.join(SKILLS_ROOT, 'using-superpowers', 'SKILL.md')
  const toolMapPath = path.join(SKILLS_ROOT, 'using-superpowers', 'references', 'kira-harness-tools.md')

  let usingBody = ''
  try {
    const raw = await readFile(usingSkillPath, 'utf8')
    usingBody = parseFrontmatter(raw, 'using-superpowers').body.trim()
  } catch {
    usingBody = 'Use the bundled Superpowers skills (brainstorming, writing-plans, executing-plans, test-driven-development, systematic-debugging, verification-before-completion) whenever applicable.'
  }

  let toolMap = ''
  try {
    toolMap = (await readFile(toolMapPath, 'utf8')).trim()
  } catch {
    toolMap = ''
  }

  return [
    '# Superpowers Workflow (Active Plugin)',
    '',
    usingBody,
    toolMap === '' ? '' : `\n${toolMap}`,
  ].filter(Boolean).join('\n')
}

/**
 * Mount the Superpowers skill provider and optional system-prompt bootstrap.
 * @param ctx - Cordis root context.
 */
export function apply(ctx) {
  let cachedCandidates = null
  const getCandidates = async () => {
    if (cachedCandidates === null) {
      cachedCandidates = await discoverBundledSkills()
    }
    return cachedCandidates
  }

  const provider = {
    name: PROVIDER_NAME,
    list: () => getCandidates(),
    async get(candidate) {
      const filePath = fileURLToPath(candidate.locator)
      const raw = await readFile(filePath, 'utf8')
      const meta = parseFrontmatter(raw, candidate.name)
      return {
        name: candidate.name,
        description: candidate.description,
        invocation: candidate.invocation,
        provider: candidate.provider,
        source: candidate.source,
        resourceBase: candidate.resourceBase,
        content: meta.body.trim(),
      }
    },
  }

  ctx.skills.registerProvider(() => provider)

  ctx.inject(['systemPrompt'], (scope) => {
    let disposed = false
    let unregister
    void loadBootstrapPrompt().then((text) => {
      if (disposed || !text) return
      unregister = scope.systemPrompt.section({
        name: 'plugin:kira-superpowers',
        order: 85,
        text,
        retirement: 'The Superpowers plugin was disabled; its workflow instructions no longer apply.',
      })
    })
    scope.effect(() => () => {
      disposed = true
      unregister?.()
    }, 'kira-superpowers: systemPrompt section')
  })
}
