import { afterEach, describe, expect, it, vi } from 'vitest'

import { profile, projectKiraTokenPools } from '../src/details.ts'
import { readAccountDetail } from '../src/details.ts'

afterEach(() => { vi.restoreAllMocks() })

it.each([undefined, null, '', 'https://example.test/avatar.png'])('projects Platform picture %s', (picture) => {
  expect(profile({ id: 'user', email: 'masked@example.test', id_profile: { name: 'User', picture } }).avatarUrl)
    .toBe(picture || null)
})

it('projects missing display fields and empty contact values as null', () => {
  expect(profile({ email: '' })).toEqual({ id: null, avatarUrl: null, name: null, contact: null })
  expect(profile({ email: '', id_profile: { name: '' } }).name).toBeNull()
})

describe('Kira token quota projection', () => {
  it('keeps explicit unlimited pools and clamps only finite daily remainders', () => {
    expect(projectKiraTokenPools({
      token_balance: null, free_daily_limit: -1, free_tokens_used_today: 100,
      kira_models: [], free_models: [{ id: 'free-model', name: 'Free model' }],
    })).toEqual({ kira: { remaining: 'unlimited', models: [] }, free: { remaining: 'unlimited', models: [{ id: 'free-model', name: 'Free model' }] } })
    expect(projectKiraTokenPools({ quota: {
      token_balance: 0, free_daily_limit: 20, free_tokens_used_today: 25,
      kira_models: [], free_models: [{ id: 'free-model', name: 'Free model' }],
    } }).free).toEqual({ remaining: 0, limit: 20, used: 25, models: [{ id: 'free-model', name: 'Free model' }] })
    expect(projectKiraTokenPools({
      success: true,
      data: {
        token_balance: '189394',
        free_daily_limit: null,
        free_tokens_used_today: '0',
        kira_models: [{ id: 'kira-mini-1.0', name: 'Kira Mini 1.0' }],
        free_models: [{ id: 'otter-alpha', name: 'Otter Alpha' }],
      },
    })).toEqual({
      kira: { remaining: 189_394, models: [{ id: 'kira-mini-1.0', name: 'Kira Mini 1.0' }] },
      free: { remaining: 'unlimited', models: [{ id: 'otter-alpha', name: 'Otter Alpha' }] },
    })
  })

  it('rejects a malformed quota rather than treating a negative usage count as unlimited', () => {
    expect(() => projectKiraTokenPools({ token_balance: 0, free_daily_limit: -1, free_tokens_used_today: -1, kira_models: [], free_models: [] })).toThrow()
  })

  it('reads Kira and free pools on the Host for the selected account', async () => {
    const calls: string[] = []
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input)
      calls.push(`${url} ${new Headers(init?.headers).get('authorization')}`)
      return new Response(JSON.stringify(url.endsWith('/user/quota') ? { quota: {
        token_balance: 189_394,
        free_daily_limit: 50_000_000,
        free_tokens_used_today: 20_000_000,
        kira_models: [{ id: 'kira-mini-1.0', name: 'Kira Mini 1.0' }],
        free_models: [{ id: 'kimi-k3.1-pro', name: 'Kimi K3.1 Pro' }],
      } } : { user: { id: 'fixture-user', email: 'user@example.test' } }))
    })
    expect(await readAccountDetail('balance', 'https://kiraai.vn', 'private-token', new AbortController().signal, {})).toMatchObject({
      status: 'ready',
      kiraTokenPools: {
        kira: { remaining: 189_394, models: [{ id: 'kira-mini-1.0', name: 'Kira Mini 1.0' }] },
        free: { remaining: 30_000_000, models: [{ id: 'kimi-k3.1-pro', name: 'Kimi K3.1 Pro' }] },
      },
    })
    expect(calls).toEqual([
      'https://kiraai.vn/api/v1/user/profile Bearer private-token',
      'https://kiraai.vn/api/v1/user/quota Bearer private-token',
    ])
  })

  for (const expected of [false, true]) {
    it(`keeps the same existing account pool projection: ${expected}`, async () => {
      vi.spyOn(globalThis, 'fetch').mockImplementation(async input => new Response(String(input).endsWith('/user/quota')
        ? JSON.stringify({ quota: { token_balance: expected ? null : 0, free_daily_limit: 50_000_000, free_tokens_used_today: 0, kira_models: [], free_models: [] } })
        : JSON.stringify({ user: { id: 'fixture-user', email: 'user@example.test', balances: {} } })))
      const result = await readAccountDetail('balance', 'https://kiraai.vn', 'private-token', new AbortController().signal, {})
      if (!result || result.status !== 'ready') throw new Error('the projection must preserve valid user balance data')
      expect(result.kiraTokenPools?.kira.remaining).toBe(expected ? 'unlimited' : 0)
      expect(result.kiraTokenPools).not.toHaveProperty('free')
    })
  }

  it('does not turn an unavailable quota endpoint into a fake quota', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(null, { status: 404 }))
    expect(await readAccountDetail('balance', 'https://kiraai.vn', 'private-token', new AbortController().signal, {})).toEqual({ status: 'failed' })
  })
})
