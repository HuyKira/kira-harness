// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'

import { TokenQuota } from '../src/client/TokenQuota.tsx'
import { en } from '../src/client/locales.ts'
import { viDictionaries } from '@deepseek-ai/dsh-client-locale/src/locales/vi-pack.ts'
import type { KiraTokenPools } from '@deepseek-ai/dsh-deepseek-account/types'

const vi = viDictionaries['settings.models']! as typeof en
const translate = (dictionary: typeof en) => (key: keyof typeof en): string => dictionary[key] ?? key

afterEach(cleanup)

const quota: KiraTokenPools = {
  kira: {
    remaining: 189_394,
    models: [
      { id: 'kira-mini-1.0', name: 'Kira Mini 1.0' },
      { id: 'kira-mini-2.0', name: 'Kira Mini 2.0' },
      { id: 'jev-1.14', name: 'Jev 1.14' },
    ],
  },
  free: {
    remaining: 30_000_000,
    models: [
      { id: 'kimi-k3', name: 'Kimi K3' },
      { id: 'kimi-k3.1-pro', name: 'Kimi K3.1 Pro' },
    ],
  },
}

for (const [dictionary, kira, free] of [
  [en, 'Remaining Kira tokens', 'Free tokens remaining today'],
  [vi, 'Tokens Kira còn lại', 'Tokens free còn lại hôm nay'],
] as const) {
  it(`renders token pools and collapses model lists in ${dictionary.nav}`, () => {
    const { container } = render(<TokenQuota quota={quota} t={translate(dictionary)} />)
    expect(screen.getByRole('region', { name: kira }).textContent).toContain('189.394')
    expect(screen.getByRole('region', { name: free }).textContent).toContain('30.000.000')
    expect(container.textContent).toContain('Kira Mini 1.0')
    expect(container.textContent).toContain('Kimi K3.1 Pro')
    fireEvent.click(screen.getAllByRole('button', { expanded: true })[0]!)
    expect(container.textContent).not.toContain('Kira Mini 1.0')
    expect(container.textContent).toContain('Kimi K3.1 Pro')
  })
}

it('hides the free section when the catalog lists no free models', () => {
  const { container } = render(<TokenQuota quota={{ kira: quota.kira }} t={translate(vi)} />)
  expect(container.querySelector('[aria-label]')).toBeTruthy()
  expect(screen.getAllByRole('region')).toHaveLength(1)
  expect(screen.queryByText('Tokens free còn lại hôm nay')).toBeNull()
  expect(container.textContent).toContain('Kira Mini 2.0')
  expect(container.textContent).toContain('Jev 1.14')
})

it('renders explicit unlimited instead of manufacturing a number', () => {
  render(<TokenQuota quota={{ kira: { remaining: 'unlimited', models: [] } }} t={translate(vi)} />)
  expect(screen.getByText('Không giới hạn')).toBeTruthy()
  expect(screen.queryByRole('button')).toBeNull()
  cleanup()
  render(<TokenQuota quota={undefined} t={translate(vi)} />)
  expect(screen.queryByRole('region')).toBeNull()
})
