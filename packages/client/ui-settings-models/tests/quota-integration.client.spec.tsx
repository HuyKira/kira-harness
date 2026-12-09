// @vitest-environment jsdom
// Account enrichment travels through the page store into the Kira row's actual component.
import { viDictionaries } from '@deepseek-ai/dsh-client-locale/src/locales/vi-pack.ts'
import { bindSnapshotSelector } from '@deepseek-ai/dsh-client-test-runtime'
import { render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { AccountClientMetadata, KiraTokenPools } from '@deepseek-ai/dsh-deepseek-account/types'
import { ModelsSection, type ModelsSectionInjected, type ModelsSectionProps } from '../src/client/ModelsSection.tsx'
import { ModelsSettingsStore } from '../src/client/store.ts'
import { SettingsDescribeMirror } from '@deepseek-ai/dsh-client-ui-settings/src/client/settings-mirror.ts'
import { settingsSchema } from './settings-schema.client.ts'

const en = viDictionaries['settings.models']!
const pools: KiraTokenPools = {
  kira: { remaining: 189_394, models: [{ id: 'kira-mini-1.0', name: 'Kira Mini 1.0' }] },
  free: { remaining: 30_000_000, models: [{ id: 'kimi-k3.1-pro', name: 'Kimi K3.1 Pro' }] },
}

it('renders Vietnamese model pools through the Models store and row', async () => {
  let requestedLocale = ''
  const face = {
    account: { getBalance: async (metadata: AccountClientMetadata) => {
      requestedLocale = metadata.locale
      return { ok: true as const, value: { status: 'ready' as const, value: [], bonusWallets: [], kiraTokenPools: pools } }
    } },
    llm: {
      listProviders: async () => ({ ok: true as const, value: [{ id: 'kiraai', name: 'Kira AI' }] }),
      listConfigurableProviders: async () => ({ ok: true as const, value: [{ provider: 'kiraai', displayName: 'Kira AI', settingsNs: 'llm-kira', settingsPath: [] }] }),
    },
    credentials: { describe: async () => ({ ok: true as const, value: { KIRA_API_KEY: { configured: true, writable: true } } }) },
    settings: { describe: async () => ({ ok: true as const, value: { writable: true, hasDocument: false, namespaces: [
      { ns: 'llm-kira', schema: { type: 'object', dict: {} }, value: {}, user: {}, base: {}, autoGenerate: true, applies: 'live' as const, secrets: [], revision: 0 },
      { ns: 'llm-pi-ai', schema: { type: 'object', dict: { providers: { type: 'object' } } }, value: {}, user: {}, base: {}, autoGenerate: true, applies: 'live' as const, secrets: [], revision: 0 },
    ] } }) },
    models: { catalog: async () => ({ ok: true as const, value: { groups: [] } }) },
  }
  const ctx = {
    remote: face,
    locale: { getLocale: () => ({ active: 'vi' }) },
  } as unknown as ConstructorParameters<typeof ModelsSettingsStore>[0]
  const controller = new ModelsSettingsStore(ctx, settingsSchema, new SettingsDescribeMirror(ctx))
  await controller.load()
  const props: ModelsSectionProps = {
    controller,
    useSnapshot: bindSnapshotSelector(controller.store),
    schema: settingsSchema,
    operations: {} as ModelsSectionInjected['operations'],
    t: key => en[key] ?? key,
    renderSlot: () => null,
  }
  render(<ModelsSection {...props} />)
  const kira = screen.getByRole('region', { name: 'Tokens Kira còn lại' })
  const free = screen.getByRole('region', { name: 'Tokens free còn lại hôm nay' })
  within(kira).getByText('189.394 tokens')
  within(kira).getByText('Kira Mini 1.0')
  within(free).getByText('30.000.000 tokens')
  within(free).getByText('Kimi K3.1 Pro')
  expect(requestedLocale).toBe('vi')
})
