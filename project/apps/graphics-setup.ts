import { beginBenchmark, benchmarkParam, benchmarkResult, queueBenchmark, runGraphicsBenchmark } from './graphics-benchmark'
import { autoTextures, lowerGraphicsTier, phoneSceneryTier, readGraphics, saveGraphics, smallTouchDevice, supportsWebGpuTier, type Tier } from '../../engine/graphics-preferences'

const keys = ['engine', 'textures', 'ready', 'room', 'resolution', 'frames', 'distance', 'box-distance', 'radius', 'phone-scenery'] as const
const urlKeys = [...keys, 'memory-target', 'arrival']
const desktopOnly = ['radius', 'ready', 'room', 'memory-target', 'arrival']

// A browser can expose navigator.gpu without a working adapter. Never
// make a person wait indefinitely for the check or change texture quality.
async function adapterAvailable() {
  let timer = 0
  try {
    const adapter = await Promise.race([
      navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }),
      new Promise<null>(resolve => { timer = window.setTimeout(() => resolve(null), 4000) }),
    ])
    return !!adapter && !adapter.info?.isFallbackAdapter
  } catch { return false } finally { clearTimeout(timer) }
}

export function showGraphicsSetup(status: HTMLElement) {
  const url = new URL(location.href), params = url.searchParams
  const setup = params.get('graphics') === 'setup', previous = readGraphics()
  const mobile = smallTouchDevice()
  if (mobile) for (const key of desktopOnly) previous.delete(key)
  const test = params.get(benchmarkParam) === 'on'
  if (test && beginBenchmark()) {
    status.hidden = true
    void runGraphicsBenchmark()
    return true
  }
  if (!test && params.get('graphics') === 'play') {
    params.delete('graphics')
    history.replaceState(history.state, '', url.href)
    return false
  }
  const diagnostic = ['make', 'safe', 'stats', 'preview', 'studyCapture', 'render-compare', 'module-retry', 'asset-retry']
    .some(key => params.has(key))
  const interrupted = !test && (setup || !diagnostic) && benchmarkResult()?.phase === 'running'
  if (interrupted) beginBenchmark()
  if (!setup && !test && !interrupted && diagnostic) return false

  const screen = document.querySelector<HTMLElement>('#graphics-setup')!
  const form = screen.querySelector<HTMLFormElement>('form')!
  const field = (name: string) => form.elements.namedItem(name) as HTMLSelectElement
  const message = screen.querySelector<HTMLElement>('[data-graphics-message]')!
  const recovery = screen.querySelector<HTMLElement>('[data-graphics-recovery]')!
  const summary = screen.querySelector<HTMLElement>('[data-benchmark-result]')!
  const useBest = screen.querySelector<HTMLButtonElement>('[data-use-benchmark]')!
  const startTest = screen.querySelector<HTMLButtonElement>('[data-start-benchmark]')!
  const renderer = field('engine'), textures = field('textures'), ready = field('ready'), room = field('room')
  const scenery = field('phone-scenery')
  const enter = form.querySelector<HTMLButtonElement>('button[type=submit]')!
  const options = form.querySelector<HTMLFieldSetElement>('.arrival-choice')!
  form.querySelector<HTMLButtonElement>('[data-reset-distances]')!.onclick = () => {
    for (const key of ['distance', 'box-distance', 'radius']) field(key).value = 'auto'
    update()
  }
  const arrival = params.get('arrival') ?? previous.get('arrival')
  for (const choice of options.querySelectorAll('input')) if (choice.value === arrival) choice.checked = true
  const report = benchmarkResult()
  const rendererMessage = screen.querySelector<HTMLElement>('[data-renderer-message]')!
  const automatic = renderer.querySelector<HTMLOptionElement>('[value="auto"]')!
  const gpuChoice = renderer.querySelector<HTMLOptionElement>('[value="webgpu"]')!
  const webgpu = 'gpu' in navigator && !!navigator.gpu
  const preference = params.get('engine') ?? previous.get('engine')
  let probing = !mobile && webgpu, adapter = false, detected: Tier | undefined
  gpuChoice.disabled = !webgpu
  if (mobile) {
    automatic.hidden = automatic.disabled = true
    renderer.value = 'webgl'
  }
  for (const key of keys) {
    const value = key === 'room' ? params.get('memory-target') ?? params.get(key) ?? previous.get('memory-target') :
      params.get(key) ?? previous.get(key)
    const select = field(key)
    if (key === 'room' && value && Number.isFinite(Number(value)) && ![...select.options].some(option => option.value === value)) {
      select.add(new Option(value + ' MiB', value))
    }
    if (value !== null && [...select.options].some(option => option.value === value && !option.disabled)) select.value = value
  }
  // A desktop export is optional. Losing it must never lower the requested texture resolution.
  const available = new Map<string, boolean>()
  const checking = new Set<string>()
  // An absent preference used to mean Assemble. Only an explicit opt-out should select it now.
  let requestedReady = (params.get('ready') ?? previous.get('ready')) === 'off' ? 'off' : 'on'
  let stoppedScenery: string | null = null, stoppedTextures: string | null = null
  try {
    stoppedScenery = sessionStorage.getItem('loading-phone-scenery')
    stoppedTextures = sessionStorage.getItem('loading-textures') ?? sessionStorage.getItem('walking-graphics')
  } catch { /* Optional. */ }
  let recoverySafe = stoppedTextures === 'low' || stoppedTextures === 'safe' || params.get('safe') === '1'
  if (stoppedTextures === 'high' || stoppedTextures === 'mid' || recoverySafe) {
    textures.value = lowerGraphicsTier(phoneSceneryTier(stoppedTextures))
  }
  if (mobile && (stoppedScenery === 'high' || stoppedScenery === 'mid')) {
    scenery.value = lowerGraphicsTier(stoppedScenery)
    recoverySafe = false
  }
  if (recoverySafe) scenery.value = 'low'
  if (stoppedScenery || stoppedTextures || params.has('graphics-recovery')) {
    const label = (select: HTMLSelectElement) => select.selectedOptions[0]?.textContent
    recovery.hidden = false
    recovery.textContent = 'Graphics stopped. Selected ' + (recoverySafe ? 'Lighter graphics.' :
      (mobile ? label(scenery) + ' / ' : '') + label(textures) + ' textures.')
  }
  if (mobile) {
    scenery.closest('label')!.hidden = false
    ready.closest('label')!.hidden = true
    room.closest('label')!.hidden = true
    field('radius').closest('label')!.hidden = true
    screen.querySelector('details')!.hidden = true
  } else if (report?.phase === 'finished' || report?.phase === 'interrupted') {
    screen.querySelector('details')!.open = true
    const result = report.confirmed ? `Recommended streaming budget: ${report.confirmed} MiB.` : 'No stable budget was recorded.'
    const latest = report.budget ? ` Last trial: ${report.budget} MiB. Estimated loaded assets: ${report.loaded} MiB.` : ''
    const heap = report.heap === null ? '' : ` JS heap: ${report.heap} MiB.`
    const frame = report.frame === null ? '' : ` 95th-percentile frame: ${report.frame} ms.`
    const reason = report.phase === 'interrupted' ? 'The benchmark was interrupted. ' :
      report.outcome === 'ceiling' ? 'The test reached its selected ceiling. Capacity may be higher. ' :
      report.outcome === 'slow' ? 'The test stopped after several slow batches. ' : ''
    summary.textContent = reason + result + latest + heap + frame
    summary.hidden = false
    if (report.confirmed && (report.renderer === 'webgl' || webgpu)) {
      useBest.hidden = false
      const applyRecommended = () => {
        renderer.value = report.renderer
        textures.value = report.tier
        requestedReady = 'on'
        const value = String(report.confirmed)
        if (![...room.options].some(option => option.value === value)) room.add(new Option(value + ' MiB', value))
        room.value = value
        update()
      }
      useBest.onclick = applyRecommended
      if (report.phase === 'interrupted') applyRecommended()
    }
  }

  function compatible(tier: string, streamed: boolean) {
    const level = tier === 'auto' && !mobile ? (detected ??= autoTextures()) : tier
    return supportsWebGpuTier(level, streamed, mobile)
  }
  function resolvedEngine(tier: string, streamed: boolean) {
    if (renderer.value !== 'auto') return renderer.value
    return adapter && compatible(tier, streamed) ? 'webgpu' : 'webgl'
  }
  function checkPack(tier: string) {
    if (available.has(tier) || checking.has(tier)) return
    checking.add(tier)
    const controller = new AbortController()
    const stop = setTimeout(() => controller.abort(), 5000)
    void fetch('/ready/' + tier + '.json', { method: 'HEAD', signal: controller.signal }).catch(() => null).then(result => {
      clearTimeout(stop)
      checking.delete(tier)
      available.set(tier, !!result?.ok && !!result.headers.get('content-type')?.includes('json'))
      update()
    })
  }
  function update() {
    const tier = textures.value === 'auto' && !mobile ? (detected ??= autoTextures()) : textures.value
    const desktopAssets = tier === 'mid' || tier === 'high'
    ready.disabled = mobile || !desktopAssets || available.get(tier) === false
    ready.value = mobile ? 'on' : ready.disabled ? 'off' : requestedReady
    room.disabled = ready.disabled || ready.value !== 'on'
    field('radius').disabled = room.disabled
    field('box-distance').disabled = !mobile && room.disabled
    options.hidden = options.disabled = room.disabled
    startTest.disabled = mobile || (probing && renderer.value === 'auto')
    message.textContent = ''
    enter.disabled = probing && renderer.value === 'auto'
    if (mobile) {
      const choice = phoneSceneryTier(scenery.value)
      if (choice === 'low') {
        message.textContent = 'Phone scenery starts with Low textures. Mid and Ultra sharpen nearby surfaces as you play.'
      } else if (!available.has(choice)) {
        enter.disabled = true
        message.textContent = 'Checking the selected scenery pack...'
        checkPack(choice)
      } else if (!available.get(choice)) {
        enter.disabled = true
        message.textContent = 'That scenery pack is unavailable. Choose Phone scenery or try another pack.'
      } else {
        message.textContent = 'This scenery uses more memory and may close the tab. Recovery selects the next lower setting.'
      }
      return
    }
    const streamed = ready.value === 'on'
    const native = adapter && compatible(tier, streamed)
    automatic.textContent = probing ? 'Auto (checking)' : native ? 'Auto (WebGPU)' : 'Auto (WebGL)'
    if (detected) textures.options[0].textContent = 'Auto (' + ({ high: 'Ultra', mid: 'Mid', low: 'Low' })[detected] + ')'
    const hint = !webgpu && preference === 'webgpu' ? 'This browser does not offer WebGPU. Auto will use WebGL.' :
      !probing && renderer.value === 'auto' && !adapter ? 'No hardware WebGPU adapter was found. Auto will use WebGL.' :
      adapter && renderer.value === 'auto' && !compatible(tier, streamed) ? 'WebGPU at Mid needs Stream scenery. Auto will use WebGL with your current settings.' :
      adapter && renderer.value === 'webgl' && compatible(tier, streamed) ? 'This device supports WebGPU. Choose Auto to use it.' :
      !probing && renderer.value === 'webgpu' && !adapter ? 'The WebGPU check failed. You can still try it or select WebGL.' : ''
    rendererMessage.hidden = !hint
    rendererMessage.textContent = hint
    if (!desktopAssets) {
      message.textContent = 'Choose Mid or Ultra to select how scenery loads.'
      return
    }
    if (!available.has(tier)) {
      if (streamed) {
        enter.disabled = true
        message.textContent = 'Checking whether the scenery pack is available...'
      }
      checkPack(tier)
      return
    }
    if (!available.get(tier)) {
      message.textContent = 'No scenery pack is available for this quality. Your browser will assemble the city on this device.'
    }
  }
  form.addEventListener('change', event => {
    if (event.target === ready && !ready.disabled) requestedReady = ready.value
    if (event.target === textures || event.target === scenery) {
      recoverySafe = false
      recovery.hidden = true
    }
    update()
  })
  update()
  if (probing) void adapterAvailable().then(available => {
    adapter = available
    probing = false
    update()
  })

  function go(benchmark = false) {
    if (benchmark ? startTest.disabled : enter.disabled) return
    const next = new URL(location.href), selected = new URLSearchParams()
    const tier = benchmark && textures.value !== 'mid' && textures.value !== 'high' ? 'high' : textures.value
    const phoneChoice = mobile ? phoneSceneryTier(scenery.value) : 'low'
    const streamed = benchmark || phoneChoice !== 'low' || !ready.disabled && ready.value === 'on'
    const engine = resolvedEngine(tier, streamed)
    if (engine === 'webgpu' && !compatible(tier, streamed)) {
      message.textContent = 'For WebGPU, choose Low, Ultra, or Mid with Stream scenery. To keep this setting, choose WebGL.'
      return
    }
    for (const key of [...urlKeys, 'graphics', 'safe', 'graphics-retry', 'graphics-recovery', benchmarkParam]) next.searchParams.delete(key)
    selected.set('engine', engine)
    if (tier !== 'auto') selected.set('textures', tier)
    if (phoneChoice !== 'low') selected.set('phone-scenery', phoneChoice)
    if (recoverySafe) next.searchParams.set('safe', '1')
    if (streamed) selected.set('ready', 'on')
    else if (engine === 'webgpu') next.searchParams.delete('loading')
    const entry = options.querySelector<HTMLInputElement>('input:checked')!.value
    if (!benchmark && streamed && entry !== 'stream') selected.set('arrival', entry)
    if (!benchmark && streamed && room.value !== 'auto') selected.set('memory-target', room.value)
    if (streamed && field('radius').value !== 'auto') selected.set('radius', field('radius').value)
    if ((streamed || mobile) && field('box-distance').value !== 'auto') selected.set('box-distance', field('box-distance').value)
    for (const key of ['resolution', 'frames', 'distance']) if (field(key).value !== 'auto') selected.set(key, field(key).value)
    for (const [key, value] of selected) next.searchParams.set(key, value)
    if (benchmark) {
      if (!queueBenchmark(engine === 'webgpu' ? 'webgpu' : 'webgl', tier === 'mid' ? 'mid' : 'high')) {
        message.textContent = 'This browser has blocked the storage needed to keep benchmark checkpoints.'
        return
      }
      next.searchParams.set(benchmarkParam, 'on')
    } else {
      // Confirming the setup consumes the crash markers before the next launch.
      try {
        for (const key of ['loading-textures', 'walking-graphics', 'loading-phone-scenery']) sessionStorage.removeItem(key)
        if (tier !== 'auto') sessionStorage.removeItem('texture-limit')
      } catch { /* Optional. */ }
      // The URL and crash report say what actually starts. Remember the choice
      // separately so Auto can adapt when the hardware or asset set changes.
      selected.set('engine', renderer.value)
      // A missing pack may force assembly for this launch. Preserve the player's choice for next time.
      if (!mobile) selected.set('ready', requestedReady)
      saveGraphics(selected)
      next.searchParams.set('graphics', 'play')
    }
    location.replace(next.href)
  }
  form.onsubmit = event => { event.preventDefault(); go() }
  startTest.onclick = () => go(true)
  status.hidden = true
  screen.hidden = false
  renderer.focus({ preventScroll: true })
  return true
}

export function graphicsSetupLink() {
  const link = document.querySelector<HTMLAnchorElement>('#graphics-setup-link')!
  const url = new URL(location.href)
  if (url.searchParams.get('graphics') === 'play' && readGraphics().get('engine') === 'auto') {
    url.searchParams.set('engine', 'auto')
  }
  url.searchParams.set('graphics', 'setup')
  link.href = url.href
}

export function showGpuMemory(budget?: number, limit?: number) {
  const memory = document.querySelector<HTMLElement>('#gpu-memory-status')!
  const tested = memory.querySelector<HTMLElement>('[data-tested-memory]')!
  const streaming = memory.querySelector<HTMLOutputElement>('[data-streaming-memory]')!
  const result = benchmarkResult()
  const allocation = result?.samples?.at(-1)?.loaded
  tested.hidden = !allocation
  if (allocation) {
    const recommendation = result?.confirmed ? `, ${result.confirmed} MiB recommended` : ''
    tested.textContent = `Last benchmark: ${allocation} MiB estimated${recommendation}`
  }
  streaming.hidden = budget === undefined
  if (budget !== undefined) {
    streaming.textContent = `Streaming budget: ${Math.round(budget)} MiB` + (limit ? ` / ${limit} MiB ceiling` : '')
  }
}
