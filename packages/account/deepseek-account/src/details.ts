/** Platform Web profile and wallet queries projected for account UI consumers. */
import { z } from 'zod'
import type { AccountDetails, AccountProfile, AccountUserId, KiraTokenPools } from './types.ts'
import { AccountUnauthorizedError, PlatformAuthError, requestAccount } from './protocol.ts'

const user = z.object({
  id: z.string().nullish(),
  email: z.string(), mobile: z.string().optional(), mobile_number: z.string().optional(),
  id_profile: z.object({ name: z.string().nullable(), picture: z.string().nullish() }).nullish(),
})
// balance and amount arrive as strings that Platform's Web client passes to big.js, whose decimal
// grammar also accepts an omitted integer or fraction part and a decimal exponent (0E-16, 1e+3).
const decimal = /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i
const wallet = z.object({
  currency: z.enum(['VND', 'TKN', 'CNY', 'USD']), balance: z.string().regex(decimal),
})
const summary = z.object({ normal_wallets: z.array(wallet), bonus_wallets: z.array(wallet) })
/** Project Platform user data without retaining credentials or unneeded fields.
 * @param value - current or exchange user response.
 * @returns UI account profile.
 */
export function profile(value: unknown): AccountProfile {
  const parsed = user.safeParse(value)
  if (!parsed.success) throw new PlatformAuthError('protocol')
  return projectProfile(parsed.data)
}

function projectProfile(value: z.infer<typeof user>): AccountProfile {
  const { email, mobile, mobile_number: mobileNumber, id_profile: identity } = value
  return {
    id: value.id == null ? null : value.id as AccountUserId,
    avatarUrl: identity?.picture || null,
    name: identity?.name || null, contact: mobile || mobileNumber || email || null,
  }
}

function accountPayload<T>(schema: z.ZodType<T>, value: unknown, field: 'profile' | 'balance'): T {
  const parsed = schema.safeParse(value)
  if (!parsed.success) {
    console.error(`[deepseek-account] ${field} schema rejected`, {
      issues: parsed.error.issues.map(issue => ({ path: issue.path, code: issue.code })),
    })
    throw new PlatformAuthError('protocol')
  }
  return parsed.data
}

const queries: { [K in keyof AccountDetails]: {
  path: '/auth-api/v0/users/current' | '/api/v0/users/get_user_summary'
  parse: (value: unknown) => AccountDetails[K]
} } = {
  profile: { path: '/auth-api/v0/users/current', parse: value => ({
    status: 'ready', value: projectProfile(accountPayload(user, value, 'profile')),
  }) },
  balance: { path: '/api/v0/users/get_user_summary', parse: (value) => {
    const parsed = accountPayload(summary, value, 'balance')
    return { status: 'ready', value: parsed.normal_wallets, bonusWallets: parsed.bonus_wallets }
  } },
}

/**
 * Read one Platform account field without waiting for the other query.
 * @param field - profile or recharge and bonus wallet balances.
 * @param origin - configured account API origin.
 * @param token - stored authorization token; response tokens are discarded.
 * @param signal - request and credential lifetime.
 * @param headers - validated deployment headers for the configured origin.
 * @returns sanitized query outcome; failure never becomes a zero balance.
 * @throws AccountUnauthorizedError when Platform rejects the stored token with HTTP 401 or response code 40003.
 */
/** Check whether the configured account origin is Kira AI (kiraai.vn). */
export function isKiraOrigin(origin: string): boolean {
  try {
    const { hostname } = new URL(origin)
    return hostname === 'kiraai.vn' || hostname.endsWith('.kiraai.vn')
  } catch {
    return false
  }
}

