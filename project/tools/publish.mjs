import { execFileSync, spawnSync } from 'node:child_process'
import { step } from './build-steps.mjs'
import { existsSync, linkSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { relative } from 'node:path'
import { readyFiles } from './ready-manifest.mjs'
import { assertClientOnly } from './release-scope.mjs'

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}
let done = 0, total = 0
function run(command) {
  step(++done, total, command)
  execFileSync(command, { shell: true, stdio: 'inherit', env: { ...process.env, CI: 'true' } })
}

const releaseEvery = 2
const state = '.local/last-release'
const sceneryState = '.local/last-scenery-release'
const clientOnly = process.argv.includes('--client-only')
const dryRun = process.argv.includes('--dry-run')
const prepared = process.argv.find(arg => arg.startsWith('--publish-prepared='))?.split('=')[1]
const head = git('rev-parse', 'HEAD')
const baseline = [state, '../.local/last-release'].find(file => existsSync(file))
const last = baseline ? readFileSync(baseline, 'utf8').trim() : null
const manual = process.argv.includes('--now')
if (git('branch', '--show-current') !== 'main' && !dryRun) {
  if (clientOnly) throw Error('Run the client release from main, or use the dry run.')
  process.exit(0)
}
if (!manual) {
  if (!last || !/^[a-f0-9]{40}$/.test(last))
    throw Error('Missing release baseline. Use npm run release.')
  git('merge-base', '--is-ancestor', last, head)
  const count = Number(git('rev-list', '--first-parent', '--count', last + '..' + head))
  console.log('Kowloon release progress: ' + count + '/' + releaseEvery)
  if (count < releaseEvery) process.exit(0)
}

function checkTree() {
  if (git('status', '--porcelain') || git('rev-parse', 'HEAD') !== head)
    throw Error('Publish requires a clean unchanged main checkout. Retry with npm run release.')
}
checkTree()
if (prepared) {
  if (!manual || clientOnly || !/^[0-9a-f]{40}$/.test(prepared)) throw Error('Supply the full prepared browser build commit.')
  git('merge-base', '--is-ancestor', prepared, head)
  if (git('diff', '--name-only', prepared, head).split('\n').some(file => file && file !== 'project/tools/publish.mjs')) {
    throw Error('The prepared output predates a change outside the release script.')
  }
  if (!readFileSync('dist/index.html', 'utf8').includes('Version ' + prepared.slice(0, 9) + ' ')) {
    throw Error('The prepared browser version does not match the requested commit.')
  }
  for (const [tier, name] of [['low', 'phone'], ['mid', 'mid'], ['high', 'high']]) {
    const world = JSON.parse(readFileSync('dist/ready/' + name + '.json', 'utf8'))
    for (const file of readyFiles(world, tier)) {
      const info = lstatSync('dist/ready/' + file)
      if (!info.isFile() || !info.size) throw Error('Missing or invalid prepared scenery file: ' + file)
    }
  }
}
const keepReport = manual && process.argv.includes('--keep-public-report')
const reuseSeams = manual && process.argv.includes('--skip-seams')
// Refresh the public board from the scene database on every release.
total = prepared ? 3 : clientOnly ? 9 : 8
let dist = 'dist'
let sceneryBase
if (clientOnly) {
  const sceneryBaseline = [sceneryState, '../' + sceneryState].find(file => existsSync(file))
  sceneryBase = sceneryBaseline ? readFileSync(sceneryBaseline, 'utf8').trim() : last
  if (!/^[a-f0-9]{40}$/.test(sceneryBase ?? '')) throw Error('The existing scenery needs a recorded full release.')
  git('merge-base', '--is-ancestor', sceneryBase, head)
  assertClientOnly(git('diff', '--name-only', '-z', sceneryBase, head).split('\0').filter(Boolean))
  run('node tools/check-ready.mjs --match-dist')
  mkdirSync('.local', { recursive: true })
  dist = mkdtempSync('.local/client-dist-')
  const ready = dist + '/ready'
  mkdirSync(ready)
  const files = new Set()
  for (const [tier, name] of [['low', 'phone'], ['mid', 'mid'], ['high', 'high']]) {
    const manifest = name + '.json'
    for (const file of readyFiles(JSON.parse(readFileSync('dist/ready/' + manifest, 'utf8')), tier)) files.add(file)
    files.add(manifest)
  }
  for (const file of files) {
    const source = 'dist/ready/' + file
    if (!lstatSync(source).isFile()) throw Error('Expected a regular scenery file: ' + source)
    linkSync(source, ready + '/' + file)
  }
}
run(reuseSeams ? 'npm --prefix .. run check:seams -- --reuse-passed' : 'npm --prefix .. run check:seams')
if (!prepared) {
  if (!keepReport) run('npm --prefix .. run report')
  run('python tools/daily_board.py --release')
}
if (prepared) {
  // The checked index and complete packs are already present for this published source.
} else if (clientOnly) {
  run('npm --prefix .. --ignore-scripts run build -- --outDir ' + dist + ' --emptyOutDir false')
} else {
  const useBakedLightmaps = manual && process.argv.includes('--use-baked-lightmaps')
  run(useBakedLightmaps ? 'npm --prefix .. --ignore-scripts run build' : 'npm --prefix .. run build')
  run('npm --prefix .. run ready:all')
}
if (keepReport) run('python tools/keep_public_report.py')
run('node tools/public-board.mjs --release --out-dir=' + dist)

