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

export const entries: Record<string, Entry> = {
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
