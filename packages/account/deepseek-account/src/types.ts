/** Client-supplied request identity and client-safe account state; credentials never cross this projection. */
import type {} from '@deepseek-ai/cordis'
import type { Branded } from '@deepseek-ai/dsh-brand'
import type { JsonValue } from '@deepseek-ai/dsh-util-values'

/** Identity of the requesting UI for one account operation; the Host derives Platform request headers from it. */
export interface AccountClientMetadata {
  readonly version: string
  /** Active UI language; only its primary subtag selects the Platform wire locale. */
  readonly locale: string
  /** Offset from UTC in seconds, positive east of Greenwich. */
  readonly timezoneOffsetSeconds: number
}

/** Identity of one local login attempt, unrelated to the platform request ID. */
export type SignInAttemptId = Branded<'SignInAttemptId'>
/**
 * Safe failure codes rendered through the caller's locale dictionary.
 * `no-response`: fetch returned no Response; `network`: HTTP or account-detail retrieval failure.
 * `protocol`: invalid response or authorization data; `expired`: authorization expired;
 * `storage`: local credential access or commit failed.
 */
export type SignInErrorCode = 'no-response' | 'network' | 'protocol' | 'expired' | 'storage'
/** Latest login attempt, including terminal outcomes until the next attempt. */
export interface SignInAttemptView {
  readonly id: SignInAttemptId
  readonly phase: 'initializing' | 'waiting-browser' | 'exchanging' | 'committing' | 'succeeded' | 'cancelled' | 'expired' | 'failed'
  readonly authorizeUrl?: string
  readonly expiresAt?: number
  readonly errorCode?: SignInErrorCode
}
/** Browser destinations derived from the Host's platform configuration; never carry tokens. */
export interface AccountLinks {
  readonly usageUrl: string
  readonly topUpUrl: string
}
/** Stored-account presence is not a claim that the server has validated its token. */
export interface AccountView {
  readonly status: 'signed-out' | 'credential-stored'
  readonly links: AccountLinks
  readonly attempt: SignInAttemptView | null
}

/** Ordered account stream item; every item carries the latest safe state. */
export interface AccountUpdate {
  /** Initial state and progress use snapshot; credential writes and removal use credentials-changed. */
  readonly type: 'snapshot' | 'credentials-changed'
  readonly state: AccountView
}

/** Platform account identifier supplied by the current-user endpoint. */
export type AccountUserId = Branded<'AccountUserId'>
/** Display identity; contacts retain Platform masking. */
export interface AccountProfile {
  readonly id: AccountUserId | null
  readonly name: string | null
  readonly contact: string | null
  /** Profile image URL supplied by Platform, absent when no picture is configured. */
  readonly avatarUrl?: string | null
}
/** Platform recharge or bonus wallet balance; decimal strings retain server precision. */
export interface AccountWallet {
  readonly currency: 'VND' | 'TKN' | 'CNY' | 'USD'
  readonly balance: string
}

/** One token account pool in the Kira backend's active catalog order. */
export interface AccountModelQuota {
  readonly id: string
  readonly name: string
}

/** One token pool in the Kira backend's active catalog order. */
export interface KiraTokenPool {
  readonly remaining: 'unlimited' | number
  readonly limit?: number
  readonly used?: number
  readonly models: readonly AccountModelQuota[]
}

/** Kira/trial model entitlements, intentionally excluding ambient credential values. */
export interface KiraTokenPools {
  readonly kira: KiraTokenPool
  readonly free?: KiraTokenPool
}

/** Result of starting a kiraai.vn browser OAuth/consent sign-in session. */
export interface KiraBrowserAuthStart {
  readonly authId: string
  readonly authorizeUrl: string
  readonly callbackUrl: string
  readonly expiresAt: number
}

/** Polling status of a kiraai.vn browser sign-in session. */
export interface KiraBrowserAuthStatus {
  readonly status: 'pending' | 'linked' | 'expired' | 'failed'
  readonly error?: string
  readonly profile?: AccountProfile
  readonly apiKeyConfigured?: boolean
}

/** One API key returned by kiraai.vn for selection in the post-link popup. */
export interface KiraApiKeyItem {
  readonly id: string
  readonly name: string
  readonly maskedKey: string
  readonly fullKey?: string
  readonly status?: string
  readonly createdAt?: string
}

