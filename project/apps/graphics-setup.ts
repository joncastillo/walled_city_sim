import { beginBenchmark, benchmarkParam, benchmarkResult, queueBenchmark, runGraphicsBenchmark } from './graphics-benchmark'
import { readGraphics, saveGraphics, smallTouchDevice } from '../../engine/graphics-preferences'

const keys = ['engine', 'textures', 'ready', 'room', 'resolution', 'frames'] as const
const urlKeys = [...keys, 'memory-target', 'arrival']
const desktopOnly = ['ready', 'room', 'memory-target', 'arrival']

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
  if (!setup && !test && !interrupted && (mobile || diagnostic)) {
    if (mobile && !diagnostic) {
      for (const key of urlKeys) if (!params.has(key) && previous.has(key)) params.set(key, previous.get(key)!)
      history.replaceState(history.state, '', url.href)
    }
    return false
  }

  const screen = document.querySelector<HTMLElement>('#graphics-setup')!
  const form = screen.querySelector<HTMLFormElement>('form')!
  const field = (name: string) => form.elements.namedItem(name) as HTMLSelectElement
  const message = screen.querySelector<HTMLElement>('[data-graphics-message]')!
  const summary = screen.querySelector<HTMLElement>('[data-benchmark-result]')!
  const useBest = screen.querySelector<HTMLButtonElement>('[data-use-benchmark]')!
  const startTest = screen.querySelector<HTMLButtonElement>('[data-start-benchmark]')!
  const renderer = field('engine'), textures = field('textures'), ready = field('ready'), room = field('room')
  const enter = form.querySelector<HTMLButtonElement>('button[type=submit]')!
  const options = form.querySelector<HTMLFieldSetElement>('.arrival-choice')!
  const arrival = params.get('arrival') ?? previous.get('arrival')
  for (const choice of options.querySelectorAll('input')) if (choice.value === arrival) choice.checked = true
  const report = benchmarkResult()
  const webgpu = 'gpu' in navigator && !!navigator.gpu
  renderer.options[1].disabled = !webgpu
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
  let requestedReady = ready.value
  if (mobile) {
    ready.options[1].textContent = 'Phone scenery'
    room.closest('label')!.hidden = true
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

  function update() {
    const tier = textures.value
    const desktopAssets = textures.value === 'mid' || textures.value === 'high'
    ready.disabled = mobile || !desktopAssets || available.get(tier) === false
    ready.value = mobile ? 'on' : ready.disabled ? 'off' : requestedReady
    room.disabled = ready.disabled || ready.value !== 'on'
    options.hidden = options.disabled = room.disabled
    startTest.disabled = mobile
    message.textContent = ''
    enter.disabled = false
    if (mobile) {
      message.textContent = tier === 'high' ? 'Ultra sharpens nearby surfaces up to 2048 pixels. It uses more memory and may close the tab. Choose Auto to go back.' :
        tier === 'mid' ? 'Mid sharpens nearby surfaces up to 1024 pixels while you walk.' :
        'The city streams in small pieces. Try Mid or Ultra for sharper surfaces.'
      return
    }
    if (!desktopAssets) return
    if (!available.has(tier)) {
      enter.disabled = ready.value === 'on'
      if (enter.disabled) message.textContent = 'Checking prebuilt scenery...'
      if (checking.has(tier)) return
      checking.add(tier)
      const controller = new AbortController()
      const stop = setTimeout(() => controller.abort(), 5000)
      void fetch('/ready/' + tier + '.json', { method: 'HEAD', signal: controller.signal }).catch(() => null).then(result => {
        clearTimeout(stop)
        checking.delete(tier)
        available.set(tier, !!result?.ok && !!result.headers.get('content-type')?.includes('json'))
        if (tier === textures.value) update()
      })
      return
    }
    if (!available.get(tier)) {
      message.textContent = 'This device will build the scene at your selected quality. The first load may take longer.'
    }
  }
  form.addEventListener('change', event => {
    if (event.target === ready && !ready.disabled) requestedReady = ready.value
    update()
  })
  update()

  function go(benchmark = false) {
    if (!benchmark && enter.disabled) return
    const next = new URL(location.href), selected = new URLSearchParams()
    const tier = benchmark && textures.value !== 'mid' && textures.value !== 'high' ? 'high' : textures.value
    const streamed = benchmark || !ready.disabled && ready.value === 'on'
    if (!mobile && renderer.value === 'webgpu' && !streamed && tier !== 'low' && tier !== 'high') {
      message.textContent = 'For WebGPU, choose Low, Ultra or prebuilt Mid. To keep this setting, choose WebGL.'
      return
    }
    for (const key of [...urlKeys, 'graphics', 'safe', benchmarkParam]) next.searchParams.delete(key)
    selected.set('engine', renderer.value)
    if (tier !== 'auto') selected.set('textures', tier)
    if (streamed) selected.set('ready', 'on')
    else if (tier === 'high' && renderer.value === 'webgpu') next.searchParams.delete('loading')
    const entry = options.querySelector<HTMLInputElement>('input:checked')!.value
    if (!benchmark && streamed && entry !== 'stream') selected.set('arrival', entry)
    if (!benchmark && streamed && room.value !== 'auto') selected.set('memory-target', room.value)
    for (const key of ['resolution', 'frames']) if (field(key).value !== 'auto') selected.set(key, field(key).value)
    for (const [key, value] of selected) next.searchParams.set(key, value)
    if (benchmark) {
      if (!queueBenchmark(renderer.value === 'webgpu' ? 'webgpu' : 'webgl', tier === 'mid' ? 'mid' : 'high')) {
        message.textContent = 'This browser has blocked the storage needed to keep benchmark checkpoints.'
        return
      }
      next.searchParams.set(benchmarkParam, 'on')
    } else {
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
