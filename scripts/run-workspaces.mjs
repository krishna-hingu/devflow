import { existsSync, readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'

const scriptName = process.argv[2]

if (!scriptName) {
  console.error('Usage: node scripts/run-workspaces.mjs <script-name>')
  process.exit(1)
}

const workspaceRoots = ['apps', 'packages']
const foundWorkspaces = []

for (const root of workspaceRoots) {
  if (!existsSync(root)) continue
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const manifestPath = join(root, entry.name, 'package.json')
    if (existsSync(manifestPath)) {
      foundWorkspaces.push(join(root, entry.name))
    }
  }
}

if (foundWorkspaces.length === 0) {
  console.log(
    `[workspaces] No packages found in apps/* or packages/* yet; skipping "${scriptName}" (Phase 0 baseline).`,
  )
  process.exit(0)
}

const npmExecPath = process.env.npm_execpath
const result = npmExecPath
  ? spawnSync(
      process.execPath,
      [npmExecPath, 'run', '--workspaces', '--if-present', scriptName],
      { stdio: 'inherit' },
    )
  : spawnSync(
      process.platform === 'win32' ? 'npm.cmd' : 'npm',
      ['run', '--workspaces', '--if-present', scriptName],
      { stdio: 'inherit', shell: process.platform === 'win32' },
    )

if (result.error) {
  console.error(result.error.message)
  process.exit(1)
}

process.exit(result.status ?? 1)
