// Turns what speed-walk.mjs recorded into numbers. A frame is { at, gap, script, place }: when it began and how long it
// showed and its code ran, in milliseconds of the page's clock, and where she stood.

export const partOf = ([x, y, z]) => y > .6 ? (x < -1 && z < -5 ? 'Kwong Wing upstairs' : "Mei's stairs and floors")
  : x > 1.2 ? 'street' : x > -1.2 ? 'alley' : 'ground floor inside'

const share = (sorted, part) => sorted.length ? +sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * part))].toFixed(0) : 0

// Only frames in which she moved count.
export function byPlace(frames) {
  const parts = {}
  for (const [i, frame] of frames.entries()) {
    const last = frames[i - 1]
    if (!last || Math.hypot(...frame.place.map((v, k) => v - last.place[k])) < .0005) continue
    ;(parts[partOf(frame.place)] ??= []).push(frame.gap)
  }
  return Object.fromEntries(Object.entries(parts).map(([part, gaps]) => {
    gaps.sort((a, b) => a - b)
    return [part, { frames: gaps.length, usual: share(gaps, .5), slow: share(gaps, .95), worst: share(gaps, 1) }]
  }))
}

// Frames whose own code ran much longer than in the frames around them.
export function freezes(frames, extra = 60) {
  return frames.filter((frame, i) => {
    const around = frames.slice(Math.max(0, i - 8), i + 9).map(f => f.script).sort((a, b) => a - b)
    return frame.script > around[around.length >> 1] + extra
  })
}

// What a processor profile of Chrome says about the time between two moments of the page's clock.
// 'mark' names a function that ran once, and 'markAt' is when it began, so the two clocks can be laid together.
export function profileReader(profile, mark, markAt) {
  const nodes = new Map(profile.nodes.map(node => [node.id, node])), parent = new Map()
  for (const node of profile.nodes) for (const child of node.children ?? []) parent.set(child, node.id)
  const nameOf = node => node.callFrame.functionName || '(no name) line ' + node.callFrame.lineNumber
  const pathOf = id => { const path = []; for (let node = nodes.get(id); node; node = nodes.get(parent.get(node.id))) path.unshift(nameOf(node)); return path }
  const paths = new Map(profile.nodes.map(node => [node.id, pathOf(node.id)]))
  let time = profile.startTime
  const times = profile.timeDeltas.map(delta => (time += delta) / 1000)
  const first = profile.samples.findIndex(id => paths.get(id).includes(mark))
  if (first < 0) throw Error('The profile does not hold ' + mark)
  const shift = markAt - times[first]
  return (from, to, top = 6) => {
    const own = {}, all = {}
    let ms = 0
    for (const [i, id] of profile.samples.entries()) {
      const at = times[i] + shift
      if (at < from || at > to) continue
      const spent = profile.timeDeltas[i] / 1000, path = paths.get(id)
      ms += spent
      own[path.at(-1)] = (own[path.at(-1)] ?? 0) + spent
      for (const name of new Set(path.slice(1))) all[name] = (all[name] ?? 0) + spent
    }
    const most = table => Object.entries(table).sort((a, b) => b[1] - a[1]).slice(0, top).map(([name, spent]) => name + ' ' + spent.toFixed(0))
    return { ms: +ms.toFixed(0), own: most(own), within: most(all) }
  }
}