/** Extract a UI-safe AccountProfile from a Kira AI user object. */
export function projectKiraProfile(raw: unknown, origin: string): AccountProfile {
  const rec = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  const rawId = rec.id ?? rec._id ?? rec.userId ?? rec.user_id
  const id = rawId !== undefined && rawId !== null && String(rawId).trim() !== ''
    ? String(rawId).trim() as AccountUserId
    : null
  const displayName = typeof rec.display_name === 'string' && rec.display_name.trim() !== ''
    ? rec.display_name.trim()
    : typeof rec.name === 'string' && rec.name.trim() !== ''
      ? rec.name.trim()
      : typeof rec.full_name === 'string' && rec.full_name.trim() !== ''
        ? rec.full_name.trim()
        : typeof rec.username === 'string' && rec.username.trim() !== ''
          ? rec.username.trim()
          : null
  const contact = typeof rec.email === 'string' && rec.email.trim() !== ''
    ? rec.email.trim()
    : typeof rec.phone === 'string' && rec.phone.trim() !== ''
      ? rec.phone.trim()
      : typeof rec.username === 'string' && rec.username.trim() !== ''
        ? rec.username.trim()
        : null
  const rawAvatar = typeof rec.avatar_url === 'string' && rec.avatar_url.trim() !== ''
    ? rec.avatar_url.trim()
    : typeof rec.avatar === 'string' && rec.avatar.trim() !== ''
      ? rec.avatar.trim()
      : null
  let avatarUrl: string | null = null
  if (rawAvatar !== null) {
    try { avatarUrl = new URL(rawAvatar, origin).href }
    catch { avatarUrl = null }
  }
  return { id, name: displayName, contact, avatarUrl }
}

function parseNumericField(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw
  if (typeof raw === 'string' && decimal.test(raw.trim())) return Number(raw.trim())
  return 0
}

function projectKiraBalance(raw: unknown, tokenPools?: KiraTokenPools): Extract<AccountDetails['balance'], { status: 'ready' }> {
  const rec = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  const nested = (typeof rec.balances === 'object' && rec.balances !== null ? rec.balances : {}) as Record<string, unknown>
  const numericVnd = parseNumericField(
    nested.vnd_balance ?? nested.balance_vnd ?? nested.balance
    ?? rec.vnd_balance ?? rec.balance_vnd ?? rec.balance ?? 0,
  )
  const numericTokens = parseNumericField(
    nested.token_balance ?? nested.tokens_balance ?? nested.tokens
    ?? rec.token_balance ?? rec.tokens_balance ?? rec.tokens ?? 0,
  )
  return {
    status: 'ready',
    value: [{ currency: 'VND', balance: String(Math.trunc(numericVnd)) }],
    bonusWallets: numericTokens > 0
      ? [{ currency: 'TKN', balance: String(Math.trunc(numericTokens)) }]
      : [],
    ...tokenPools === undefined ? {} : { kiraTokenPools: tokenPools },
  }
}

const quotaModel = z.object({ id: z.string().min(1), name: z.string().min(1) })
const quotaNumeric = z.union([
  z.number().finite(),
  z.string().trim().regex(decimal).transform(Number),
])
const quotaBalance = quotaNumeric.refine(value => value >= 0, { message: 'token_balance must be non-negative' })
  .nullable()
  .transform((value): number | 'unlimited' => value === null ? 'unlimited' : Math.trunc(value))
const quotaCount = quotaNumeric.refine(value => value >= 0, { message: 'free_tokens_used_today must be non-negative' })
  .nullable()
  .optional()
  .transform(value => value === null || value === undefined ? 0 : Math.trunc(value))
const quotaDailyLimit = quotaNumeric.nullable()
  .transform((value): number | 'unlimited' => value === null || value < 0 ? 'unlimited' : Math.trunc(value))
const quotaOptionalLimit = quotaNumeric.nullable().optional()
  .transform((value): number | undefined => value === null || value === undefined || value <= 0 ? undefined : Math.trunc(value))
const quota = z.object({
  token_balance: quotaBalance,
  token_limit: quotaOptionalLimit,
  kira_daily_limit: quotaOptionalLimit,
  free_tokens_used_today: quotaCount,
  free_daily_limit: quotaDailyLimit,
  kira_models: z.array(quotaModel),
  free_models: z.array(quotaModel),
})
const quotaEnvelope = z.union([
  quota,
  z.object({ quota }),
  z.object({ data: z.union([quota, z.object({ quota })]) }),
])

