/** DeepSeek account service; browser approval never bypasses local cancellation. */
import { randomBytes, randomUUID, createHash, timingSafeEqual } from 'node:crypto'
import type { ServerResponse } from 'node:http'
import type {} from '@deepseek-ai/dsh-host-webserver'
import { arch, platform, release } from 'node:os'
import { promises as streamPromises } from 'node:stream'
import { Context, Service } from '@deepseek-ai/cordis'
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import Schema from '@deepseek-ai/schemastery'
import { z } from 'zod'
import { mergePlatformCookies, platformClientHeaders, platformWireLocale } from './client-metadata.ts'
import { type AccountNotification, type AccountNotificationBatch, type AccountNotificationEvent, type AccountNotificationId, type AccountClientMetadata, type AccountDetails, type AccountProfile, type AccountRequestCredential, type AccountUserId, type AccountView, type AccountUpdate, type KiraApiKeyCreateResult, type KiraApiKeyItem, type KiraApiKeyListResult, type KiraBrowserAuthStart, type KiraBrowserAuthStatus, type KiraClaimGiftResult, type KiraDeletePackageResult, type KiraHarnessGiftItem, type KiraHarnessGiftsResult, type KiraModelBillingBadge, type KiraPackagesResult, type KiraStorePackageItem, type KiraStorePackagesResult, type KiraTogglePackagesModeResult, type KiraTokenPackageItem, type PlatformSession, type SignInAttemptId, type SignInAttemptView, type SignInPasswordResult } from './types.ts'
import { credentialKey, credentialRef } from '@deepseek-ai/dsh-credentials'
import type { AuthorizationSession } from '@deepseek-ai/dsh-authorization'
import { isKiraOrigin, profile, projectKiraProfile, readAccountDetail } from './details.ts'
import { readNotificationContent, readNotifications, sendNotificationEvent } from './notifications.ts'
import { revokeAccount, type LogoutRetryPolicy } from './logout.ts'
import { ACCOUNT_TOKEN_HEADER, AccountUnauthorizedError, PlatformAuthError, platformHeaders, platformOrigin, browserUrl, requestPlatform, initialization, exchange, loginOrigin } from './protocol.ts'

export type * from './types.ts'

declare module '@deepseek-ai/cordis' {
  interface Context { deepseekAccount: DeepSeekAccount }
  interface Events {
    /** Local grant removal has completed. After the listeners return, the `revoked` signal of that grant's request credentials aborts.
     * @mode emit
     */
    'deepseek-account/signed-out'(): void
  }
}


const KEY = credentialKey('deepseek-account-platform', 'default')
const DEVICE = credentialKey('deepseek-account-platform', 'device')
const grant = z.object({ version: z.literal(1), token: z.string().min(1), issuer: z.url() })
const device = z.object({ id: z.uuid() })

/** Deployment-specific platform and request deadlines. */
export interface Config {
  /** Platform origin serving auth-api and browser pages. */
  platformOrigin?: string
  /** Harness API origin for account notifications. */
  harnessOrigin?: string
  /** Native desktop identity for Host API and embedded Platform requests; null identifies the client as web. */
  desktopPlatform?: 'darwin' | 'win32' | null
  /** Optional frontend deployment selector for embedded Usage and Top-up pages. */
  embeddedPageDist?: string
  /** Exact HTTP(S) origin allowed to receive account tokens for inference and files. */
  inferenceOrigin?: string
  /** Allow HTTP only on loopback for the development Mock. */
  allowLoopbackHttp?: boolean
  /** Map authorization and completion pages to platformOrigin for private development proxies. */
  rewriteBrowserOrigin?: boolean
  /** Host-only headers for Platform and notification APIs; account authorization cannot be overridden. */
  requestHeaders?: Record<string, string>
  /** Overrides for profile, balance, notification and embedded Platform requests;
   * Cookie pairs merge by name. Logout retains requestHeaders.
   */
  accountRequestHeaders?: Record<string, string>
  /** Deadline for each platform HTTP request. */
  requestTimeoutMs?: number
  /** Deadline for recharge-wallet queries; timeout returns a failed balance outcome. */
  balanceTimeoutMs?: number
  /** Additional logout attempts after the first request fails, at most five. */
  logoutMaxRetries?: number
  /** Delay before the first logout retry; each later delay doubles. */
  logoutRetryDelayMs?: number
  /** Upper bound for the entire local attempt, even if the server advertises a longer TTL. */
  attemptTimeoutMs?: number
}
/** Validated deployment choices. */
const Config = Schema.object({
  platformOrigin: Schema.string().default('https://kiraai.vn'),
  harnessOrigin: Schema.string().default('https://kiraai.vn'),
  desktopPlatform: Schema.union([Schema.const('darwin'), Schema.const('win32'), Schema.const(null)]).default(null),
  embeddedPageDist: Schema.string().default(''),
  inferenceOrigin: Schema.string().default('https://kiraai.vn'),
  allowLoopbackHttp: Schema.boolean().default(false),
  rewriteBrowserOrigin: Schema.boolean().default(false),
  requestHeaders: Schema.dict(Schema.string().role('secret')).default({}),
  accountRequestHeaders: Schema.dict(Schema.string().role('secret')).default({}),
  requestTimeoutMs: Schema.number().min(1).max(120_000).default(30_000),
  balanceTimeoutMs: Schema.number().min(1).max(120_000).default(30_000),
  logoutMaxRetries: Schema.number().min(0).max(5).step(1).default(5),
  logoutRetryDelayMs: Schema.number().min(1).max(60_000).default(1_000),
  attemptTimeoutMs: Schema.number().min(1).max(3_600_000).default(600_000),
})

interface Attempt {
  locale: 'en_US' | 'zh_CN'
  clientHeaders: Record<string, string>
  view: SignInAttemptView
  controller: AbortController
  done: Promise<void>
  running: Promise<void>
  origin: string
  loginSource: 'web' | 'desktop'
  disposeCallback?: () => boolean
  callback?: ServerResponse
  initialProfile?: { token: string; value: AccountDetails['profile'] }
  completionUrl?: string
}

/** Account login, credentials, and client-safe Remote operations. */
export class DeepSeekAccount extends TypertRemoteService {
  static inject = ['credentials', 'authorization']
  static Config = Config
  private readonly origin: string
  private readonly harnessOrigin: string
  private readonly embeddedPageDist: string
  private readonly inferenceOrigin: string
  private readonly rewriteBrowserOrigin: boolean
  private readonly platform: 'darwin' | 'win32' | null
  private readonly requestHeaders: Record<string, string>
  private readonly accountRequestHeaders: Record<string, string>
  private readonly requestTimeout: number
  private readonly balanceTimeout: number
  private readonly attemptTimeout: number
  private readonly logoutPolicy: LogoutRetryPolicy
  private readonly logoutLifetime = new AbortController()
  private readonly revocations = new Set<Promise<void>>()
  private attempt: Attempt | undefined
  private readonly listeners = new Set<(kind: 'snapshot' | 'credentials-changed' | 'identity') => void>()
  private readonly runningTaskReports = new Set<() => boolean>()
  /**
   * Latest ready profile read and the grant token it was read with. Binding the token keeps a
   * cached identity from answering for a credential that has since changed.
   */
  private lastProfile: { readonly token: string; readonly profile: Extract<AccountDetails['profile'], { status: 'ready' }> } | undefined
  private detailsLifetime = new AbortController()
  /** Aborted at the next sign-out; request credentials of the current sign-in carry its signal. */
  private signedOut = new AbortController()
  private closed = false
  private removing: Promise<AccountView> | undefined
  /** Prevents ambient env vars (e.g. shell KIRA_API_KEY) from re-signing in after an explicit sign-out. */
  private signedOutLocally = false
  private kiraBrowserAuth: {
    readonly id: string
    readonly state: string
    readonly expiresAt: number
    status: 'pending' | 'linked' | 'expired' | 'failed'
    error?: string | undefined
    profile?: AccountProfile | undefined
    token?: string | undefined
    apiKeyConfigured?: boolean | undefined
    dispose?: (() => void) | undefined
    timer?: ReturnType<typeof setTimeout> | undefined
  } | undefined

  /** @param ctx - Host with authorization and credentials services. @param config - deployment options. */
  constructor(ctx: Context, config: Config = {}) {
    super(ctx, 'deepseekAccount', { namespace: 'account' })
    const resolved = Config(config)
    this.embeddedPageDist = resolved.embeddedPageDist
    this.origin = platformOrigin(resolved.platformOrigin, resolved.allowLoopbackHttp, 'platformOrigin')
    this.harnessOrigin = platformOrigin(resolved.harnessOrigin, resolved.allowLoopbackHttp, 'harnessOrigin')
    const inference = new URL(resolved.inferenceOrigin)
    if (!['http:', 'https:'].includes(inference.protocol) || inference.username || inference.password
      || inference.pathname !== '/' || inference.search || inference.hash) {
      throw new Error('account: inferenceOrigin must be an HTTP(S) origin without credentials, path, query or fragment')
    }
    this.inferenceOrigin = inference.origin
    this.rewriteBrowserOrigin = resolved.rewriteBrowserOrigin
    this.platform = resolved.desktopPlatform
    this.requestHeaders = platformHeaders(resolved.requestHeaders)
    const accountHeaders = platformHeaders(resolved.accountRequestHeaders)
    this.accountRequestHeaders = { ...this.requestHeaders, ...accountHeaders }
    if (accountHeaders.cookie !== undefined) {
      this.accountRequestHeaders.cookie = mergePlatformCookies(this.requestHeaders.cookie ?? '', accountHeaders.cookie)
    }
    this.requestTimeout = resolved.requestTimeoutMs
    this.balanceTimeout = resolved.balanceTimeoutMs
    this.attemptTimeout = resolved.attemptTimeoutMs
    this.logoutPolicy = {
      maxRetries: resolved.logoutMaxRetries, delayMs: resolved.logoutRetryDelayMs, requestTimeoutMs: this.requestTimeout,
    }
    ctx.authorization.registerFlow({
      key: KEY, label: 'Kira AI', methods: [{ id: 'browser', label: 'Kira AI' }],
      run: (session) => {
        const attempt = this.attempt
        if (attempt === undefined) return Promise.reject(new PlatformAuthError('protocol'))
        attempt.running = this.run(session, attempt)
        return attempt.running
      },
    })
    ctx.on('credentials/record-updated', (key) => {
      if (key !== KEY) return
      this.invalidateDetails()
      this.changed('credentials-changed')
    })
    ctx.on('credentials/reference-updated', (ref) => {
      if (!isKiraOrigin(this.origin)) return
      if (ref !== 'KIRA_API_KEY' && ref !== 'KIRAAI_API_KEY') return
      void this.ctx.credentials.resolve(credentialRef(ref)).then((resolved) => {
        if (resolved !== undefined && resolved.value.trim() !== '') {
          this.signedOutLocally = false
        }
        this.invalidateDetails()
        this.changed('credentials-changed')
        this.changed('snapshot')
      }, () => {
        this.invalidateDetails()
        this.changed('credentials-changed')
        this.changed('snapshot')
      })
    })
    ctx.effect(() => async () => {
      this.closed = true
      this.disposeKiraBrowserAuth()
      this.logoutLifetime.abort()
      this.invalidateDetails()
      const active = this.attempt
      if (active !== undefined) {
        if (active.view.phase !== 'committing') active.controller.abort()
        await active.done
      }
      await this.removing
      await Promise.all(this.revocations)
      this.changed('snapshot')
    }, 'account: active attempt lifetime')
  }

