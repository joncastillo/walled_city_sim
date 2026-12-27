import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// What shows behind the court windows (P30): four households side by side, lit by their own tubes.
// The window is one flat pane, so it sits close to the wall behind it. The shader follows each line of sight on
// into a room that is not built: back wall, side walls, floor, ceiling, a middle layer of washing and curtains,
// and the tube itself, so they shift against each other as a walker passes.

const depth = 1.5, below = .75, roomHigh = 2.2
// Room edges across the pane, as shares of its width. They fall on the heavy posts of the frame.
const shares = [0, 205 / 1024, 594 / 1024, 800 / 1024, 1]
const walls = ['#6f9a74', '#8db88c', '#5d8468', '#46604e']
// Where each tube hangs across its room, and how strong it is. The last household is out.
const tubes: [number, number][] = [[.6, 2.3], [.42, 3.1], [.55, 1.9], [.5, .16]]

type Canvas = CanvasRenderingContext2D
const W = 1024, H = 512
const up = (metres: number) => H * (1 - metres / roomHigh)
const perMetre = H / roomHigh

function paint(c: Canvas, x: number, y: number, w: number, h: number, tone: string) {
  c.fillStyle = tone
  c.fillRect(x, y, w, h)
}

function stains(c: Canvas, r: () => number, x: number, w: number, count: number) {
  for (let i = 0; i < count; i++) {
    const px = x + r() * w, py = r() * H, size = 6 + r() * r() * 60, g = c.createRadialGradient(px, py, 0, px, py, size)
    const tone = i % 4 ? '34,30,16' : '205,214,180'
    g.addColorStop(0, `rgba(${tone},${.08 + r() * .2})`)
    g.addColorStop(1, `rgba(${tone},0)`)
    paint(c, px - size, py - size, size * 2, size * 2, g as unknown as string)
  }
}

// The far wall of each room with what stands against it.
function backWall(r: () => number) {
  return canvasMap(W, H, c => {
    for (let i = 0; i < 4; i++) {
      const x0 = shares[i] * W, w = shares[i + 1] * W - x0
      c.save()
      c.beginPath(); c.rect(x0, 0, w, H); c.clip()
      paint(c, x0, 0, w, H, walls[i])
      // Gloss paint to shoulder height, scuffed, with a dark line where it ends.
      paint(c, x0, up(1.05), w, H, 'rgba(24,58,44,.55)')
      paint(c, x0, up(1.05), w, 3, 'rgba(14,26,18,.8)')
      stains(c, r, x0, w, 70)
      // A shelf on two brackets with tins, jars and bottles.
      const shelf = up(1.5 + r() * .2), from = x0 + 8 + r() * w * .2, long = w * (.5 + r() * .25)
      paint(c, from, shelf, long, 6, '#2c2718')
      paint(c, from, shelf, long, 1.5, '#8a8060')
      paint(c, from, shelf + 6, long, 9, 'rgba(8,14,8,.4)')
      for (const at of [from + 8, from + long - 12]) paint(c, at, shelf + 6, 4, 26, '#1f1c12')
      for (let x = from + 3; x < from + long - 14;) {
        const wide = 8 + r() * 15, high = 12 + r() * 36, tone = ['#7a3a2a', '#b7ad8a', '#2f4a5a', '#3c5a34', '#8c8c80'][Math.floor(r() * 5)]
        paint(c, x, shelf - high, wide, high, tone)
        paint(c, x, shelf - high, wide, 4, '#3a3a30')
        paint(c, x + wide * .2, shelf - high + 6, 2, high - 9, 'rgba(235,255,225,.45)')
        paint(c, x + wide * .72, shelf - high, wide * .28, high, 'rgba(0,0,0,.35)')
        if (r() < .6) paint(c, x + 1, shelf - high * .62, wide - 2, high * .3, 'rgba(224,214,180,.6)')
        x += wide + 1 + r() * 8
      }
      // A wooden cupboard with two doors, or a two tier bunk with its bedding.
      const bx = x0 + w * (.04 + r() * .5), bw = w * (.34 + r() * .14)
      if (i % 2 === 0) {
        const top = up(1.12 + r() * .2)
        paint(c, bx, top, bw, H - top, '#4a2f1e')
        paint(c, bx - 3, top, bw + 6, 7, '#6a472c')
        for (const s of [0, 1]) {
          c.strokeStyle = '#22140c'; c.lineWidth = 3
          c.strokeRect(bx + 5 + s * bw / 2, top + 14, bw / 2 - 10, H - top - 24)
          paint(c, bx + bw / 2 + (s ? 5 : -9), top + 60, 4, 10, '#c4a45a')
        }
        // Folded quilts and a suitcase on top.
        for (let k = 0; k < 3; k++) paint(c, bx + 6 + k * 3, top - 13 * (k + 1), bw * .6 - k * 8, 12, ['#8a3c34', '#b8ae94', '#3c5c74'][k])
      } else {
        for (const level of [.55, 1.35]) {
          paint(c, bx, up(level), bw + 40, 8, '#3a2a1a')
          paint(c, bx + 3, up(level) - 17, bw + 34, 17, '#9a9478')
          paint(c, bx + bw * .5, up(level) - 24, bw * .5 + 32, 24, '#7c3e38')
        }
        for (const x of [bx, bx + bw + 36]) paint(c, x, up(1.9), 5, H, '#3a2a1a')
      }
      // A calendar with its red heading, and a round clock.
      const cx = x0 + w * (.62 + r() * .2), cy = up(1.85)
      paint(c, cx, cy, 30, 46, '#d8d2b8'); paint(c, cx, cy, 30, 12, '#a0332a')
      for (let row = 0; row < 4; row++) for (let col = 0; col < 5; col++) paint(c, cx + 3 + col * 5, cy + 17 + row * 7, 2, 3, '#33302a')
      if (i === 1) {
        c.fillStyle = '#d4d0bc'; c.beginPath(); c.arc(x0 + w * .3, up(1.9), 20, 0, 7); c.fill()
        c.strokeStyle = '#201c14'; c.lineWidth = 3; c.stroke()
        c.beginPath(); c.moveTo(x0 + w * .3, up(1.9) - 13); c.lineTo(x0 + w * .3, up(1.9)); c.lineTo(x0 + w * .3 + 9, up(1.9) + 4); c.stroke()
      }
      c.restore()
    }
  })
}