/** Result of listing API keys for the linked kiraai.vn account. */
export interface KiraApiKeyListResult {
  readonly ok: boolean
  readonly keys: readonly KiraApiKeyItem[]
  readonly currentConfigured: boolean
  readonly error?: string
}

/** Result of creating and applying a new API key on kiraai.vn. */
export interface KiraApiKeyCreateResult {
  readonly ok: boolean
  readonly key?: KiraApiKeyItem
  readonly error?: string
}

export interface SignInPasswordResult {
  readonly ok: boolean
  readonly error?: string
  readonly apiKeyConfigured?: boolean
}

/** One purchased token/request package returned by kiraai.vn `/api/user/my-packages`. */
export interface KiraTokenPackageItem {
  readonly id: string
  readonly packageName: string
  readonly packageNameEn?: string
  readonly packageType: 'requests' | 'tokens'
  readonly models: readonly string[]
  readonly totalTokens: number
  readonly tokensRemaining: number
  readonly tokensPercentRemaining: number
  readonly totalRequests: number
  readonly requestsRemaining: number
  readonly requestsPercentRemaining: number
  readonly priceVnd: number
  readonly durationDays: number
  readonly startAt: string
  readonly expiresAt: string
  readonly timeRemainingSeconds: number
  readonly timePercentRemaining: number
  readonly displayStatus: 'active' | 'expired' | 'exhausted' | 'cancelled'
}

/** Result of querying purchased token packages from kiraai.vn. */
export interface KiraPackagesResult {
  readonly ok: boolean
  readonly packages: readonly KiraTokenPackageItem[]
  readonly onlyUseTokenPackages: boolean
  readonly serverTime?: string
  readonly requiresAccountLogin?: boolean
  readonly error?: string
}

/** Result of toggling Kira's only-use-token-packages wallet lock mode. */
export interface KiraTogglePackagesModeResult {
  readonly ok: boolean
  readonly onlyUseTokenPackages?: boolean
  readonly message?: string
  readonly error?: string
}

/** Result of deleting one user token package on kiraai.vn. */
export interface KiraDeletePackageResult {
  readonly ok: boolean
  readonly error?: string
}

/** One claimable Kira Harness gift package returned by kiraai.vn `/api/user/harness-gifts`. */
export interface KiraHarnessGiftItem {
  readonly id: string
  readonly name: string
  readonly nameEn?: string
  readonly badge?: string
  readonly badgeEn?: string
  readonly packageType: 'requests' | 'tokens'
  readonly tokenAmount: number
  readonly requestAmount: number
  readonly models: readonly string[]
  readonly durationDays: number
}

/** Result of listing claimable Kira Harness gifts for the signed-in user. */
export interface KiraHarnessGiftsResult {
  readonly ok: boolean
  readonly gifts: readonly KiraHarnessGiftItem[]
  readonly nextResetAt?: string
  readonly error?: string
}

/** Details of a newly claimed Kira Harness gift package. */
export interface KiraClaimedGiftDetail {
  readonly packageName: string
  readonly packageType: 'requests' | 'tokens'
  readonly totalTokens: number
  readonly totalRequests: number
  readonly models: readonly string[]
  readonly durationDays: number
  readonly startAt: string
  readonly expiresAt: string
}

/** Result of claiming one Kira Harness gift package. */
export interface KiraClaimGiftResult {
  readonly ok: boolean
  readonly claimedPackage?: KiraClaimedGiftDetail
  readonly error?: string
}

/** Live billing source attribution for the active chat model on kiraai.vn. */
export interface KiraModelBillingBadge {
  readonly ok: boolean
  readonly source: 'package' | 'free' | 'kira_tokens' | 'wallet' | 'unknown'
  readonly label: string
  readonly detail?: string
  readonly targetSection: 'packages' | 'account'
  readonly packageName?: string
  readonly onlyUseTokenPackages?: boolean
}

