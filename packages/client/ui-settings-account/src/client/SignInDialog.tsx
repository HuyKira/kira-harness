/** Kira AI (https://kiraai.vn) account sign-in dialog with browser OAuth consent, API key picker/creator, and direct password login. */
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Button, FishLogo, IconCloseOutlineRegular, IconLoadingOutlineRegular, Input, Modal,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { AccountSnapshot } from './AccountSection.tsx'
import type {
  AccountProfile, KiraApiKeyCreateResult, KiraApiKeyItem, KiraApiKeyListResult,
  KiraBrowserAuthStart, KiraBrowserAuthStatus, SignInAttemptId, SignInPasswordResult,
} from '@deepseek-ai/dsh-deepseek-account/types'
import type { AccountKey } from './locales.ts'
import css from './SignInDialog.module.css'

type DialogStep = 'choose' | 'waiting-browser' | 'pick-key' | 'api-key'

/** @param props - safe account state, localized copy, and user actions. @returns Kira AI login dialog. */
export function SignInDialog({
  account, signInWithPassword, startKiraBrowserAuth, pollKiraBrowserAuth,
  listKiraApiKeys, createKiraApiKey, selectKiraApiKey, close, useApiKey, t,
}: {
  account: AccountSnapshot
  /** Resolved scheme of the active application theme. */
  colorScheme: 'light' | 'dark'
  start: () => Promise<void>
  signInWithPassword?: (usernameOrEmail: string, password: string) => Promise<SignInPasswordResult>
  startKiraBrowserAuth?: () => Promise<KiraBrowserAuthStart>
  pollKiraBrowserAuth?: (authId: string) => Promise<KiraBrowserAuthStatus>
  listKiraApiKeys?: () => Promise<KiraApiKeyListResult>
  createKiraApiKey?: (name: string) => Promise<KiraApiKeyCreateResult>
  selectKiraApiKey?: (apiKey: string) => Promise<{ readonly ok: boolean; readonly error?: string }>
  cancel: (id: SignInAttemptId) => Promise<void>
  close: () => void
  useApiKey: () => void
  t: (key: AccountKey) => string
}) {
  const [step, setStep] = useState<DialogStep>('choose')
  const [usernameOrEmail, setUsernameOrEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [browserAuth, setBrowserAuth] = useState<KiraBrowserAuthStart | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)
  const [linkedProfile, setLinkedProfile] = useState<AccountProfile | null>(null)
  const [keysLoading, setKeysLoading] = useState(false)
  const [apiKeys, setApiKeys] = useState<readonly KiraApiKeyItem[]>([])
  const [newKeyName, setNewKeyName] = useState('Kira Harness')
  const [creatingKey, setCreatingKey] = useState(false)
  const [manualApiKey, setManualApiKey] = useState('')

  useEffect(() => {
    if (step === 'choose' && account.view?.status === 'credential-stored') close()
  }, [account.view?.status, close, step])

  const loadApiKeys = useCallback(async (): Promise<void> => {
    if (listKiraApiKeys === undefined) return
    setKeysLoading(true)
    setErrorMessage(null)
    try {
      const result = await listKiraApiKeys()
      if (!result.ok) {
        setErrorMessage(result.error ?? t('failed'))
        setApiKeys([])
      } else {
        setApiKeys(result.keys)
      }
    } catch {
      setErrorMessage(t('noResponse'))
    } finally {
      setKeysLoading(false)
    }
  }, [listKiraApiKeys, t])

  useEffect(() => {
    if (step !== 'waiting-browser' || browserAuth === null || pollKiraBrowserAuth === undefined) return
    let active = true
    const tick = async (): Promise<void> => {
      try {
        const res = await pollKiraBrowserAuth(browserAuth.authId)
        if (!active) return
        if (res.status === 'linked') {
          setLinkedProfile(res.profile ?? null)
          setStep('pick-key')
          void loadApiKeys()
        } else if (res.status === 'expired') {
          setErrorMessage(t('expired'))
          setStep('choose')
          setBrowserAuth(null)
        } else if (res.status === 'failed') {
          setErrorMessage(res.error ?? t('failed'))
          setStep('choose')
          setBrowserAuth(null)
        }
      } catch {
        // Keep polling on transient network errors until timeout.
      }
    }
    const timer = window.setInterval(() => { void tick() }, 1500)
    void tick()
    return () => { active = false; window.clearInterval(timer) }
  }, [browserAuth, loadApiKeys, pollKiraBrowserAuth, step, t])

  const dismiss = useCallback((): void => {
    if (busy || creatingKey) return
    close()
  }, [busy, close, creatingKey])

  const handleStartBrowserAuth = useCallback(async (): Promise<void> => {
    if (busy || startKiraBrowserAuth === undefined) return
    setBusy(true)
    setErrorMessage(null)
    setCopiedLink(false)
    try {
      const started = await startKiraBrowserAuth()
      setBrowserAuth(started)
      setStep('waiting-browser')
      window.open(started.authorizeUrl, '_blank', 'noopener')
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t('failed'))
    } finally {
      setBusy(false)
    }
  }, [busy, startKiraBrowserAuth, t])

  const handleCopyAuthLink = useCallback(async (): Promise<void> => {
    if (browserAuth === null) return
    try {
      await navigator.clipboard.writeText(browserAuth.authorizeUrl)
      setCopiedLink(true)
    } catch {
      setErrorMessage(t('copyFailed'))
    }
  }, [browserAuth, t])

  const handleSelectKey = useCallback(async (fullKey: string): Promise<void> => {
    if (creatingKey || selectKiraApiKey === undefined) return
    setCreatingKey(true)
    setErrorMessage(null)
    try {
      const res = await selectKiraApiKey(fullKey)
      if (!res.ok) {
        setErrorMessage(res.error ?? t('failed'))
        return
      }
      close()
    } catch {
      setErrorMessage(t('noResponse'))
    } finally {
      setCreatingKey(false)
    }
  }, [close, creatingKey, selectKiraApiKey, t])

  const handleCreateKey = useCallback(async (): Promise<void> => {
    if (creatingKey || createKiraApiKey === undefined) return
    setCreatingKey(true)
    setErrorMessage(null)
    try {
      const res = await createKiraApiKey(newKeyName)
      if (!res.ok) {
        setErrorMessage(res.error ?? t('failed'))
        return
      }
      close()
    } catch {
      setErrorMessage(t('noResponse'))
    } finally {
      setCreatingKey(false)
    }
  }, [close, createKiraApiKey, creatingKey, newKeyName, t])

  const handleSubmit = useCallback(async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    if (busy) return
    const trimmed = usernameOrEmail.trim()
    if (trimmed === '' || password === '') {
      setErrorMessage(t('kiraLoginInvalid'))
      return
    }
    if (signInWithPassword === undefined) {
      setErrorMessage(t('failed'))
      return
    }
    setBusy(true)
    setErrorMessage(null)
    try {
      const result = await signInWithPassword(trimmed, password)
      if (!result.ok) {
        setErrorMessage(result.error ?? t('failed'))
        return
      }
      setPassword('')
      close()
    } catch {
      setErrorMessage(t('noResponse'))
    } finally {
      setBusy(false)
    }
  }, [busy, close, password, signInWithPassword, t, usernameOrEmail])

  const handleSaveManualKey = useCallback(async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    if (creatingKey) return
    const trimmed = manualApiKey.trim()
    if (trimmed === '') {
      setErrorMessage(t('kiraApiKeyEmpty'))
      return
    }
    if (selectKiraApiKey === undefined) {
      setErrorMessage(t('failed'))
      return
    }
    setCreatingKey(true)
    setErrorMessage(null)
    try {
      const res = await selectKiraApiKey(trimmed)
      if (!res.ok) {
        setErrorMessage(res.error ?? t('failed'))
        return
      }
      setManualApiKey('')
      close()
    } catch {
      setErrorMessage(t('noResponse'))
    } finally {
      setCreatingKey(false)
    }
  }, [close, creatingKey, manualApiKey, selectKiraApiKey, t])

  if (step === 'api-key') {
    return (
      <Modal open headless title={t('kiraApiKeyTitle')} onClose={dismiss} className={css.dialog as string}>
        <form className={css.form} onSubmit={(event) => { void handleSaveManualKey(event) }} noValidate>
          <div className={css.content}>
            <div className={css.header}>
              <div className={css.brandHeader}>
                <FishLogo size={24} />
                <h2 className={css.title}>{t('kiraApiKeyTitle')}</h2>
              </div>
              <button type="button" className={css.close} aria-label={t('close')} onClick={dismiss}>
                <IconCloseOutlineRegular size={14} />
              </button>
            </div>
            <p className={css.description}>{t('kiraApiKeyDesc')}</p>
            <div className={css.fields}>
              <label className={css.field}>
                <span className={css.label}>{t('kiraApiKeyLabel')}</span>
                <Input
                  type="password"
                  autoComplete="off"
                  autoFocus
                  disabled={creatingKey}
                  placeholder={t('kiraApiKeyPlaceholder')}
                  value={manualApiKey}
                  onChange={(event) => { setManualApiKey(event.target.value); setErrorMessage(null) }}
                />
              </label>
              {errorMessage !== null && <p className={css.error} role="alert">{errorMessage}</p>}
            </div>
          </div>
          <div className={css.actions}>
            <Button variant="outline" type="button" className={css.secondaryButton} disabled={creatingKey}
              onClick={() => { setStep('choose'); setErrorMessage(null) }}>
              {t('kiraBack')}
            </Button>
            <Button variant="primary" type="submit" className={css.primaryButton} disabled={creatingKey}>
              {creatingKey ? <IconLoadingOutlineRegular className={css.spinner} /> : t('kiraApiKeySave')}
            </Button>
          </div>
        </form>
      </Modal>
    )
  }

  if (step === 'waiting-browser' && browserAuth !== null) {
    return (
      <Modal open headless title={t('kiraOAuthWaitingTitle')} onClose={dismiss} className={css.dialog as string}>
        <div className={css.form}>
          <div className={css.content}>
            <div className={css.header}>
              <div className={css.brandHeader}>
                <FishLogo size={24} />
                <h2 className={css.title}>{t('kiraOAuthWaitingTitle')}</h2>
              </div>
              <button type="button" className={css.close} aria-label={t('close')} onClick={dismiss}>
                <IconCloseOutlineRegular size={14} />
              </button>
            </div>
            <p className={css.description}>{t('kiraOAuthWaitingDesc')}</p>
            <div className={css.waitingBox}>
              <div className={css.waitingRow}>
                <IconLoadingOutlineRegular className={css.spinner} />
                <span>{t('waiting')}</span>
              </div>
              <div className={css.waitingActions}>
                <Button variant="primary" type="button" className={css.primaryButton}
                  onClick={() => { window.open(browserAuth.authorizeUrl, '_blank', 'noopener') }}>
                  {t('kiraOAuthOpenAgain')}
                </Button>
                <Button variant="outline" type="button" className={css.secondaryButton}
                  onClick={() => { void handleCopyAuthLink() }}>
                  {copiedLink ? t('copiedLink') : t('copyLink')}
                </Button>
              </div>
              {errorMessage !== null && <p className={css.error} role="alert">{errorMessage}</p>}
            </div>
          </div>
          <div className={css.actions}>
            <Button variant="outline" type="button" className={css.secondaryButton}
              onClick={() => { setStep('choose'); setBrowserAuth(null); setErrorMessage(null) }}>
              {t('cancel')}
            </Button>
          </div>
        </div>
      </Modal>
    )
  }

  if (step === 'pick-key') {
    const linkedLabel = linkedProfile?.name ?? linkedProfile?.contact ?? t('signedIn')
    return (
      <Modal open headless title={t('kiraOAuthPickKeyTitle')} onClose={dismiss} className={css.dialog as string}>
        <div className={css.form}>
          <div className={css.content}>
            <div className={css.header}>
              <div className={css.brandHeader}>
                <FishLogo size={24} />
                <h2 className={css.title}>{t('kiraOAuthPickKeyTitle')}</h2>
              </div>
              <button type="button" className={css.close} aria-label={t('close')} onClick={dismiss}>
                <IconCloseOutlineRegular size={14} />
              </button>
            </div>
            <div className={css.linkedBanner}>
              {t('kiraOAuthLinkedAs')} <strong>{linkedLabel}</strong>
              {linkedProfile?.contact && linkedProfile.contact !== linkedLabel ? ` (${linkedProfile.contact})` : ''}
            </div>
            <div className={css.keySection}>
              {keysLoading ? (
                <div className={css.waitingRow}>
                  <IconLoadingOutlineRegular className={css.spinner} />
                  <span>{t('kiraOAuthLoadingKeys')}</span>
                </div>
              ) : apiKeys.length === 0 ? (
                <p className={css.registerHint}>{t('kiraOAuthNoKeys')}</p>
              ) : (
                <div className={css.keyList}>
                  {apiKeys.map(item => (
                    <div key={item.id} className={css.keyRow}>
                      <div className={css.keyMeta}>
                        <span className={css.keyName}>{item.name}</span>
                        <span className={css.keyMask}>{item.maskedKey}</span>
                      </div>
                      {item.fullKey !== undefined ? (
                        <Button variant="outline" type="button" className={css.secondaryButton}
                          disabled={creatingKey} onClick={() => { void handleSelectKey(item.fullKey!) }}>
                          {t('kiraOAuthUseKey')}
                        </Button>
                      ) : (
                        <span className={css.keyMask}>{t('kiraOAuthMaskedHint')}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {createKiraApiKey !== undefined && (
                <div className={css.createKeyBox}>
                  <span className={css.label}>{t('kiraOAuthCreateHeading')}</span>
                  <div className={css.createKeyRow}>
                    <Input
                      type="text"
                      disabled={creatingKey}
                      placeholder={t('kiraOAuthKeyNamePlaceholder')}
                      value={newKeyName}
                      onChange={(event) => { setNewKeyName(event.target.value); setErrorMessage(null) }}
                    />
                    <Button variant="primary" type="button" className={css.primaryButton}
                      disabled={creatingKey} onClick={() => { void handleCreateKey() }}>
                      {creatingKey ? <IconLoadingOutlineRegular className={css.spinner} /> : t('kiraOAuthCreateButton')}
                    </Button>
                  </div>
                </div>
              )}
              {errorMessage !== null && <p className={css.error} role="alert">{errorMessage}</p>}
            </div>
          </div>
          <div className={css.actions}>
            <Button variant="outline" type="button" className={css.secondaryButton} disabled={creatingKey}
              onClick={() => {
                const firstKey = apiKeys.find(item => item.fullKey !== undefined && item.status !== 'inactive')
                if (firstKey?.fullKey !== undefined && selectKiraApiKey !== undefined) {
                  void handleSelectKey(firstKey.fullKey)
                } else {
                  close()
                }
              }}>
              {t('kiraOAuthDone')}
            </Button>
          </div>
        </div>
      </Modal>
    )
  }

  return (
    <Modal open headless title={t('kiraLoginTitle')} onClose={dismiss} className={css.dialog as string}>
      <form className={css.form} onSubmit={(event) => { void handleSubmit(event) }} noValidate>
        <div className={css.content}>
          <div className={css.header}>
            <div className={css.brandHeader}>
              <FishLogo size={24} />
              <h2 className={css.title}>{t('kiraLoginTitle')}</h2>
            </div>
            <button type="button" className={css.close} aria-label={t('close')} onClick={dismiss}>
              <IconCloseOutlineRegular size={14} />
            </button>
          </div>
          <p className={css.description}>{t('kiraLoginSubtitle')}</p>
          {startKiraBrowserAuth !== undefined && (
            <div className={css.oauthSection}>
              <Button variant="primary" type="button" className={css.oauthButton} disabled={busy}
                onClick={() => { void handleStartBrowserAuth() }}>
                {t('kiraOAuthButton')}
              </Button>
              <div className={css.orDivider}><span>{t('kiraOAuthOr')}</span></div>
            </div>
          )}
          <div className={css.fields}>
            <label className={css.field}>
              <span className={css.label}>{t('kiraUsernameLabel')}</span>
              <Input
                type="text"
                autoComplete="username"
                autoFocus
                disabled={busy}
                placeholder={t('kiraUsernamePlaceholder')}
                value={usernameOrEmail}
                onChange={(event) => { setUsernameOrEmail(event.target.value); setErrorMessage(null) }}
              />
            </label>
            <label className={css.field}>
              <span className={css.label}>{t('kiraPasswordLabel')}</span>
              <Input
                type="password"
                autoComplete="current-password"
                disabled={busy}
                placeholder={t('kiraPasswordPlaceholder')}
                value={password}
                onChange={(event) => { setPassword(event.target.value); setErrorMessage(null) }}
              />
            </label>
            {errorMessage !== null && (
              <p className={css.error} role="alert">{errorMessage}</p>
            )}
            <p className={css.registerHint}>
              {t('kiraNoAccount')}{' '}
              <a className={css.externalLink} href="https://kiraai.vn/login" target="_blank" rel="noopener noreferrer">
                {t('kiraCreateAccount')}
              </a>
            </p>
          </div>
        </div>
        <div className={css.actions}>
          <Button variant="outline" type="button" className={css.secondaryButton} disabled={busy}
            onClick={() => {
              if (selectKiraApiKey !== undefined) {
                setErrorMessage(null)
                setStep('api-key')
              } else {
                useApiKey()
              }
            }}>
            {t('addApiKey')}
          </Button>
          <Button variant="primary" type="submit" className={css.primaryButton} disabled={busy}>
            {busy ? <IconLoadingOutlineRegular className={css.spinner} /> : t('signIn')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