// Washing on a rail, curtains and a thermos on a table: the layer that stands half way into the room.
function middle(r: () => number) {
  return canvasMap(W, H, c => {
    for (let i = 0; i < 4; i++) {
      const x0 = shares[i] * W, w = shares[i + 1] * W - x0
      c.save()
      c.beginPath(); c.rect(x0, 0, w, H); c.clip()
      paint(c, x0, up(1.82), w, 3, '#1a2016')
      for (let k = 0, n = [1, 2, 3, 1][i]; k < n; k++) {
        const x = x0 + w * (.08 + .8 * (k + r() * .4) / n), wide = .3 * perMetre, long = (.4 + r() * .22) * perMetre, y = up(1.8)
        c.fillStyle = ['#c4c2b0', '#43566a', '#8a4a40', '#77866a'][Math.floor(r() * 4)]
        c.beginPath()
        c.moveTo(x + wide * .35, y + 6)
        c.quadraticCurveTo(x + wide * .5, y + 16, x + wide * .65, y + 6)
        c.lineTo(x + wide, y + 18); c.lineTo(x + wide * 1.08, y + long * .48); c.lineTo(x + wide * .86, y + long * .5)
        c.lineTo(x + wide * .84, y + long)
        c.quadraticCurveTo(x + wide * .5, y + long + 7, x + wide * .14, y + long - 3)
        c.lineTo(x + wide * .14, y + long * .5); c.lineTo(x - wide * .08, y + long * .46); c.lineTo(x, y + 18)
        c.closePath(); c.fill()
        c.strokeStyle = 'rgba(10,16,10,.45)'; c.lineWidth = 3
        for (let f = 0; f < 4; f++) {
          c.beginPath(); c.moveTo(x + wide * (.25 + f * .17), y + 22)
          c.quadraticCurveTo(x + wide * (.2 + f * .2), y + long * .6, x + wide * (.24 + f * .18), y + long - 6)
          c.stroke()
        }
      }
      if (i !== 1) {
        const cw = w * (.18 + r() * .2), cx = i === 2 ? x0 + w - cw : x0, rgb = i === 3 ? [86, 48, 42] : [128, 130, 84]
        for (let x = 0; x < cw; x += 3) {
          const lit = .66 + .34 * Math.sin(x * .2 + Math.sin(x * .061) * 2)
          paint(c, cx + x, up(1.98), 3, up(.2) - up(1.98) + Math.sin(x * .11) * 9, `rgb(${rgb.map(v => Math.round(v * lit)).join()})`)
        }
      }
      // A table edge with a thermos flask, a mug and a radio.
      const tx = x0 + w * (.3 + r() * .25), top = up(.78)
      paint(c, tx, top, w * .42, 9, '#4a3220'); paint(c, tx + 6, top, 7, H, '#3a2618')
      paint(c, tx + 12, top - 62, 24, 62, i % 2 ? '#8c2e24' : '#2e6a58'); paint(c, tx + 16, top - 74, 16, 13, '#b8b4a0')
      paint(c, tx + 17, top - 60, 3, 56, 'rgba(255,255,240,.5)')
      paint(c, tx + 44, top - 20, 17, 20, '#d0ccb8')
      paint(c, tx + 68, top - 34, 46, 34, '#2a241c'); for (let k = 0; k < 6; k++) paint(c, tx + 73, top - 29 + k * 5, 22, 2, '#8a8472')
      c.restore()
    }
  })
}

