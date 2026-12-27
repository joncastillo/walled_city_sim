import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const windows = { name: 'windows-x86', platform: 'Win64', architecture: 'x64', host: 'win32' }
const linux = { name: 'linux-x86', platform: 'Linux', architecture: 'x64', host: 'win32' }
const mac = { name: 'mac-arm', platform: 'Mac', architecture: 'arm64', host: 'darwin' }
const builds = new Map([
  ['windows', [windows, linux]],
  [windows.name, [windows]],
  [linux.name, [linux]],
  [mac.name, [mac]],
])

const project = fileURLToPath(new URL('../', import.meta.url))
const engineDefaults = {
  win32: 'D:/dev/tools/UE_5.8',
  darwin: '/Users/Shared/Epic Games/UE_5.8',
}

function runUat(uat, args, host) {
  const options = { stdio: 'inherit' }
  // Pass paths as data to PowerShell so spaces in the engine and checkout paths stay in one argument.
  const result = host === 'win32'
    ? spawnSync('powershell.exe', [
      '-NoProfile', '-NonInteractive', '-Command',
      '[string[]]$uatArgs = ConvertFrom-Json -InputObject $env:KOWLOON_UAT_ARGS; & $env:KOWLOON_UAT @uatArgs; exit $LASTEXITCODE',
    ], {
      ...options,
      env: { ...process.env, KOWLOON_UAT: uat, KOWLOON_UAT_ARGS: JSON.stringify(args) },
    })
    : spawnSync('/bin/bash', [uat, ...args], options)
  if (result.error) throw result.error
  if (result.status !== 0) throw Error(`Unreal Automation Tool failed (${result.status ?? result.signal}).`)
}

function build() {
  const [command, option, ...extra] = process.argv.slice(2)
  const targets = builds.get(command)
  const dryRun = option === '--dry-run'
  if (!targets || (option && !dryRun) || extra.length) {
    throw Error('Choose windows, windows-x86, linux-x86 or mac-arm. Add --dry-run to print the build plan.')
  }

  const { host } = targets[0]
  const engineRoot = process.env.UE_ROOT || engineDefaults[host]
  const uat = host === 'win32'
    ? resolve(engineRoot, 'Engine', 'Build', 'BatchFiles', 'RunUAT.bat')
    : posix.join(engineRoot, 'Engine', 'Build', 'BatchFiles', 'RunUAT.sh')
  const uproject = join(project, 'Kowloon.uproject')

  if (!dryRun) {
    if (process.platform !== host) throw Error(`${command} must run on ${host === 'win32' ? 'Windows' : 'macOS'}.`)
    if (!existsSync(uat)) throw Error(`Unreal Automation Tool was not found at ${uat}. Set UE_ROOT to the UE 5.8 installation.`)
    const localCast = ['Cast', 'CastStage.umap'].some(name => existsSync(join(project, 'Content', 'People', name)))
    if (localCast) throw Error('This checkout has an imported NPC cast. Package in a clean checkout to keep that cast out of the loader.')

    runUat(uat, [
      'Turnkey', '-command=VerifySdk', `-platform=${targets.map(target => target.platform).join('+')}`,
      `-project=${uproject}`, '-unattended', '-nop4',
    ], host)
  }

  for (const target of targets) {
    const output = resolve('.local', 'builds', 'unreal', target.name)
    const args = [
      'BuildCookRun', `-project=${uproject}`, '-target=Kowloon', `-targetplatform=${target.platform}`,
      `-clientarchitecture=${target.architecture}`, '-clientconfig=Development',
      '-build', '-cook', '-stage', '-pak', '-package', '-archive', `-archivedirectory=${output}`,
      '-unattended', '-nop4',
    ]
    if (dryRun) console.log(JSON.stringify([uat, ...args]))
    else runUat(uat, args, host)
  }
}

try {
  build()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
