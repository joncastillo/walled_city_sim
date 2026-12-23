// Canvas art for the clinic's printed paper. Names and fees are invented; the date matches Wah Sing's calendar.
type G = CanvasRenderingContext2D

function sheet(w: number, h: number, paper: string, draw: (g: G) => void) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d')!
  g.fillStyle = paper; g.fillRect(0, 0, w, h)
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineCap = g.lineJoin = 'round'
  draw(g)
  // Foxing and a sun-yellowed lower edge.
  let seed = w + h
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < w * h / 900; i++) {
    g.fillStyle = `rgba(140,100,50,${.02 + rnd() * .07})`
    g.beginPath(); g.arc(rnd() * w, h * Math.sqrt(rnd()), .5 + rnd() * rnd() * 7, 0, 7); g.fill()
  }
  return c
}
function words(g: G, text: string, x: number, y: number, size: number, colour = '#1d2b45', weight = 700) {
  g.fillStyle = colour; g.font = `${weight} ${size}px "PMingLiU", "Noto Serif TC", serif`; g.fillText(text, x, y)
}
function shape(g: G, path: string, fill: string | null, line = '#5a4636', width = 2.5) {
  const p = new Path2D(path)
  if (fill) { g.fillStyle = fill; g.fill(p) }
  g.strokeStyle = line; g.lineWidth = width; g.stroke(p)
}
function banner(g: G, title: string) {
  g.fillStyle = '#1f4e79'; g.fillRect(12, 12, 360, 60)
  words(g, title, 192, 44, 38, '#f4efdc')
}
// A molar, about 80 by 100 units, centred on the origin.
const molar = 'M-36,-34 C-30,-52 -12,-44 0,-38 C12,-44 30,-52 36,-34 C44,-14 28,2 26,16 C24,34 22,52 14,52 C6,52 8,20 0,18 C-8,20 -6,52 -14,52 C-22,52 -24,34 -26,16 C-28,2 -44,-14 -36,-34 Z'
function at(g: G, x: number, y: number, k: number, draw: () => void) {
  g.save(); g.translate(x, y); g.scale(k, k); draw(); g.restore()
}

export const tooth = () => sheet(384, 512, '#eee8d4', g => {
  banner(g, '牙齒構造')
  at(g, 150, 250, 3, () => {
    shape(g, 'M-44,0 C-20,-6 20,-6 44,0 L44,62 L-44,62 Z', '#d99a8e', '#8d4d45', .8)
    shape(g, molar, '#fbf7ea', '#5a4636', 1)
    shape(g, 'M-28,-28 C-18,-38 -8,-28 0,-26 C8,-28 18,-38 28,-28 C32,-12 20,0 18,14 C16,30 16,44 14,44 C11,44 12,10 0,8 C-12,10 -11,44 -14,44 C-16,44 -16,30 -18,14 C-20,0 -32,-12 -28,-28 Z', '#e9c877', '#8a6a2c', .7)
    shape(g, 'M-13,-18 C-6,-24 6,-24 13,-18 C16,-6 10,2 13,16 L14,40 C11,30 8,0 0,0 C-8,0 -11,30 -14,40 L-13,16 C-10,2 -16,-6 -13,-18 Z', '#b63a32', '#7c201c', .5)
  })
  g.strokeStyle = '#33302a'; g.lineWidth = 1.5
  for (const [label, x, y, ty] of [['琺瑯質', 210, 130, 120], ['象牙質', 205, 200, 195], ['牙髓', 170, 238, 262], ['牙齦', 250, 268, 330], ['牙根', 186, 370, 410]] as const) {
    g.beginPath(); g.moveTo(x, y); g.lineTo(300, ty); g.stroke()
    g.beginPath(); g.arc(x, y, 3, 0, 7); g.stroke()
    words(g, label, 336, ty, 22)
  }
  words(g, '劉氏牙科 敬贈', 192, 476, 20, '#8c2014')
})

export const brushing = () => sheet(384, 512, '#f1ecda', g => {
  banner(g, '刷牙方法')
  const steps = ['刷上排外側', '刷下排外側', '刷咬合面', '刷內側', '刷舌面', '清水漱口']
  steps.forEach((label, i) => {
    const x = 102 + (i % 2) * 180, y = 136 + Math.floor(i / 2) * 124
    g.strokeStyle = '#7f98ac'; g.lineWidth = 2; g.strokeRect(x - 80, y - 52, 160, 112)
    words(g, `${i + 1}  ${label}`, x, y + 45, 18)
    if (i === 5) {
      shape(g, `M${x - 24},${y - 34} L${x + 24},${y - 34} L${x + 17},${y + 24} L${x - 17},${y + 24} Z`, '#f8f8f2')
      shape(g, `M${x - 20},${y - 8} q10,-7 20,0 t20,0 L${x + 16},${y + 21} L${x - 16},${y + 21} Z`, '#9cc9e2', '#3d7ca0', 1.5)
    } else if (i === 4) {
      shape(g, `M${x - 34},${y - 26} C${x - 30},${y + 34} ${x + 30},${y + 34} ${x + 34},${y - 26} C${x + 10},${y - 34} ${x - 10},${y - 34} ${x - 34},${y - 26} Z`, '#d9837c', '#8d3f3a')
      shape(g, `M${x},${y - 20} L${x},${y + 8}`, null, '#8d3f3a', 2)
    } else for (let t = -2; t <= 2; t++) at(g, x + t * 27, y + (i === 1 ? 2 : -6), .33, () => {
      if (i === 1 || i === 3) g.scale(1, -1)
      shape(g, molar, '#fffaf0', '#5a4636', 5)
    })
    if (i < 5) {
      // The brush: bristles on a head, the handle running off to the right.
      const by = i === 1 ? y - 32 : i === 4 ? y - 2 : y + (i === 2 ? -30 : 22), up = i === 1 || i === 2 ? 1 : -1
      for (let k = 0; k < 9; k++) shape(g, `M${x - 26 + k * 5},${by} l0,${up * 10}`, null, '#4e8d6a', 3)
      shape(g, `M${x - 30},${by} L${x + 20},${by} L${x + 68},${by - up * 4}`, null, '#b0382c', 6)
    }
  })
  words(g, '早晚刷牙 每次三分鐘', 192, 478, 24, '#8c2014')
})