// What is on the glass itself: patched panes, runs of dirt and the grime banked along each rail.
function glass(r: () => number) {
  return canvasMap(1024, 320, c => {
    paint(c, 0, 0, 1024, 320, 'rgba(40,74,54,.12)')
    for (let k = 0; k < 7; k++) {
      const x = Math.floor(r() * 30) * (1024 / 30) + 4, y = [6, 90, 206][Math.floor(r() * 3)], h = 56 + r() * 26
      paint(c, x, y, 26, h, k % 3 ? 'rgba(128,142,108,.94)' : '#5a4c32')
      for (let line = y + 6; line < y + h - 4; line += 5) for (let at = x + 3; at < x + 22; at += 4) if (r() < .7) paint(c, at, line, 3, 1.5, 'rgba(24,34,22,.55)')
      paint(c, x - 2, y - 2, 10, 6, 'rgba(196,170,110,.7)')
    }
    for (let i = 0; i < 620; i++) paint(c, r() * 1024, r() * 320, 1 + r() * 2, 4 + r() * r() * 46, `rgba(6,20,10,${r() * .32})`)
    for (const y of [116, 205, 320]) {
      const g = c.createLinearGradient(0, y - 34, 0, y)
      g.addColorStop(0, 'rgba(20,28,14,0)'); g.addColorStop(1, 'rgba(20,28,14,.7)')
      paint(c, 0, y - 34, 1024, 34, g as unknown as string)
    }
    // Two cracks.
    c.strokeStyle = 'rgba(200,230,200,.45)'; c.lineWidth = 1
    for (let k = 0; k < 2; k++) {
      let x = 120 + r() * 760, y = 40 + r() * 100
      c.beginPath(); c.moveTo(x, y)
      for (let s = 0; s < 6; s++) { x += 4 + r() * 12; y += 6 + r() * 14; c.lineTo(x, y) }
      c.stroke()
    }
  })
}

const float = (v: number) => v.toFixed(4)