/** Translate the Kira quota response, including the website's null and -1 unlimited sentinels. */
export function projectKiraTokenPools(value: unknown): KiraTokenPools {
  const parsed = accountPayload(quotaEnvelope, value, 'balance')
  let raw: z.infer<typeof quota>
  if ('data' in parsed) {
    raw = 'quota' in parsed.data ? parsed.data.quota : parsed.data
  } else {
    raw = 'quota' in parsed ? parsed.quota : parsed
  }
  const kiraLimit = raw.token_limit ?? raw.kira_daily_limit
  const kira = {
    remaining: raw.token_balance,
    ...kiraLimit === undefined ? {} : { limit: kiraLimit },
    models: raw.kira_models,
  }
  if (raw.free_models.length === 0) return { kira }
  const remaining = raw.free_daily_limit === 'unlimited' ? raw.free_daily_limit : Math.max(0, raw.free_daily_limit - raw.free_tokens_used_today)
  const free = {
    remaining,
    ...raw.free_daily_limit === 'unlimited' || raw.free_daily_limit <= 0
      ? {}
      : { limit: raw.free_daily_limit, used: raw.free_tokens_used_today },
    models: raw.free_models,
  }
  return { kira, free }
}

/**
 * @param origin - credential issuer authorized to receive the quota request.
 * @param token - Host-held API key or login token.
 * @param signal - credential lifetime and balance deadline.
 * @param metadata - client locale and device identity for the API.
 * @returns Kira and free-model pools without the request credential.
 */
async function readKiraTokenPools(origin: string, token: string, signal: AbortSignal, metadata: Record<string, string>): Promise<KiraTokenPools> {
  const response = await fetch(new URL('/api/v1/user/quota', origin).href, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}`, ...metadata }, signal,
  })
  if (response.status === 401 || response.status === 403) throw new AccountUnauthorizedError()
  if (!response.ok) throw new PlatformAuthError('network')
  return projectKiraTokenPools(await response.json())
}

function unwrapKiraUser(payload: unknown): Record<string, unknown> | null {
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) return null
  const obj = payload as Record<string, unknown>
  if (obj.user !== null && typeof obj.user === 'object' && !Array.isArray(obj.user)) {
    return obj.user as Record<string, unknown>
  }
  if (obj.data !== null && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
    const dataObj = obj.data as Record<string, unknown>
    if (dataObj.user !== null && typeof dataObj.user === 'object' && !Array.isArray(dataObj.user)) {
      return dataObj.user as Record<string, unknown>
    }
    return dataObj
  }
  if ('username' in obj || 'email' in obj || 'vnd_balance' in obj || 'balance_vnd' in obj || 'token_balance' in obj || 'id' in obj) {
    return obj
  }
  return null
}

async function readKiraMe(origin: string, token: string, signal: AbortSignal): Promise<Record<string, unknown>> {
  const headers = { Accept: 'application/json', Authorization: `Bearer ${token}` }
  // /api/v1/user/profile supports BOTH Kira AI API keys (kira_...) and JWT login tokens.
  for (const path of ['/api/v1/user/profile', '/api/auth/me']) {
    const response = await fetch(new URL(path, origin).href, { headers, signal })
    if (response.status === 401 || response.status === 403) throw new AccountUnauthorizedError()
    if (response.status === 404) continue
    if (!response.ok) throw new PlatformAuthError('network')
    const payload: unknown = await response.json()
    const userObj = unwrapKiraUser(payload)
    if (userObj !== null) return userObj
  }
  throw new PlatformAuthError('protocol')
}

export async function readAccountDetail<K extends keyof AccountDetails>(field: K, origin: string, token: string,
  signal: AbortSignal, headers: Record<string, string>): Promise<AccountDetails[K]> {
  if (isKiraOrigin(origin)) {
    try {
      if (field === 'profile') {
        const userObj = await readKiraMe(origin, token, signal)
        return { status: 'ready', value: projectKiraProfile(userObj, origin) } as AccountDetails[K]
      }
      const [userObj, tokenPools] = await Promise.all([
        readKiraMe(origin, token, signal),
        readKiraTokenPools(origin, token, signal, headers).catch(() => undefined),
      ])
      return projectKiraBalance(userObj, tokenPools) as AccountDetails[K]
    } catch (error) {
      if (error instanceof AccountUnauthorizedError) throw error
      return { status: 'failed' }
    }
  }
  const query = queries[field]
  try { return query.parse(await requestAccount(origin, query.path, token, signal, headers)) }
  catch (error) {
    if (error instanceof AccountUnauthorizedError) throw error
    return { status: 'failed' }
  }
}