export const hygiene = () => sheet(384, 512, '#efe9d6', g => {
  banner(g, '口腔衛生')
  // The upper and lower arches seen from the front, in an open mouth.
  shape(g, 'M52,196 C70,86 314,86 332,196 C314,318 70,318 52,196 Z', '#8e3b3a', '#c4706a', 16)
  for (let i = 0; i < 10; i++) {
    const x = 79 + i * 25, dip = ((i - 4.5) / 4.5) ** 2 * 22
    shape(g, `M${x},${138 + dip} q11,-9 22,0 l-2,34 q-9,8 -18,0 Z`, '#fbf6e6')
    shape(g, `M${x},${254 - dip} q11,9 22,0 l-2,-32 q-9,-8 -18,0 Z`, '#f6efd8')
  }
  words(g, '預防蛀牙', 192, 316, 30, '#8c2014')
  const rules = ['早晚刷牙 飯後漱口', '少食糖果 少飲汽水', '每半年檢查牙齒一次', '牙痛及早求醫']
  rules.forEach((rule, i) => {
    g.fillStyle = '#1f4e79'; g.beginPath(); g.arc(62, 360 + i * 34, 7, 0, 7); g.fill()
    words(g, rule, 204, 360 + i * 34, 24)
  })
  words(g, '劉氏牙科 敬贈', 192, 494, 18, '#8c2014')
})

export const calendar = () => sheet(256, 384, '#efebdc', g => {
  g.fillStyle = '#a81f18'; g.fillRect(0, 0, 256, 92)
  words(g, '劉氏牙科', 128, 34, 34, '#f8ecd0')
  words(g, '三月  MARCH  1989', 128, 70, 20, '#f8ecd0')
  words(g, '10', 128, 196, 170, '#1d6b3d')
  words(g, '星期五  FRIDAY', 128, 300, 26, '#1d6b3d')
  words(g, '農曆二月初三', 128, 344, 22, '#333')
})

// Three frames side by side: fee tables and notices, or the dentist's certificates.
export const papers = (prices: boolean) => sheet(768, 352, '#f3eedc', g => {
  for (let i = 0; i < 3; i++) at(g, i * 256, 0, 1, () => {
    if (prices) {
      const [title, rows] = ([
        ['價目表', [['脫牙', '$40'], ['補牙', '$60'], ['洗牙', '$50'], ['假牙', '$200'], ['鑲牙', '$350']]],
        ['應診時間', [['上午', '九至一'], ['下午', '二至六'], ['晚間', '七至九'], ['星期日', '上午'], ['急症', '隨到']]],
        ['假牙價目', [['膠牙一隻', '$45'], ['瓷牙一隻', '$80'], ['金牙套', '$300'], ['全口', '$900'], ['修理', '$30']]],
      ] as const)[i]
      words(g, title, 128, 44, 38, '#a81f18')
      rows.forEach(([name, value], k) => {
        g.textAlign = 'left'; words(g, name, 26, 108 + k * 46, 28)
        g.textAlign = 'right'; words(g, value, 230, 108 + k * 46, 28)
        g.textAlign = 'center'
      })
    } else {
      g.strokeStyle = ['#8a6a2c', '#41607a', '#6d2f2a'][i]; g.lineWidth = 6; g.strokeRect(10, 10, 236, 332)
      g.lineWidth = 2; g.strokeRect(20, 20, 216, 312)
      words(g, ['牙科證書', '畢業文憑', '會員證書'][i], 128, 66, 36, '#6d1c14')
      words(g, '劉志明', 128, 126, 34)
      const body = [['右列人員在本院', '修畢牙科醫學', '考試及格', '特發此證為憑'], ['廣州牙科專門學校', '修業四年期滿', '成績合格', '准予畢業'], ['香港九龍鑲牙同業會', '經審查合格', '准予入會', '此證']][i]
      body.forEach((line, k) => words(g, line, 128, 172 + k * 27, 19, '#332c22', 500))
      words(g, ['一九六二年六月', '一九五八年七月', '一九七一年三月'][i], 100, 302, 17, '#332c22', 500)
      g.fillStyle = 'rgba(180,35,25,.8)'; g.beginPath(); g.arc(196, 290, 28, 0, 7); g.fill()
      words(g, '鋼印', 196, 290, 19, '#f3d9c8')
    }
  })
})