export function courtRooms(width: number, height: number, seed = 30) {
  const r = random(seed)
  const material = new T.MeshBasicMaterial({ map: backWall(r), color: '#e4e4e4' })
  const uniforms = {
    midMap: { value: middle(r) },
    glassMap: { value: glass(r) },
    edges: { value: shares.map(s => (s - .5) * width) },
    tubes: { value: tubes.map(([at, power], i) => new T.Vector2((shares[i] + (shares[i + 1] - shares[i]) * at - .5) * width, power)) },
    walls: { value: walls.map(tone => new T.Color(tone)) },
  }
  const floor = -height / 2 - below, ceiling = floor + roomHigh
  material.customProgramCacheKey = () => 'court-rooms' + width + ',' + height
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'varying vec3 roomAt, roomEye;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nroomAt = position;\nroomEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;')
    const uvAt = (p: string) => `vec2(${p}.x / ${float(width)} + .5, (${p}.y - ${float(floor)}) / ${float(roomHigh)})`
    shader.fragmentShader = `varying vec3 roomAt, roomEye;
uniform sampler2D midMap, glassMap;
uniform float edges[5];
uniform vec2 tubes[4];
uniform vec3 walls[4];
float roomNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1., 0.), vec2(127.1, 311.7)),
    dot(i + vec2(0., 1.), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5453);
  return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
}
` + shader.fragmentShader.replace('#include <map_fragment>', `{
  vec3 d = roomAt - roomEye;
  d.z = min(d.z, -.0001);
  if (abs(d.x) < .0001) d.x = .0001;
  if (abs(d.y) < .0001) d.y = .0001;
  int room = 0;
  for (int k = 1; k < 4; k++) if (roomAt.x > edges[k]) room = k;
  float side = d.x > 0. ? edges[room + 1] : edges[room];
  float level = d.y > 0. ? ${float(ceiling)} : ${float(floor)};
  vec3 t = vec3((side - roomAt.x) / d.x, (level - roomAt.y) / d.y, ${float(-depth)} / d.z);
  float reach = min(min(t.x, t.y), t.z);
  vec3 hit = roomAt + d * reach;
  vec3 tube = vec3(tubes[room].x, ${float(ceiling - .28)}, ${float(-depth * .45)});
  vec2 gx = dFdx(roomAt.xy) / vec2(${float(width)}, ${float(roomHigh)}), gy = dFdy(roomAt.xy) / vec2(${float(width)}, ${float(roomHigh)});
  vec3 colour, facing;
  float corner;
  if (reach == t.z) {
    colour = textureGrad(map, ${uvAt('hit')}, gx, gy).rgb;
    facing = vec3(0., 0., 1.);
    corner = min(min(hit.x - edges[room], edges[room + 1] - hit.x), min(hit.y - (${float(floor)}), ${float(ceiling)} - hit.y));
  } else if (reach == t.x) {
    colour = walls[room] * (hit.y < ${float(floor + 1.05)} ? vec3(.3, .42, .36) : vec3(.9));
    colour *= .65 + .5 * roomNoise(hit.zy * 4.) + .2 * roomNoise(hit.zy * 23.);
    // A doorway or a hung cloth, dark, toward the back of the wall.
    if (hit.z < -.75 && hit.z > -1.3 && hit.y < ${float(floor + 1.75)}) colour *= .25;
    facing = vec3(d.x > 0. ? -1. : 1., 0., 0.);
    corner = min(hit.z + ${float(depth)}, min(hit.y - (${float(floor)}), ${float(ceiling)} - hit.y));
  } else {
    colour = d.y > 0. ? walls[room] * .7 : vec3(.09, .06, .04);
    colour *= .7 + .6 * roomNoise(hit.xz * 7.);
    facing = vec3(0., d.y > 0. ? -1. : 1., 0.);
    corner = min(hit.z + ${float(depth)}, min(hit.x - edges[room], edges[room + 1] - hit.x));
  }
  vec3 green = vec3(.84, 1., .8);
  vec3 to = tube - hit;
  colour *= green * (.05 + tubes[room].y / (1. + 1.8 * dot(to, to)) * (.35 + .65 * max(dot(facing, normalize(to)), 0.)));
  colour *= .5 + .5 * smoothstep(0., .3, corner);
  float midway = ${float(depth * .5)} / -d.z;
  if (midway < reach) {
    vec3 mid = roomAt + d * midway;
    vec4 thing = textureGrad(midMap, ${uvAt('mid')}, gx, gy);
    vec3 gap = tube - mid;
    colour = mix(colour, thing.rgb * green * (.06 + tubes[room].y / (1. + 2.4 * dot(gap, gap)) * .7), thing.a);
  }
  float lampAt = ${float(depth * .45)} / -d.z;
  if (lampAt < reach && tubes[room].y > 1.) {
    vec3 p = roomAt + d * lampAt;
    float along = 1. - smoothstep(.3, .33, abs(p.x - tube.x));
    float off = abs(p.y - tube.y);
    colour += green * along * ((1. - smoothstep(.014, .022, off)) * 1.2 + exp(-off * 22.) * .22);
  }
  vec4 pane = texture2D(glassMap, vec2(roomAt.x / ${float(width)} + .5, roomAt.y / ${float(height)} + .5));
  colour = mix(colour, pane.rgb, pane.a);
  // The glass throws back the dull court when seen from the side.
  float slant = 1. - abs(normalize(d).z);
  colour = mix(colour, vec3(.05, .075, .065), slant * slant * .55);
  diffuseColor.rgb *= colour;
}`)
  }
  return material
}
