import * as T from 'three'

// Cross-sections from the middle of the forehead down to the nape. Each row
// goes over the crown into the elastic. The first point sits under the skin.
const roots = [
  [[0,1258,-38.2], [0,1293,-44], [0,1319,1], [0,1322,55], [0,1299,103], [0,1274,126]],
  [[15,1259,-36.9], [20,1292,-42], [21,1316,2], [21,1319,54], [15,1297,103], [4,1273,126]],
  [[28,1255,-33.8], [37,1283,-34.5], [40,1307,4], [39,1309,55], [27,1291,103], [7,1270,126]],
  [[40,1248,-23.4], [51,1272,-26], [55,1292,7], [54,1294,60], [39,1282,104], [10,1267,126]],
  [[48,1238,-15.1], [59,1256,-13.8], [66,1272,9], [65,1279,60], [48,1271,105], [13,1263,126]],
  [[53,1226,-8.7], [62,1240,-6], [71,1250,13], [71,1256,58], [55,1260,107], [14,1258,126]],
  [[55,1213,-.4], [63,1224,-.5], [73,1235,20], [73,1239,57], [55,1246,106], [13,1254,126]],
  [[54,1199,8], [63,1212,12], [70,1225,31], [71,1225,58], [51,1232,105], [12,1250,126]],
  [[53,1194,18], [63,1209,32], [68,1216,54], [66,1212,76], [44,1222,111], [9,1247,126]],
  [[53,1173,34], [60,1185,58], [62,1193,79], [53,1202,98], [34,1218,115], [7,1244,126]],
  [[42,1157,51], [48,1170,80], [47,1184,98], [39,1197,113], [23,1214,122], [4,1243,126]],
  [[23,1143,59], [26,1163,87], [24,1175,108], [20,1191,119], [12,1210,125], [2,1242,126]],
  [[0,1141,61], [0,1161,88], [0,1174,112], [0,1189,122], [0,1210,127], [0,1242,126]],
]

export function gathered(side: number) {
  const rows = roots.map(row => new T.CatmullRomCurve3(row.map(([x,y,z]) => new T.Vector3(side * x, y, z))))
  const columns = Array.from({ length: 37 }, (_, j) => new T.CatmullRomCurve3(rows.map(row => row.getPoint(j / 36))))
  const centre = new T.Vector3(0, 1218, 38), axis = new T.Vector3(1.32, .87, 1), normal = new T.Vector3()
  return (u: number, j: number, lift = 0) => {
    const v = T.MathUtils.clamp(u, 0, 1)
    const p = columns[j].getPoint(v)
    const arch = Math.sin(j * Math.PI / 36)
    const sweep = Math.sin(v * Math.PI)
    const edge = Math.sin(v * 88 + side) * .88 + Math.cos(v * 132) * .59 + Math.sin(v * 255 + side) * .36
    const near = (1 - T.MathUtils.smoothstep(j, 0, 7)) * T.MathUtils.smoothstep(sweep, 0, .11)
    p.y += .71 * near * edge
    p.x += Math.sin(v * 23 + .23 * j) * arch * 1.7 + near * edge * side
    p.z += .095 * near * edge - 2 * Math.sin(j * Math.PI / 6) * (1 - T.MathUtils.smoothstep(j, 3, 6)) * (1 - v)
    // Tuck behind the ear, then leave room for the back of the skull.
    const ear = Math.exp(-(((p.y - 1198) / 14) ** 2 + ((p.z - 37) / 15) ** 2))
    const back = Math.exp(-(((p.y - 1218) / 20) ** 2 + ((p.z - 77) / 25) ** 2))
    p.x += side * (4.8 * back - 10.4 * ear)
    normal.subVectors(p, centre).multiply(axis).normalize()
    return p.addScaledVector(normal, arch ** .65 * (lift + .35 * edge * sweep))
  }
}
