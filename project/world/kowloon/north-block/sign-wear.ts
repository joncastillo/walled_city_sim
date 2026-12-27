import { random } from '../../../../engine/objects'

// Damage painted over a road board after its face has arrived, so that no two boards age alike.
// Pictures are keyed by the board's painting name. All of it is inferred, not copied from a photograph.
export type Wear = 'peel' | 'rust' | 'damp' | 'bleach' | 'bill' | 'soot' | 'split' | 'patch'
export const signWear: Record<string, [Wear, number][]> = {
  'sign-4flat': [['bleach', 161], ['patch', 162]],
  'sign-3tall': [['split', 151], ['damp', 152]],
  'sign-3flat': [['peel', 141], ['rust', 142]],
  'sign-2tall': [['soot', 131], ['bill', 132]],
  'sign-2flat': [['damp', 121], ['split', 122]],
  'sign-1flat': [['rust', 111], ['bleach', 112]],
  'sign-13tall': [['patch', 101], ['peel', 102]],
  'sign-13flat': [['bill', 91], ['damp', 92]],
  'sign-12tall': [['rust', 81], ['soot', 82]],
  'sign-12flat': [['peel', 71], ['split', 72]],
  'sign-11tall': [['damp', 61], ['bill', 62]],
  'sign-11flat': [['patch', 51], ['soot', 52]],
  'sign-10tall': [['bleach', 41], ['peel', 42]],
  'sign-10flat': [['split', 31], ['rust', 32]],
  'sign-0tall': [['peel', 21], ['damp', 22]],
  'sign-0flat': [['soot', 11], ['rust', 12]],
}