const comparisons = new Set(git('ls-files', 'public/progress/compare/', 'public/progress/wood/').split('\n')
  .filter(name => /^public\/progress\/compare\/(?:[1-9]|10)\/[a-z0-9-]+\.webp$/.test(name) ||
    /^public\/progress\/wood\/(control\/A|(sonnet|astra|fable)\/[BC])\/(close|walk|grazing|group|night|mid|low)\.webp$/.test(name))
  .map(name => name.slice('public/'.length)))

const photoVoices = new Set(git('ls-files', 'game/location-photos/voices/').split('\n').map(path => path.split('/').pop().replace('.mp3', '')))
const references = new Set(git('ls-files', 'public/references/').split('\n')
  .filter(name => /^public\/references\/[a-z0-9-]+\.(jpg|png|webp)$/.test(name))
  .map(name => name.slice('public/'.length)))

const signs = new Set(git('ls-files', 'public/signs/').split('\n')
  .filter(name => /^public\/signs\/sign-[a-z0-9-]+\.webp$/.test(name))
  .map(name => name.slice('public/'.length)))

// Brand artwork redrawn for the shop studies: the bundler names each file after its source.
const shopArt = git('ls-files', 'world/kowloon/studies/shops/art/').split('\n')
  .filter(name => name.endsWith('.webp')).map(name => name.split('/').pop().slice(0, -5))
const shopArtBuilt = new RegExp('^assets/(?:' + shopArt.join('|') + ')-[a-zA-Z0-9_-]{8}\\.webp$')

// Painted textures kept beside the Kwong Wing room code: the bundler names each file after its source.
const wingArt = git('ls-files', 'world/kowloon/buildings/kwong-wing/').split('\n')
  .filter(name => name.endsWith('.webp') && !name.includes('/lighting/')).map(name => name.split('/').pop().slice(0, -5))
const wingArtBuilt = new RegExp('^assets/(?:' + wingArt.join('|') + ')-[a-zA-Z0-9_-]{8}\\.webp$')

// Pictures and models kept beside the Fable zone objects: the bundler names each file after its source.
const zoneArt = git('ls-files', 'world/kowloon/ground/tung-tau-tsuen/fable-zone/assets/').split('\n')
  .filter(name => /\.(webp|glb)$/.test(name)).map(name => name.split('/').pop().replace('.', '-[a-zA-Z0-9_-]{8}\\.'))
const zoneArtBuilt = new RegExp('^assets/(?:' + zoneArt.join('|') + ')$')

// Doctors' street bills kept beside the sign code: the bundler names each file after its source.
const billArt = git('ls-files', 'components/signs/clinic-bills/').split('\n')
  .filter(name => name.endsWith('.webp')).map(name => name.split('/').pop().slice(0, -5))
const billArtBuilt = new RegExp('^assets/(?:' + billArt.join('|') + ')-[a-zA-Z0-9_-]{8}\\.webp$')

// Printed pictures kept beside a component's code (labels, dials, newspapers): the bundler names each file after its source.
const componentArt = git('ls-files', 'components/').split('\n')
  .filter(name => name.endsWith('.webp')).map(name => name.split('/').pop().slice(0, -5))
const componentArtBuilt = new RegExp('^assets/(?:' + componentArt.join('|') + ')-[a-zA-Z0-9_-]{8}\\.webp$')

// The demo's renders and cast shade masks are tracked sources bundled by Vite.
const demoArt = git('ls-files', 'progress/contribution-images/', 'components/characters/faces/shade-*.bin').split('\n')
  .map(name => /(?:^progress\/contribution-images\/|^components\/characters\/faces\/(?=shade-))([a-z0-9-]+)\.(webp|bin)$/.exec(name))
  .filter(Boolean).map(([, name, type]) => name + '-[a-zA-Z0-9_-]{8}\\.' + type)
