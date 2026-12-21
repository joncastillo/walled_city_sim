import * as T from 'three'
import { barredWindowBand, bambooWash, cageRack, doctorBoard, floralCushion, parasolTable, roofGarden, roofSwing, sagLine } from '../../../../components/props/rest-studies'
import { gate } from '../../tung-tau-tsuen/approach/plan'
import { bayWidth, gateHalfWidth } from '../../tung-tau-tsuen/shops/plan'

// The top of each road front bay. The height follows the storeys and beams in shops/frontage.ts.
const tops = [30.32, 36.01, 33.12, 38.86, 27.77, 33.04, 36.73, 30.4, 36.14, 33.21]
const bayX = (i: number) => gate.x + (i < 5 ? -1 : 1) * (gateHalfWidth + (i % 5 + .5) * bayWidth)

export function restStudies(put: (piece: T.Object3D, id: string, x: number, y: number, z: number, yaw?: number) => void) {
  const place = (piece: T.Object3D, id: string, x: number, y: number, z: number, yaw = 0) => {
    piece.userData.live = true
    put(piece, id, x, y, z, yaw)
  }
  const roof = (piece: T.Object3D, bay: number, dz: number) =>
    place(piece, 'road-roof-shed', bayX(bay), tops[bay], gate.z + dz, Math.PI)
  place(floralCushion(), 'road-roof-shed', bayX(1) + .5, tops[1] + .005, gate.z + 4.7, Math.PI - .75)
  roof(roofSwing(), 9, 3)
  roof(roofGarden(), 1, 3)
  roof(parasolTable(), 8, 3.1)
  place(cageRack(), 'road-roof-shed', bayX(0) + .6, tops[0], gate.z + 3, Math.PI)
  place(barredWindowBand(), 'road-court-back-windows', gate.x - 12.4, 1.55, gate.z + 5.82)
  place(doctorBoard(), 'road-walled-city-block', bayX(2), 4.35, gate.z - .95, Math.PI)
  // Poles run out from the back wall into the court.
  place(bambooWash(), 'road-court-back-windows', gate.x - 9, 6.9, gate.z + 6, -Math.PI / 2)
  place(sagLine(), 'lane-litter', 0, 7.4, -2.4)
}