export function wearBoard(canvas: HTMLCanvasElement, name: string) {
  const c = canvas.getContext('2d')!, w = canvas.width, h = canvas.height, unit = Math.min(w, h)
  for (const [kind, seed] of signWear[name] ?? []) {
    const r = random(seed)
    // A ragged blot: the shape of flaked paint and torn paper.
    const blot = (x: number, y: number, size: number, stretch = 1) => {
      c.beginPath()
      for (let k = 0; k < 17; k++) {
        const a = k / 17 * Math.PI * 2, far = size * (.45 + r() * .75)
        c.lineTo(x + Math.cos(a) * far * stretch, y + Math.sin(a) * far)
      }
      c.closePath()
    }
    c.save()
    if (kind === 'peel') for (let i = 0; i < 9; i++) {
      // Flakes start at the edges. Bare grey board shows, with a lit curl along the lower side.
      const edge = r() < .5, x = edge ? r() * w : r() < .5 ? r() * unit * .2 : w - r() * unit * .2
      const y = edge ? (r() < .5 ? r() * unit * .16 : h - r() * unit * .16) : r() * h, size = unit * (.04 + r() * .11)
      blot(x, y + unit * .012, size, 1.3); c.fillStyle = '#efe8d2'; c.fill()
      blot(x, y, size * .92, 1.3); c.fillStyle = r() < .5 ? '#6e6455' : '#544b3d'; c.fill()
    }
    if (kind === 'rust') for (let i = 0; i < 9; i++) {
      const x = r() * w, y = r() < .7 ? r() * unit * .1 : h * r() * .6, long = h * (.12 + r() * .5), wide = unit * (.012 + r() * .035)
      const run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, 'rgba(124,54,18,.9)'); run.addColorStop(1, 'rgba(124,54,18,0)')
      c.fillStyle = run; c.fillRect(x, y, wide, long)
      blot(x + wide / 2, y, wide * 1.6); c.fillStyle = '#6b2f12d0'; c.fill()
    }
    if (kind === 'damp') {
      const tide = h * (.62 + r() * .14)
      const rise = c.createLinearGradient(0, tide, 0, h)
      rise.addColorStop(0, 'rgba(48,40,24,.32)'); rise.addColorStop(1, 'rgba(30,26,16,.72)')
      c.beginPath(); c.moveTo(0, h)
      for (let x = 0; x <= w; x += w / 16) c.lineTo(x, tide + (r() - .5) * h * .12)
      c.lineTo(w, h); c.fillStyle = rise; c.fill()
      for (let i = 0; i < 160; i++) { c.fillStyle = 'rgba(22,28,14,' + (.2 + r() * .5) + ')'; blot(r() * w, h - r() ** 2 * h * .3, unit * (.006 + r() * .02)); c.fill() }
    }
    if (kind === 'bleach') {
      const x = w * (.2 + r() * .6), y = h * (.2 + r() * .4), reach = Math.max(w, h) * .55
      const sun = c.createRadialGradient(x, y, 0, x, y, reach)
      sun.addColorStop(0, 'rgba(236,228,204,.55)'); sun.addColorStop(1, 'rgba(236,228,204,0)')
      c.fillStyle = sun; c.fillRect(0, 0, w, h)
    }
    if (kind === 'bill') {
      // The torn remains of a pasted bill in one corner.
      const bw = unit * .42, bh = unit * .5, x = r() < .5 ? unit * .05 : w - bw - unit * .05, y = h - bh - unit * .03
      c.translate(x + bw / 2, y + bh / 2); c.rotate((r() - .5) * .3)
      blot(0, 0, bw * .55); c.fillStyle = r() < .5 ? '#d8c9a0' : '#c98f7c'; c.fill(); c.clip()
      c.fillStyle = '#3a2c20b0'
      for (let k = -4; k < 4; k++) c.fillRect(-bw * .35, k * bh * .1, bw * (.3 + r() * .4), bh * .035)
    }
    if (kind === 'soot') {
      const fall = c.createLinearGradient(0, 0, 0, h * .45)
      fall.addColorStop(0, 'rgba(20,16,10,.7)'); fall.addColorStop(1, 'rgba(20,16,10,0)')
      c.fillStyle = fall; c.fillRect(0, 0, w, h * .45)
      for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(24,19,12,' + (.14 + r() * .28) + ')'; c.fillRect(r() * w, 0, 1 + r() * unit * .02, h * (.1 + r() * .6)) }
    }
    if (kind === 'split') {
      // The boards under the paint have shrunk apart along the grain.
      const along = w >= h
      for (let i = 1; i < 3; i++) {
        let at = (along ? h : w) * (i / 3 + (r() - .5) * .08)
        c.beginPath()
        for (let s = 0; s <= 24; s++) {
          at += (r() - .5) * unit * .025
          if (along) c.lineTo(w * s / 24, at); else c.lineTo(at, h * s / 24)
        }
        c.strokeStyle = '#241a10e0'; c.lineWidth = Math.max(1.5, unit * .018); c.stroke()
        c.translate(1.5, 1.5); c.strokeStyle = '#f0e6cc70'; c.lineWidth = 1; c.stroke(); c.translate(-1.5, -1.5)
      }
    }
    if (kind === 'patch') {
      // A tin sheet nailed over a rotten end.
      const along = w >= h, pw = along ? w * .05 : w, ph = along ? h : h * .045
      const x = along ? w - pw : 0, y = h - ph
      c.globalAlpha = .9; c.fillStyle = '#77756a'; c.fillRect(x, y, pw, ph); c.globalAlpha = 1
      for (let i = 0; i < 60; i++) { c.fillStyle = r() < .5 ? '#b9b8ae55' : '#5a2f1666'; blot(x + r() * pw, y + r() * ph, unit * (.01 + r() * .04)); c.fill() }
      c.fillStyle = '#2b2318'
      for (const [u, v] of [[.12, .12], [.88, .12], [.12, .88], [.88, .88]]) { c.beginPath(); c.arc(x + pw * u, y + ph * v, unit * .025, 0, 7); c.fill() }
    }
    c.restore()
  }
}