/** One public purchasable token/request package from kiraai.vn `/api/user/token-packages`. */
export interface KiraStorePackageItem {
  readonly id: string
  readonly name: string
  readonly nameEn?: string
  readonly description?: string
  readonly descriptionEn?: string
  readonly badge?: string
  readonly badgeEn?: string
  readonly models: readonly string[]
  readonly packageType: 'requests' | 'tokens'
  readonly tokenAmount: number
  readonly requestAmount: number
  readonly priceVnd: number
  readonly durationDays: number
  readonly isFeatured: boolean
  readonly isUnlimited: boolean
  readonly totalQuantity: number
  readonly purchasedCount: number
  readonly remainingQuantity: number | null
  readonly isSoldOut: boolean
}

/** Result of listing purchasable token packages from kiraai.vn. */
export interface KiraStorePackagesResult {
  readonly ok: boolean
  readonly packages: readonly KiraStorePackageItem[]
  readonly error?: string
}
/** Independent query outcomes allow profile and balance failures to render separately. */
export interface AccountDetails {
  readonly profile: { readonly status: 'ready'; readonly value: AccountProfile } | { readonly status: 'failed' }
  readonly balance: { readonly status: 'ready'; readonly value: readonly AccountWallet[]; readonly bonusWallets: readonly AccountWallet[]; readonly kiraTokenPools?: KiraTokenPools } | { readonly status: 'failed' }
}

/** Opaque string notification identity; stable across devices, sign-ins, and languages. */
export type AccountNotificationId = Branded<'AccountNotificationId'>
/** Presentation, any non-dismiss action click, or explicit dismissal; independent of backend consumption. */
export type AccountNotificationEvent = 'displayed' | 'cta_clicked' | 'dismissed'
/** Client action supported by the account notification presentation. */
export interface AccountNotificationAction {
  readonly label: string
  readonly style: 'primary' | 'secondary'
  readonly target: { readonly type: 'app_route'; readonly name: 'account' } | { readonly type: 'dismiss' }
}
/** One account notification with server-localized plain text and actions. */
export interface AccountNotification {
  readonly id: AccountNotificationId
  readonly createdAt: string
  /** Display deadline; null means the notification never expires. */
  readonly displayUntil: string | null
  readonly title: string
  readonly body: string
  readonly actions: readonly AccountNotificationAction[]
  /** Optional business data, retained independently of the localized copy. */
  readonly data?: JsonValue
}
/** Unconsumed notifications in server order, without account-profile data. */
export interface AccountNotificationBatch {
  /** Positive delay in seconds before querying again, within the browser timer range. */
  readonly nextPollAfterSeconds: number
  readonly notifications: readonly AccountNotification[]
}

declare module '@deepseek-ai/cordis' {
  interface Events {
    /** Server rejection removed the current account credential; this notification is not replayed.
     * @mode emit
     */
    'deepseek-account/session-expired'(): void
    /** An account model request requires the user to sign in.
     * @mode emit
     */
    'deepseek-account/model-sign-in-required'(): void
  }
}

/**
 * The account credential released for one request destination, as the request
 * carries it. Host-only: it holds the token and never crosses the Remote.
 */
export interface AccountRequestCredential {
  /** Request headers carrying the account token. */
  readonly headers: Readonly<Record<string, string>>
  /**
   * Remove the stored token after the destination rejected it, unless a newer
   * sign-in replaced it. The removal runs on the account service mounted when
   * this is called, so a reload between the request and the rejection does
   * not keep the token; without a mounted service the token stays for the
   * next one to reject. Storage failures are contained: the caller reports
   * the destination's rejection, and the next rejection retries the removal.
   * @returns settlement after the removal attempt.
   */
  reject(): Promise<void>
  /**
   * Aborts when the account signs out of the sign-in this token belongs to, by the user or after a rejection, once
   * `deepseek-account/signed-out` listeners have run. A consumer ends the request that carries the token. It stays
   * unaborted when the account service that released it has been unloaded, because no sign-out reaches it then.
   */
  readonly revoked: AbortSignal
}

/** Host-only credentials for an embedded Platform document; never expose through account RPC. */
export interface PlatformSession {
  readonly origin: string
  readonly token: string
  /** Stable issuer account ID from the last successful profile read; null requires disposable browser storage. */
  readonly userId: AccountUserId | null
  /** Optional dist query value selecting the embedded frontend deployment. */
  readonly embeddedPageDist?: string
  /** Host-only deployment request headers; the consuming client adds its own dynamic identity, and neither reaches renderer bootstrap. */
  readonly requestHeaders?: Readonly<Record<string, string>>
}
