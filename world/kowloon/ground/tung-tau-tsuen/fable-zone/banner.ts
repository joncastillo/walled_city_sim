import * as T from 'three'
import { canvasMap } from '../../../../../materials/canvas-map'

// The zone's notice, as the street would carry it: a red cloth banner strung across the pavement from the first lot's
// wall to a bamboo pole at the kerb, hand lettered in white and yellow, and the same words sprayed on a sheet of
// hoarding below it. Read from the west, where Mei walks in. Its words are the project's own, not a period record.
export function banner() {
  const g = new T.Group(), wide = 3.0, high = .62
  const cloth = new T.MeshStandardMaterial({ roughness: .95, map: canvasMap(1536, 320, c => {
    c.fillStyle = '#a3241c'; c.fillRect(0, 0, 1536, 320)
    // Sun fade toward the top hem, fold shadows where it hung rolled, and grime along the foot.
    const fade = c.createLinearGradient(0, 0, 0, 320); fade.addColorStop(0, 'rgba(255,214,170,.2)'); fade.addColorStop(.6, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(40,16,10,.3)')
    c.fillStyle = fade; c.fillRect(0, 0, 1536, 320)
    for (let i = 1; i < 12; i++) { c.fillStyle = i % 2 ? 'rgba(40,10,8,.16)' : 'rgba(255,200,170,.08)'; c.fillRect(i * 128 - 3, 0, 6, 320) }
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillStyle = '#f1e7c8'; c.font = '700 104px "SignBrushEstate", "DFKai-SB", "KaiTi", serif'
    c.fillText('\u{6b64}\u{6bb5}\u{8857}\u{9053}\u{7531} Claude Fable \u{88fd}\u{4f5c}', 768, 104)
    c.fillStyle = '#e9c453'; c.font = 'italic 700 58px Georgia, "Times New Roman", serif'
    c.fillText('This stretch is made with Anthropic Claude Fable', 768, 232)
    for (let i = 0; i < 420; i++) { c.fillStyle = 'rgba(60,30,20,' + (.04 + (i % 5) * .02) + ')'; c.fillRect((i * 193) % 1536, (i * 71) % 320, 2 + i % 7, 1 + i % 3) }
  }) })
  // The cloth sags between its ties and bellies a little in the wind.
  const geo = new T.PlaneGeometry(wide, high, 30, 6), at = geo.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / wide + .5, v = .5 - at.getY(i) / high
    at.setY(i, at.getY(i) - Math.sin(u * Math.PI) * .13 - v * Math.sin(u * 9) * .012)
    at.setZ(i, Math.sin(u * Math.PI) * .1 + Math.sin(u * 13 + v * 4) * .018 * (.3 + v))
  }
  geo.computeVertexNormals()
  const sheet = new T.Mesh(geo, cloth)
  // Across the pavement: from the wall at z 0 out to the pole at z -3.0, 3.3 m up, its face to the west.
  sheet.rotation.y = -Math.PI / 2
  sheet.position.set(0, 3.55, -wide / 2 - .05)
  sheet.name = 'fable-banner'
  // From behind the cloth is plain: the paint does not show through.
  const back = new T.Mesh(geo, new T.MeshStandardMaterial({ color: '#8f2a22', roughness: 1, side: T.BackSide }))
  back.rotation.copy(sheet.rotation)
  back.position.copy(sheet.position)
  g.add(sheet, back)
  const bamboo = new T.MeshStandardMaterial({ color: '#b89a5a', roughness: .7 }), cord = new T.MeshStandardMaterial({ color: '#cfc7ad', roughness: 1 })
  const pole = new T.Mesh(new T.CylinderGeometry(.022, .03, 4.1, 8), bamboo)
  pole.position.set(0, 2.05, -wide - .12)
  g.add(pole)
  for (let y = .5; y < 4; y += .62) { const node = new T.Mesh(new T.TorusGeometry(.03, .005, 4, 10).rotateX(Math.PI / 2), bamboo); node.position.set(0, y, -wide - .12); g.add(node) }
  // Lashed to the kerb railing post with wire, and corded at its four corners.
  for (const [y, z0, z1] of [[3.86, -.02, -.07], [3.24, -.02, -.07], [3.86, -wide - .03, -wide - .12], [3.24, -wide - .03, -wide - .12]]) {
    const tie = new T.Mesh(new T.CylinderGeometry(.004, .004, Math.abs(z1 - z0) + .04, 4).rotateX(Math.PI / 2), cord)
    tie.position.set(0, y, (z0 + z1) / 2)
    g.add(tie)
  }
  // The same words sprayed by hand on a sheet of grey hoarding, nailed to two timber posts that stand in
  // cement-filled paint tins at the kerb, facing the pavement. It keeps clear of the first lot's shop front.
  const board = new T.Mesh(new T.BoxGeometry(1.9, 1.15, .02), new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(768, 464, c => {
    c.fillStyle = '#8b8d86'; c.fillRect(0, 0, 768, 464)
    for (let x = 0; x < 768; x += 48) { c.fillStyle = 'rgba(30,32,30,.22)'; c.fillRect(x, 0, 5, 464); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x + 8, 0, 3, 464) }
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(120,70,40,' + (.1 + (i % 4) * .06) + ')'; c.fillRect((i * 131) % 760, 380 + (i * 37) % 84, 4 + i % 9, 8 + i % 20) }
    c.fillStyle = 'rgba(232,228,214,.92)'; c.font = '700 74px "Segoe Print", "Comic Sans MS", "Marker Felt", cursive'; c.textAlign = 'center'
    c.save(); c.translate(384, 232); c.rotate(-.045)
    c.shadowColor = 'rgba(232,228,214,.55)'; c.shadowBlur = 9
    c.fillText('MADE WITH', 0, -96); c.fillText('ANTHROPIC', 0, -8); c.fillStyle = 'rgba(214,74,48,.95)'; c.shadowColor = 'rgba(214,74,48,.55)'; c.fillText('CLAUDE FABLE', 0, 86)
    c.restore()
    // Drips under the heaviest strokes.
    for (let i = 0; i < 9; i++) { c.fillStyle = i % 3 ? 'rgba(232,228,214,.7)' : 'rgba(214,74,48,.8)'; c.fillRect(150 + i * 58, 250 + (i * 29) % 70, 4, 26 + (i * 17) % 60) }
  }) }))
  board.position.set(1.45, 1.02, -wide - .1)
  board.name = 'fable-hoarding'
  g.add(board)
  const timber = new T.MeshStandardMaterial({ color: '#7b6447', roughness: .95 }), tin = new T.MeshStandardMaterial({ color: '#5d6a66', roughness: .6, metalness: .4 })
  for (const x of [.75, 2.15]) {
    const post = new T.Mesh(new T.BoxGeometry(.045, 1.6, .045), timber)
    post.position.set(x, .8, -wide - .135)
    const foot = new T.Mesh(new T.CylinderGeometry(.09, .085, .2, 12), tin)
    foot.position.set(x, .1, -wide - .135)
    g.add(post, foot)
  }
  return g
}
