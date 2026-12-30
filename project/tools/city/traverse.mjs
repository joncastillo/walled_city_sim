// Run from both the offline check and the playable scene capture.
// Fail at the first blocked step in each direction. Never move through a wall.
export function traverse({ paths, takeStep, openAt, walkingHeight, ceilingAt, drive, keeper }, step = .024) {
  const checks = []
  for (const { id,at } of paths) for (const sign of [1,-1]) {
    const start = sign === 1 ? 0 : at.length-2
    const pos = { x:at[start], z:at[start+1], y:.006 }
    const row = { id, sign, steps:0, distance:0, status:'clear' }
    checks.push(row)
    function stop(reason) {
      Object.assign(row, { status:reason,at:[pos.x,pos.y,pos.z] })
    }
    if (!openAt(pos.x,pos.z,.21,pos.y)) { stop('closed start'); continue }
    route: for (let i=start+2*sign; i>=0 && i<at.length; i+=2*sign) {
      const delta = Math.hypot(at[i]-pos.x,at[i+1]-pos.z)
      if (delta < .000001) continue
      const n = Math.ceil(delta/step)
      for (let j=0; j<n; j++) {
        const dx = (at[i]-pos.x)/(n-j), dz = (at[i+1]-pos.z)/(n-j)
        const x = pos.x+dx, z = pos.z+dz
        takeStep(pos,{x:dx,z:dz},openAt,drive,keeper)
        const next = walkingHeight(pos.x,pos.z,pos.y)
        if (Math.hypot(x-pos.x,z-pos.z)>1e-6) {
          stop('obstruction')
          row.requested = [x,z]
          break route
        }
        if (!Number.isFinite(next) || Math.abs(next-pos.y)>.09) { stop('step'); break route }
        if (ceilingAt(pos.x,pos.z,next)-next < 2.1) { stop('ceiling'); break route }
        pos.y = next
        row.steps++
        row.distance += delta/n
      }
    }
    row.distance = Math.round(row.distance*1000)/1000
  }
  return checks
}