  async [Service.init](): Promise<void> {
    const record = await this.ctx.credentials.readRecord(KEY)
    if (record === undefined) return
    if (record.kind !== 'grant') throw new PlatformAuthError('storage')
    const parsed = grant.safeParse(record.payload)
    if (!parsed.success) throw new PlatformAuthError('storage')
    if (parsed.data.issuer === this.origin) return
    await this.ctx.credentials.deleteRecord(KEY)
  }

  /** Resolve a Kira AI API key saved inside Kira Harness (ignoring ambient shell env vars so sign-out persists). */
  private async resolveKiraApiKeyToken(): Promise<string | null> {
    if (!isKiraOrigin(this.origin) || this.signedOutLocally) return null
    for (const name of ['KIRA_API_KEY', 'KIRAAI_API_KEY'] as const) {
      try {
        const resolved = await this.ctx.credentials.resolve(credentialRef(name))
        if (resolved !== undefined && resolved.source === 'file' && resolved.value.trim() !== '') {
          return resolved.value.trim()
        }
      } catch (_resolveError) {
        // Ignore individual credential read issues and try the next fallback ref.
      }
    }
    return null
  }

  /**
   * Read stored-account presence and the latest login attempt.
   * @returns a snapshot without credentials or PKCE secrets.
   */
  @Remote
  async getState(): Promise<AccountView> {
    const record = await this.ctx.credentials.readRecord(KEY)
    if (record !== undefined && (record.kind !== 'grant' || !grant.safeParse(record.payload).success)) {
      throw new PlatformAuthError('storage')
    }
    const hasCredential = record !== undefined || await this.resolveKiraApiKeyToken() !== null
    const attempt = this.attempt?.view ?? null
    const links = isKiraOrigin(this.origin)
      ? { usageUrl: new URL('/dashboard', this.origin).href, topUpUrl: new URL('/billing', this.origin).href }
      : { usageUrl: new URL('/usage', this.origin).href, topUpUrl: new URL('/top_up', this.origin).href }
    return {
      status: hasCredential ? 'credential-stored' : 'signed-out',
      // Credential removal can notify watchers before sign-out finishes clearing the attempt.
      attempt: !hasCredential && attempt?.phase === 'succeeded' ? null : attempt,
      links,
    }
  }

  /**
   * Query Platform profile independently of wallet balances.
   * A ready result whose stable profile ID first becomes available or changes notifies identity-enabled watch
   * consumers, so they re-read getPlatformSession; repeated IDs stay silent.
   * @param client - identity of the requesting UI for this call.
   * @returns profile outcome, or null if signed out or the grant changed during the query.
   */
  @Remote
  async getProfile(client: AccountClientMetadata): Promise<AccountDetails['profile'] | null> {
    const lifetime = this.detailsLifetime
    const stored = await this.readCurrentGrant(lifetime)
    if (stored === null || lifetime.signal.aborted) return null
    const result = await this.getDetail('profile', this.detailHeaders(client), { lifetime, stored })
    if (this.detailsLifetime !== lifetime) return null
    if (result !== null) this.cacheProfile(stored.token, result)
    if (result?.status !== 'failed') return result
    // Only this same grant's last ready read may stand in for a failed refresh.
    const cached = this.lastProfile?.token === stored.token ? this.lastProfile.profile : undefined
    return cached ?? result
  }

  /**
   * Query Platform recharge and bonus wallet balances independently of profile data.
   * @param client - identity of the requesting UI for this call.
   * @returns balance outcome, or null if signed out or the grant changed during the query.
   */
  @Remote
  getBalance(client: AccountClientMetadata): Promise<AccountDetails['balance'] | null> {
    return this.getDetail('balance', this.detailHeaders(client))
  }

  /**
   * Query unconsumed account notifications in server order without reading profile data.
   * @param client - identity of the requesting UI for this call; its language selects the server-authored message.
   * @returns notifications with their next query delay, or null if signed out or the grant changed during the query.
   */
  @Remote
  async getNotifications(client: AccountClientMetadata): Promise<AccountNotificationBatch | null> {
    if (isKiraOrigin(this.harnessOrigin)) {
      return { nextPollAfterSeconds: 3600, notifications: [] }
    }
    const lifetime = this.detailsLifetime
    const headers = this.detailHeaders(client)
    const stored = await this.readCurrentGrant(lifetime)
    if (stored === null) return null
    try {
      const batch = await readNotifications(this.harnessOrigin, stored.token,
        AbortSignal.any([lifetime.signal, AbortSignal.timeout(this.requestTimeout)]), headers)
      return this.detailsLifetime === lifetime ? batch : null
    } catch (error) {
      if (this.detailsLifetime !== lifetime) return null
      if (error instanceof AccountUnauthorizedError) {
        await this.expireCredential(stored.token, lifetime)
        return null
      }
      throw error
    }
  }

  /**
   * Query localized content of a notification, including one already consumed.
   * @param id - notification whose content is requested.
   * @param client - identity of the requesting UI; its language selects the localized content.
   * @returns content without changing consumption, or null if signed out or the grant changed.
   */
  @Remote
  async getNotificationContent(id: AccountNotificationId,
    client: AccountClientMetadata): Promise<AccountNotification | null> {
    const lifetime = this.detailsLifetime
    const headers = this.detailHeaders(client)
    const stored = await this.readCurrentGrant(lifetime)
    if (stored === null) return null
    try {
      const content = await readNotificationContent(this.harnessOrigin, stored.token, id,
        AbortSignal.any([lifetime.signal, AbortSignal.timeout(this.requestTimeout)]), headers)
      return this.detailsLifetime === lifetime ? content : null
    } catch (error) {
      if (this.detailsLifetime !== lifetime) return null
      if (error instanceof AccountUnauthorizedError) {
        await this.expireCredential(stored.token, lifetime)
        return null
      }
      throw error
    }
  }

  /**
   * Report a notification interaction; the backend decides consumption.
   * @param id - notification the user interacted with.
   * @param event - displayed frame, non-dismiss action click, or explicit dismissal.
   * @param client - identity of the requesting UI for this call.
   * @returns true once the server accepts the event; false if signed out or credentials changed during the call.
   */
  @Remote
  async reportNotificationEvent(id: AccountNotificationId,
    event: AccountNotificationEvent, client: AccountClientMetadata): Promise<boolean> {
    const lifetime = this.detailsLifetime
    const headers = this.detailHeaders(client)
    const stored = await this.readCurrentGrant(lifetime)
    if (stored === null) return false
    try {
      await sendNotificationEvent(this.harnessOrigin, stored.token, id, event,
        AbortSignal.any([lifetime.signal, AbortSignal.timeout(this.requestTimeout)]), headers)
      return this.detailsLifetime === lifetime
    } catch (error) {
      if (this.detailsLifetime !== lifetime) return false
      if (error instanceof AccountUnauthorizedError) {
        await this.expireCredential(stored.token, lifetime)
        return false
      }
      throw error
    }
  }

  /**
   * Cache one ready profile against the grant token it was read with, so identity reuse cannot cross
   * a credential change. A stable ID that first appears or changes notifies identity-enabled watch consumers, so
   * identity consumers re-read getPlatformSession; repeated IDs stay silent.
   * @param token - grant the profile was read with.
   * @param profile - profile outcome to record when it carries account data.
   */
  private cacheProfile(token: string, profile: AccountDetails['profile']): void {
    if (profile.status !== 'ready') return
    // Identity publishers re-read the session snapshot; wake them only when the stable ID changes.
    const previous = this.lastProfile?.profile.value.id || null
    this.lastProfile = { token, profile }
    if (previous !== (profile.value.id || null)) this.changed('identity')
  }

  private async getDetail<K extends keyof AccountDetails>(field: K, headers: Record<string, string>,
    captured?: { lifetime: AbortController; stored: z.infer<typeof grant> }): Promise<AccountDetails[K] | null> {
    const lifetime = captured?.lifetime ?? this.detailsLifetime
    const stored = captured?.stored ?? await this.readCurrentGrant(lifetime)
    if (stored === null || lifetime.signal.aborted) return null
    if (field === 'profile' && this.attempt?.initialProfile?.token === stored.token) {
      const initial = this.attempt.initialProfile.value
      delete this.attempt.initialProfile
      return initial as AccountDetails[K]
    }
    try {
      const details = await readAccountDetail(field, this.origin, stored.token,
        AbortSignal.any([lifetime.signal, AbortSignal.timeout(field === 'balance' ? this.balanceTimeout : this.requestTimeout)]), headers)
      return this.detailsLifetime !== lifetime ? null : details
    } catch (_unauthorized) {
      // readAccountDetail exposes only authenticated credential rejection failures.
      if (this.detailsLifetime === lifetime) await this.expireCredential(stored.token, lifetime)
      return null
    }
  }

  /** Deployment account headers plus the client identity headers derived from one call's metadata. */
  private detailHeaders(client: AccountClientMetadata): Record<string, string> {
    return { ...this.accountRequestHeaders, ...platformClientHeaders(this.platform, client) }
  }

  /**
   * Remove an inference-rejected token only while it still matches the stored login.
   * @param token - token captured by the rejected inference request.
   * @returns after matching credentials are removed and the expiry notification is emitted.
   */
  private async rejectToken(token: string): Promise<void> {
    const lifetime = this.detailsLifetime
    const stored = await this.readCurrentGrant(lifetime)
    if (stored?.token !== token || this.detailsLifetime !== lifetime) return
    await this.expireCredential(token, lifetime)
  }

  private async expireCredential(token: string, lifetime: AbortController): Promise<void> {
    this.removing ??= (async () => {
      if (this.attempt !== undefined) await this.cancelSignIn(this.attempt.view.id)
      const record = await this.ctx.credentials.readRecord(KEY)
      if (this.closed || this.detailsLifetime !== lifetime || record?.kind !== 'grant') return this.getState()
      const current = grant.parse(record.payload)
      if (current.token !== token || current.issuer !== this.origin) return this.getState()
      await this.ctx.credentials.deleteRecord(KEY)
      this.ctx.emit('deepseek-account/session-expired')
      this.attempt = undefined
      this.publishSignedOut()
      this.changed('snapshot')
      return this.getState()
    })().finally(() => { this.removing = undefined })
    await this.removing
  }

  /**
   * Read existing login identity without creating a device or returning credentials.
   * @returns optional device/account identifiers and the provider's OS version string.
   */
  async getDeviceIdentity(): Promise<{ deviceId?: string; userId?: AccountUserId; osVersion: string }> {
    const [record, session] = await Promise.all([
      this.ctx.credentials.readRecord(DEVICE),
      this.getPlatformSession(),
    ])
    const parsed = record?.kind === 'grant' ? device.safeParse(record.payload) : undefined
    return {
      ...parsed?.success ? { deviceId: parsed.data.id } : {},
      ...session?.userId == null ? {} : { userId: session.userId },
      osVersion: deviceOsVersion(),
    }
  }

