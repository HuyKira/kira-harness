/** Tests for the built-in Kira AI provider row and https://kiraai.vn/api/v1/models catalog loader. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import Loader, { type Entry, type EntryOptions } from '@deepseek-ai/cordis-plugin-loader'
import LlmRuntime from '@deepseek-ai/dsh-llm'
import * as LlmPiAi from '@deepseek-ai/dsh-llm-pi-ai'
import * as KiraProvider from '@deepseek-ai/dsh-llm-pi-ai/kira'

const contexts: Context[] = []

afterEach(async () => {
  while (contexts.length > 0) await contexts.pop()!.fiber.dispose()
  vi.restoreAllMocks()
})

describe('Kira AI built-in provider', () => {
  it('ships all preloaded active chat models from https://kiraai.vn/api/v1/models', () => {
    expect(KiraProvider.KIRA_PROVIDER_ID).toBe('kiraai')
    expect(KiraProvider.KIRA_BASE_URL).toBe('https://kiraai.vn/api/v1')
    expect(KiraProvider.KIRA_PRELOADED_MODELS.length).toBeGreaterThanOrEqual(50)
    const ids = new Set(KiraProvider.KIRA_PRELOADED_MODELS.map(model => model.id))
    expect(ids.has('kira-3.5-flash')).toBe(true)
    expect(ids.has('kira-3.5-pro')).toBe(true)
    expect(ids.has('kira-coding')).toBe(true)
    expect(ids.has('kira-auto')).toBe(true)
  })

  it('parses Kira AI /api/v1/models payloads, filters non-chat models, and sanitizes limits', () => {
    const parsed = KiraProvider.parseKiraModelsPayload({
      object: 'list',
      data: [
        {
          id: 'kira-3.5-pro',
          name: 'Kira 3.5 Pro',
          type: 'chat',
          status: 'active',
          input_limit: 128000,
          output_limit: 65536,
          input_types: ['text', 'image'],
        },
        {
          id: 'kira-3.0-image',
          name: 'Kira 3.0 Image',
          type: 'image',
          status: 'active',
          input_limit: 128000,
          output_limit: 32000,
          input_types: ['text', 'image'],
        },
        {
          id: 'kira-zero-limits',
          name: 'Kira Zero Limits',
          type: 'chat',
          status: 'active',
          is_free: true,
          input_limit: 0,
          output_limit: 65,
          input_types: ['text'],
        },
        {
          id: 'kira-inactive',
          name: 'Inactive Model',
          type: 'chat',
          status: 'deprecated',
          input_limit: 128000,
          output_limit: 32000,
        },
      ],
    })
    expect(parsed).toEqual([
      {
        id: 'kira-3.5-pro',
        name: 'Kira 3.5 Pro',
        contextWindow: 128000,
        maxTokens: 65536,
        input: ['text', 'image'],
      },
      {
        id: 'kira-zero-limits',
        name: 'Kira Zero Limits (Free)',
        contextWindow: 128000,
        maxTokens: 65536,
        input: ['text'],
      },
    ])
  })

  it('registers the kiraai route with preloaded models and syncs live updates', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({
      object: 'list',
      data: [
        {
          id: 'kira-live-test',
          name: 'Kira Live Test',
          type: 'chat',
          status: 'active',
          input_limit: 256000,
          output_limit: 32000,
          input_types: ['text', 'image'],
        },
      ],
    }), { status: 200, headers: { 'content-type': 'application/json' } }))

    const ctx = new Context()
    contexts.push(ctx)
    await ctx.plugin(LlmRuntime)
    await ctx.plugin(Loader)
    ctx.loader.builtins['pi-ai'] = LlmPiAi
    ctx.loader.builtins['kira'] = KiraProvider

    const create = async (options: Omit<EntryOptions, 'id'> & { id: string }): Promise<Entry> => {
      const entry = ctx.loader.resolve(await ctx.loader.create(options, null))
      await entry.fiber?.await()
      return entry
    }

    await create({ id: 'llm-pi-ai', name: 'cordis:pi-ai', config: { providers: {} } })
    await create({
      id: 'llm-kira',
      name: 'cordis:kira',
      config: {
        provider: 'kiraai',
        displayName: 'Kira AI',
        apiKeyEnv: 'KIRA_API_KEY',
        api: 'openai-completions',
        baseURL: 'https://kiraai.vn/api/v1',
      },
    })

    const providers = ctx.llm.listProviders()
    expect(providers).toContainEqual({ id: 'kiraai', name: 'Kira AI' })

    const configurable = ctx.llm.listConfigurableProviders().find(item => item.provider === 'kiraai')
    expect(configurable).toMatchObject({
      provider: 'kiraai',
      displayName: 'Kira AI',
      settingsNs: 'llm-kira',
      settingsPath: [],
      declared: false,
      defaultBaseURL: 'https://kiraai.vn/api/v1',
    })

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('https://kiraai.vn/api/v1/models', expect.anything())
    })
  })
})
