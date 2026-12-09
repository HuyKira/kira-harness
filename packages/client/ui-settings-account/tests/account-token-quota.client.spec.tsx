// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { viDictionaries } from '@deepseek-ai/dsh-client-locale/src/locales/vi-pack.ts'
import type { AccountDetails, AccountUserId } from '@deepseek-ai/dsh-deepseek-account/types'
import { AccountSection, type AccountSectionProps, type AccountSnapshot } from '../src/client/AccountSection.tsx'

afterEach(cleanup)

const viCopy = viDictionaries['settings.account']!

function mount(details: Partial<AccountDetails>) {
  const snapshot: AccountSnapshot = {
    view: {
      status: 'credential-stored',
      links: { usageUrl: 'https://kiraai.vn/dashboard', topUpUrl: 'https://kiraai.vn/billing' },
      attempt: null,
    },
    details,
    avatar: undefined,
    failed: false,
  }
  const props = {
    t: (key: string) => viCopy[key] ?? key,
    useAccount: (selector: (value: AccountSnapshot) => unknown) => selector(snapshot),
    useTheme: (selector: (value: { active: { colorScheme: 'light' | 'dark' } }) => unknown) => selector({ active: { colorScheme: 'light' } }),
    showLogin: vi.fn(),
    start: vi.fn(async () => {}),
    cancel: vi.fn(async () => {}),
    signOut: vi.fn(async () => {}),
    refreshAccount: vi.fn(async () => {}),
    contactUs: vi.fn(),
    setOnboarding: vi.fn(),
    hasRunningAccountTasks: vi.fn(async () => false),
    avatarFailed: vi.fn(),
  } as unknown as AccountSectionProps
  return render(<AccountSection {...props} />)
}

it('renders Kira and free token pools in AccountSection and collapses model lists', () => {
  mount({
    profile: { status: 'ready', value: { id: 'u1' as AccountUserId, name: 'Huy Kira', contact: 'admin@kira.ai', avatarUrl: null } },
    balance: {
      status: 'ready',
      value: [{ currency: 'VND', balance: '925841' }],
      bonusWallets: [],
      kiraTokenPools: {
        kira: { remaining: 189_394, models: [{ id: 'kira-mini-1.0', name: 'Kira Mini 1.0' }] },
        free: { remaining: 30_000_000, models: [{ id: 'otter-alpha', name: 'Otter Alpha' }] },
      },
    },
  })
  const kira = screen.getByRole('region', { name: 'Tokens Kira còn lại' })
  const free = screen.getByRole('region', { name: 'Tokens free còn lại hôm nay' })
  within(kira).getByText('189.394 tokens')
  within(kira).getByText('Kira Mini 1.0')
  within(free).getByText('30.000.000 tokens')
  within(free).getByText('Otter Alpha')
  fireEvent.click(within(kira).getByRole('button', { expanded: true }))
  expect(within(kira).queryByText('Kira Mini 1.0')).toBeNull()
})

it('hides token pools cleanly when backend quota endpoint is unavailable', () => {
  mount({
    profile: { status: 'ready', value: { id: 'u1' as AccountUserId, name: 'Huy Kira', contact: 'admin@kira.ai', avatarUrl: null } },
    balance: {
      status: 'ready',
      value: [{ currency: 'VND', balance: '925841' }],
      bonusWallets: [],
    },
  })
  expect(screen.queryByRole('region', { name: 'Tokens Kira còn lại' })).toBeNull()
  expect(screen.queryByRole('region', { name: 'Tokens free còn lại hôm nay' })).toBeNull()
})
