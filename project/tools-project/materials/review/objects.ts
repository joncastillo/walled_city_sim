import * as T from 'three'

// Each entry builds one object twice: the unchanged game version and the current one.
// Add an entry per reviewed object. Units are metres. The wall is at z = 0, the viewer at +z.
export type View = { eye: [number, number, number], at: [number, number, number] }
export type Entry = {
  build(original: boolean): Promise<T.Object3D>
  views: Record<string, View>
}

// The pre-change tree is a copy of the base commit, extracted to .local/baseline.
const baseline = (path: string) => import(/* @vite-ignore */ '/.local/baseline/' + path)

const row = [[0, 1, .134], [1, 2, .17], [2, 3, .21], [3, 1, .15], [4, 2, .25], [5, 3, .19]] as const

const props = {
  walk: { eye: [.6, .7, 1.5] as [number, number, number], at: [.5, .2, 0] as [number, number, number] },
  close: { eye: [.4, .4, .7] as [number, number, number], at: [.4, .15, 0] as [number, number, number] },
  top: { eye: [.5, 1.1, .6] as [number, number, number], at: [.5, .1, 0] as [number, number, number] },
  angle: { eye: [1.3, .5, .9] as [number, number, number], at: [.4, .15, 0] as [number, number, number] },
}

export const entries: Record<string, Entry> = {
  'pulse-bag': {
    async build(original) {
      const { pulseBag } = original ? await baseline('components/props/pulse-bag/index.ts') : await import('../../../components/props/pulse-bag')
      const g = new T.Group()
      const bag = pulseBag(new T.MeshBasicMaterial({ color: '#c8b070' }), ['#89953f', '#798332', '#acaa52', '#767527'])
      for (const i of [0, 1, 2]) { const s = new T.Group(); bag(s, 0, 0); s.position.set(.35 + i * .3, 0, 0); s.rotation.y = Math.PI / 2; g.add(s) }
      return g
    },
    views: { walk: { eye: [.6, .35, 1.0], at: [.6, .1, 0] }, close: { eye: [.35, .2, .45], at: [.35, .1, 0] }, top: { eye: [.6, .8, .4], at: [.6, .1, 0] }, angle: { eye: [1.0, .3, .7], at: [.5, .1, 0] } },
  },
  'flour-bag': {
    async build(original) {
      const { flourStack } = original ? await baseline('components/props/flour-bag/index.ts') : await import('../../../components/props/flour-bag')
      if (original) await (await baseline('materials/painted.ts')).loadPainted()
      const g = new T.Group()
      for (const i of [0, 1]) { const s = flourStack(4, i + 2); s.position.set(.35 + i * .75, 0, 0); g.add(s) }
      return g
    },
    views: props,
  },
  'jute-sack': {
    async build(original) {
      const { sack } = original ? await baseline('components/props/sack/index.ts') : await import('../../../components/props/sack')
      const g = new T.Group()
      ;[[.216, .43, .237], [.26, .41, .26], [.2, .36, .2]].forEach((size, i) => sack(g, [.3 + i * .45, size[1] * .8, 0], size as [number, number, number], [.03, i * .6, .05], 7 + i))
      return g
    },
    views: props,
  },
  'flour-floor': {
    async build(original) {
      const { box } = await import('../../../../engine/objects')
      const g = new T.Group()
      if (original) {
        const { painted, loadPainted } = await baseline('materials/painted.ts')
        await loadPainted()
        box(g, [1.5, -.05, 0], [3, .1, 2], painted('flourfloor', '#e6e0d2', 1.6))
      } else {
        const { flourFloor } = await import('../../../components/props/flour-bag')
        box(g, [1.5, -.05, 0], [3, .1, 2], flourFloor())
      }
      return g
    },
    views: { walk: { eye: [1.5, 1.2, 2.5], at: [1.5, 0, 0] }, close: { eye: [1.2, .5, 1.0], at: [1.2, 0, 0] }, top: { eye: [1.5, 2.2, .6], at: [1.5, 0, 0] }, angle: { eye: [3.2, .6, 1.8], at: [1.5, 0, 0] } },
  },
  'plastic-chair': {
    async build(original) {
      const { plasticChair } = original ? await baseline('components/household/plastic-chair/index.ts')
        : await import('../../../components/household/plastic-chair')
      const g = new T.Group()
      for (const [i, c] of ['#56766c', '#865044', '#a94a32'].entries()) {
        const chair = plasticChair(c)
        chair.position.set(.3 + i * .55, 0, .3)
        chair.rotation.y = -.5 + i * .5
        g.add(chair)
      }
      return g
    },
    views: {
      walk: { eye: [1.1, 1.0, 2.1], at: [1.0, .4, .3] },
      close: { eye: [.7, .75, 1.0], at: [.5, .4, .3] },
      top: { eye: [1.0, 1.6, 1.0], at: [1.0, .3, .3] },
      angle: { eye: [2.2, .8, 1.3], at: [1.0, .4, .3] },
    },
  },
  'food-can': {
    async build(original) {
      const g = new T.Group()
      g.add(new T.Mesh(new T.BoxGeometry(1.2, .02, .3), new T.MeshStandardMaterial({ color: '#6b4a2e', roughness: .8 })))
      g.children[0].position.set(.6, -.01, 0)
      if (original) {
        const { loadGoods, good } = await baseline('components/retail/goods/index.ts')
        const { stockLabels } = await baseline('world/kowloon/kwong-ming/workshop/stock.ts')
        await loadGoods()
        const labels = stockLabels()
        for (const [i, [kind, , h]] of row.entries()) good(g, 'can', [.12 + i * .19, 0, 0], 0, { Print: labels[kind] }, [1.3, h / .14, 1.3])
      } else {
        const { loadGoods, good } = await import('../../../components/retail/goods')
        const { canLabel, canMetal } = await import('../../../components/retail/goods/can')
        await loadGoods()
        for (const [i, [kind, variant, h]] of row.entries()) {
          good(g, 'can', [.12 + i * .19, 0, 0], .15 * (i % 3 - 1), { Print: canLabel(kind, variant), Metal: canMetal(variant) }, [1.3, h / .14, 1.3])
        }
      }
      return g
    },
    views: {
      walk: { eye: [.6, .55, 1.2], at: [.6, .12, 0] },
      close: { eye: [.35, .3, .55], at: [.35, .1, 0] },
      top: { eye: [.5, .8, .5], at: [.5, .1, 0] },
      angle: { eye: [1.2, .35, .8], at: [.5, .1, 0] },
    },
  },
  'plank-shelf': {
    async build(original) {
      const { plankShelf } = original ? await baseline('components/retail/plank-shelf/index.ts')
        : await import('../../../components/retail/plank-shelf')
      const rows = [{ y: .28, kind: 'tins', stack: 2 }, { y: .62, kind: 'boxes', stack: 2 }]
      return plankShelf(1.2, rows, .21, 4)
    },
    views: {
      walk: { eye: [.6, .95, 1.35], at: [.6, .45, 0] },
      close: { eye: [.5, .72, .62], at: [.5, .3, .1] },
      angle: { eye: [1.35, .8, .8], at: [.6, .35, .1] },
      top: { eye: [.55, .9, .55], at: [.55, .3, .1] },
    },
  },
}
