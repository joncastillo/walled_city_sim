// A demonstration clock. Each slot stands for both sides of one stretch of lane.
// The real player's memory budget and frame times vary by device.
export function laneLoading(length, start) {
  const ready = new Set()
  const queue = new Map()
  let previous = start, direction = 1
  for (let i = start - 1; i <= start + 2; i++) ready.add(i)

  function sample(position, now) {
    if (position !== previous) direction = Math.sign(position - previous)
    previous = position
    const here = Math.round(position)
    const near = [here, here + direction, here - direction]
    const ahead = here + direction * 2
    const wanted = [...near, ahead].filter(i => i >= 0 && i < length)
    for (const i of ready) if (!wanted.includes(i)) ready.delete(i)
    for (const [i, finish] of queue) {
      if (!wanted.includes(i)) queue.delete(i)
      else if (finish <= now) {
        ready.add(i)
        queue.delete(i)
      }
    }
    // A jump can outrun the prefetch. New work nearest the walker comes first.
    let finish = now + 520
    for (const i of wanted) {
      if (ready.has(i)) continue
      const due = Math.min(finish, queue.get(i) ?? Infinity)
      queue.set(i, due)
      finish = due + 195
    }
    const states = Array.from({ length }, (_, i) => {
      if (i === ahead) return 'ahead'
      if (ready.has(i)) return 'nearby'
      if (queue.has(i)) return 'pending'
      return ''
    })
    return { here, states, next: Math.min(...queue.values()) }
  }
  return sample
}
