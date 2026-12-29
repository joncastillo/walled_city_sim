// One-colour printer's cuts for the passage bills. Coordinates are relative to the
// centre of the picture. The light strokes are unprinted strips of the stock.
export function drainCut(c: CanvasRenderingContext2D, ink: string, paper: string, picture: 'drain' | 'leak') {
  const solid = (path: string, colour = ink) => {
    c.fillStyle = colour
    c.fill(new Path2D(path))
  }
  const stroke = (path: string, width: number, colour = ink) => {
    c.strokeStyle = colour
    c.lineWidth = width
    c.stroke(new Path2D(path))
  }
  if (picture === 'leak') {
    // Wall flange, threaded inlet, packing nut and the turned lip of the spout.
    solid('M-128 -37 Q-143 -4 -128 25 L-113 22 L-109 9 H-69 Q-39 32 -11 9 H25 Q54 9 55 33 H91 ' +
      'Q92 -25 30 -25 H-13 V-39 H-68 V-25 H-110 L-114 -35Z')
    stroke('M-120 -29 Q-127 -5 -120 17 M-65 -16 H22 Q67 -16 76 18', 5, paper)
    for (let x = -105; x < -74; x += 8) stroke(`M${x} -24 l-4 30`, 3, paper)
    solid('M-62 -42 L-56 -52 H-24 L-18 -42 V-33 H-62 Z M-48 -50 V-64 H-32 V-50Z')
    stroke('M-73 -65 H-7', 13)
    stroke('M-53 -46 H-40 M-52 -31 H-29 M-70 -67 H-38', 3, paper)
    solid('M50 26 H96 V41 H50Z M73 45 Q94 66 74 72 Q55 71 73 45')
    stroke('M55 28 H91 M69 61 V64', 3, paper)
    return
  }

  // The shaft leans into a stepped socket. Curved cuts follow the bell of the rubber.
  stroke('M-67 -65 L-88 9', 17)
  stroke('M-70 -65 L-86 -9', 3, paper)
  solid('M-104 -5 Q-89 -8 -72 -4 L-71 10 Q-41 17 -36 47 L-29 50 L-31 63 Q-84 74 -147 62 L-149 50 L-141 46 Q-137 17 -108 10Z')
  solid('M-131 41 Q-127 20 -100 16 Q-116 24 -119 40Z M-102 0 L-93 -1 L-95 9 L-104 10Z', paper)
  stroke('M-139 50 Q-91 58 -38 50 M-103 11 Q-87 15 -74 11', 3, paper)
  for (let i = 0; i < 5; i++) stroke(`M${-86 + i * 8} ${20 + i * 3} l-7 ${23 - i * 3}`, 2.5, paper)

  // One continuous spring with a hooked inner end and a screw head on the free end.
  const coil = new Path2D('M45 -5 Q50 -21 66 -22')
  const ribs = new Path2D()
  let spacing = 0
  for (let i = 0; i <= 240; i++) {
    const angle = i * Math.PI / 40 - Math.PI / 2, radius = 23 + i * .16
    const dx = Math.cos(angle), dy = .88 * Math.sin(angle)
    const x = 66 + radius * dx, y = -2 + radius * dy
    coil.lineTo(x, y)
    // Short oblique glints on the wound wire, spaced by distance along the spring.
    spacing += radius * Math.PI / 40
    if (spacing >= 8) {
      spacing -= 8
      ribs.moveTo(x - 2 * dx, y - 2 * dy)
      ribs.lineTo(x + 2 * dx - 2 * dy, y + 2 * dy + 2 * dx)
    }
  }
  coil.bezierCurveTo(114, -58, 154, -19, 136, 28)
  c.lineWidth = 9
  c.strokeStyle = ink
  c.stroke(coil)
  c.strokeStyle = paper
  c.lineWidth = 1.8
  c.stroke(ribs)
  stroke('M134 25 Q155 39 125 36 Q147 53 115 48 Q133 63 107 59 L99 67', 5)
  // A narrow binding wraps the turns together.
  solid('M7 -39 L20 -57 L62 -24 L49 -8Z')
  stroke('M14 -39 L49 -14 M20 -48 L55 -21', 3, paper)
}