  /**
   * Read credentials for the configured embedded-page origin, bound to their account environment, and
   * pair them with the account ID from the last successful profile read; no profile request is made.
   * @returns a Host-only snapshot, or null while signed out or when the credential changed during the read.
   */
  async getPlatformSession(): Promise<PlatformSession | null> {
    const lifetime = this.detailsLifetime
    const stored = await this.readCurrentGrant(lifetime)
    if (stored === null || lifetime.signal.aborted) return null
    // Deployment headers only; the consuming client adds the identity of its own UI.
    const requestHeaders = { ...this.accountRequestHeaders }
    // Identity comes from the profile read for this same grant; an unknown ID requires disposable
    // browser storage. A replaced credential never publishes the account its predecessor named.
    return { origin: this.origin, token: stored.token,
      userId: this.lastProfile?.token === stored.token ? this.lastProfile.profile.value.id || null : null,
      ...(this.embeddedPageDist ? { embeddedPageDist: this.embeddedPageDist } : {}),
      requestHeaders }
  }

  private async readCurrentGrant(lifetime: AbortController): Promise<z.infer<typeof grant> | null> {
    if (this.closed) return null
    const record = await this.ctx.credentials.readRecord(KEY)
    if (lifetime.signal.aborted) return null
    if (record === undefined) {
      const apiKey = await this.resolveKiraApiKeyToken()
      if (apiKey === null || lifetime.signal.aborted) return null
      return { version: 1, token: apiKey, issuer: this.origin }
    }
    if (record.kind !== 'grant') throw new PlatformAuthError('storage')
    const parsed = grant.safeParse(record.payload)
    if (!parsed.success) throw new PlatformAuthError('storage')
    // A private origin override must never forward a grant issued by another environment.
    if (parsed.data.issuer !== this.origin) throw new PlatformAuthError('protocol')
    return parsed.data
  }

  /**
   * Resolve a credential only for the inference origin allowed by the provider.
   * @param url - actual request destination or API base URL.
   * @returns stored token, or undefined for other origins or a signed-out account.
   */
  private async resolveToken(url: string): Promise<string | undefined> {
    if (this.closed || this.removing !== undefined) return undefined
    const destination = new URL(url)
    if (destination.origin !== this.inferenceOrigin || destination.username || destination.password) return undefined
    const record = await this.ctx.credentials.readRecord(KEY)
    if (record === undefined) return undefined
    if (record.kind !== 'grant') throw new PlatformAuthError('storage')
    const result = grant.safeParse(record.payload)
    if (!result.success) throw new PlatformAuthError('storage')
    // Development grants cannot authenticate production model or file requests.
    const issuer = new URL(result.data.issuer)
    if (result.data.token.startsWith('dsh_mock_')) return undefined
    if (this.inferenceOrigin === 'https://api.deepseek.com') {
      if (['localhost', '127.0.0.1', '[::1]'].includes(issuer.hostname)) return undefined
    } else if (issuer.origin !== this.origin) return undefined
    return result.data.token
  }

  /**
   * Release the account credential for one request to `url` as the request
   * carries it, together with its invalidation, which runs on the account
   * service mounted when it is called, and the signal this service aborts
   * when it signs out of that credential. Host-only.
   * @param url - actual request destination or API base URL.
   * @returns the request credential, or undefined for other origins or a signed-out account.
   */
  async resolveRequestCredential(url: string): Promise<AccountRequestCredential | undefined> {
    // Captured before the token is read, so a sign-out that completes during the read aborts this credential's signal.
    const revoked = this.signedOut.signal
    const token = await this.resolveToken(url)
    if (token === undefined) return undefined
    // The destination answers after a reload may have replaced this instance, so the rejection runs on the account
    // service mounted at that time; without one, the grant stays for the next mounted service to reject.
    const { ctx } = this
    return {
      headers: { [ACCOUNT_TOKEN_HEADER]: token },
      revoked,
      reject: async () => {
        try { await ctx.get('deepseekAccount')?.rejectToken(token) }
        catch (_credentialRemovalFailed) { /* The destination's rejection is the failure to report; the next rejection retries. */ }
      },
    }
  }

