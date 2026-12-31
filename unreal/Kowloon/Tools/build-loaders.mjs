import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const windows = { name: 'windows-x64', platform: 'Win64', architecture: 'x64', host: 'win32' }
const linux = { name: 'linux-x64', platform: 'Linux', architecture: 'x64', host: 'win32' }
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
  const [command, ...options] = process.argv.slice(2)
  const targets = builds.get(command)
  const dryRun = options.includes('--dry-run')
  const withCast = options.includes('--with-cast')
  const release = options.includes('--release')
  if (!targets || options.some(option => !['--dry-run', '--release', '--with-cast'].includes(option)) ||
      (release && command !== 'windows')) {
    throw Error('Choose windows, windows-x64, linux-x64 or mac-arm. Use --release with windows. Add --dry-run to print the plan.')
  }
  if (release && !dryRun && spawnSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).stdout?.trim() !== '') {
    throw Error('Build release archives from a clean checkout.')
  }
  const version = release ? spawnSync('git', ['rev-parse', '--short=9', 'HEAD'], { encoding: 'utf8' }).stdout?.trim() : ''
  if (release && !/^[a-f0-9]{9,40}$/.test(version ?? '')) throw Error('Could not identify the release commit.')
  const releaseDirectory = resolve('.local', 'builds', 'unreal', version)

  const { host } = targets[0]
  const engineRoot = process.env.UE_ROOT || engineDefaults[host]
  const uat = host === 'win32'
    ? resolve(engineRoot, 'Engine', 'Build', 'BatchFiles', 'RunUAT.bat')
    : posix.join(engineRoot, 'Engine', 'Build', 'BatchFiles', 'RunUAT.sh')
  const uproject = join(project, 'Kowloon.uproject')

  if (!dryRun) {
    if (process.platform !== host) throw Error(`${command} must run on ${host === 'win32' ? 'Windows' : 'macOS'}.`)
    if (!existsSync(uat)) throw Error(`Unreal Automation Tool was not found at ${uat}. Set UE_ROOT to the UE 5.8 installation.`)
    const people = join(project, 'Content', 'People')
    const cast = existsSync(join(people, 'Cast'))
    const stage = existsSync(join(people, 'CastStage.umap'))
    if (withCast && (!cast || !stage)) throw Error('Import the cast and CastStage before packaging with --with-cast.')
    if (!withCast && (cast || stage)) throw Error('Use --with-cast to package the imported cast, or use a clean checkout for a loader without it.')

    runUat(uat, [
      'Turnkey', '-command=VerifySdk', `-platform=${targets.map(target => target.platform).join('+')}`,
      `-project=${uproject}`, '-unattended', '-nop4',
    ], host)
  }

  for (const target of targets) {
    const output = join(releaseDirectory, target.name)
    const args = [
      'BuildCookRun', `-project=${uproject}`, '-target=Kowloon', `-targetplatform=${target.platform}`,
      `-clientarchitecture=${target.architecture}`, '-clientconfig=Development',
      '-build', '-cook', '-stage', '-pak', '-package', '-archive', `-archivedirectory=${output}`,
      '-unattended', '-nop4',
    ]
    if (dryRun) console.log(JSON.stringify([uat, ...args]))
    else runUat(uat, args, host)
  }

  if (release) {
    const args = [join(project, 'Tools', 'archive-loaders.py'), releaseDirectory, version]
    if (dryRun) console.log(JSON.stringify(['python', ...args]))
    else {
      const result = spawnSync('python', args, { stdio: 'inherit' })
      if (result.error) throw result.error
      if (result.status !== 0) throw Error('Could not create the release archives.')
    }
  }
}

try {
  build()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
