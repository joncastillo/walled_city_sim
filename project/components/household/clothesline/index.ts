import * as T from 'three'
import { suspend } from '../../../../engine/cloth'
import { clothesPeg } from '../clothes-peg'

export function hangingCloth(g: T.Group, x: number, height: (x: number) => number, z: number,
  width: number, drop: number, color: string, border: string, checked: boolean) {
  const cloth = new T.PlaneGeometry(width, drop, 24, 32)
  const points = cloth.attributes.position
  const colors = new Float32Array(points.count * 3)
  const dyed = new T.Color(color)
  const band = new T.Color(border)
  const tint = new T.Color()
  const y = height(x)
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i) / width + 0.5
    const v = 0.5 - points.getY(i) / drop
    const across = (u - 0.5) * width
    const fold = checked
      ? 0.076 * Math.exp(-((u - 0.24 - 0.08 * v) ** 2) / 0.018)
        - 0.049 * Math.exp(-((u - 0.73 + 0.13 * v) ** 2) / 0.009)
      : 0.037 * Math.sin(13 * u - 2 * v) + 0.009 * Math.cos(24 * u + 3 * v)
    const hem = (u - 0.5) * (checked ? 0.105 : -0.063)
      + 0.022 * Math.sin(u * 12 + drop) + 0.006 * Math.cos(u * 26)
    const edgeCurl = Math.cos(u * Math.PI * 2) ** 8 * 0.018 * v
    points.setXYZ(i, across * (1 - 0.07 * v) + (checked ? -0.04 : 0.035) * v,
      height(x + across) - y - drop * v + hem * v,
      fold * Math.sin(v * Math.PI * 0.67) + edgeCurl - 0.027 * Math.sin(v * Math.PI))
    const distanceToHem = (1 - v) * drop
    const crosswise = checked && Math.abs((distanceToHem + 0.025) % 0.22 - 0.11) < 0.035
    const lengthwise = checked && Math.abs((u * width + 0.052) % 0.22 - 0.11) < 0.038
    const hemBand = !checked && distanceToHem > 0.035 && distanceToHem < 0.12
    const dye = crosswise && lengthwise ? 0.95 : crosswise || lengthwise ? 0.56 : hemBand ? 0.8 : 0
    tint.copy(dyed).lerp(band, dye).multiplyScalar(0.93 + 0.04 * Math.sin(u * 27 + v * 16)
      + 0.025 * Math.cos(u * 43 - v * 31))
    tint.toArray(colors, i * 3)
  }
  cloth.setAttribute('color', new T.BufferAttribute(colors, 3))
  cloth.computeVertexNormals()
  const sheet = new T.Mesh(cloth, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, side: T.DoubleSide }))
  sheet.position.set(x, y, z)
  suspend(sheet, width, drop, .065, .045, 1.5)
  g.add(sheet)
  for (const offset of [-0.45, 0.43]) {
    const pegX = x + offset * width
    const peg = clothesPeg(pegX + z)
    peg.position.set(pegX, height(pegX), z)
    peg.rotation.z = Math.sin(pegX * 31) * .12
    g.add(peg)
  }
}
