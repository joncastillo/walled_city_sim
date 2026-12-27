// Draws covers.webp, the magazine covers of the news stand: node <this file> (dev server running on port 5190,
// for the brush face). Sixteen front covers and four back-cover advertisements, each 192 by 256 pixels for a
// magazine of 21 cm by 28 cm, five to a row on a sheet of 1024. EVERY TITLE, FACE, BRAND AND PRICE IS INVENTED.
// This is a flat guide: the layout, words and colours are right; the owner's PC repaints it as printed photographs.
// The faces are portraits.webp (the game's own figures under studio lights) and the car is the zone's red taxi,
// photographed in the single-object preview (cover-photo-taxi.webp).
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const data = name => 'data:image/webp;base64,' + readFileSync(join(here, name)).toString('base64')

async function draw({ portraits, taxi }) {
  await document.fonts.add(await new FontFace('SignBrushEstate', 'url(/fonts/signs-brush-estate.woff2)').load())
  const load = src => new Promise(done => { const im = new Image(); im.onload = () => done(im); im.src = src })
  const faces = await load(portraits), car = await load(taxi)
  const W = 192, H = 256, BRUSH = '"SignBrushEstate", "DFKai-SB", "KaiTi", serif', SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif'
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')
  let seed = 1989
  const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296
  c.fillStyle = '#ddd8c8'; c.fillRect(0, 0, 1024, 1024)
  c.textBaseline = 'middle'
  const text = (words, x, y, size, color, o = {}) => {
    c.font = (o.weight ?? 700) + ' ' + size + 'px ' + (o.face ?? BRUSH); c.textAlign = o.align ?? 'center'
    if (o.edge) { c.strokeStyle = o.edge; c.lineWidth = o.edgeWide ?? 3; c.lineJoin = 'round'; c.strokeText(words, x, y, o.fit) }
    c.fillStyle = color; c.fillText(words, x, y, o.fit)
  }
  const upright = (words, x, y, size, color, o = {}) => [...words].forEach((ch, i) => text(ch, x, y + i * size * 1.05, size, color, o))
  const glow = (rgb, x, y, rx, ry, strength) => {
    c.save(); c.translate(x, y); c.scale(1, ry / rx)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(${rgb},${strength})`); g.addColorStop(1, `rgba(${rgb},0)`)
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 7); c.fill(); c.restore()
  }
  const fall = (x, y, w, h, stops) => { const g = c.createLinearGradient(0, y, 0, y + h); stops.forEach(([at, col]) => g.addColorStop(at, col)); c.fillStyle = g; c.fillRect(x, y, w, h) }
  // A studio portrait: the sitter cut from the sheet over a lit backdrop. Portraits are 128 by 172, five to a row.
  const sitter = (n, x, y, scale = 1.5, dx = 0, dy = 0) => c.drawImage(faces, (n % 5) * 128, Math.floor(n / 5) * 172, 128, 172, x + dx, y + H - 172 * scale + dy, 128 * scale, 172 * scale)
  const backdrop = (x, y, ground) => { c.fillStyle = ground; c.fillRect(x, y, W, H); glow('255,255,255', x + 105, y + 120, 120, 110, .42); fall(x, y + 130, W, H - 130, [[0, 'rgba(20,14,10,0)'], [1, 'rgba(20,14,10,.4)']]) }
  // Cover lines: short promises down one side, each on its own line.
  const lines = (list, x, y, size, color, o = {}) => list.forEach((words, i) => text(words, x, y + i * size * 1.45, size, i % 2 && o.second ? o.second : color, { align: o.align ?? 'left', edge: o.edge, edgeWide: 2.5 }))
  const burst = (x, y, rad, words, ground = '#f0d43c', ink = '#b3221a') => {
    c.fillStyle = ground; c.beginPath(); for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; c.lineTo(x + Math.cos(a) * (k % 2 ? rad * .72 : rad), y + Math.sin(a) * (k % 2 ? rad * .72 : rad)) } c.fill()
    text(words, x, y + 1, rad * .8, ink)
  }
  const foot = (i, x, y, ink, edge) => { text('\u7b2c' + (112 + i * 7) + '\u671f', x + 8, y + H - 13, 13, ink, { align: 'left', edge }); text('$' + (3 + i % 4), x + W - 10, y + H - 14, 20, ink, { face: SANS, align: 'right', edge }) }

  // [title, ground, ink, cover lines, how the picture is made]
  const covers = [
    ['\u9280\u6cb3\u756b\u5831', '#c2342c', '#f6e7a2', ['\u65b0\u7247\u958b\u93e1', '\u5f71\u540e\u5c08\u8a2a', '\u6b4c\u661f\u8fd1\u6cc1'], 'face', 0],
    ['\u5bb6\u5ead\u5929\u5730', '#e5b93a', '#7a1c14', ['\u590f\u65e5\u6e6f\u6c34', '\u6301\u5bb6\u5999\u6cd5', '\u6bdb\u8863\u7de8\u7e54'], 'face', 1],
    ['\u5c0f\u7ae5\u5929\u5730', '#3f8fc4', '#fff3c2', ['\u586b\u8272\u904a\u6232', '\u6545\u4e8b\u9023\u8f09', '\u667a\u529b\u6e2c\u9a57'], 'face', 6],
    ['\u6b66\u6797\u5947\u4fe0\u50b3', '#2c2a36', '#e9c04a', ['\u8840\u6230\u5b64\u5cf0', '\u7b2c\u56db\u5341\u4e8c\u56de'], 'face', 7],
    ['\u96fb\u8996\u4e00\u9031', '#d9578a', '#fdf5dc', ['\u7bc0\u76ee\u5168\u8868', '\u5287\u96c6\u9810\u544a', '\u85dd\u54e1\u52d5\u614b'], 'set', 4],
    ['\u9e97\u4eba', '#e8e2d2', '#b3221a', ['\u79cb\u51ac\u6642\u88dd', '\u7f8e\u5bb9\u5fc3\u5f97', '\u9aee\u578b\u65b0\u6b3e'], 'face', 2],
    ['\u6f2b\u756b\u8857', '#f0d43c', '#1d1b17', ['\u641e\u7b11\u56db\u683c', '\u9577\u7bc7\u9023\u8f09'], 'comic'],
    ['\u8eca\u8ff7', '#27507c', '#f2f0e6', ['\u65b0\u8eca\u8a66\u99d5', '\u7684\u58eb\u53f8\u6a5f\u8ac7', '\u4fdd\u990a\u9808\u77e5'], 'car'],
    ['\u99ac\u5834\u5feb\u7dda', '#2f7a4a', '#f6e7a2', ['\u591c\u99ac\u9810\u6e2c', '\u7df4\u99ac\u5e2b\u5c08\u8a2a', '\u6668\u64cd\u5831\u544a'], 'horse'],
    ['\u5f71\u8ff7\u4e4b\u53cb', '#7a2c6a', '#f6e7a2', ['\u5de8\u661f\u5f69\u7167', '\u7247\u5834\u76f4\u64ca'], 'face', 3],
    ['\u5947\u60c5\u5c0f\u8aaa', '#b8502a', '#fdf5dc', ['\u5348\u591c\u4f86\u5ba2', '\u9577\u7bc7\u611b\u60c5'], 'face', 4],
    ['\u7121\u7dda\u96fb\u6280\u8853', '#4a5a66', '#f0d43c', ['\u81ea\u88fd\u6536\u97f3\u6a5f', '\u96fb\u8def\u5716\u89e3', '\u5929\u7dda\u5165\u9580'], 'circuit'],
    ['\u529f\u592b\u5c0f\u5b50', '#c2342c', '#1d1b17', ['\u64c2\u53f0\u722d\u9738', '\u65b0\u4e00\u96c6'], 'face', 8],
    ['\u7d05\u8c46\u6587\u85dd', '#8a1f2a', '#f6e7a2', ['\u77ed\u7bc7\u5c0f\u8aaa', '\u65b0\u8a69\u9078', '\u6563\u6587'], 'face', 5],
    ['\u91e3\u9b5a\u6a02', '#3a8a8a', '#fdf5dc', ['\u897f\u8ca2\u91e3\u5834', '\u9b5a\u990c\u79d8\u65b9', '\u6f6e\u6c50\u8868'], 'sea'],
    ['\u65b0\u77e5\u6708\u520a', '#16213a', '#f2e9c8', ['\u96fb\u8166\u5165\u9580', '\u592a\u7a7a\u63a2\u7d22', '\u79d1\u5b78\u554f\u7b54'], 'space'],
  ]
  covers.forEach(([title, ground, ink, promises, kind, shot], i) => {
    const x = (i % 5) * W, y = Math.floor(i / 5) * H, mx = x + W / 2
    const dark = ink === '#1d1b17' || ink === '#7a1c14' || ink === '#b3221a', edge = dark ? 'rgba(255,250,235,.75)' : 'rgba(20,14,10,.7)'
    c.save(); c.beginPath(); c.rect(x, y, W, H); c.clip()
    if (kind === 'face') {
      backdrop(x, y, ground)
      // Full figures (the fighters) stand smaller; heads fill the page.
      if (shot >= 7) sitter(shot, x + 18, y, 1.28); else sitter(shot, x, y, 1.5, shot === 5 ? -6 : 0, 6)
      fall(x, y + H - 60, W, 60, [[0, 'rgba(20,14,10,0)'], [1, 'rgba(20,14,10,.5)']])
    } else if (kind === 'car') {
      // A road test photograph: the car fills the lower page under a pale sky.
      fall(x, y, W, H, [[0, '#27507c'], [.3, '#6f93b8'], [.52, '#c9d3d8'], [.55, '#77746c'], [1, '#4f4c46']])
      c.drawImage(car, 40, 0, 300, 306, x - 14, y + 58, 220, 224)
      fall(x, y, W, 86, [[0, '#27507c'], [.7, 'rgba(39,80,124,.85)'], [1, 'rgba(39,80,124,0)']])
    } else if (kind === 'sea') {
      // An angler on the rocks against the evening sea.
      fall(x, y, W, H, [[0, '#2f7f86'], [.3, '#e2b56a'], [.46, '#f3dfa6'], [.47, '#2d6f80'], [1, '#12313f']])
      glow('255,244,200', mx + 30, y + 112, 34, 34, .95)
      for (let k = 0; k < 46; k++) { const gy = y + 124 + r() * 110, wide = (6 + r() * 30) * (gy - y - 110) / 90; c.fillStyle = `rgba(255,236,180,${.12 + r() * .3})`; c.fillRect(mx + 30 - wide / 2 + (r() - .5) * 26, gy, wide, 1.5) }
      c.fillStyle = '#0d1a1e'; c.beginPath(); c.moveTo(x, y + H); c.lineTo(x, y + 186); c.quadraticCurveTo(x + 30, y + 170, x + 62, y + 184); c.quadraticCurveTo(x + 86, y + 196, x + 96, y + 226); c.lineTo(x + 120, y + H); c.fill()
      // The man: legs, trunk, hat, and the rod bending out to its line.
      c.strokeStyle = '#0d1a1e'; c.lineCap = 'round'; c.lineWidth = 7; c.beginPath(); c.moveTo(x + 40, y + 178); c.lineTo(x + 42, y + 150); c.stroke()
      c.lineWidth = 10; c.beginPath(); c.moveTo(x + 42, y + 150); c.lineTo(x + 44, y + 128); c.stroke()
      c.beginPath(); c.arc(x + 45, y + 117, 6, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + 45, y + 113, 13, 3, 0, 0, 7); c.fill()
      c.lineWidth = 4; c.beginPath(); c.moveTo(x + 44, y + 132); c.lineTo(x + 60, y + 140); c.stroke()
      c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 56, y + 142); c.quadraticCurveTo(x + 110, y + 96, x + 162, y + 84); c.stroke()
      c.lineWidth = .7; c.beginPath(); c.moveTo(x + 162, y + 84); c.lineTo(x + 166, y + 168); c.stroke()
    } else if (kind === 'horse') {
      // The turf, the far rail and stand, and a horse at full stretch with its rider.
      fall(x, y, W, H, [[0, '#2f7a4a'], [.36, '#9fb7a2'], [.44, '#c9ccb8'], [.5, '#4f8a4a'], [1, '#2a5a2c']])
      c.fillStyle = 'rgba(60,70,66,.55)'; c.fillRect(x, y + 96, W, 14); c.fillStyle = '#e9e4d2'; c.fillRect(x, y + 120, W, 2.5); for (let px = x + 6; px < x + W; px += 22) c.fillRect(px, y + 120, 2, 12)
      const hx = mx - 4, hy = y + 150, coat = '#4a2c18'
      c.fillStyle = coat; c.beginPath(); c.ellipse(hx, hy, 44, 17, -.06, 0, 7); c.fill()
      c.beginPath(); c.moveTo(hx + 30, hy - 12); c.quadraticCurveTo(hx + 52, hy - 34, hx + 70, hy - 34); c.lineTo(hx + 80, hy - 24); c.lineTo(hx + 72, hy - 18); c.quadraticCurveTo(hx + 54, hy - 12, hx + 40, hy + 6); c.fill()
      c.beginPath(); c.moveTo(hx + 66, hy - 34); c.lineTo(hx + 69, hy - 42); c.lineTo(hx + 73, hy - 33); c.fill()
      c.strokeStyle = coat; c.lineCap = 'round'; c.lineWidth = 6
      for (const [a, b2, e] of [[[30, 8], [58, 14], [78, 4]], [[26, 10], [48, 26], [66, 22]], [[-34, 6], [-58, 16], [-80, 8]], [[-30, 10], [-50, 28], [-70, 30]]]) { c.beginPath(); c.moveTo(hx + a[0], hy + a[1]); c.lineTo(hx + b2[0], hy + b2[1]); c.lineTo(hx + e[0], hy + e[1]); c.stroke() }
      c.lineWidth = 3; c.strokeStyle = '#2a1a10'; c.beginPath(); c.moveTo(hx - 42, hy - 6); c.quadraticCurveTo(hx - 64, hy - 14, hx - 72, hy + 2); c.stroke()
      // The rider crouched over the neck in red and yellow silks, white breeches.
      c.fillStyle = '#f1ecdc'; c.beginPath(); c.ellipse(hx + 2, hy - 20, 12, 7, .5, 0, 7); c.fill()
      c.fillStyle = '#c2342c'; c.beginPath(); c.ellipse(hx + 16, hy - 30, 14, 8, -.5, 0, 7); c.fill()
      c.fillStyle = '#e9c04a'; c.beginPath(); c.arc(hx + 30, hy - 40, 6.5, 0, 7); c.fill(); c.fillRect(hx + 30, hy - 40, 10, 2.5)
      glow('40,60,30', hx, hy + 34, 70, 9, .5)
      c.fillStyle = 'rgba(214,196,150,.5)'; for (let k = 0; k < 30; k++) c.fillRect(hx - 80 + r() * 50, hy + 20 + r() * 16, 2 + r() * 3, 2)
      fall(x, y, W, 70, [[0, '#2f7a4a'], [.75, 'rgba(47,122,74,.9)'], [1, 'rgba(47,122,74,0)']])
    } else if (kind === 'set') {
      // A television in its wood-grain cabinet, an announcer on the screen.
      c.fillStyle = ground; c.fillRect(x, y, W, H); glow('255,255,255', mx, y + 140, 110, 100, .3)
      c.fillStyle = '#5a3a24'; c.fillRect(x + 22, y + 96, 148, 112); for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(30,18,10,${r() * .3})`; c.fillRect(x + 22, y + 96 + r() * 112, 148, 1) }
      c.fillStyle = '#1d1b17'; c.fillRect(x + 30, y + 104, 104, 96)
      c.save(); c.beginPath(); c.roundRect(x + 35, y + 109, 94, 86, 12); c.clip()
      fall(x + 35, y + 109, 94, 86, [[0, '#6f93a8'], [1, '#39566a']]); c.drawImage(faces, (shot % 5) * 128 + 14, Math.floor(shot / 5) * 172 + 10, 100, 92, x + 35, y + 109, 94, 86)
      c.fillStyle = 'rgba(120,170,200,.22)'; c.fillRect(x + 35, y + 109, 94, 86); for (let sy = y + 109; sy < y + 195; sy += 3) { c.fillStyle = 'rgba(10,20,30,.2)'; c.fillRect(x + 35, sy, 94, 1) }
      glow('255,255,255', x + 56, y + 124, 30, 18, .3); c.restore()
      c.fillStyle = '#c9c2a8'; for (const ky of [116, 140]) { c.beginPath(); c.arc(x + 152, y + ky, 8, 0, 7); c.fill() }
      c.fillStyle = '#2a2622'; for (let k = 0; k < 6; k++) c.fillRect(x + 142, y + 162 + k * 6, 20, 2.5)
      c.fillStyle = '#2a2622'; c.fillRect(x + 36, y + 208, 10, 10); c.fillRect(x + 146, y + 208, 10, 10); glow('20,10,10', mx, y + 220, 90, 8, .45)
    } else if (kind === 'comic') {
      // A drawn cover, as a comic has: a boy with a catapult, a speech balloon and a strip of four frames.
      c.fillStyle = ground; c.fillRect(x, y, W, H)
      c.fillStyle = '#e8584a'; c.beginPath(); for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2, rad = k % 2 ? 62 : 84; c.lineTo(mx + 8 + Math.cos(a) * rad, y + 132 + Math.sin(a) * rad) } c.fill()
      c.lineWidth = 3; c.strokeStyle = '#1d1b17'; c.lineJoin = 'round'
      c.fillStyle = '#3f8fc4'; c.beginPath(); c.moveTo(mx - 34, y + 206); c.quadraticCurveTo(mx + 6, y + 148, mx + 48, y + 206); c.fill(); c.stroke()
      c.fillStyle = '#f2cfae'; c.beginPath(); c.ellipse(mx + 6, y + 126, 34, 32, 0, 0, 7); c.fill(); c.stroke()
      c.fillStyle = '#1d1b17'; c.beginPath(); c.moveTo(mx - 30, y + 118); c.quadraticCurveTo(mx - 24, y + 82, mx + 8, y + 88); c.quadraticCurveTo(mx + 40, y + 84, mx + 42, y + 120); c.lineTo(mx + 28, y + 104); c.lineTo(mx + 14, y + 114); c.lineTo(mx, y + 102); c.lineTo(mx - 14, y + 114); c.fill()
      for (const s of [-1, 1]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(mx + 6 + s * 13, y + 126, 8, 10, 0, 0, 7); c.fill(); c.lineWidth = 2; c.stroke(); c.fillStyle = '#1d1b17'; c.beginPath(); c.arc(mx + 8 + s * 13, y + 128, 3.6, 0, 7); c.fill() }
      c.lineWidth = 2.5; c.beginPath(); c.arc(mx + 6, y + 138, 15, .25, Math.PI - .25); c.stroke(); c.fillStyle = '#b3221a'; c.beginPath(); c.arc(mx + 6, y + 141, 11, .3, Math.PI - .3); c.fill()
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + 150, y + 82, 34, 20, 0, 0, 7); c.fill(); c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(x + 132, y + 98); c.lineTo(x + 122, y + 112); c.lineTo(x + 144, y + 100); c.fill(); c.stroke()
      text('\u54c7\uff01', x + 150, y + 83, 24, '#b3221a')
      for (let k = 0; k < 4; k++) { c.fillStyle = '#fdf5dc'; c.fillRect(x + 8 + k * 44, y + 206, 40, 30); c.lineWidth = 2; c.strokeRect(x + 8 + k * 44, y + 206, 40, 30); c.fillStyle = ['#3f8fc4', '#e8584a', '#2f7a4a', '#e5b93a'][k]; c.beginPath(); c.arc(x + 22 + k * 44 + (k % 2) * 10, y + 224, 7, 0, 7); c.fill(); c.stroke(); c.fillRect(x + 34 + k * 44 - (k % 2) * 20, y + 212, 9, 5) }
    } else if (kind === 'circuit') {
      // A hobbyist's cover: the month's circuit drawn in line on a slate ground, with the finished set below.
      c.fillStyle = ground; c.fillRect(x, y, W, H)
      for (let gx = x; gx < x + W; gx += 12) { c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(gx, y + 60, 1, H) } for (let gy = y + 60; gy < y + H; gy += 12) { c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(x, gy, W, 1) }
      c.strokeStyle = '#f2ecd0'; c.lineWidth = 1.6; c.lineJoin = 'miter'
      const wire = pts => { c.beginPath(); pts.forEach(([px, py], k) => k ? c.lineTo(x + px, y + py) : c.moveTo(x + px, y + py)); c.stroke() }
      wire([[84, 84], [84, 100]]); wire([[76, 84], [84, 92], [92, 84]]); wire([[84, 100], [84, 112], [96, 112]])
      wire([[96, 112], [100, 106], [106, 118], [112, 106], [118, 118], [124, 106], [128, 112], [146, 112]])
      c.beginPath(); c.arc(x + 158, y + 124, 14, 0, 7); c.stroke(); wire([[146, 112], [152, 118]]); wire([[152, 112], [152, 136]]); wire([[152, 120], [166, 112], [166, 96]]); wire([[152, 128], [166, 136], [166, 156]])
      wire([[84, 112], [84, 130]]); wire([[74, 130], [94, 130]]); wire([[74, 136], [94, 136]]); wire([[84, 136], [84, 156], [176, 156]]); wire([[166, 96], [176, 96]])
      for (const [px, py] of [[84, 112], [166, 156]]) { c.fillStyle = '#f2ecd0'; c.beginPath(); c.arc(x + px, y + py, 2.6, 0, 7); c.fill() }
      text('R1', x + 112, y + 96, 10, '#f0d43c', { face: SANS }); text('C1', x + 104, y + 134, 10, '#f0d43c', { face: SANS }); text('T1', x + 180, y + 124, 10, '#f0d43c', { face: SANS })
      c.fillStyle = '#7a4a2a'; c.fillRect(x + 84, y + 176, 96, 54); c.fillStyle = '#c9c2a8'; c.fillRect(x + 90, y + 182, 50, 42); for (let k = 0; k < 9; k++) { c.fillStyle = '#4a4640'; c.fillRect(x + 93, y + 186 + k * 4.2, 44, 1.6) }
      c.fillStyle = '#1d1b17'; c.beginPath(); c.arc(x + 160, y + 194, 11, 0, 7); c.fill(); c.fillStyle = '#c9c2a8'; c.fillRect(x + 159, y + 185, 2, 9); c.fillStyle = '#b3221a'; c.fillRect(x + 148, y + 214, 24, 6)
      c.strokeStyle = '#c9c9c2'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 176, y + 176); c.lineTo(x + 186, y + 150); c.stroke()
    } else {
      // Saturn on a field of stars, for the month's piece on space.
      fall(x, y, W, H, [[0, '#16213a'], [1, '#0a0f1c']]); for (let k = 0; k < 110; k++) { c.fillStyle = `rgba(255,250,230,${.2 + r() * .7})`; const s = r() < .1 ? 2 : 1; c.fillRect(x + r() * W, y + 50 + r() * 200, s, s) }
      const px = mx + 18, py = y + 150
      c.save(); c.translate(px, py); c.rotate(-.42)
      c.strokeStyle = 'rgba(214,190,140,.75)'; c.lineWidth = 9; c.beginPath(); c.ellipse(0, 0, 70, 17, 0, Math.PI, Math.PI * 2); c.stroke()
      const ball = c.createRadialGradient(-14, -14, 4, 0, 0, 42); ball.addColorStop(0, '#f6e2b0'); ball.addColorStop(.6, '#c99a58'); ball.addColorStop(1, '#3a2814')
      c.fillStyle = ball; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill()
      c.save(); c.beginPath(); c.arc(0, 0, 40, 0, 7); c.clip(); for (let k = -4; k < 5; k++) { c.fillStyle = `rgba(120,80,40,${.08 + (k & 1) * .12})`; c.fillRect(-42, k * 9, 84, 4) } c.restore()
      c.strokeStyle = 'rgba(232,210,160,.9)'; c.lineWidth = 9; c.beginPath(); c.ellipse(0, 0, 70, 17, 0, 0, Math.PI); c.stroke()
      c.strokeStyle = 'rgba(40,28,16,.7)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, 0, 70, 17, 0, 0, Math.PI); c.stroke(); c.restore()
    }
    // The title across the head, cover lines down the left, the issue and the price at the foot, a starred "new".
    if (kind === 'face' || kind === 'set' || kind === 'comic' || kind === 'circuit') fall(x, y, W, 64, [[0, 'rgba(0,0,0,.26)'], [.8, 'rgba(0,0,0,.14)'], [1, 'rgba(0,0,0,0)']])
    text(title, mx, y + 34, title.length > 4 ? 34 : title.length > 3 ? 42 : title.length > 2 ? 52 : 62, ink, { fit: 178, edge: kind === 'face' || kind === 'car' || kind === 'sea' || kind === 'horse' ? edge : undefined, edgeWide: 4 })
    lines(promises, x + 8, y + (kind === 'circuit' ? 178 : 86), kind === 'comic' ? 0 : kind === 'circuit' ? 13 : 15, i % 2 ? '#fdf5dc' : ink === '#1d1b17' ? '#fdf5dc' : ink, { edge: 'rgba(20,14,10,.75)', second: '#f0d43c' })
    if (kind === 'comic') lines(promises, x + 8, y + 76, 15, '#b3221a', { edge: 'rgba(255,250,235,.8)' })
    burst(x + W - 26, y + (kind === 'comic' ? 180 : 84), 17, '\u65b0')
    foot(i, x, y, kind === 'comic' ? '#1d1b17' : '#fdf5dc', kind === 'comic' ? 'rgba(255,250,235,.8)' : 'rgba(20,14,10,.7)')
    c.restore()
  })

  // Back covers: four full-page advertisements. [brand, ground, ink, slogan, what is shown]
  const adverts = [
    ['\u91d1\u9f8d\u9999\u7159', '#8a1a14', '#e9c04a', '\u9187\u548c\u82b3\u9999\u3000\u4eba\u4eba\u8b9a\u8cde', 'pack'],
    ['\u5929\u661f\u9336', '#12161c', '#e8e2d2', '\u5206\u79d2\u4e0d\u5dee\u3000\u9632\u6c34\u9632\u9707', 'watch'],
    ['\u96ea\u5c71\u6c7d\u6c34', '#2c6fa8', '#fdf5dc', '\u51b0\u6dbc\u900f\u5fc3\u3000\u6e05\u723d\u89e3\u6e34', 'bottle'],
    ['\u6d77\u98a8\u724c\u96fb\u98a8\u6247', '#e8e2d2', '#27507c', '\u975c\u97f3\u7701\u96fb\u3000\u4e09\u6bb5\u98a8\u901f', 'fan'],
  ]
  adverts.forEach(([brand, ground, ink, slogan, kind], n) => {
    const i = 16 + n, x = (i % 5) * W, y = Math.floor(i / 5) * H, mx = x + W / 2
    c.save(); c.beginPath(); c.rect(x, y, W, H); c.clip()
    c.fillStyle = ground; c.fillRect(x, y, W, H); glow(kind === 'fan' ? '255,255,255' : '255,220,170', mx, y + 130, 110, 100, kind === 'watch' ? .16 : .3)
    if (kind === 'pack') {
      // A pack standing open with three cigarettes drawn up.
      c.save(); c.translate(mx, y + 150); c.rotate(-.1)
      c.fillStyle = '#f1ecdc'; for (const [px, up] of [[-16, 26], [-2, 36], [12, 22]]) { c.fillRect(px, -62 - up, 11, up + 10); c.fillStyle = '#c98a4a'; c.fillRect(px, -62 - up, 11, 9); c.fillStyle = '#f1ecdc' }
      c.fillStyle = '#b3221a'; c.fillRect(-34, -56, 68, 106); c.fillStyle = '#e9c04a'; c.fillRect(-34, -56, 68, 16); c.fillRect(-34, 34, 68, 6)
      c.beginPath(); c.arc(0, -4, 21, 0, 7); c.fill(); text('\u9f8d', 0, -3, 30, '#b3221a'); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(24, -56, 10, 106); c.restore()
      glow('10,4,2', mx, y + 204, 60, 8, .6)
    } else if (kind === 'watch') {
      // A steel wrist watch, face on, the strap running off the page.
      c.fillStyle = '#8f9396'; c.fillRect(mx - 22, y + 56, 44, 170); for (let k = 0; k < 16; k++) { c.fillStyle = 'rgba(20,24,28,.5)'; c.fillRect(mx - 22, y + 58 + k * 11, 44, 2) }
      const rim = c.createLinearGradient(mx - 50, y + 90, mx + 50, y + 190); rim.addColorStop(0, '#f2f4f4'); rim.addColorStop(.5, '#8f9396'); rim.addColorStop(1, '#d6d9da')
      c.fillStyle = rim; c.beginPath(); c.arc(mx, y + 140, 50, 0, 7); c.fill(); c.fillStyle = '#f4f1e6'; c.beginPath(); c.arc(mx, y + 140, 41, 0, 7); c.fill()
      c.fillStyle = '#1d1b17'; for (let k = 0; k < 12; k++) { c.save(); c.translate(mx, y + 140); c.rotate(k / 12 * Math.PI * 2); c.fillRect(-1.5, -38, 3, k % 3 ? 6 : 10); c.restore() }
      c.strokeStyle = '#1d1b17'; c.lineCap = 'round'; c.lineWidth = 4; c.beginPath(); c.moveTo(mx, y + 140); c.lineTo(mx - 15, y + 124); c.stroke(); c.lineWidth = 2.6; c.beginPath(); c.moveTo(mx, y + 140); c.lineTo(mx + 21, y + 116); c.stroke()
      c.strokeStyle = '#b3221a'; c.lineWidth = 1; c.beginPath(); c.moveTo(mx, y + 140); c.lineTo(mx + 6, y + 172); c.stroke(); c.fillStyle = '#8f9396'; c.fillRect(mx + 49, y + 135, 8, 10)
      text('\u5929\u661f', mx, y + 156, 10, '#3a3a3a')
    } else if (kind === 'bottle') {
      // A cold bottle with a crown cap, beads of water on the glass, a peak on the label.
      const glass = c.createLinearGradient(mx - 24, 0, mx + 24, 0); glass.addColorStop(0, '#1f5a3a'); glass.addColorStop(.35, '#7fc49a'); glass.addColorStop(1, '#174a30')
      c.fillStyle = glass; c.beginPath(); c.moveTo(mx - 8, y + 70); c.lineTo(mx + 8, y + 70); c.lineTo(mx + 10, y + 108); c.quadraticCurveTo(mx + 26, y + 124, mx + 26, y + 146); c.lineTo(mx + 26, y + 222); c.lineTo(mx - 26, y + 222); c.lineTo(mx - 26, y + 146); c.quadraticCurveTo(mx - 26, y + 124, mx - 10, y + 108); c.fill()
      c.fillStyle = '#c9c9c2'; c.fillRect(mx - 10, y + 62, 20, 9); c.fillStyle = '#fdf5dc'; c.fillRect(mx - 26, y + 150, 52, 44)
      c.fillStyle = '#2c6fa8'; c.beginPath(); c.moveTo(mx - 20, y + 190); c.lineTo(mx - 4, y + 160); c.lineTo(mx + 4, y + 172); c.lineTo(mx + 10, y + 164); c.lineTo(mx + 22, y + 190); c.fill()
      for (let k = 0; k < 40; k++) { c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(mx - 24 + r() * 48, y + 112 + r() * 108, .8 + r() * 1.6, 0, 7); c.fill() }
      glow('10,20,40', mx, y + 224, 50, 7, .55)
    } else {
      // A table fan: guard, blades, a stem and a round base with three keys.
      c.strokeStyle = '#8f9396'; c.lineWidth = 2; for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; c.beginPath(); c.moveTo(mx, y + 128); c.lineTo(mx + Math.cos(a) * 52, y + 128 + Math.sin(a) * 52); c.stroke() }
      for (let k = 0; k < 3; k++) { c.save(); c.translate(mx, y + 128); c.rotate(k * 2.094 + .4); c.fillStyle = 'rgba(63,143,196,.85)'; c.beginPath(); c.ellipse(24, 0, 24, 12, .3, 0, 7); c.fill(); c.restore() }
      c.lineWidth = 3.5; c.beginPath(); c.arc(mx, y + 128, 52, 0, 7); c.stroke(); c.fillStyle = '#d6d9da'; c.beginPath(); c.arc(mx, y + 128, 10, 0, 7); c.fill()
      c.fillStyle = '#b9c2c8'; c.fillRect(mx - 5, y + 180, 10, 26); c.beginPath(); c.ellipse(mx, y + 212, 34, 9, 0, 0, 7); c.fill(); c.fillStyle = '#27507c'; for (let k = -1; k < 2; k++) c.fillRect(mx + k * 12 - 4, y + 207, 8, 4)
      glow('40,40,40', mx, y + 224, 50, 6, .35)
    }
    text(brand, mx, y + 34, brand.length > 4 ? 28 : brand.length > 3 ? 40 : 52, ink, { fit: 176 })
    text(slogan.split('\u3000')[0], mx, y + (kind === 'watch' ? 68 : 232), 16, kind === 'fan' ? '#b3221a' : '#fdf5dc', { fit: 176 }); if (kind !== 'watch') text(slogan.split('\u3000')[1], mx, y + 248, 12, ink, { fit: 176 }); else text(slogan.split('\u3000')[1], mx, y + 240, 15, ink)
    c.restore()
  })

  // Print and wear over every cover: the coarse screen of cheap colour printing, sun fade from the top, a soft
  // shadow in the corners, and a handling crease or two.
  for (let i = 0; i < 20; i++) {
    const x = (i % 5) * W, y = Math.floor(i / 5) * H
    c.save(); c.beginPath(); c.rect(x, y, W, H); c.clip()
    for (let gy = y; gy < y + H; gy += 2) for (let gx = x + (gy % 4 ? 1 : 0); gx < x + W; gx += 2) if (r() < .5) { c.fillStyle = r() < .5 ? 'rgba(40,30,24,.09)' : 'rgba(255,250,235,.06)'; c.fillRect(gx, gy, 1, 1) }
    fall(x, y, W, H, [[0, `rgba(236,230,210,${.12 + r() * .2})`], [1, 'rgba(236,230,210,.04)']])
    for (const [gx, gy] of [[x, y], [x + W, y], [x, y + H], [x + W, y + H]]) glow('30,22,14', gx, gy, 46, 46, .2)
    if (r() < .6) { const cy = y + 40 + r() * 180, tilt = (r() - .5) * 14; c.strokeStyle = 'rgba(255,250,235,.22)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, cy); c.lineTo(x + W, cy + tilt); c.stroke(); c.strokeStyle = 'rgba(30,22,14,.12)'; c.beginPath(); c.moveTo(x, cy + 1.2); c.lineTo(x + W, cy + tilt + 1.2); c.stroke() }
    c.restore()
  }
  return canvas.toDataURL('image/webp', .9)
}

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:5190/fonts/signs-brush-OFL.txt')
  const url = await page.evaluate(draw, { portraits: data('portraits.webp'), taxi: data('cover-photo-taxi.webp') })
  writeFileSync(join(here, 'covers.webp'), Buffer.from(url.split(',')[1], 'base64'))
  console.log('covers.webp written')
} finally { await browser.close() }
