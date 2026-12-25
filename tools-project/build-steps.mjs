// Step names, timings and progress bars for the bake and release scripts.
const started = Date.now()

export const clock = (since = started) => {
  const s = Math.round((Date.now() - since) / 1000)
  return Math.floor(s / 60) + 'm' + String(s % 60).padStart(2, '0') + 's'
}

export const bar = share => {
  const done = Math.round(Math.max(0, Math.min(1, share || 0)) * 24)
  return '[' + '#'.repeat(done) + '.'.repeat(24 - done) + ']'
}

export function step(number, total, words) {
  console.log('\n' + bar((number - 1) / total) + ' Step ' + number + ' of ' + total + ': ' + words + ' (' + clock() + ' so far)')
}

// Says every few seconds what the page is doing: files fetched while it loads, then the game's own loading bar.
// Returns a function that stops the reports.
export function watchPage(page, every = 10000) {
  const since = Date.now(), waiting = new Set()
  let loaded = 0, failed = 0
  page.on('request', request => waiting.add(request))
  page.on('requestfinished', request => { waiting.delete(request); loaded++ })
  page.on('requestfailed', request => { waiting.delete(request); failed++ })
  page.on('pageerror', error => console.log('  page error: ' + error.message.slice(0, 200)))
  const timer = setInterval(async () => {
    // The page does not answer while it is busy, so never wait long for it.
    const game = await Promise.race([
      page.evaluate(() => {
        const meter = document.querySelector('#startup progress'), label = document.querySelector('#startup span')
        return meter ? { share: meter.value / (meter.max || 100), words: label?.textContent ?? '' } : null
      }).catch(() => null),
      new Promise(done => setTimeout(done, 2000, null)),
    ])
    const last = [...waiting].at(-1)?.url().split('?')[0].split('/').slice(-2).join('/')
    console.log('  ' + clock(since) + '  ' + (game ? bar(game.share) + ' ' + game.words.trim().slice(0, 60) + '  ' : '') +
      loaded + ' files loaded, ' + waiting.size + ' waiting' + (failed ? ', ' + failed + ' failed' : '') + (last ? ' (' + last + ')' : ''))
  }, every)
  return () => clearInterval(timer)
}
