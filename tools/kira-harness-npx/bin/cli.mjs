#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const REPO_URL = process.env.KIRA_HARNESS_REPO || 'https://github.com/HuyKira/kira-harness.git'
const INSTALL_DIR = process.env.KIRA_HARNESS_HOME || join(homedir(), '.kira-harness')

function run(cmd, args, cwd) {
  const res = spawnSync(cmd, args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
  if (res.status !== 0) {
    process.exit(res.status ?? 1)
  }
}

const args = process.argv.slice(2)
const wantUpdate = args.includes('--update')
const forwardArgs = args.filter(a => a !== '--update')

if (!existsSync(join(INSTALL_DIR, '.git'))) {
  console.log(`\n🚀 Đang tải Kira Harness lần đầu vào ${INSTALL_DIR}...\n`)
  run('git', ['clone', '--depth', '1', REPO_URL, INSTALL_DIR], process.cwd())
  console.log('\n📦 Đang cài đặt thư viện & biên dịch...\n')
  run('pnpm', ['install'], INSTALL_DIR)
  run('pnpm', ['run', 'build:artifacts'], INSTALL_DIR)
} else if (wantUpdate) {
  console.log(`\n🔄 Đang cập nhật Kira Harness tại ${INSTALL_DIR}...\n`)
  run('git', ['pull', '--ff-only'], INSTALL_DIR)
  run('pnpm', ['install'], INSTALL_DIR)
  run('pnpm', ['run', 'build:artifacts'], INSTALL_DIR)
}

const launchArgs = forwardArgs.length > 0 ? ['kira', ...forwardArgs] : ['kira', 'web']
run('pnpm', launchArgs, INSTALL_DIR)