const demoArtBuilt = new RegExp('^assets/(?:' + demoArt.join('|') + ')$')

// Printed pictures kept beside a shop's code (price cards, panels, calendars): the bundler names each file after its source.
const shopPrint = git('ls-files', 'world/kowloon/shops/').split('\n')
  .filter(name => name.endsWith('.webp')).map(name => name.split('/').pop().slice(0, -5))
const shopPrintBuilt = new RegExp('^assets/(?:' + shopPrint.join('|') + ')-[a-zA-Z0-9_-]{8}\\.webp$')

// Printed pictures kept beside the code of Mei's building, the lane and the shop signs (notices, newspapers, sign
// faces): the bundler names each file after its source. Baked light pictures have their own rules.
const placeArt = git('ls-files', 'world/kowloon/buildings/mei-building/', 'world/kowloon/ground/kwong-ming/art/', 'world/kowloon/studies/shops/signs-art/', 'world/kowloon/ground/tung-tau-tsuen/shops/textures/', 'world/kowloon/ground/tung-tau-tsuen/shops/art/').split('\n')
  .filter(name => name.endsWith('.webp') && !/\/(lighting|area-light)\//.test(name)).map(name => name.split('/').pop().slice(0, -5))
const placeArtBuilt = new RegExp('^assets/(?:' + placeArt.join('|') + ')-[a-zA-Z0-9_-]{8}\\.webp$')

// Blender models for Building 1: the bundler names each file after its source.
const partArt = git('ls-files', 'components/architecture/b1-parts/').split('\n')
  .filter(name => name.endsWith('.glb')).map(name => name.split('/').pop().slice(0, -4))
const partBuilt = new RegExp('^assets/(?:' + partArt.join('|') + ')-[a-zA-Z0-9_-]{8}\\.glb$')

// Blender models and painted lettering kept beside a vehicle's code: the bundler names each file after its source.
const vehicleArt = git('ls-files', 'components/vehicles/').split('\n')
  .filter(name => /\.(glb|png)$/.test(name)).map(name => name.split('/').pop().replace(/\.(glb|png)$/, ''))
const vehicleBuilt = new RegExp('^assets/(?:' + vehicleArt.join('|') + ')-[a-zA-Z0-9_-]{8}\\.(?:glb|png)$')

const narration = new Set(git('ls-files', 'public/narration/').split('\n')
  .filter(name => /^public\/narration\/[a-z0-9-]+-(\d+|near\d+|read)-(en|yue|tl|hi|de|fr|es)\.mp3$/.test(name))
  .map(name => name.slice('public/'.length)))

// Vite fingerprints the reviewed build guide images and narration as public assets.
const reviewedMedia = git('ls-files', 'progress/build-study/', 'progress/character-avatars/',
  'progress/backgrounds/', 'progress/reconstruction/2026-12-31/diagrams/surveyed-upper-corridor.webp',
  'progress/reconstruction/2026-12-31/diagrams/experimental-roof-blockout.webp',
  'progress/reconstruction/2026-12-31/showcase/lung-chun-aerial.webp',
  'progress/reconstruction/2026-12-31/showcase/lung-chun-street.webp',
  'progress/reconstruction/2026-12-31/showcase/lung-chun-street-pass.mp4',
  'progress/reconstruction/full-city/', 'progress/reconstruction/2026-12-31/comparisons/',
  'public/help-film/', 'progress/inspect-door.webp',
  'progress/join-research.webp', 'progress/join-servers.webp', 'progress/join-wrapper.webp',
  'progress/kowloon-sketch.webp', 'progress/mahjong-table.webp', 'progress/volunteer-study.webp',
  'progress/data/studies/img/11b01f0db2a35a17.jpg', 'progress/data/studies/img/7908aabd5fbfdd61.jpg',
  'progress/data/studies/img/bc72e6bd8a367f05.webp').split('\n')
  .filter(name => /\.(?:jpg|webp|mp3|mp4)$/.test(name))
// Keep the original transparency in the tenement window masks.
const windowMasks = git('ls-files', 'materials/facades/openings/tenement-[0-3].png').split('\n')
  .filter(name => /^materials\/facades\/openings\/tenement-[0-3]\.png$/.test(name))
reviewedMedia.push(...windowMasks)

// Reject unexpected files, including local reports accidentally copied into public.
for (const path of readdirSync(dist, { recursive: true, withFileTypes: true })) {
  if (path.isDirectory()) continue
  const file = relative(dist, path.parentPath + '/' + path.name).replaceAll('\\', '/')
  const mediaName = /^assets\/([a-z0-9-]+)-[a-zA-Z0-9_-]{8}(\.(?:jpg|webp|mp3|mp4|png))$/.exec(file)
  if (path.isFile() && mediaName && reviewedMedia.some(source =>
    source.endsWith('/' + mediaName[1] + mediaName[2]) && readFileSync(dist + '/' + file).equals(readFileSync(source)))) continue
  if (path.isFile() && /^(progress\/reconstruction\/(?:2026-12-31\/index|full-city\/reading)\.html)$/.test(file)) continue
  if (path.isFile() && file === 'home-icon.png') continue
  if (path.isFile() && /^assets\/(?:reconstruction-study|kowloon-night-alley|yamen-courtyard|keung-store|kai-tak-approach)-[a-zA-Z0-9_-]{8}\.webp$/.test(file)) continue
  if (path.isFile() && /^assets\/three\.(?:core|module|tsl|webgpu)-[a-zA-Z0-9_-]{8}\.js$/.test(file)) continue
  const app = /^(index\.html|assets\/[a-zA-Z0-9_-]+\.(js|css)|assets\/(?:cushions|water-can|goods|produce|people|mum|crowd|vermin|rubbish|pork|dentist|sundry|room-props|home-props|trade-props|wing-(?:cistern|kettle|crt)|maker|hairdresser|mei-head|customer-head|helper-woman|clinic|child|noodle-phone|barber-props|passengers)-[a-zA-Z0-9_-]+\.glb|assets\/passengers-[a-zA-Z0-9_-]+\.webp|assets\/face-[a-zA-Z0-9_-]+\.(?:webp|bin)|assets\/art-[a-z]+-[a-zA-Z0-9_-]+\.webp|assets\/(?:welcome-banners|kowloon-passage)-[a-zA-Z0-9_-]+\.webp|assets\/prop-[a-z0-9-]+-[a-zA-Z0-9_-]+\.webp|assets\/painted-[a-z][a-z0-9]*(?:-v[1-9][0-9]*)?-(?:color|normal|rough)-[a-zA-Z0-9_-]+\.webp|assets\/style-cards-[a-zA-Z0-9_-]+\.webp|assets\/(?:late-period|overdue|calendar|cycle-calendar|dentist-atlas|dentist-chart[0-9]|dentist-papers|wahsing-atlas|wahsing-walls)-[a-zA-Z0-9_-]+\.webp|assets\/(?:pavement|probes)-[a-zA-Z0-9_-]+\.png|assets\/salon-[a-zA-Z0-9_-]+\.hdr|assets\/surface-light-[a-zA-Z0-9_-]+\.webp|assets\/(?:clinic|home|salon|landing|alley[0-9]*)-light(?:-1024)?-[a-zA-Z0-9_-]+\.(?:webp|bin)|assets\/[a-z]+-\d-(?:yue|en|tl)-[a-zA-Z0-9_-]+\.mp3)$/
  const report =
    /^progress\/(index\.html|compare\.html|material-study\.html|contributions\.html|welcome\.html|how-to-help\.html|scene-counts\.json|daily-(lane-20261220|north-block)\.json|summary\.json|(alley|barber|workshop|flight|stair|road|flat|home|bedside|conversion|outside|laundry)-(before|after)\.(jpg|png))$/
  const rendererComparison = /^progress\/renderer-comparison\/((night-alley-side-by-side|webgl-night-walkthrough|unreal-night-walkthrough)\.(mp4|webp)|streaming-(blocks|rendered)\.webp)$/
  const texture = /^surfaces\/(concrete_floor_worn_001(?:\/4k)?|plastered_wall(?:\/2k)?|brown_leather|wood_table_001)\/(Diffuse|nor_gl|Rough)\.jpg$/
  const walls = /^surfaces\/(cracked_concrete_wall|peeling_painted_wall|dirty_tiles|painted_metal_shutter|weathered_brown_planks|green_metal_rust|rusty_metal_02)\/(1k\/(Diffuse|nor_gl|Rough)|2k\/(Diffuse|nor_gl))\.jpg$/
  const painted = /^progress\/textures\/[a-z0-9-]+\.webp$/
  const salonStudy = /^salon-lighting\/(index\.html|(baseline|astra|sonnet|fable)\/(motion\.mp4|(approach|threshold|interior|contact|night|mid|low)\.webp))$/
  const detail = /^assets\/(basket|drum|sweets)-[a-zA-Z0-9_-]{8}\.bin$/
  const ready = /^ready\/((?:phone|mid|high)\.json|(?:mid-|high-)?[0-9a-f]{16}\.bin|(?:mid-|high-)[0-9a-f]{16}\.png)$/
  const tier = /^tiers\/(?:(?:mid|low)-[0-9a-f]{20}\.(?:webp|jpg|glb)|sharp-[0-9a-f]{20}\.(?:webp|jpg))$/
  const street = /^assets\/(asphalt|paving)(-normal)?(-phone)?-[a-zA-Z0-9_-]+\.webp$/
  const liveries = /^assets\/(taxi|blue|beige|bus|tenement|asphalt|paving)(-normal)?-?(left|right|front|back|top|[0-3])?(-phone)?-[a-zA-Z0-9_-]+\.webp$/
    const archive = /^progress\/(first|fronts|light|[a-f0-9]{7,8})-(repair|water|tap|mother|handoff|alley|barber|workshop|flight|stair|road|flat|home|bedside|conversion|outside|laundry|passage|shop|threshold|neighbours|washroom|rooftop|postman|boards|shutter|climb|overlook|drying|line|fourth|fifth|bar|metal|steps|lips|tea|plumbing|treatment|herbs|provisions|clinic|grocer|bicycles|meters|lowerSteps|shopWash|fresh|bounce|accounts|noodles|streetWC|barWC|firstHall|flats|booths|panFlat|stock|shared|joined|sinkCorner|moon|night|keeper|partition|slider|northFeed|southFeed|kitchenette|vent|renter|salon|roadUp|nightWindow)\.(jpg|png)$/
  const photoVoice = photoVoices.has(file.match(/^assets\/([a-z0-9-]+-0-en)-[a-zA-Z0-9_-]+\.mp3$/)?.[1])
  const arcade = /^(arcade\.html|skyline\/(index\.html|(?:flight|mail|postman|render|sprites|street)\.js)|slap\/(index\.html|(?:art|display|game)\.js))$/
  if (path.isFile() && arcade.test(file)) continue
  if (!path.isFile() || !(file === '_headers' || ready.test(file) || file === 'surfaces/version.json' || file === 'contribute.py' || file === 'sounds/airliner.mp3' || file === 'kowloon-helper.bat' || /^help-film\/[a-z0-9-]+\.(mp3|jpg)$/.test(file) || file === 'fonts/signs-brush.woff2' || file === 'fonts/signs-brush-shop.woff2' || file === 'fonts/signs-brush-estate.woff2' || file === 'fonts/signs-brush-OFL.txt' || photoVoice || shopArtBuilt.test(file) || wingArtBuilt.test(file) || zoneArtBuilt.test(file) || billArtBuilt.test(file) || componentArtBuilt.test(file) || demoArtBuilt.test(file) || shopPrintBuilt.test(file) || placeArtBuilt.test(file) || partBuilt.test(file) || vehicleBuilt.test(file) || app.test(file) || detail.test(file) || tier.test(file) || report.test(file) || rendererComparison.test(file) || comparisons.has(file) || salonStudy.test(file) || references.has(file) || narration.has(file) || signs.has(file) || /^progress\/studies\/(studies(-[a-z0-9-]+)?\.json|img\/[0-9a-f]{16}\.(jpg|png|webp))$/.test(file) || painted.test(file) || /^progress\/daily\/(days\.json|img\/[0-9a-f]{16}\.webp)$/.test(file) || street.test(file) || liveries.test(file) || /^profile-backgrounds\/(rainy-alley\.webp|rooftop-laundry\.webp|(?:lantern|rooftop)-loop\.mp4)$/.test(file) || archive.test(file) || walls.test(file) || texture.test(file)))
    throw Error('Unexpected deploy file: ' + file)
}
checkTree()
if (!dryRun) {
  // A pinned release that is already on main stays publishable when a newer website commit lands.
  git('fetch', '--quiet', 'origin', '+refs/heads/main:refs/remotes/origin/main')
  const upstream = spawnSync('git', ['merge-base', '--is-ancestor', head, 'origin/main'])
  if (upstream.status !== 0) {
    execFileSync('git', ['push', 'origin', head + ':refs/heads/main'], {
      stdio: 'inherit', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, timeout: 60000,
    })
  }
}
run('npx --offline wrangler deploy --config wrangler.jsonc --assets ' + dist + (dryRun ? ' --dry-run' : ''))
if (dryRun) {
  console.log('Dry run complete at ' + dist)
  process.exit(0)
}
mkdirSync('.local', { recursive: true })
// A successful upload can still leave the public launcher without a pack.
run('node tools/check-ready.mjs --match-dist=' + dist)
const version = prepared ?? head
writeFileSync(sceneryState, (sceneryBase ?? version) + '\n')
writeFileSync(state, version + '\n')
console.log('Published ' + version.slice(0, 7) + ' to https://kowloon.joncastillo.dev/')
