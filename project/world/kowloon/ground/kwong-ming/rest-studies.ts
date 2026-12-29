import * as T from 'three'
import { barredWindowBand, bambooWash, cageRack, doctorBoard, floralCushion, parasolTable, roofGarden, roofSwing, sagLine } from '../../../../components/props/rest-studies'
import { gate } from '../tung-tau-tsuen/approach/plan'
import { bayWidth, gateHalfWidth, roofTop } from '../tung-tau-tsuen/shops/plan'

const bayX = (i: number) => gate.x + (i < 5 ? -1 : 1) * (gateHalfWidth + (i % 5 + .5) * bayWidth)

export function restStudies(put: (piece: T.Object3D, id: string, x: number, y: number, z: number, yaw?: number) => void) {
  const place = (piece: T.Object3D, id: string, x: number, y: number, z: number, yaw = 0) => {
    piece.userData.live = true
    put(piece, id, x, y, z, yaw)
  }
  const roof = (piece: T.Object3D, bay: number, dz: number) =>
    place(piece, 'road-roof-shed', bayX(bay), roofTop(bay) - .009, gate.z + dz, Math.PI)
  place(floralCushion(), 'road-roof-shed', bayX(1) + .5, roofTop(1) - .009, gate.z + 4.7, Math.PI - .75)
  // Behind the bay's tin shed, with room to swing.
  roof(roofSwing(), 9, 3.5)
  roof(roofGarden(), 1, 3)
  // Bay 3 has a clear back; the rooftop hut stands on bay 8.
  // Its shade falls away from the road's day sun (daylight.ts: 8 east, 24 up, 10 north), seen from a piece turned half round.
  roof(parasolTable([8 / 24, -10 / 24]), 3, 3.4)
  // Bay 2 has open sky; a traced passage lot roofs over bay 0.
  roof(cageRack(), 2, 3.4)
  place(barredWindowBand(), 'road-court-back-windows', gate.x - 12.4, 1.55, gate.z + 5.775)
  place(doctorBoard(), 'road-sign-chan-wing-lan', bayX(2) + .22, 4.35, gate.z - .95, Math.PI)
  // Poles run out from the back wall into the court.
  // The sockets sit .1 behind the origin, so this puts them on the strip of blank wall between two of bay 2's back windows.
  place(bambooWash(), 'road-court-back-windows', gate.x - 7.78, 6.9, gate.z + 5.56, -Math.PI / 2)
  place(sagLine(2.56), 'lane-litter', -.135, 7.4, -2.4)
}