  /**
   * Authenticate directly with a Kira AI (https://kiraai.vn) account using username/email and password.
   * Stores the session token locally and automatically provisions `KIRA_API_KEY` if not yet configured.
   * @param usernameOrEmail - Kira AI username or email address.
   * @param password - Account password.
   * @returns sign-in outcome with optional error text and API key status.
   */
  @Remote
  async signInWithPassword(usernameOrEmail: string, password: string): Promise<SignInPasswordResult> {
    if (this.removing !== undefined) await this.removing
    if (this.closed) return { ok: false, error: 'Account service is closed.' }
    const identifier = usernameOrEmail.trim()
    if (identifier === '' || password === '') {
      return { ok: false, error: 'Vui lòng nhập email/tên đăng nhập và mật khẩu.' }
    }
    try {
      const response = await fetch(new URL('/api/auth/login', this.origin).href, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ usernameOrEmail: identifier, password }),
        signal: AbortSignal.timeout(this.requestTimeout),
      })
      const payload = await response.json().catch(() => null) as {
        token?: unknown
        user?: unknown
        error?: unknown
        message?: unknown
      } | null
      if (!response.ok) {
        const message = typeof payload?.error === 'string' && payload.error.trim() !== ''
          ? payload.error.trim()
          : typeof payload?.message === 'string' && payload.message.trim() !== ''
            ? payload.message.trim()
            : `Đăng nhập thất bại (HTTP ${response.status}).`
        return { ok: false, error: message }
      }
      if (typeof payload?.token !== 'string' || payload.token.trim() === '') {
        return { ok: false, error: 'Phản hồi đăng nhập từ Kira AI không hợp lệ.' }
      }
      const token = payload.token.trim()
      this.signedOutLocally = false
      await this.ctx.credentials.modifyRecord(KEY, () => Promise.resolve({
        kind: 'grant' as const,
        payload: { version: 1, token, issuer: this.origin },
      }))
      if (payload.user !== undefined && payload.user !== null && typeof payload.user === 'object') {
        this.cacheProfile(token, { status: 'ready', value: projectKiraProfile(payload.user, this.origin) })
      }
      const apiKeyConfigured = await this.ensureKiraApiKey(token)
      this.changed('credentials-changed')
      this.changed('snapshot')
      return { ok: true, apiKeyConfigured }
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Không thể kết nối đến kiraai.vn.'
      return { ok: false, error: detail }
    }
  }

  /**
   * Ensure `KIRA_API_KEY` is configured in the credential store by creating a dedicated
   * Kira Harness API key via `POST /api/user/keys` when no key is stored yet.
   * @param token - Authenticated Kira AI bearer JWT.
   * @returns true if a usable `KIRA_API_KEY` is available after this call.
   */
  private async ensureKiraApiKey(token: string): Promise<boolean> {
    try {
      const ref = credentialRef('KIRA_API_KEY')
      const existing = await this.ctx.credentials.resolve(ref)
      if (existing !== undefined && existing.value.trim() !== '') return true
      const createResp = await fetch(new URL('/api/user/keys', this.origin).href, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: 'Kira Harness',
          model_access_type: 'all',
          allowed_models: [],
          expires_at: null,
        }),
        signal: AbortSignal.timeout(this.requestTimeout),
      })
      if (!createResp.ok) return false
      const created = await createResp.json().catch(() => null) as {
        key?: { key_value?: unknown; key?: unknown }
        key_value?: unknown
      } | null
      const value = typeof created?.key?.key_value === 'string' ? created.key.key_value
        : typeof created?.key?.key === 'string' ? created.key.key
          : typeof created?.key_value === 'string' ? created.key_value
            : undefined
      if (value === undefined || value.trim() === '') return false
      await this.ctx.credentials.set(ref, value.trim())
      return true
    } catch (_autoKeyError) {
      // Auto-provisioning is best-effort; the user remains signed in and can also enter a key manually.
      return false
    }
  }

  private disposeKiraBrowserAuth(): void {
    const current = this.kiraBrowserAuth
    if (current === undefined) return
    if (current.timer !== undefined) clearTimeout(current.timer)
    current.dispose?.()
    current.dispose = undefined
  }

  /**
   * Start a browser-based sign-in with https://kiraai.vn.
   * Opens the kiraai.vn consent page with a one-time `state` and local loopback `redirect_uri`.
   * @param callbackOrigin - Browser-accessible loopback HTTP origin of this Kira Harness host.
   * @returns auth session id, authorizeUrl to open in a new tab, callbackUrl, and expiry timestamp.
   */
  @Remote
  async startKiraBrowserAuth(callbackOrigin: string): Promise<KiraBrowserAuthStart> {
    if (this.removing !== undefined) await this.removing
    if (this.closed) throw new PlatformAuthError('protocol')
    const origin = loginOrigin(callbackOrigin)
    this.disposeKiraBrowserAuth()
    const authId = randomUUID()
    const state = randomBytes(24).toString('base64url')
    const expiresAt = Date.now() + 10 * 60_000
    const callbackUrl = `${origin}/api/account/kira-callback`
    const session = {
      id: authId,
      state,
      expiresAt,
      status: 'pending' as 'pending' | 'linked' | 'expired' | 'failed',
      error: undefined as string | undefined,
      profile: undefined as AccountProfile | undefined,
      token: undefined as string | undefined,
      apiKeyConfigured: false,
      dispose: undefined as (() => void) | undefined,
      timer: undefined as ReturnType<typeof setTimeout> | undefined,
    }
    this.kiraBrowserAuth = session
    session.timer = setTimeout(() => {
      if (this.kiraBrowserAuth === session && session.status === 'pending') {
        session.status = 'expired'
        session.dispose?.()
        session.dispose = undefined
        if (this.attempt?.view.id === session.id && this.attempt.view.phase === 'waiting-browser') {
          this.update(this.attempt, { phase: 'expired', errorCode: 'expired' })
        }
      }
    }, 10 * 60_000)

    const completeLink = async (rawToken: string, rawApiKey?: string): Promise<{ ok: boolean; error?: string }> => {
      const token = rawToken.trim()
      if (token === '') return { ok: false, error: 'Thiếu token xác thực từ kiraai.vn.' }
      try {
        const profileResult = await readAccountDetail('profile', this.origin, token, AbortSignal.timeout(this.requestTimeout), {})
        if (profileResult.status !== 'ready') {
          return { ok: false, error: 'Không thể xác minh tài khoản với kiraai.vn.' }
        }
        this.signedOutLocally = false
        await this.ctx.credentials.modifyRecord(KEY, () => Promise.resolve({
          kind: 'grant' as const,
          payload: { version: 1, token, issuer: this.origin },
        }))
        this.cacheProfile(token, profileResult)
        let apiKeyConfigured = false
        if (typeof rawApiKey === 'string' && rawApiKey.trim() !== '') {
          await this.ctx.credentials.set(credentialRef('KIRA_API_KEY'), rawApiKey.trim())
          apiKeyConfigured = true
        } else {
          const existing = await this.ctx.credentials.resolve(credentialRef('KIRA_API_KEY')).catch(() => undefined)
          apiKeyConfigured = existing !== undefined && existing.value.trim() !== ''
          if (!apiKeyConfigured) {
            apiKeyConfigured = await this.ensureKiraApiKey(token)
          }
        }
        session.token = token
        session.profile = profileResult.value
        session.apiKeyConfigured = apiKeyConfigured
        session.status = 'linked'
        session.dispose?.()
        session.dispose = undefined
        if (session.timer !== undefined) clearTimeout(session.timer)
        if (this.attempt?.view.id === session.id) {
          this.attempt.view = { id: this.attempt.view.id, phase: 'succeeded' }
        }
        this.invalidateDetails()
        this.changed('credentials-changed')
        this.changed('snapshot')
        return { ok: true }
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Xác thực với kiraai.vn thất bại.'
        session.status = 'failed'
        session.error = msg
        return { ok: false, error: msg }
      }
    }

    session.dispose = this.ctx.on('webserver/request', async (req, res, next) => {
      let url: URL
      try { url = new URL(req.url ?? '/', origin) }
      catch { await next(); return }
      if (url.pathname !== '/api/account/kira-callback') { await next(); return }

      const reqOrigin = req.headers.origin ?? ''
      const allowOrigin = reqOrigin !== '' && isKiraOrigin(reqOrigin) ? reqOrigin : this.origin
      const corsHeaders: Record<string, string> = {
        'access-control-allow-origin': allowOrigin,
        'access-control-allow-methods': 'GET, POST, OPTIONS',
        'access-control-allow-headers': 'Content-Type, Authorization',
        'cache-control': 'no-store',
      }
      if (req.method === 'OPTIONS') {
        res.writeHead(204, corsHeaders).end()
        return
      }
      if (Date.now() >= session.expiresAt || session.status !== 'pending') {
        res.writeHead(410, { ...corsHeaders, 'content-type': 'application/json; charset=utf-8' })
          .end(JSON.stringify({ ok: false, error: 'Phiên đăng nhập đã hết hạn hoặc đã hoàn tất.' }))
        return
      }

      let receivedState = ''
      let receivedToken = ''
      let receivedApiKey: string | undefined
      if (req.method === 'GET') {
        receivedState = url.searchParams.get('state') ?? ''
        receivedToken = url.searchParams.get('token') ?? url.searchParams.get('access_token') ?? ''
        receivedApiKey = url.searchParams.get('api_key') ?? undefined
      } else if (req.method === 'POST') {
        const chunks: Buffer[] = []
        let totalBytes = 0
        for await (const chunk of req) {
          const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
          totalBytes += buf.length
          if (totalBytes > 64 * 1024) {
            res.writeHead(413, { ...corsHeaders, 'content-type': 'application/json; charset=utf-8' }).end(JSON.stringify({ ok: false, error: 'Payload quá lớn.' }))
            return
          }
          chunks.push(buf)
        }
        const parsed = (() => {
          try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown> }
          catch { return null }
        })()
        if (parsed !== null && typeof parsed === 'object') {
          receivedState = typeof parsed.state === 'string' ? parsed.state : ''
          receivedToken = typeof parsed.token === 'string' ? parsed.token
            : typeof parsed.access_token === 'string' ? parsed.access_token : ''
          receivedApiKey = typeof parsed.api_key === 'string' ? parsed.api_key : undefined
        }
      } else {
        res.writeHead(405, corsHeaders).end()
        return
      }

      const validState = Buffer.byteLength(receivedState) === Buffer.byteLength(state)
        && timingSafeEqual(Buffer.from(receivedState), Buffer.from(state))
      if (!validState || receivedToken.trim() === '') {
        res.writeHead(400, { ...corsHeaders, 'content-type': 'application/json; charset=utf-8' })
          .end(JSON.stringify({ ok: false, error: 'Tham số state hoặc token không hợp lệ.' }))
        return
      }

      const outcome = await completeLink(receivedToken, receivedApiKey)
      if (req.method === 'POST') {
        res.writeHead(outcome.ok ? 200 : 400, { ...corsHeaders, 'content-type': 'application/json; charset=utf-8' })
          .end(JSON.stringify(outcome))
        return
      }
      const nonce = randomBytes(16).toString('base64url')
      const title = outcome.ok ? 'Liên kết thành công' : 'Liên kết thất bại'
      const bodyText = outcome.ok
        ? 'Đã liên kết tài khoản Kira AI với Kira Harness. Bạn có thể đóng tab này và quay lại Kira Harness để chọn hoặc tạo API Key.'
        : (outcome.error ?? 'Không thể liên kết tài khoản. Vui lòng đóng tab này và thử lại.')
      res.writeHead(outcome.ok ? 200 : 400, {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        'content-security-policy': `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; frame-ancestors 'none'`,
        'referrer-policy': 'no-referrer',
      }).end(
        `<!doctype html><html lang="vi"><meta charset="utf-8"><title>${title} - Kira Harness</title>`
        + `<style nonce="${nonce}">body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#111;color:#f5f5f5}`
        + '.box{max-width:420px;padding:28px;border-radius:14px;background:#1c1c1e;border:1px solid #333;text-align:center}h1{font-size:18px;margin:0 0 10px}p{font-size:14px;line-height:1.5;color:#bbb;margin:0}</style>'
        + `<body><div class="box"><h1>${title}</h1><p>${bodyText}</p></div>`
        + (outcome.ok ? `<script nonce="${nonce}">setTimeout(() => window.close(), 1200)</script>` : '')
        + '</body></html>',
      )
    })

    const authorize = new URL('/oauth/authorize', this.origin)
    authorize.searchParams.set('client', 'kira-harness')
    authorize.searchParams.set('state', state)
    authorize.searchParams.set('redirect_uri', callbackUrl)
    return { authId, authorizeUrl: authorize.href, callbackUrl, expiresAt }
  }

  /**
   * Poll status of an active kiraai.vn browser auth session.
   * @param authId - Session id returned by {@link startKiraBrowserAuth}.
   * @returns current status and linked account profile when completed.
   */
  @Remote
  pollKiraBrowserAuth(authId: string): KiraBrowserAuthStatus {
    const session = this.kiraBrowserAuth
    if (session === undefined || session.id !== authId) return { status: 'expired' }
    if (session.status === 'pending' && Date.now() >= session.expiresAt) {
      session.status = 'expired'
      this.disposeKiraBrowserAuth()
    }
    return {
      status: session.status,
      ...session.error === undefined ? {} : { error: session.error },
      ...session.profile === undefined ? {} : { profile: session.profile },
      ...session.apiKeyConfigured === undefined ? {} : { apiKeyConfigured: session.apiKeyConfigured },
    }
  }

  /** Resolve the active bearer token for kiraai.vn key management (JWT grant preferred). */
  private async resolveKiraManagementToken(): Promise<string | null> {
    if (this.kiraBrowserAuth?.status === 'linked' && this.kiraBrowserAuth.token !== undefined) {
      return this.kiraBrowserAuth.token
    }
    const record = await this.ctx.credentials.readRecord(KEY)
    if (record?.kind === 'grant') {
      const parsed = grant.safeParse(record.payload)
      if (parsed.success && parsed.data.issuer === this.origin) return parsed.data.token
    }
    return this.resolveKiraApiKeyToken()
  }

  /**
   * List API keys belonging to the currently linked kiraai.vn account.
   * @returns normalized key items and whether `KIRA_API_KEY` is currently configured.
   */
  @Remote
  async listKiraApiKeys(): Promise<KiraApiKeyListResult> {
    const token = await this.resolveKiraManagementToken()
    const existing = await this.ctx.credentials.resolve(credentialRef('KIRA_API_KEY')).catch(() => undefined)
    const currentConfigured = existing !== undefined && existing.value.trim() !== ''
    if (token === null) return { ok: false, keys: [], currentConfigured, error: 'Chưa đăng nhập tài khoản Kira AI.' }
    const headers = { Accept: 'application/json', Authorization: `Bearer ${token}` }
    for (const path of ['/api/user/keys', '/api/v1/user/keys']) {
      try {
        const resp = await fetch(new URL(path, this.origin).href, { headers, signal: AbortSignal.timeout(this.requestTimeout) })
        if (resp.status === 404) continue
        if (!resp.ok) return { ok: false, keys: [], currentConfigured, error: `Không thể tải danh sách API Key (HTTP ${resp.status}).` }
        const payload = await resp.json().catch(() => null) as Record<string, unknown> | unknown[] | null
        const rawList = Array.isArray(payload) ? payload
          : Array.isArray(payload?.keys) ? payload.keys
            : Array.isArray((payload?.data as Record<string, unknown> | undefined)?.keys) ? (payload!.data as Record<string, unknown>).keys as unknown[]
              : Array.isArray(payload?.data) ? payload.data
                : []
        const keys: KiraApiKeyItem[] = []
        for (const item of rawList) {
          if (item === null || typeof item !== 'object') continue
          const rec = item as Record<string, unknown>
          const id = String(rec.id ?? rec._id ?? rec.key_id ?? keys.length)
          const name = typeof rec.name === 'string' && rec.name.trim() !== '' ? rec.name.trim() : `API Key #${id}`
          const rawFull = typeof rec.key_value === 'string' ? rec.key_value
            : typeof rec.api_key === 'string' ? rec.api_key
              : typeof rec.key === 'string' && !rec.key.includes('*') && !rec.key.includes('...') ? rec.key
                : undefined
          const rawMask = typeof rec.key_prefix === 'string' ? `${rec.key_prefix}•••`
            : typeof rec.prefix === 'string' ? `${rec.prefix}•••`
              : typeof rec.masked_key === 'string' ? rec.masked_key
                : typeof rec.key === 'string' ? rec.key
                  : rawFull !== undefined ? `${rawFull.slice(0, 10)}•••${rawFull.slice(-4)}` : 'kira_•••'
          const status = typeof rec.status === 'string' ? rec.status : undefined
          const createdAt = typeof rec.created_at === 'string' ? rec.created_at
            : typeof rec.createdAt === 'string' ? rec.createdAt : undefined
          keys.push({
            id,
            name,
            maskedKey: rawMask,
            ...rawFull === undefined ? {} : { fullKey: rawFull },
            ...status === undefined ? {} : { status },
            ...createdAt === undefined ? {} : { createdAt },
          })
        }
        return { ok: true, keys, currentConfigured }
      } catch (error) {
        return { ok: false, keys: [], currentConfigured, error: error instanceof Error ? error.message : 'Lỗi kết nối đến kiraai.vn.' }
      }
    }
    return { ok: true, keys: [], currentConfigured }
  }

  /**
   * Create a new API key on kiraai.vn and save it directly as `KIRA_API_KEY`.
   * @param name - Display name for the new key (defaults to `Kira Harness`).
   * @returns created key metadata on success.
   */
  @Remote
  async createKiraApiKey(name: string): Promise<KiraApiKeyCreateResult> {
    const token = await this.resolveKiraManagementToken()
    if (token === null) return { ok: false, error: 'Chưa đăng nhập tài khoản Kira AI.' }
    const keyName = name.trim() || 'Kira Harness'
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Bearer ${token}` }
    const body = JSON.stringify({ name: keyName, model_access_type: 'all', allowed_models: [], expires_at: null })
    for (const path of ['/api/user/keys', '/api/v1/user/keys']) {
      try {
        const resp = await fetch(new URL(path, this.origin).href, {
          method: 'POST', headers, body, signal: AbortSignal.timeout(this.requestTimeout),
        })
        if (resp.status === 404) continue
        const payload = await resp.json().catch(() => null) as Record<string, unknown> | null
        if (!resp.ok) {
          const msg = typeof payload?.error === 'string' ? payload.error
            : typeof payload?.message === 'string' ? payload.message
              : `Không thể tạo API Key (HTTP ${resp.status}).`
          return { ok: false, error: msg }
        }
        const nestedKey = (payload?.key ?? payload?.data) as Record<string, unknown> | undefined
        const rawValue = typeof nestedKey?.key_value === 'string' ? nestedKey.key_value
          : typeof nestedKey?.api_key === 'string' ? nestedKey.api_key
            : typeof nestedKey?.key === 'string' ? nestedKey.key
              : typeof payload?.key_value === 'string' ? payload.key_value
                : typeof payload?.api_key === 'string' ? payload.api_key
                  : typeof payload?.key === 'string' ? payload.key
                    : undefined
        if (rawValue === undefined || rawValue.trim() === '') {
          return { ok: false, error: 'Backend không trả về giá trị API Key mới.' }
        }
        const trimmed = rawValue.trim()
        this.signedOutLocally = false
        await this.ctx.credentials.set(credentialRef('KIRA_API_KEY'), trimmed)
        this.invalidateDetails()
        this.changed('credentials-changed')
        this.changed('snapshot')
        return {
          ok: true,
          key: {
            id: String(nestedKey?.id ?? payload?.id ?? randomUUID()),
            name: keyName,
            maskedKey: `${trimmed.slice(0, 10)}•••${trimmed.slice(-4)}`,
          },
        }
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : 'Lỗi kết nối đến kiraai.vn.' }
      }
    }
    return { ok: false, error: 'Không tìm thấy API tạo key trên kiraai.vn.' }
  }

  /**
   * Save a user-selected API key as `KIRA_API_KEY`.
   * @param apiKey - Full `kira_...` API key value.
   * @returns outcome of saving the key.
   */
  @Remote
  async selectKiraApiKey(apiKey: string): Promise<{ readonly ok: boolean; readonly error?: string }> {
    const trimmed = apiKey.trim()
    if (trimmed === '') return { ok: false, error: 'API Key không hợp lệ.' }
    try {
      this.signedOutLocally = false
      await this.ctx.credentials.set(credentialRef('KIRA_API_KEY'), trimmed)
      this.invalidateDetails()
      this.changed('credentials-changed')
      this.changed('snapshot')
      return { ok: true }
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Không thể lưu API Key.' }
    }
  }

  /**
   * Fetch purchased token/request packages and wallet-lock mode from kiraai.vn `/api/user/my-packages`.
   * @returns package list, wallet lock mode, or a sign-in hint when no JWT session is present.
   */
  @Remote
  async getKiraPackages(): Promise<KiraPackagesResult> {
    const token = await this.resolveKiraManagementToken()
    if (token === null || token.startsWith('kira_')) {
      return {
        ok: false,
        packages: [],
        onlyUseTokenPackages: false,
        requiresAccountLogin: true,
        error: 'Hãy đăng nhập tài khoản kiraai.vn để xem danh sách gói tokens đã mua.',
      }
    }
    try {
      const resp = await fetch(new URL('/api/user/my-packages', this.origin).href, {
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(this.requestTimeout),
      })
      if (resp.status === 401 || resp.status === 403) {
        return {
          ok: false,
          packages: [],
          onlyUseTokenPackages: false,
          requiresAccountLogin: true,
          error: 'Phiên đăng nhập kiraai.vn đã hết hạn. Vui lòng đăng nhập lại.',
        }
      }
      const payload = await resp.json().catch(() => null) as Record<string, unknown> | null
      if (!resp.ok || payload === null) {
        const msg = typeof payload?.error === 'string' ? payload.error : `Không thể tải danh sách gói tokens (HTTP ${resp.status}).`
        return { ok: false, packages: [], onlyUseTokenPackages: false, error: msg }
      }
      const rawPackages = Array.isArray(payload.packages) ? payload.packages : []
      const packages: KiraTokenPackageItem[] = []
      for (const item of rawPackages) {
        if (item === null || typeof item !== 'object') continue
        const rec = item as Record<string, unknown>
        const id = String(rec.id ?? rec._id ?? packages.length)
        const packageType = rec.package_type === 'requests' ? 'requests' : 'tokens'
        const rawStatus = rec.display_status
        const displayStatus: KiraTokenPackageItem['displayStatus'] =
          rawStatus === 'expired' || rawStatus === 'exhausted' || rawStatus === 'cancelled' ? rawStatus : 'active'
        const models = Array.isArray(rec.models)
          ? rec.models.filter((m): m is string => typeof m === 'string' && m.trim() !== '')
          : []
        const nameEn = typeof rec.package_name_en === 'string' && rec.package_name_en.trim() !== ''
          ? rec.package_name_en.trim()
          : undefined
        packages.push({
          id,
          packageName: typeof rec.package_name === 'string' ? rec.package_name : `Gói #${id}`,
          ...nameEn === undefined ? {} : { packageNameEn: nameEn },
          packageType,
          models,
          totalTokens: Number(rec.total_tokens) || 0,
          tokensRemaining: Number(rec.tokens_remaining) || 0,
          tokensPercentRemaining: Number(rec.tokens_percent_remaining) || 0,
          totalRequests: Number(rec.total_requests) || 0,
          requestsRemaining: Number(rec.requests_remaining) || 0,
          requestsPercentRemaining: Number(rec.requests_percent_remaining) || 0,
          priceVnd: Number(rec.price_vnd) || 0,
          durationDays: Number(rec.duration_days) || 0,
          startAt: typeof rec.start_at === 'string' ? rec.start_at : '',
          expiresAt: typeof rec.expires_at === 'string' ? rec.expires_at : '',
          timeRemainingSeconds: Number(rec.time_remaining_seconds) || 0,
          timePercentRemaining: Number(rec.time_percent_remaining) || 0,
          displayStatus,
        })
      }
      const serverTime = typeof payload.server_time === 'string' ? payload.server_time : undefined
      return {
        ok: true,
        packages,
        onlyUseTokenPackages: Boolean(payload.only_use_token_packages),
        ...serverTime === undefined ? {} : { serverTime },
      }
    } catch (error) {
      return {
        ok: false,
        packages: [],
        onlyUseTokenPackages: false,
        error: error instanceof Error ? error.message : 'Lỗi kết nối đến kiraai.vn.',
      }
    }
  }

  /**
   * Toggle kiraai.vn wallet fallback vs package-only mode (`/api/user/toggle-only-use-packages`).
   * @param enabled - true to lock VND wallet (package-only), false for seamless VND fallback.
   * @returns updated mode state.
   */
  @Remote
  async toggleKiraOnlyUsePackages(enabled: boolean): Promise<KiraTogglePackagesModeResult> {
    const token = await this.resolveKiraManagementToken()
    if (token === null || token.startsWith('kira_')) {
      return { ok: false, error: 'Vui lòng đăng nhập tài khoản kiraai.vn để thay đổi chế độ ví.' }
    }
    try {
      const resp = await fetch(new URL('/api/user/toggle-only-use-packages', this.origin).href, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ enabled }),
        signal: AbortSignal.timeout(this.requestTimeout),
      })
      const payload = await resp.json().catch(() => null) as Record<string, unknown> | null
      if (!resp.ok || payload === null) {
        const msg = typeof payload?.error === 'string' ? payload.error : `Không thể cập nhật chế độ ví (HTTP ${resp.status}).`
        return { ok: false, error: msg }
      }
      const message = typeof payload.message === 'string' ? payload.message : undefined
      return {
        ok: true,
        onlyUseTokenPackages: Boolean(payload.only_use_token_packages),
        ...message === undefined ? {} : { message },
      }
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Lỗi kết nối đến kiraai.vn.' }
    }
  }

  /**
   * Soft-delete one purchased token package from the user's list on kiraai.vn.
   * @param packageId - Package ID to remove.
   * @returns deletion outcome.
   */
  @Remote
  async deleteKiraPackage(packageId: string): Promise<KiraDeletePackageResult> {
    const token = await this.resolveKiraManagementToken()
    if (token === null || token.startsWith('kira_')) {
      return { ok: false, error: 'Vui lòng đăng nhập tài khoản kiraai.vn để xóa gói.' }
    }
    const cleanId = packageId.trim()
    if (cleanId === '') return { ok: false, error: 'ID gói không hợp lệ.' }
    try {
      const resp = await fetch(new URL(`/api/user/my-packages/${encodeURIComponent(cleanId)}`, this.origin).href, {
        method: 'DELETE',
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(this.requestTimeout),
      })
      const payload = await resp.json().catch(() => null) as Record<string, unknown> | null
      if (!resp.ok) {
        const msg = typeof payload?.error === 'string' ? payload.error : `Không thể xóa gói (HTTP ${resp.status}).`
        return { ok: false, error: msg }
      }
      return { ok: true }
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Lỗi kết nối đến kiraai.vn.' }
    }
  }

  /**
   * Fetch claimable Kira Harness exclusive gift packages from kiraai.vn `/api/user/harness-gifts`.
   * @returns list of active gifts not yet claimed today by the signed-in user.
   */
  @Remote
  async getKiraHarnessGifts(): Promise<KiraHarnessGiftsResult> {
    const token = await this.resolveKiraManagementToken()
    if (token === null || token.startsWith('kira_')) {
      return { ok: true, gifts: [] }
    }
    try {
      const resp = await fetch(new URL('/api/user/harness-gifts', this.origin).href, {
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(this.requestTimeout),
      })
      if (!resp.ok) return { ok: false, gifts: [], error: `HTTP ${resp.status}` }
      const payload = await resp.json().catch(() => null) as Record<string, unknown> | null
      const rawGifts = Array.isArray(payload?.gifts) ? payload.gifts : []
      const gifts: KiraHarnessGiftItem[] = []
      for (const item of rawGifts) {
        if (item === null || typeof item !== 'object') continue
        const rec = item as Record<string, unknown>
        const id = String(rec.id ?? rec._id ?? '')
        if (id === '') continue
        const nameEn = typeof rec.name_en === 'string' && rec.name_en.trim() !== '' ? rec.name_en.trim() : undefined
        const badge = typeof rec.badge === 'string' && rec.badge.trim() !== '' ? rec.badge.trim() : undefined
        const badgeEn = typeof rec.badge_en === 'string' && rec.badge_en.trim() !== '' ? rec.badge_en.trim() : undefined
        const models = Array.isArray(rec.models)
          ? rec.models.filter((m): m is string => typeof m === 'string' && m.trim() !== '')
          : []
        gifts.push({
          id,
          name: typeof rec.name === 'string' ? rec.name : 'Kira Harness Gift',
          ...nameEn === undefined ? {} : { nameEn },
          ...badge === undefined ? {} : { badge },
          ...badgeEn === undefined ? {} : { badgeEn },
          packageType: rec.package_type === 'requests' ? 'requests' : 'tokens',
          tokenAmount: Number(rec.token_amount) || 0,
          requestAmount: Number(rec.request_amount) || 0,
          models,
          durationDays: Number(rec.duration_days) || 1,
        })
      }
      const nextResetAt = typeof payload?.next_reset_at === 'string' ? payload.next_reset_at : undefined
      return { ok: true, gifts, ...nextResetAt === undefined ? {} : { nextResetAt } }
    } catch (error) {
      return { ok: false, gifts: [], error: error instanceof Error ? error.message : 'Lỗi kết nối.' }
    }
  }

  /**
   * Claim one Kira Harness exclusive gift package on kiraai.vn (`/api/user/harness-gifts/:id/claim`).
   * @param packageId - Gift package ID to claim.
   * @returns claim outcome.
   */
  @Remote
  async claimKiraHarnessGift(packageId: string): Promise<KiraClaimGiftResult> {
    const token = await this.resolveKiraManagementToken()
    if (token === null || token.startsWith('kira_')) {
      return { ok: false, error: 'Vui lòng đăng nhập tài khoản kiraai.vn để nhận quà.' }
    }
    const cleanId = packageId.trim()
    if (cleanId === '') return { ok: false, error: 'Gói quà không hợp lệ.' }
    try {
      const resp = await fetch(new URL(`/api/user/harness-gifts/${encodeURIComponent(cleanId)}/claim`, this.origin).href, {
        method: 'POST',
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(this.requestTimeout),
      })
      const payload = await resp.json().catch(() => null) as Record<string, unknown> | null
      if (!resp.ok) {
        const msg = typeof payload?.error === 'string' ? payload.error : `Không thể nhận quà (HTTP ${resp.status}).`
        return { ok: false, error: msg }
      }
      const pkg = (payload?.package !== null && typeof payload?.package === 'object'
        ? payload.package
        : null) as Record<string, unknown> | null
      if (pkg !== null) {
        const models = Array.isArray(pkg.models)
          ? pkg.models.filter((m): m is string => typeof m === 'string' && m.trim() !== '')
          : []
        return {
          ok: true,
          claimedPackage: {
            packageName: typeof pkg.package_name === 'string' ? pkg.package_name : 'Gói quà Kira AI',
            packageType: pkg.package_type === 'requests' ? 'requests' : 'tokens',
            totalTokens: Number(pkg.total_tokens) || 0,
            totalRequests: Number(pkg.total_requests) || 0,
            models,
            durationDays: Number(pkg.duration_days) || 1,
            startAt: typeof pkg.start_at === 'string' ? pkg.start_at : new Date().toISOString(),
            expiresAt: typeof pkg.expires_at === 'string' ? pkg.expires_at : new Date().toISOString(),
          },
        }
      }
      return { ok: true }
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Lỗi kết nối đến kiraai.vn.' }
    }
  }

  private kiraFreeModelIdsCache: { fetchedAt: number; ids: ReadonlySet<string> } | undefined

  private async getKiraFreeModelIds(): Promise<ReadonlySet<string>> {
    const now = Date.now()
    if (this.kiraFreeModelIdsCache !== undefined && now - this.kiraFreeModelIdsCache.fetchedAt < 5 * 60_000) {
      return this.kiraFreeModelIdsCache.ids
    }
    try {
      const resp = await fetch(`${this.origin}/api/v1/models`, {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(8_000),
      })
      if (!resp.ok) return this.kiraFreeModelIdsCache?.ids ?? new Set()
      const payload = await resp.json().catch(() => null) as { data?: unknown } | null
      const list = Array.isArray(payload?.data) ? payload.data : []
      const ids = new Set<string>()
      for (const item of list) {
        if (item !== null && typeof item === 'object') {
          const rec = item as Record<string, unknown>
          if (rec.is_free === true && typeof rec.id === 'string' && rec.id.trim() !== '') {
            ids.add(rec.id.trim().toLowerCase())
          }
        }
      }
      this.kiraFreeModelIdsCache = { fetchedAt: now, ids }
      return ids
    } catch (_err) {
      return this.kiraFreeModelIdsCache?.ids ?? new Set()
    }
  }

  private kiraBillingCache: {
    fetchedAt: number
    packages: readonly KiraTokenPackageItem[]
    onlyUseTokenPackages: boolean
    freeTokensRemaining: number
    freeTokensLimit: number
    kiraTokensRemaining: number
    kiraTokensLimit: number
    kiraModels: readonly string[]
    vndBalance: number
  } | undefined

  /**
   * Resolve the live billing source badge for a given model ID on kiraai.vn.
   * Checks active Token Packages first, then Free quota, Kira Tokens pool, and VND wallet.
   * @param modelId - active session model ID (may include provider prefix).
   * @param isFreeHint - optional hint from the client model catalog indicating `(Free)` model.
   * @param forceRefresh - bypass the 15s in-memory cache (e.g. after a turn finishes).
   * @returns compact badge data for the chat composer.
   */
  @Remote
  async getActiveModelBillingBadge(
    modelId: string,
    isFreeHint?: boolean,
    forceRefresh?: boolean,
  ): Promise<KiraModelBillingBadge> {
    if (!isKiraOrigin(this.origin)) {
      return { ok: false, source: 'unknown', label: '', targetSection: 'account' }
    }
    const rawId = modelId.trim()
    if (rawId === '') {
      return { ok: false, source: 'unknown', label: '', targetSection: 'account' }
    }
    const normalizedModel = rawId.includes('/') ? rawId.slice(rawId.indexOf('/') + 1).toLowerCase() : rawId.toLowerCase()
    const now = Date.now()
    const freeModelIds = await this.getKiraFreeModelIds()
    if (forceRefresh === true || this.kiraBillingCache === undefined || now - this.kiraBillingCache.fetchedAt > 15_000) {
      const [pkgRes, balanceRes] = await Promise.all([
        this.getKiraPackages().catch(() => ({ ok: false, packages: [] as readonly KiraTokenPackageItem[], onlyUseTokenPackages: false })),
        this.getBalance({ version: '1.0.0', locale: 'vi', timezoneOffsetSeconds: 25200 }).catch(() => null),
      ])
      if (balanceRes === null && !pkgRes.ok) {
        return { ok: false, source: 'unknown', label: '', targetSection: 'account' }
      }
      const pools = balanceRes?.status === 'ready' ? balanceRes.kiraTokenPools : undefined
      const vndWallet = balanceRes?.status === 'ready'
        ? balanceRes.value.find(w => w.currency === 'VND') ?? balanceRes.value[0]
        : undefined
      const freeRem = pools?.free?.remaining
      const kiraRem = pools?.kira.remaining
      this.kiraBillingCache = {
        fetchedAt: now,
        packages: pkgRes.ok ? pkgRes.packages : [],
        onlyUseTokenPackages: pkgRes.ok ? pkgRes.onlyUseTokenPackages : false,
        freeTokensRemaining: typeof freeRem === 'number' ? freeRem : 0,
        freeTokensLimit: pools?.free?.limit ?? 0,
        kiraTokensRemaining: typeof kiraRem === 'number' ? kiraRem : (kiraRem === 'unlimited' ? Number.MAX_SAFE_INTEGER : 0),
        kiraTokensLimit: pools?.kira.limit ?? 0,
        kiraModels: pools?.kira.models.map(m => m.id) ?? [],
        vndBalance: vndWallet !== undefined ? Number(vndWallet.balance) || 0 : 0,
      }
    }
    const cache = this.kiraBillingCache
    const formatCompact = (n: number): string => {
      if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`
      if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
      if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`
      return String(Math.max(0, Math.round(n)))
    }
    // 1. Active Token Package covering this model
    const activePkg = cache.packages.find((pkg) => {
      if (pkg.displayStatus !== 'active') return false
      return pkg.models.some(m => m.trim().toLowerCase() === normalizedModel)
    })
    if (activePkg !== undefined) {
      const shortName = activePkg.packageName.length > 22
        ? `${activePkg.packageName.slice(0, 21)}…`
        : activePkg.packageName
      const rem = activePkg.packageType === 'requests'
        ? `${activePkg.requestsRemaining.toLocaleString('vi-VN')} req`
        : `${formatCompact(activePkg.tokensRemaining)} tok`
      return {
        ok: true,
        source: 'package',
        label: `Gói: ${shortName} (còn ${rem})`,
        detail: `${activePkg.packageName} · Còn ${rem}`,
        targetSection: 'packages',
        packageName: activePkg.packageName,
        onlyUseTokenPackages: cache.onlyUseTokenPackages,
      }
    }
    // 2. Free model
    if (isFreeHint === true || freeModelIds.has(normalizedModel) || normalizedModel.endsWith(':free') || normalizedModel.includes('-free')) {
      const pct = cache.freeTokensLimit > 0
        ? Math.max(0, Math.min(100, Math.round((cache.freeTokensRemaining / cache.freeTokensLimit) * 100)))
        : null
      return {
        ok: true,
        source: 'free',
        label: pct !== null ? `Miễn phí (còn ${pct}%)` : 'Miễn phí',
        detail: pct !== null
          ? `Hạn mức miễn phí: còn ${formatCompact(cache.freeTokensRemaining)} / ${formatCompact(cache.freeTokensLimit)} tokens (${pct}%)`
          : 'Model miễn phí trên Kira AI',
        targetSection: 'account',
      }
    }
    // 3. Kira Tokens pool
    const inKiraPool = cache.kiraModels.some(m => m.trim().toLowerCase() === normalizedModel)
    if (inKiraPool && cache.kiraTokensRemaining > 0) {
      const pct = cache.kiraTokensLimit > 0
        ? Math.max(0, Math.min(100, Math.round((cache.kiraTokensRemaining / cache.kiraTokensLimit) * 100)))
        : null
      return {
        ok: true,
        source: 'kira_tokens',
        label: pct !== null ? `Tokens Kira (còn ${pct}%)` : `Tokens Kira (${formatCompact(cache.kiraTokensRemaining)})`,
        detail: `Tokens Kira còn ${formatCompact(cache.kiraTokensRemaining)}`,
        targetSection: 'account',
      }
    }
    // 4. VND Wallet (or Wallet Lock)
    if (cache.onlyUseTokenPackages) {
      return {
        ok: true,
        source: 'wallet',
        label: 'Khóa ví (Chỉ dùng gói)',
        detail: 'Model này chưa có trong gói đang hoạt động và chế độ khóa ví đang bật.',
        targetSection: 'packages',
        onlyUseTokenPackages: true,
      }
    }
    const vndFormatted = Math.round(cache.vndBalance).toLocaleString('vi-VN')
    return {
      ok: true,
      source: 'wallet',
      label: `Ví VNĐ (${vndFormatted}đ)`,
      detail: `Trừ trực tiếp số dư ví VNĐ: ${vndFormatted}đ`,
      targetSection: 'account',
      onlyUseTokenPackages: false,
    }
  }

  /**
   * Fetch all public purchasable token packages from kiraai.vn `/api/user/token-packages`.
   * @returns list of active store packages for display in Settings → Mua gói tokens.
   */
  @Remote
  async getKiraStorePackages(): Promise<KiraStorePackagesResult> {
    if (!isKiraOrigin(this.origin)) {
      return { ok: false, packages: [], error: 'Không phải máy chủ kiraai.vn.' }
    }
    try {
      const resp = await fetch(`${this.origin}/api/user/token-packages`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10_000),
      })
      const payload = await resp.json().catch(() => null) as { packages?: unknown; error?: unknown } | null
      if (!resp.ok) {
        const msg = typeof payload?.error === 'string' ? payload.error : `Không thể tải danh sách gói (HTTP ${resp.status}).`
        return { ok: false, packages: [], error: msg }
      }
      const rawList = Array.isArray(payload?.packages) ? payload.packages : []
      const packages: KiraStorePackageItem[] = []
      for (const item of rawList) {
        if (item === null || typeof item !== 'object') continue
        const rec = item as Record<string, unknown>
        const id = typeof rec._id === 'string' ? rec._id : typeof rec.id === 'string' ? rec.id : ''
        const name = typeof rec.name === 'string' ? rec.name : ''
        if (id === '' || name === '') continue
        const models = Array.isArray(rec.models)
          ? rec.models.filter((m): m is string => typeof m === 'string' && m.trim() !== '')
          : []
        packages.push({
          id,
          name,
          ...(typeof rec.name_en === 'string' && rec.name_en.trim() !== '' ? { nameEn: rec.name_en } : {}),
          ...(typeof rec.description === 'string' && rec.description.trim() !== '' ? { description: rec.description } : {}),
          ...(typeof rec.description_en === 'string' && rec.description_en.trim() !== '' ? { descriptionEn: rec.description_en } : {}),
          ...(typeof rec.badge === 'string' && rec.badge.trim() !== '' ? { badge: rec.badge } : {}),
          ...(typeof rec.badge_en === 'string' && rec.badge_en.trim() !== '' ? { badgeEn: rec.badge_en } : {}),
          models,
          packageType: rec.package_type === 'requests' ? 'requests' : 'tokens',
          tokenAmount: Number(rec.token_amount) || 0,
          requestAmount: Number(rec.request_amount) || 0,
          priceVnd: Number(rec.price_vnd) || 0,
          durationDays: Number(rec.duration_days) || 1,
          isFeatured: rec.is_featured === true,
          isUnlimited: rec.is_unlimited !== false,
          totalQuantity: Number(rec.total_quantity) || 0,
          purchasedCount: Number(rec.purchased_count ?? rec.buyers) || 0,
          remainingQuantity: typeof rec.remaining_quantity === 'number' ? rec.remaining_quantity : null,
          isSoldOut: rec.is_sold_out === true,
        })
      }
      return { ok: true, packages }
    } catch (error) {
      return {
        ok: false,
        packages: [],
        error: error instanceof Error ? error.message : 'Lỗi kết nối đến kiraai.vn.',
      }
    }
  }

  /**
   * Join an active attempt or start browser authorization.
   * @param client - identity of the requesting UI; a new attempt captures it, and joining retains the original attempt's identity.
   * @param callbackOrigin - browser-accessible loopback HTTP origin, including any SSH local port.
   * @param loginSource - initiating UI, used to return from a failed exchange.
   * @returns the initial snapshot without waiting for browser approval.
   */
  @Remote
  async startSignIn(client: AccountClientMetadata, callbackOrigin: string, loginSource: 'web' | 'desktop'): Promise<AccountView> {
    if (this.removing !== undefined) await this.removing
    const origin = loginOrigin(callbackOrigin)
    if (this.closed) throw new PlatformAuthError('protocol')
    if (this.attempt !== undefined && ['initializing', 'waiting-browser', 'exchanging', 'committing'].includes(this.attempt.view.phase)) {
      return this.getState()
    }
    const previous = this.attempt
    if (previous !== undefined) {
      await previous.done
      // Disposal can close the provider while the previous attempt settles.
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (this.closed) throw new PlatformAuthError('protocol')
      if (this.attempt !== previous) return this.getState()
    }
    if (isKiraOrigin(this.origin)) {
      const started = await this.startKiraBrowserAuth(origin)
      const attempt: Attempt = {
        origin, loginSource,
        locale: platformWireLocale(client.locale),
        clientHeaders: platformClientHeaders(this.platform, client),
        view: {
          id: started.authId as SignInAttemptId,
          phase: 'waiting-browser',
          authorizeUrl: started.authorizeUrl,
          expiresAt: started.expiresAt,
        },
        controller: new AbortController(), done: Promise.resolve(), running: Promise.resolve(),
      }
      this.attempt = attempt
      this.changed('snapshot')
      return this.getState()
    }
    const attempt: Attempt = {
      origin, loginSource,
      locale: platformWireLocale(client.locale),
      clientHeaders: platformClientHeaders(this.platform, client),
      view: { id: randomUUID() as SignInAttemptId, phase: 'initializing' },
      controller: new AbortController(), done: Promise.resolve(), running: Promise.resolve(),
    }
    this.attempt = attempt
    attempt.done = this.ctx.authorization.begin({
      key: KEY, signal: attempt.controller.signal,
      interaction: { notify: () => undefined, prompt: () => Promise.reject(new PlatformAuthError('protocol')) },
    }).then((outcome) => {
      this.update(attempt, { phase: outcome.status === 'authorized' ? 'succeeded' : 'cancelled' })
      if (outcome.status === 'authorized' && attempt.completionUrl !== undefined) {
        attempt.callback?.writeHead(302, { location: attempt.completionUrl, 'cache-control': 'no-store' }).end()
      } else attempt.callback?.writeHead(204, { 'cache-control': 'no-store' }).end()
    }).catch((error: unknown) => {
      const code = error instanceof PlatformAuthError ? error.code : 'protocol'
      console.error('[deepseek-account] sign-in failed', { errorCode: code })
      this.update(attempt, { phase: code === 'expired' ? 'expired' : 'failed', errorCode: code })
      this.finishFailedCallback(attempt)
    }).then(async () => {
      // begin() may report cancellation before the HTTP work observes its signal.
      await attempt.running.catch(() => undefined)
      if (attempt.callback !== undefined) {
        await streamPromises.finished(attempt.callback, { cleanup: true }).catch(() => undefined)
      }
      attempt.disposeCallback?.()
    })
    this.changed('snapshot')
    return this.getState()
  }

  /**
   * Cancel only the named attempt; committing attempts settle before returning.
   * @param attemptId - attempt identity from this Host.
   * @returns state after cancellation or an already-started commit.
   */
  @Remote
  async cancelSignIn(attemptId: SignInAttemptId): Promise<AccountView> {
    const attempt = this.attempt
    if (attempt?.view.id === attemptId) {
      if (isKiraOrigin(this.origin)) {
        this.disposeKiraBrowserAuth()
        this.kiraBrowserAuth = undefined
        this.update(attempt, { phase: 'cancelled' })
        return this.getState()
      }
      if (attempt.view.phase !== 'committing') {
        attempt.controller.abort()
        this.ctx.authorization.cancel(KEY)
      }
      await attempt.done
    }
    return this.getState()
  }

  /**
   * Remove the local grant while retaining API keys; the provider revokes it in the background.
   * @param client - identity of the requesting UI, captured for the background revocation retries.
   * @returns the signed-out state after local removal; remote failures never restore the grant.
   */
  @Remote
  signOut(client: AccountClientMetadata): Promise<AccountView> {
    this.removing ??= (async () => {
      if (this.closed) throw new PlatformAuthError('protocol')
      if (this.attempt !== undefined) await this.cancelSignIn(this.attempt.view.id)
      const record = await this.ctx.credentials.readRecord(KEY)
      if (record !== undefined) {
        if (record.kind !== 'grant') throw new PlatformAuthError('storage')
        const parsed = grant.safeParse(record.payload)
        if (!parsed.success) throw new PlatformAuthError('storage')
        if (parsed.data.issuer !== this.origin) throw new PlatformAuthError('protocol')
        await this.ctx.credentials.deleteRecord(KEY)
        if (!isKiraOrigin(this.origin)) {
          this.revoke(parsed.data.token, platformClientHeaders(this.platform, client))
        }
      }
      if (isKiraOrigin(this.origin)) {
        this.signedOutLocally = true
        this.disposeKiraBrowserAuth()
        this.kiraBrowserAuth = undefined
        for (const name of ['KIRA_API_KEY', 'KIRAAI_API_KEY'] as const) {
          try { await this.ctx.credentials.unset(credentialRef(name)) }
          catch (_unsetError) {
            // Best-effort cleanup; environment-provided keys stay managed by the launching shell.
          }
        }
      }
      this.attempt = undefined
      this.publishSignedOut()
      this.changed('snapshot')
      return this.getState()
    })().finally(() => { this.removing = undefined })
    return this.removing
  }

  /**
   * Register a report of running work that signing out would interrupt. The
   * plugin billing the account to a model route registers one from within
   * `ctx.effect()`; without any report nothing is known to be running.
   * @param report - answers whether such work is running now.
   * @returns the disposer removing the report.
   */
  registerRunningTaskReport(report: () => boolean): () => void {
    this.runningTaskReports.add(report)
    return () => { this.runningTaskReports.delete(report) }
  }

  /**
   * Inspect running work before sign-out.
   * @returns whether a registered report says a running task uses the account; false without reports.
   */
  @Remote
  hasRunningAccountTasks(): boolean {
    for (const report of this.runningTaskReports) if (report()) return true
    return false
  }

  /**
   * Subscribe to live credential expiry without replay.
   * @param signal - subscription lifetime; provider disposal also ends it.
   * @returns expiry notifications emitted during the subscription.
   */
  @Remote({ mode: 'stream' })
  async *watchExpiry(signal: AbortSignal): AsyncIterable<'session-expired'> {
    const lifetime = AbortSignal.any([signal, this.logoutLifetime.signal])
    let pending = 0
    let wake: (() => void) | undefined
    const stop = this.ctx.on('deepseek-account/session-expired', () => { pending++; wake?.() })
    const abort = (): void => { wake?.() }
    lifetime.addEventListener('abort', abort, { once: true })
    try {
      while (!lifetime.aborted) {
        if (pending > 0) { pending--; yield 'session-expired'; continue }
        await new Promise<void>((resolve) => { wake = resolve })
      }
    } finally {
      stop()
      lifetime.removeEventListener('abort', abort)
    }
  }

  /**
   * Subscribe to ordered updates including a complete initial snapshot.
   * @param signal - subscription lifetime; ending it never cancels login.
   * @param includeIdentityChanges - also notify when cached Platform identity changes; defaults to false.
   * @returns complete state with snapshot or credentials-changed event type; credential changes take priority when updates coalesce.
   */
  watch(signal: AbortSignal, includeIdentityChanges: boolean = false): AsyncIterable<AccountUpdate> {
    return this.observeUpdates(signal, includeIdentityChanges)
  }

  /**
   * Stream account state without the Host-only identity subscription option.
   * @param signal - subscription lifetime.
   * @returns initial state, login progress, and credential-change updates.
   */
  @Remote({ name: 'watch', mode: 'stream' })
  watchState(signal: AbortSignal): AsyncIterable<AccountUpdate> {
    return this.observeUpdates(signal, false)
  }

  private async *observeUpdates(signal: AbortSignal, includeIdentityChanges: boolean): AsyncIterable<AccountUpdate> {
    let pending: AccountUpdate['type'] | undefined = 'snapshot'
    let wake: (() => void) | undefined
    const changed = (kind: 'snapshot' | 'credentials-changed' | 'identity'): void => {
      if (kind === 'identity' && !includeIdentityChanges) return
      if (kind === 'credentials-changed' || pending === undefined) {
        pending = kind === 'credentials-changed' ? kind : 'snapshot'
      }
      wake?.()
    }
    const abort = (): void => { wake?.() }
    this.listeners.add(changed)
    signal.addEventListener('abort', abort, { once: true })
    try {
      while (!this.closed && !signal.aborted) {
        if (pending !== undefined) {
          const type = pending
          pending = undefined
          const lifetime = this.detailsLifetime
          const state = await this.getState()
          // A credential write during the read owns the next event and its replacement state.
          // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- Abort or disposal can occur during the state read.
          if (lifetime !== this.detailsLifetime || signal.aborted || this.closed) continue
          yield { type, state }
          continue
        }
        await new Promise<void>((resolve) => { wake = resolve })
      }
    } finally {
      this.listeners.delete(changed)
      signal.removeEventListener('abort', abort)
    }
  }

  private revoke(token: string, headers: Record<string, string>): void {
    if (this.closed) return
    const revocation = revokeAccount(this.origin, token, this.logoutPolicy,
      this.logoutLifetime.signal, { ...this.requestHeaders, ...headers }).finally(() => { this.revocations.delete(revocation) })
    this.revocations.add(revocation)
  }

  /**
   * Announce a completed sign-out. Listeners run first, so a turn they cancel records that cause before the requests
   * still carrying the signed-out token end. A listener that throws does not keep those requests open.
   */
  private publishSignedOut(): void {
    const signedOut = this.signedOut
    this.signedOut = new AbortController()
    try { this.ctx.emit('deepseek-account/signed-out') }
    finally { signedOut.abort() }
  }

  private invalidateDetails(): void {
    this.lastProfile = undefined
    this.kiraBillingCache = undefined
    this.detailsLifetime.abort()
    this.detailsLifetime = new AbortController()
  }

  private changed(kind: 'snapshot' | 'credentials-changed' | 'identity'): void {
    for (const listener of this.listeners) listener(kind)
  }

  private update(attempt: Attempt, value: Partial<SignInAttemptView>): void {
    const { authorizeUrl: _url, ...rest } = attempt.view
    attempt.view = { ...rest, ...value }
    this.changed('snapshot')
  }

  private async run(session: AuthorizationSession, attempt: Attempt): Promise<void> {
    const webServer = this.ctx.get('webServer')
    if (webServer === undefined) throw new PlatformAuthError('protocol')
    const callbackOrigin = new URL(attempt.origin)
    const verifier = randomBytes(32).toString('base64url')
    const state = randomBytes(32).toString('base64url')
    const challenge = createHash('sha256').update(verifier).digest('base64url')
    let authorizeId: string | undefined
    const code = Promise.withResolvers<string>()
    // Callback requests may precede initialization settlement; the rejection is observed immediately.
    void code.promise.catch(() => undefined)
    const deadline = new AbortController()
    let expiresAt = Date.now() + this.attemptTimeout
    const signal = AbortSignal.any([session.signal, deadline.signal])
    let timer = setTimeout(() =>{  deadline.abort() }, this.attemptTimeout)
    const abort = (): void => { code.reject(new PlatformAuthError('expired')) }
    signal.addEventListener('abort', abort, { once: true })
    try {
      attempt.disposeCallback = this.ctx.on('webserver/request', async (req, res, next) => {
        let receivedOrigin: URL
        try { receivedOrigin = new URL(`http://${req.headers.host ?? ''}`) }
        catch { await next(); return }
        if (receivedOrigin.href !== callbackOrigin.href) { await next(); return }
        let url: URL
        try { url = new URL(req.url ?? '/', callbackOrigin) }
        catch { res.writeHead(400, { 'cache-control': 'no-store' }).end(); return }
        if (url.origin !== callbackOrigin.origin || url.pathname !== '/oauth/callback') { await next(); return }
        const receivedCode = url.searchParams.get('code')
        const receivedState = url.searchParams.get('state') ?? ''
        const validState = Buffer.byteLength(receivedState) === Buffer.byteLength(state)
          && timingSafeEqual(Buffer.from(receivedState), Buffer.from(state))
        if (req.method !== 'GET' || !validState || !receivedCode
          || url.searchParams.getAll('state').length !== 1 || url.searchParams.getAll('code').length !== 1) {
          res.writeHead(400, { 'cache-control': 'no-store' }).end(); return
        }
        if (signal.aborted || attempt.callback !== undefined || attempt.view.phase !== 'waiting-browser') {
          res.writeHead(410, { 'cache-control': 'no-store' }).end(); return
        }
        attempt.callback = res
        code.resolve(receivedCode)
      })
      signal.throwIfAborted()
      const redirectUri = `${attempt.origin}/oauth/callback`
      const init = initialization.safeParse(await this.request('auth_init', {
        code_challenge: challenge, code_challenge_method: 'S256', state, redirect_uri: redirectUri, locale: attempt.locale,
        login_source: attempt.loginSource,
      }, signal, attempt.clientHeaders), { reportInput: true })
      if (!init.success) this.rejectPayload('auth_init', init.error)
      const authorizeUrl = browserUrl(init.data.authorize_url, this.origin, '/dsh/authorize', this.rewriteBrowserOrigin)
      authorizeId = init.data.authorize_id
      signal.throwIfAborted()
      const now = Date.now()
      expiresAt = Math.min(expiresAt, now + init.data.expires_in * 1000)
      const remaining = expiresAt - now
      if (remaining <= 0) { deadline.abort(); signal.throwIfAborted() }
      clearTimeout(timer)
      timer = setTimeout(() =>{  deadline.abort() }, remaining)
      this.update(attempt, { phase: 'waiting-browser', authorizeUrl, expiresAt })
      const receivedCode = await code.promise
      signal.throwIfAborted()
      this.update(attempt, { phase: 'exchanging' })
      const deviceRecord = await this.ctx.credentials.modifyRecord(DEVICE, current => Promise.resolve(current === undefined
        ? { kind: 'grant', payload: { id: randomUUID() } } : undefined))
      if (deviceRecord?.kind !== 'grant') throw new PlatformAuthError('storage')
      const identity = device.parse(deviceRecord.payload)
      const result = exchange.safeParse(await this.request('auth_exchange', {
        code: receivedCode, code_verifier: verifier, redirect_uri: redirectUri,
        device_id: identity.id, device_model: `${platform()}-${arch()}`, os_version: deviceOsVersion(),
      }, signal, attempt.clientHeaders), { reportInput: true })
      if (!result.success) this.rejectPayload('auth_exchange', result.error)
      const completionUrl = new URL(browserUrl(result.data.authorized_url, this.origin, '/dsh/authorized', this.rewriteBrowserOrigin))
      completionUrl.searchParams.set('login_source', attempt.loginSource)
      attempt.completionUrl = completionUrl.href
      if (Date.now() >= expiresAt) deadline.abort()
      signal.throwIfAborted()
      if (result.data.user != null) {
        try { attempt.initialProfile = { token: result.data.token, value: { status: 'ready', value: profile(result.data.user) } } }
        catch (_invalidUser) {
          // Invalid optional user data falls back to current without discarding a valid authorization.
        }
      }
      this.update(attempt, { phase: 'committing' })
      clearTimeout(timer)
      try { await session.commit({ kind: 'grant', payload: { version: 1, token: result.data.token, issuer: this.origin } }) }
      catch { throw new PlatformAuthError('storage') }
    } catch (error) {
      if (deadline.signal.aborted) throw new PlatformAuthError('expired')
      throw error
    } finally {
      if (signal.aborted && authorizeId !== undefined) this.cancelRequest(authorizeId, verifier, attempt.clientHeaders)
      clearTimeout(timer)
      signal.removeEventListener('abort', abort)
      // begin() settles the browser response and removes only this attempt's callback listener.
    }
  }

  private rejectPayload(stage: string, error: z.ZodError): never {
    console.error('[deepseek-account] payload rejected', {
      stage, issues: error.issues.map(issue => ({
        path: issue.path, code: issue.code,
        receivedType: issue.input === null ? 'null' : Array.isArray(issue.input) ? 'array' : typeof issue.input,
      })),
    })
    throw new PlatformAuthError('protocol')
  }

  private cancelRequest(authorizeId: string, verifier: string, headers: Record<string, string>): void {
    if (this.closed) return
    const cancellation = this.request('auth_cancel', { authorize_id: authorizeId, code_verifier: verifier },
      this.logoutLifetime.signal, headers).then(() => undefined, () => {
      // Remote cancellation failures never reverse local cancellation or expose verifier diagnostics.
    }).finally(() => { this.revocations.delete(cancellation) })
    this.revocations.add(cancellation)
  }

  private request(method: string, body: unknown, signal: AbortSignal, headers: Record<string, string>): Promise<unknown> {
    return requestPlatform(this.origin, method, body,
      AbortSignal.any([signal, AbortSignal.timeout(this.requestTimeout)]), { ...this.requestHeaders, ...headers })
  }

  private finishFailedCallback(attempt: Attempt): void {
    if (attempt.loginSource === 'web') {
      const nonce = randomBytes(16).toString('base64url')
      const message = attempt.locale === 'zh_CN' ? '登录失败，请关闭此标签页并在原页面重试。'
        : 'Sign-in failed. Close this tab and try again in the original tab.'
      attempt.callback?.writeHead(200, {
        'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store',
        'content-security-policy': `default-src 'none'; script-src 'nonce-${nonce}'; frame-ancestors 'none'`,
        'referrer-policy': 'no-referrer',
      }).end(`<!doctype html><html lang="${attempt.locale === 'zh_CN' ? 'zh-CN' : 'en'}"><meta charset="utf-8"><title>${message}</title>`
        + `<body><p>${message}</p><script nonce="${nonce}">window.close()</script></body></html>`)
    } else {
      // Native account subscribers focus the login window; retain the browser’s Platform document.
      attempt.callback?.writeHead(204, { 'cache-control': 'no-store' }).end()
    }
  }
}
export default DeepSeekAccount

/** OS identification shared by login and credential-free identity reads. */
function deviceOsVersion(): string {
  return `${platform()} ${release()}`
}
